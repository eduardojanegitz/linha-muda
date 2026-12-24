import { gsap } from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { Cartaz } from '../cartaz/Cartaz.tsx'
import { REPOUSO, estado } from '../cartaz/estado.ts'
import { ABERTURA_EM, PLACA_DURA, PLACA_EM, criarAbertura, espera } from '../movimento/abertura.ts'
import './inicio.css'

type Fase = 'ponto' | 'entrando' | 'dentro'

const desdeAbrir = () => performance.now() / 1000
const pagina = document.documentElement
/** `?calmo` mostra a versão com movimento reduzido em qualquer aparelho. */
const parametros = new URLSearchParams(location.search)

/** O cartaz só começa a se montar com as peças prontas. Se uma demorar, começa sem ela. */
const pecasProntas = () => Promise.race([
  Promise.all([...document.querySelectorAll<HTMLImageElement>('.lua img, .poste, .lata, .morro')].map((i) => i.decode().catch(() => {}))),
  new Promise((r) => setTimeout(r, 2500)),
])

export function Inicio() {
  const [fase, setFase] = useState<Fase>('ponto')
  const [calmo] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches || parametros.has('calmo'))
  const placa = useRef<HTMLButtonElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const abertura = useRef<gsap.core.Timeline | null>(null)
  const entrada = useRef<gsap.core.Timeline | null>(null)

  // O botão chega por último, como um papel colocado sobre o cartaz.
  useEffect(() => {
    const b = placa.current!
    if (calmo) { pagina.classList.add('pronto'); return }
    const t = gsap.fromTo(b, { yPercent: 60, rotation: -3, autoAlpha: 0.001 },
      { yPercent: 0, rotation: 0, autoAlpha: 1, duration: PLACA_DURA, ease: 'back.out(1.7)', delay: espera(PLACA_EM, desdeAbrir()) })
    // Fica no DOM desde o início, para o VoiceOver e o teclado.
    gsap.set(b, { visibility: 'visible' })
    const pular = () => { t.delay(0).progress(1); abertura.current?.progress(1); pagina.classList.add('pronto') }
    const focar = () => t.progress(1)
    window.addEventListener('pointerdown', pular, { once: true })
    b.addEventListener('focus', focar)
    return () => { t.kill(); window.removeEventListener('pointerdown', pular); b.removeEventListener('focus', focar) }
  }, [calmo])

  useEffect(() => {
    const olhar = (e: PointerEvent) => {
      estado.olhar.x = (e.clientX / innerWidth - 0.5) * 2
      estado.olhar.y = (e.clientY / innerHeight - 0.5) * 2
    }
    window.addEventListener('pointermove', olhar, { passive: true })
    window.addEventListener('pointerdown', olhar, { passive: true })
    return () => { window.removeEventListener('pointermove', olhar); window.removeEventListener('pointerdown', olhar) }
  }, [])

  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { estado, gsap })
    if (calmo) { Object.assign(estado, REPOUSO); return }
    let vivo = true
    void pecasProntas().then(() => {
      if (!vivo) return
      if (pagina.classList.contains('pronto') || estado.entrada > 0) { Object.assign(estado, REPOUSO); return }
      abertura.current = criarAbertura(estado).delay(espera(ABERTURA_EM, desdeAbrir()))
    })
    return () => { vivo = false }
  }, [calmo])

  useEffect(() => () => { abertura.current?.kill(); entrada.current?.kill() }, [])

  const chegou = () => { setFase('dentro'); requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true })) }

  /** Sem câmera: o cartaz some, troca de lugar e volta. */
  const fundir = (trocar: () => void, depois: () => void) => {
    const cartaz = document.querySelector('.cartaz')
    cartaz?.classList.add('apagada')
    entrada.current = gsap.timeline().call(() => {
      trocar()
      requestAnimationFrame(() => document.querySelector('.cartaz')?.classList.remove('apagada'))
    }, [], 0.26).call(depois, [], 0.55)
  }

  const entrar = () => {
    if (fase !== 'ponto') return
    setFase('entrando')
    pagina.classList.add('pronto', 'dentro')
    abertura.current?.progress(1)
    Object.assign(estado, REPOUSO)
    if (calmo) { fundir(() => { estado.entrada = 1 }, chegou); return }
    entrada.current = gsap.timeline({ onComplete: chegou })
      .to(estado, { entrada: 1, duration: 2.1, ease: 'power2.inOut' }, 0.12)
  }

  const voltar = () => {
    if (fase !== 'dentro') return
    pagina.classList.remove('dentro')
    const fim = () => { setFase('ponto'); requestAnimationFrame(() => placa.current?.focus({ preventScroll: true })) }
    if (calmo) { fundir(() => { estado.entrada = 0; setFase('ponto') }, fim); return }
    setFase('entrando')
    entrada.current = gsap.timeline({ onComplete: fim })
      .to(estado, { entrada: 0, duration: 1.7, ease: 'power2.inOut' }, 0)
  }

  const apertar = (fundo: boolean) => {
    if (!placa.current) return
    gsap.to(placa.current, {
      y: fundo ? 8 : 0, '--afunda': fundo ? '8px' : '0px', overwrite: 'auto',
      duration: calmo ? 0.01 : fundo ? 0.08 : 0.5, ease: fundo ? 'power2.out' : 'elastic.out(1.1, 0.45)',
    })
  }

  return (
    <main>
      <Cartaz parado={calmo} />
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
