import { gsap } from 'gsap'
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { estado } from '../cena/estado.ts'
import { ONIBUS_EM, PLACA_DURA, PLACA_EM, criarAbertura, espera } from '../movimento/abertura.ts'
import './inicio.css'

const Cena = lazy(() => import('../cena/Cena.tsx'))
type Fase = 'ponto' | 'entrando' | 'dentro'

const desdeAbrir = () => performance.now() / 1000
const pagina = document.documentElement
/** `?calmo` e `?sem-3d` permitem conferir as versões alternativas em qualquer aparelho. */
const parametros = new URLSearchParams(location.search)

function temWebGL(): boolean {
  if (parametros.has('sem-3d')) return false
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

/** Se o 3D falhar ao baixar ou ao rodar, o jogo segue com as imagens. */
class SeFalhar extends Component<{ usar: ReactNode; aoFalhar: () => void; children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false }
  static getDerivedStateFromError = () => ({ falhou: true })
  componentDidCatch() { this.props.aoFalhar() }
  render() { return this.state.falhou ? this.props.usar : this.props.children }
}

function Imagens({ dentro }: { dentro: boolean }) {
  const nome = dentro ? 'corredor' : 'ponto'
  return (
    <picture>
      <source media="(min-aspect-ratio: 1/1)" srcSet={`/cenas/${nome}-horizontal.webp`} />
      <img className="reserva" src={`/cenas/${nome}-vertical.webp`} alt="" />
    </picture>
  )
}

export function Inicio() {
  const [fase, setFase] = useState<Fase>('ponto')
  const [com3d, setCom3d] = useState(temWebGL)
  const [calmo] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches || parametros.has('calmo'))
  const placa = useRef<HTMLButtonElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const abertura = useRef<gsap.core.Timeline | null>(null)
  const entrada = useRef<gsap.core.Timeline | null>(null)
  const pronta = useRef(false)

  // A placa se estica como letreiro de ônibus até preencher a largura.
  useEffect(() => {
    const b = placa.current!
    if (calmo) { pagina.classList.add('pronto'); return }
    const t = gsap.fromTo(b, { '--wdth': 50, scaleX: 0.3, autoAlpha: 0.001 },
      { '--wdth': 150, scaleX: 1, autoAlpha: 1, duration: PLACA_DURA, ease: 'elastic.out(1, 0.62)', delay: espera(PLACA_EM, desdeAbrir()) })
    // Fica no DOM desde o início, para o VoiceOver e o teclado.
    gsap.set(b, { visibility: 'visible' })
    const pular = () => { t.delay(0).progress(1); abertura.current?.progress(1); pagina.classList.add('pronto') }
    const focar = () => t.progress(1)
    window.addEventListener('pointerdown', pular, { once: true })
    b.addEventListener('focus', focar)
    return () => { t.kill(); window.removeEventListener('pointerdown', pular); b.removeEventListener('focus', focar) }
  }, [calmo])

  useEffect(() => {
    estado.ultimoGesto = performance.now()
    const olhar = (e: PointerEvent) => {
      estado.ultimoGesto = performance.now()
      estado.olhar.x = Math.max(-1, Math.min(1, (e.clientX / innerWidth - (innerWidth > innerHeight ? 0.75 : 0.62)) * 2))
      estado.olhar.y = Math.max(-1, Math.min(1, (0.68 - e.clientY / innerHeight) * 2))
    }
    window.addEventListener('pointermove', olhar, { passive: true })
    window.addEventListener('pointerdown', olhar, { passive: true })
    return () => { window.removeEventListener('pointermove', olhar); window.removeEventListener('pointerdown', olhar) }
  }, [])

  const aoFicarPronta = useCallback(() => {
    pronta.current = true
    if (import.meta.env.DEV) Object.assign(window, { estado, gsap })
    if (calmo || pagina.classList.contains('pronto') || estado.entrada > 0) {
      Object.assign(estado, { chegada: 1, porta: 1 })
      return
    }
    abertura.current = criarAbertura(estado).delay(espera(ONIBUS_EM, desdeAbrir()))
  }, [calmo])

  useEffect(() => () => { abertura.current?.kill(); entrada.current?.kill() }, [])

  const chegou = () => { setFase('dentro'); requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true })) }

  /** Sem câmera: a cena some, troca de lugar e volta. */
  const fundir = (trocar: () => void, depois: () => void) => {
    const cena = document.querySelector('.cena, .reserva')
    cena?.classList.add('apagada')
    entrada.current = gsap.timeline().call(() => {
      trocar()
      requestAnimationFrame(() => document.querySelector('.cena, .reserva')?.classList.remove('apagada'))
    }, [], 0.26).call(depois, [], 0.55)
  }

  const entrar = () => {
    if (fase !== 'ponto') return
    setFase('entrando')
    pagina.classList.add('pronto', 'dentro')
    abertura.current?.progress(1)
    if (calmo || !com3d) {
      fundir(() => { Object.assign(estado, { chegada: 1, porta: 1, entrada: 1, noite: 1 }); if (!com3d) setFase('dentro') }, chegou)
      return
    }
    // Quem entra antes do 3D chegar já o encontra por dentro.
    if (!pronta.current) { Object.assign(estado, { chegada: 1, porta: 1, entrada: 1, noite: 1 }); chegou(); return }
    entrada.current = gsap.timeline({ onComplete: chegou })
      .to(estado, { entrada: 1, duration: 2.7, ease: 'power2.inOut' }, 0.12)
      .to(estado, { noite: 1, duration: 2.1, ease: 'sine.inOut' }, 0.3)
  }

  const voltar = () => {
    if (fase !== 'dentro') return
    pagina.classList.remove('dentro')
    const fim = () => { setFase('ponto'); requestAnimationFrame(() => placa.current?.focus({ preventScroll: true })) }
    if (calmo || !com3d) { fundir(() => { Object.assign(estado, { entrada: 0, noite: 0 }); setFase('ponto') }, fim); return }
    setFase('entrando')
    entrada.current = gsap.timeline({ onComplete: fim })
      .to(estado, { entrada: 0, duration: 2.1, ease: 'power2.inOut' }, 0)
      .to(estado, { noite: 0, duration: 1.8, ease: 'sine.inOut' }, 0)
  }

  const apertar = (fundo: boolean) => {
    if (!placa.current) return
    gsap.to(placa.current, {
      y: fundo ? 8 : 0, '--afunda': fundo ? '8px' : '0px', '--wdth': fundo ? 128 : 150, overwrite: 'auto',
      duration: calmo ? 0.01 : fundo ? 0.08 : 0.5, ease: fundo ? 'power2.out' : 'elastic.out(1.1, 0.45)',
    })
  }

  const imagens = <Imagens dentro={fase === 'dentro'} />
  return (
    <main>
      {com3d ? (
        <SeFalhar usar={imagens} aoFalhar={() => setCom3d(false)}>
          <Suspense fallback={null}><Cena parado={calmo} aoFicarPronta={aoFicarPronta} /></Suspense>
        </SeFalhar>
      ) : imagens}
      <div className="camada">
        <div className="pe">
          <button ref={placa} className="placa" onClick={entrar} disabled={fase !== 'ponto'}
            onPointerDown={() => apertar(true)} onPointerUp={() => apertar(false)} onPointerLeave={() => apertar(false)} onPointerCancel={() => apertar(false)}>
            <span>Entrar</span>
          </button>
          {fase === 'dentro' && (
            <div className="recado">
              <h2 ref={titulo} tabIndex={-1}>Pode sentar.</h2>
              <p>A viagem ainda está em obras.</p>
              <button className="volta" onClick={voltar}>Voltar para o ponto</button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
