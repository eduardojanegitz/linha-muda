import { gsap } from 'gsap'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Cartaz } from '../cartaz/Cartaz.tsx'
import { REPOUSO, estado } from '../cartaz/estado.ts'
import { Episodio } from '../jogo/Episodio.ts'
import { Aviso } from './Aviso.tsx'
import { Chegada } from './Chegada.tsx'
import { Cordinha } from './Cordinha.tsx'
import { EmViagem } from './EmViagem.tsx'
import { Ensaio } from './Ensaio.tsx'
import { Inicio } from './Inicio.tsx'
import { Tempo } from './Tempo.tsx'
import { foiAvisado, marcarAvisado, seguinte, type Passo, type Tela } from './fluxo.ts'
import './telas.css'

const pagina = document.documentElement
/** `?calmo` mostra a versão com movimento reduzido em qualquer aparelho. */
const pedeCalma = () => matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('calmo')

/** Onde a câmera para em cada tela, dentro do ônibus. */
const CAMERA: Record<Exclude<Tela, 'ponto' | 'viagem'>, { x: number; y: number; z: number }> = {
  tempo: { x: 830, y: 0, z: 0.76 },
  ensaio: { x: 924, y: 0, z: 0.66 },
  aviso: { x: 1290, y: 0, z: 0.76 },
  cordinha: { x: 1000, y: 160, z: 1.4 },
  chegada: { x: 860, y: 0, z: 0.72 },
}
/** Tempo para as 8 fileiras apagarem depois do sinal. */
const APAGAR = 2.6

export function Jogo() {
  const [ep] = useState(() => new Episodio('01'))
  const s = useSyncExternalStore(ep.assinar, ep.ler)
  const [calmo] = useState(pedeCalma)
  const [tela, setTela] = useState<Tela>('ponto')
  /** Durante um movimento de câmera os controles saem de cena. */
  const [andando, setAndando] = useState(false)
  const [comCena, setComCena] = useState(true)
  const [recusado, setRecusado] = useState(false)
  const cena = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { estado, gsap, ep })
    // Quem deixou uma viagem no meio já encontra o áudio a caminho.
    ep.preparar().then(() => { if (ep.ler().temSalvo) void ep.baixar() }).catch(() => { /* `baixar` tenta de novo e mostra o erro */ })
    return () => { cena.current?.kill() }
  }, [ep])

  const mover = useCallback((destino: Tela) => {
    cena.current?.kill()
    const t = cena.current = gsap.timeline()
    const chegar = () => { setTela(destino); setAndando(false) }
    pagina.classList.toggle('dentro', destino !== 'ponto')

    if (destino === 'viagem') {
      setTela('viagem'); setAndando(false)
      if (calmo || estado.entrada < 1) t.call(() => setComCena(false), [], 0.4)
      else t.to(estado, { escuro: 8, duration: APAGAR, ease: 'none' }, 0.25).call(() => setComCena(false), [], APAGAR + 0.8)
      return
    }
    setComCena(true)
    setAndando(true)
    const camera = destino === 'ponto' ? { x: 800, y: 0, z: 1 } : CAMERA[destino]
    const entrada = destino === 'ponto' ? 0 : 1

    if (calmo) {
      // Sem câmera: a cena some, troca de lugar e volta.
      const cartaz = () => document.querySelector('.cartaz')
      cartaz()?.classList.add('apagada')
      t.call(() => {
        Object.assign(estado, REPOUSO, { entrada, escuro: 0 }); Object.assign(estado.camera, camera)
        requestAnimationFrame(() => cartaz()?.classList.remove('apagada'))
      }, [], 0.26).call(chegar, [], 0.5)
      return
    }
    if (estado.entrada !== entrada) {
      Object.assign(estado, REPOUSO)
      if (entrada) Object.assign(estado.camera, camera)
      else t.to(estado.camera, { ...camera, duration: 0.5, ease: 'power2.inOut' }, 0).to(estado, { escuro: 0, duration: 0.5 }, 0)
      t.to(estado, { entrada, duration: entrada ? 2.1 : 1.7, ease: 'power2.inOut' }, entrada ? 0.12 : 0.3).call(chegar)
      return
    }
    t.to(estado, { escuro: 0, duration: destino === 'chegada' ? 2.4 : 0.6, ease: 'none' }, 0)
      .to(estado.camera, { ...camera, duration: 1.15, ease: 'power3.inOut' }, 0).call(chegar, [], destino === 'chegada' ? 2 : 1)
  }, [calmo])

  const passo = useCallback((p: Passo) => {
    const destino = seguinte(tela, p, foiAvisado())
    if (destino === tela) return
    if (tela === 'ensaio') ep.pararEnsaio()
    if (tela === 'aviso' && p === 'avancar') marcarAvisado()
    if (destino === 'tempo') void ep.baixar()
    mover(destino)
  }, [ep, mover, tela])

  /** O som começa dentro do próprio gesto. Se for recusado, a pessoa volta para onde estava. */
  const tocar = (comecar: () => Promise<void>, p: Passo) => {
    setRecusado(false)
    comecar().catch(() => { ep.sair(); setRecusado(true); setTela(p === 'continuar' ? 'ponto' : 'cordinha'); mover(p === 'continuar' ? 'ponto' : 'cordinha') })
    passo(p)
  }

  useEffect(() => { if (s.fase === 'fim' && tela === 'viagem') passo('chegou') }, [s.fase, tela, passo])

  const voltar = () => passo('voltar')
  return (
    <main>
      {comCena && <Cartaz parado={calmo} aceno={s.aceno} />}
      <div className={`camada em-${tela}${andando ? ' andando' : ''}`} inert={andando && tela !== 'ponto'}>
        {tela === 'ponto' && <Inicio calmo={calmo} saindo={andando} s={s} recusado={recusado}
          aoEntrar={() => passo('avancar')} aoContinuar={() => tocar(() => ep.continuar(), 'continuar')} aoBaixar={() => void ep.baixar()} />}
        {tela === 'tempo' && <Tempo calmo={calmo} aoEscolher={() => passo('avancar')} aoVoltar={voltar} />}
        {tela === 'ensaio' && <Ensaio s={s} ep={ep} aoSeguir={() => passo('avancar')} aoVoltar={voltar} />}
        {tela === 'aviso' && <Aviso aoSeguir={() => passo('avancar')} aoVoltar={voltar} />}
        {tela === 'cordinha' && <Cordinha calmo={calmo} s={s} recusado={recusado} aoVoltar={voltar}
          aoBaixar={() => void ep.baixar()} aoTocar={() => tocar(() => ep.comecar(), 'avancar')} />}
        {tela === 'viagem' && <EmViagem s={s} calmo={calmo} ep={ep} aoSair={() => { ep.sair(); Object.assign(estado, REPOUSO, { entrada: 0, escuro: 0 }); setComCena(true); setTela('ponto'); pagina.classList.remove('dentro') }} />}
        {tela === 'chegada' && <Chegada titulo={ep.nomeDoFinal()} aoRepetir={() => { ep.sair(); passo('avancar') }} aoSair={() => { ep.sair(); passo('voltar') }} />}
      </div>
    </main>
  )
}
