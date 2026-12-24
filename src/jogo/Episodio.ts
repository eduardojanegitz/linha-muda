import type { Tocador } from '../audio/Tocador.ts'
import { TocadorWeb } from '../audio/TocadorWeb.ts'
import { marca } from '../marca.ts'
import type { Marcas, Resposta } from './marcas.ts'
import { Partida } from './Partida.ts'
import { lerSalvo } from './salvo.ts'
import { finalDe, type Viagem } from './viagem.ts'

export interface Situacao {
  download: 'nada' | 'baixando' | 'pronto' | 'erro'
  /** Em centésimos inteiros, para a tela só mudar quando o número muda. */
  progresso: number
  temSalvo: boolean
  ensaiando: boolean
  /** Última resposta do ensaio. `vez` muda até quando a resposta se repete. */
  aceno: { quem: Resposta; vez: number } | null
  fase: Viagem['fase']
  /** Há uma pergunta esperando agora. */
  perguntando: boolean
  final: string | null
}

/** Um episódio: baixar, ensaiar e viajar. Fica fora do React e só avisa quando algo visível muda. */
export class Episodio {
  private s: Situacao = { download: 'nada', progresso: 0, temSalvo: false, ensaiando: false, aceno: null, fase: 'parada', perguntando: false, final: null }
  private ouvintes = new Set<() => void>()
  private tocador: Tocador
  private marcas: Marcas | null = null
  private partida: Partida | null = null
  private baixando: Promise<void> | null = null
  private pasta: string

  constructor(id: string, tocador: Tocador = new TocadorWeb()) {
    this.pasta = `/episodios/${id}`
    this.tocador = tocador
    tocador.ouvir((e) => {
      if (!this.s.ensaiando) return
      if (e.tipo === 'comando') this.acenar(e.resposta)
      else if (e.tipo === 'pausou') this.mudar({ ensaiando: false })
      else if (e.tipo === 'posicao') this.repetirEnsaio(e.segundos)
    })
  }

  assinar = (f: () => void) => { this.ouvintes.add(f); return () => { this.ouvintes.delete(f) } }
  ler = () => this.s

  private mudar(m: Partial<Situacao>): void {
    if ((Object.keys(m) as (keyof Situacao)[]).every((k) => this.s[k] === m[k])) return
    this.s = { ...this.s, ...m }
    for (const f of this.ouvintes) f()
  }

  /** Só os tempos: o bastante para saber se há viagem salva. */
  async preparar(): Promise<Marcas> {
    if (!this.marcas) {
      const r = await fetch(`${this.pasta}/marcas.json`, { cache: 'no-cache' })
      if (!r.ok) throw new Error(`Os tempos do episódio não foram encontrados (${r.status}).`)
      this.marcas = (await r.json()) as Marcas
      this.mudar({ temSalvo: lerSalvo(this.marcas) !== null })
    }
    return this.marcas
  }

  /** Pode ser chamado várias vezes. Depois de uma falha, tenta de novo. */
  baixar(): Promise<void> {
    if (this.baixando) return this.baixando
    this.mudar({ download: 'baixando', progresso: 0 })
    this.baixando = this.preparar()
      .then((m) => this.tocador.carregar(`${m.arquivo}?v=${m.versao}`, m.bytes,
        { titulo: m.titulo, artista: marca.nome, imagem: '/icone-512.png' }, (p) => this.mudar({ progresso: Math.floor(p * 100) })))
      .then(() => this.mudar({ download: 'pronto' }))
      .catch(() => { this.baixando = null; this.mudar({ download: 'erro' }) })
    return this.baixando
  }

  /** Chame dentro do toque: é o que libera o som no iPhone. */
  ensaiar(): Promise<void> {
    this.mudar({ ensaiando: true, aceno: null })
    return this.tocador.tocar(this.trecho('ensaio').inicio).catch(() => this.mudar({ ensaiando: false }))
  }

  /** Resposta do ensaio, do fone ou da tela. */
  acenar(quem: Resposta): void {
    this.mudar({ aceno: { quem, vez: (this.s.aceno?.vez ?? 0) + 1 } })
    if (this.s.ensaiando) this.tocador.irPara(this.trecho(`ensaio-${quem}`).inicio)
  }

  pararEnsaio(): void {
    const tocava = this.s.ensaiando
    this.mudar({ ensaiando: false, aceno: null })
    if (tocava) this.tocador.pausar()
  }

  /** Chame dentro do toque. Recusa quando o navegador não deixa o som começar. */
  comecar(): Promise<void> {
    return this.novaPartida().comecar('inicio')
  }

  continuar(): Promise<void> {
    return (this.partida && this.s.fase === 'pausada' ? this.partida : this.novaPartida()).continuar()
  }

  responder(r: Resposta): void { this.partida?.responder(r) }
  pausar(): void { this.tocador.pausar() }

  /** Volta ao ponto. A viagem pausada continua salva. */
  sair(): void {
    this.tocador.pausar()
    this.partida?.descartar()
    this.partida = null
    this.mudar({ fase: 'parada', perguntando: false, final: null, temSalvo: this.marcas !== null && lerSalvo(this.marcas) !== null })
  }

  nomeDoFinal(): string {
    return this.marcas?.finais?.[this.s.final ?? ''] ?? ''
  }

  private novaPartida(): Partida {
    const m = this.marcas!
    this.partida?.descartar()
    this.partida = new Partida(this.tocador, m, (v) => this.mudar({
      fase: v.fase,
      perguntando: v.fase === 'tocando' && !v.desvio && m.perguntas.some((p) => v.posicao >= p.abre && v.posicao < p.fecha && !v.respostas[p.id]),
      final: v.fase === 'fim' ? finalDe(v.respostas, m) ?? null : null,
    }))
    return this.partida
  }

  private trecho(id: string) {
    const t = this.marcas?.trechos?.[id]
    if (!t) throw new Error(`O episódio não tem o trecho "${id}".`)
    return t
  }

  /** O fone só manda comandos com som tocando, então o ambiente do ensaio não pode acabar. */
  private repetirEnsaio(posicao: number): void {
    const e = this.trecho('ensaio')
    if (['ensaio', 'ensaio-sim', 'ensaio-nao'].some((t) => Math.abs(posicao - this.trecho(t).fim) < 2 && posicao >= this.trecho(t).fim)) this.tocador.irPara(e.fim - 11)
  }
}
