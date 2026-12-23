import type { Resposta } from '../jogo/marcas.ts'
import type { Capa, EventoTocador, Tocador } from './Tocador.ts'

/** O único arquivo que conhece `<audio>` e Media Session. */
export class TocadorWeb implements Tocador {
  private audio = new Audio()
  private ouvintes = new Set<(e: EventoTocador) => void>()
  private url: string | null = null
  private relogio: ReturnType<typeof setInterval> | undefined
  private pulo: { de: number; para: number; inicio: number; ateBuscar: number | null } | null = null
  private medidor: ReturnType<typeof setInterval> | undefined

  constructor() {
    const a = this.audio
    a.preload = 'auto'
    a.addEventListener('playing', () => this.registrarComandos())
    a.addEventListener('play', () => {
      clearInterval(this.relogio)
      // Reserva para o caso de o `timeupdate` parar com a tela bloqueada.
      this.relogio = setInterval(() => this.avisarPosicao('relogio'), 250)
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'
      this.emitir({ tipo: 'tocou' })
    })
    a.addEventListener('pause', () => {
      clearInterval(this.relogio)
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'
      this.emitir({ tipo: 'pausou' })
    })
    a.addEventListener('timeupdate', () => this.avisarPosicao('audio'))
    a.addEventListener('seeked', () => {
      if (this.pulo && this.pulo.ateBuscar === null) this.pulo.ateBuscar = performance.now() - this.pulo.inicio
    })
    a.addEventListener('stalled', () => this.emitir({ tipo: 'aviso', texto: 'O áudio avisou "stalled".' }))
    a.addEventListener('waiting', () => this.emitir({ tipo: 'aviso', texto: 'O áudio avisou "waiting".' }))
    a.addEventListener('error', () =>
      this.emitir({ tipo: 'aviso', texto: `Erro do áudio: ${a.error?.code ?? '?'} ${a.error?.message ?? ''}` }))
  }

  get posicao(): number {
    return this.audio.currentTime
  }

  async carregar(url: string, bytes: number, capa: Capa, progresso: (p: number) => void): Promise<void> {
    const r = await fetch(url)
    // O servidor devolve a página do app para endereços que não existem.
    if (!r.ok || !r.headers.get('content-type')?.includes('audio'))
      throw new Error(`O episódio não foi encontrado (${r.status}).`)
    const partes: Uint8Array<ArrayBuffer>[] = []
    let recebidos = 0
    if (r.body) {
      const leitor = r.body.getReader()
      for (let p = await leitor.read(); !p.done; p = await leitor.read()) {
        partes.push(p.value)
        recebidos += p.value.length
        progresso(Math.min(1, recebidos / bytes))
      }
    } else {
      const tudo = new Uint8Array(await r.arrayBuffer())
      partes.push(tudo)
      recebidos = tudo.length
    }
    if (recebidos !== bytes) throw new Error(`O download veio incompleto (${recebidos} de ${bytes} bytes).`)
    progresso(1)

    if (this.url) URL.revokeObjectURL(this.url)
    this.url = URL.createObjectURL(new Blob(partes, { type: 'audio/mpeg' }))
    this.audio.src = this.url
    this.audio.load()
    if ('mediaSession' in navigator)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: capa.titulo,
        artist: capa.artista,
        artwork: [{ src: capa.imagem, sizes: '512x512', type: 'image/png' }],
      })
    this.registrarComandos()
  }

  async tocar(de?: number): Promise<void> {
    const a = this.audio
    if (de !== undefined) {
      if (a.readyState >= HTMLMediaElement.HAVE_METADATA) a.currentTime = de
      else {
        // O iOS pode só ler o arquivo depois do gesto. `play()` não pode esperar por isso.
        a.addEventListener('loadedmetadata', () => { a.currentTime = de }, { once: true })
      }
    }
    await a.play()
  }

  pausar(): void {
    this.audio.pause()
  }

  irPara(segundos: number): void {
    const inicio = performance.now()
    this.pulo = { de: this.audio.currentTime, para: segundos, inicio, ateBuscar: null }
    this.audio.currentTime = segundos
    clearInterval(this.medidor)
    this.medidor = setInterval(() => this.medirPulo(), 15)
  }

  ouvir(ouvinte: (e: EventoTocador) => void): () => void {
    this.ouvintes.add(ouvinte)
    return () => this.ouvintes.delete(ouvinte)
  }

  descartar(): void {
    this.ouvintes.clear()
    clearInterval(this.relogio)
    clearInterval(this.medidor)
    this.audio.pause()
    this.audio.removeAttribute('src')
    if (this.url) URL.revokeObjectURL(this.url)
  }

  private emitir(e: EventoTocador): void {
    for (const o of this.ouvintes) o(e)
  }

  private avisarPosicao(origem: 'audio' | 'relogio'): void {
    this.medirPulo()
    // Durante a busca, a posição pode ainda ser a antiga.
    if (this.audio.seeking || this.audio.paused) return
    this.emitir({ tipo: 'posicao', segundos: this.audio.currentTime, origem })
  }

  private medirPulo(): void {
    const p = this.pulo
    if (!p || this.audio.seeking || this.audio.currentTime <= p.para + 0.01) return
    clearInterval(this.medidor)
    this.pulo = null
    this.emitir({
      tipo: 'pulou', de: p.de, para: p.para,
      ateBuscar: p.ateBuscar, ateAvancar: performance.now() - p.inicio,
    })
  }

  /**
   * `seekforward` e `seekbackward` ficam de fora de propósito: na tela de
   * bloqueio, eles podem ocupar o lugar dos botões que usamos para sim e não.
   */
  private registrarComandos(): void {
    if (!('mediaSession' in navigator)) return
    const responder = (resposta: Resposta, comando: string) => () => this.emitir({ tipo: 'comando', resposta, comando })
    const comandos: [MediaSessionAction, () => void][] = [
      ['play', () => void this.audio.play().catch((e: unknown) =>
        this.emitir({ tipo: 'aviso', texto: `O sistema recusou continuar: ${String(e)}` }))],
      ['pause', () => this.audio.pause()],
      ['nexttrack', responder('sim', 'nexttrack')],
      ['previoustrack', responder('nao', 'previoustrack')],
    ]
    for (const [nome, acao] of comandos) {
      try {
        navigator.mediaSession.setActionHandler(nome, acao)
      } catch {
        this.emitir({ tipo: 'aviso', texto: `Este navegador não aceita o comando ${nome}.` })
      }
    }
  }
}
