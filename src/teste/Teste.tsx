import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { EventoTocador } from '../audio/Tocador.ts'
import { TocadorWeb } from '../audio/TocadorWeb.ts'
import type { Marcas } from '../jogo/marcas.ts'
import { Partida } from '../jogo/Partida.ts'
import { apagarSalvo, lerSalvo } from '../jogo/salvo.ts'
import type { Efeito, Viagem } from '../jogo/viagem.ts'
import { marca } from '../marca.ts'
import '../estilo.css'
import { MedidorOculto, veredito } from './oculto.ts'
import { Registro } from './registro.ts'

const PASSOS = [
  'Curto: 2 toques no fone',
  'Curto: 3 toques no fone',
  'Curto: em silêncio',
  'Curto: botões do bloqueio',
  'Longo: 2 toques no fone',
  'Pausar 10 s e continuar',
  'Fechar, reabrir e tocar',
]
const FASES: Record<Viagem['fase'], string> = {
  parada: 'Pronto para começar', tocando: 'Tocando', pausada: 'Pausado', fim: 'Chegou ao fim',
}

const registro = new Registro()
const s = (n: number) => `${n.toFixed(2)} s`
const ms = (n: number | null) => (n === null ? 'não avisou' : `${Math.round(n)} ms`)
const instalado = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

function descreverEfeito(e: Efeito, posicao: number): string | null {
  switch (e.tipo) {
    case 'aceito': return `ACEITO: "${e.resposta}" para a pergunta "${e.pergunta}"`
    case 'ignorado': return `IGNORADO em ${s(posicao)}: ${e.motivo}`
    case 'irPara': return `Pedido de pulo para ${s(e.posicao)} (${e.motivo === 'escolha' ? 'ida' : 'volta'})`
    default: return null
  }
}

/** Reserva para quando o navegador recusa a área de transferência moderna. */
function copiarAntigo(texto: string): boolean {
  const area = document.createElement('textarea')
  area.value = texto
  area.readOnly = true
  area.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
  document.body.append(area)
  area.select()
  area.setSelectionRange(0, texto.length)
  const deu = document.execCommand('copy')
  area.remove()
  return deu
}

/** Campo que sobrevive ao fechar e reabrir o app, que é um dos passos do teste. */
function useCampo(nome: string): [string, (v: string) => void] {
  const chave = `linha-muda:teste:${nome}`
  const [valor, setValor] = useState(() => {
    try { return localStorage.getItem(chave) ?? '' } catch { return '' }
  })
  return [valor, (v) => {
    setValor(v)
    try { localStorage.setItem(chave, v) } catch { /* vale só até fechar */ }
  }]
}

export function Teste() {
  const linhas = useSyncExternalStore(registro.assinar, registro.ler)
  const [progresso, setProgresso] = useState(0)
  const [erro, setErro] = useState<string | null>(null)
  const [marcas, setMarcas] = useState<Marcas | null>(null)
  const [viagem, setViagem] = useState<Viagem | null>(null)
  const [podeContinuar, setPodeContinuar] = useState(false)
  const [passo, setPasso] = useState(0)
  const [ios, setIos] = useCampo('ios')
  const [fone, setFone] = useCampo('fone')
  const [copiado, setCopiado] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const jogo = useRef<{ tocador: TocadorWeb; partida: Partida } | null>(null)

  useEffect(() => {
    const tocador = new TocadorWeb()
    const medidor = new MedidorOculto()
    let vivo = true
    let partida: Partida | undefined
    let origem = ''
    let ultimoPulso = 0

    const aoOuvir = (e: EventoTocador) => {
      const agora = Date.now()
      if (medidor.ativo) medidor.sinal(agora)
      switch (e.tipo) {
        case 'posicao':
          origem = e.origem
          if (medidor.ativo && agora - ultimoPulso > 30_000) {
            ultimoPulso = agora
            registro.anotar(`Ainda tocando com a página oculta, em ${s(e.segundos)}`)
          }
          break
        case 'tocou': registro.anotar(`Áudio tocando em ${s(tocador.posicao)}`); break
        case 'pausou':
          medidor.pausou()
          registro.anotar(`Áudio pausado em ${s(tocador.posicao)}`)
          break
        case 'comando':
          registro.anotar(`COMANDO ${e.comando} (${e.resposta}) em ${s(tocador.posicao)}, página ${document.hidden ? 'oculta' : 'visível'}`)
          break
        case 'pulou':
          medidor.pulou(e.de, e.para)
          registro.anotar(`PULO de ${s(e.de)} para ${s(e.para)}: busca em ${ms(e.ateBuscar)}, áudio andando em ${ms(e.ateAvancar)}`)
          break
        case 'aviso': registro.anotar(e.texto)
      }
    }
    // Antes da Partida, para o comando aparecer no registro antes do que ele causou.
    const parar = tocador.ouvir(aoOuvir)

    const aoMudarVisibilidade = () => {
      if (document.hidden) {
        if (partida?.viagem.fase !== 'tocando') return
        ultimoPulso = Date.now()
        medidor.comecar(ultimoPulso, tocador.posicao)
        registro.anotar(`Página oculta em ${s(tocador.posicao)}`)
        return
      }
      const m = medidor.terminar(Date.now(), tocador.posicao)
      if (m) registro.anotar(
        `Página visível. ${veredito(m)}. Relógio: ${s(m.relogio)}, áudio: ${s(m.audio)}, maior intervalo sem JavaScript: ${s(m.maiorSilencioJs)}`)
    }
    document.addEventListener('visibilitychange', aoMudarVisibilidade)

    const preparar = async () => {
      const r = await fetch('/episodios/00-teste/marcas.json', { cache: 'no-cache' })
      if (!r.ok) throw new Error(`Os tempos do episódio não foram encontrados (${r.status}).`)
      const m = (await r.json()) as Marcas
      await tocador.carregar(`${m.arquivo}?v=${m.versao}`, m.bytes,
        { titulo: m.titulo, artista: marca.nome, imagem: '/icone-512.png' },
        (p) => { if (vivo) setProgresso(p) })
      if (!vivo) return
      partida = new Partida(tocador, m, (v, efeitos) => {
        for (const e of efeitos) {
          const linha = descreverEfeito(e, tocador.posicao)
          if (linha) registro.anotar(linha)
          if (e.tipo === 'irPara' && e.motivo === 'retorno') registro.anotar(`Quem percebeu a hora da volta: ${origem}`)
        }
        setViagem(v)
        setPodeContinuar(v.fase === 'pausada')
      })
      jogo.current = { tocador, partida }
      registro.anotar(
        `Tela aberta. App ${__VERSAO__}, áudio ${m.versao}, ${instalado() ? 'INSTALADO' : 'NO NAVEGADOR'}, ${navigator.userAgent}`)
      setPodeContinuar(lerSalvo(m) !== null)
      setMarcas(m)
    }
    setErro(null)
    preparar().catch((e: unknown) => {
      if (vivo) setErro(e instanceof Error ? e.message : String(e))
    })

    return () => {
      vivo = false
      jogo.current = null
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
      parar()
      partida?.descartar()
      tocador.descartar()
    }
  }, [tentativa])

  const tentar = (acao: () => Promise<void>) => {
    try {
      acao().catch((e: unknown) => registro.anotar(`O navegador recusou tocar: ${String(e)}`))
    } catch (e) {
      registro.anotar(String(e))
    }
  }
  const comecar = (inicio: 'curto' | 'longo') => {
    registro.anotar(`--- PASSO ${passo + 1}: ${PASSOS[passo]} | início ${inicio} | iOS ${ios || 'não informado'} | fone ${fone || 'não informado'}`)
    tentar(() => jogo.current!.partida.comecar(inicio))
  }
  const copiar = async () => {
    const texto = linhas.join('\n')
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado('Registro copiado.')
    } catch {
      setCopiado(copiarAntigo(texto) ? 'Registro copiado.' : 'Não deu para copiar. Selecione o texto do registro com o dedo.')
    }
  }
  const limpar = () => {
    if (!confirm('Apagar todo o registro e a viagem salva?')) return
    registro.limpar()
    apagarSalvo()
    setPodeContinuar(false)
  }

  const tocando = viagem?.fase === 'tocando'

  return (
    <main className="teste">
      <header>
        <h1>Teste de linha</h1>
        <p>Não teste dirigindo. Deixe o volume num nível em que dê para ouvir o que está em volta.</p>
      </header>

      {erro ? (
        <section role="alert">
          <p>{erro}</p>
          <button className="principal" onClick={() => { setProgresso(0); setTentativa((t) => t + 1) }}>Tentar de novo</button>
        </section>
      ) : !marcas ? (
        <section>
          <label htmlFor="baixando">Baixando o áudio: {Math.round(progresso * 100)}%</label>
          <progress id="baixando" value={progresso} max={1} />
        </section>
      ) : (
        <>
          <section>
            <h2>1. Prepare</h2>
            <label htmlFor="ios">Versão do iOS</label>
            <input id="ios" value={ios} onChange={(e) => setIos(e.target.value)} placeholder="Ajustes, Geral, Sobre" autoComplete="off" />
            <label htmlFor="fone">Modelo do fone</label>
            <input id="fone" value={fone} onChange={(e) => setFone(e.target.value)} placeholder="AirPods Pro, por exemplo" autoComplete="off" />
            <label htmlFor="passo">O que você vai testar</label>
            <select id="passo" value={passo} onChange={(e) => setPasso(Number(e.target.value))}>
              {PASSOS.map((p, i) => <option key={p} value={i}>{i + 1}. {p}</option>)}
            </select>
            <p>Bloqueie a tela assim que o áudio começar e só desbloqueie quando ele mandar.</p>
          </section>

          <section>
            <h2>2. Toque</h2>
            <p className="estado" role="status">
              {FASES[viagem?.fase ?? 'parada']}
              {viagem?.desvio ? `, no caminho do ${viagem.respostas[marcas.perguntas[0]!.id] === 'sim' ? 'sim' : 'não'}` : ''}
            </p>
            <div className="botoes">
              <button className="principal" onClick={() => comecar('curto')}>Início curto<small>pergunta em 30&nbsp;s</small></button>
              <button className="principal" onClick={() => comecar('longo')}>Início longo<small>pergunta em 5&nbsp;min</small></button>
              <button disabled={!tocando} onClick={() => { registro.anotar('Botão Não da tela'); jogo.current!.partida.responder('nao') }}>Não</button>
              <button disabled={!tocando} onClick={() => { registro.anotar('Botão Sim da tela'); jogo.current!.partida.responder('sim') }}>Sim</button>
              <button disabled={!tocando} onClick={() => jogo.current!.tocador.pausar()}>Pausar</button>
              <button disabled={!podeContinuar} onClick={() => { registro.anotar('Botão Continuar'); tentar(() => jogo.current!.partida.continuar()) }}>Continuar</button>
            </div>
          </section>

          <section>
            <h2>3. Você ouviu?</h2>
            <p>O app não sabe se o som saiu de verdade. Responda depois de cada passo.</p>
            <div className="botoes tres">
              {['Ouvi tudo', 'Cortou', 'Não ouvi'].map((r) => (
                <button key={r} onClick={() => registro.anotar(`OUVIDO no passo ${passo + 1}: ${r}`)}>{r}</button>
              ))}
            </div>
          </section>
        </>
      )}

      <section>
        <h2>4. Registro</h2>
        <div className="botoes">
          <button className="principal" disabled={!linhas.length} onClick={() => void copiar()}>Copiar registro</button>
          <button disabled={!linhas.length} onClick={limpar}>Limpar</button>
        </div>
        <p role="status">{copiado}</p>
        <ol className="registro" tabIndex={0} aria-label="Linhas do registro, da mais nova para a mais antiga">
          {[...linhas].reverse().map((l, i) => <li key={linhas.length - i}>{l}</li>)}
        </ol>
      </section>
    </main>
  )
}
