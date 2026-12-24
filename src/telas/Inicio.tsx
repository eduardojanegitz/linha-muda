import { gsap } from 'gsap'
import { useEffect, useRef } from 'react'
import { REPOUSO, estado } from '../cartaz/estado.ts'
import type { Situacao } from '../jogo/Episodio.ts'
import { ABERTURA_EM, PLACA_DURA, PLACA_EM, criarAbertura, espera } from '../movimento/abertura.ts'
import './inicio.css'

const desdeAbrir = () => performance.now() / 1000
const pagina = document.documentElement

/** O cartaz só começa a se montar com as peças prontas. Se uma demorar, começa sem ela. */
const pecasProntas = () => Promise.race([
  Promise.all([...document.querySelectorAll<HTMLImageElement>('.lua img, .poste, .lata, .morro')].map((i) => i.decode().catch(() => {}))),
  new Promise((r) => setTimeout(r, 2500)),
])

/** A abertura acontece uma vez por visita. Quem volta ao ponto já o encontra montado. */
const jaAbriu = () => pagina.classList.contains('pronto')

interface Props { calmo: boolean; saindo: boolean; s: Situacao; recusado: boolean; aoEntrar: () => void; aoContinuar: () => void; aoBaixar: () => void }

export function Inicio({ calmo, saindo, s, recusado, aoEntrar, aoContinuar, aoBaixar }: Props) {
  const placa = useRef<HTMLButtonElement>(null)
  const abertura = useRef<gsap.core.Timeline | null>(null)

  // O botão chega por último, como um papel colocado sobre o cartaz.
  useEffect(() => {
    const b = placa.current!
    if (jaAbriu()) { b.focus({ preventScroll: true }); return }
    if (calmo) { pagina.classList.add('pronto'); return }
    const t = gsap.fromTo(b, { yPercent: 60, rotation: -3, autoAlpha: 0.001 },
      { yPercent: 0, rotation: 0, autoAlpha: 1, duration: PLACA_DURA, ease: 'back.out(1.7)', delay: espera(PLACA_EM, desdeAbrir()) })
    // Fica no DOM desde o início, para o VoiceOver e o teclado.
    gsap.set(b, { visibility: 'visible' })
    // Quem já acertou o botão não pode vê-lo fugir do dedo: nesse caso ele termina de subir sozinho.
    const pular = (e: PointerEvent) => { if (!b.contains(e.target as Node)) t.delay(0).progress(1); abertura.current?.progress(1); pagina.classList.add('pronto') }
    const focar = () => { if (b.matches(':focus-visible')) t.progress(1) }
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
    if (calmo || jaAbriu()) { Object.assign(estado, REPOUSO); return }
    let vivo = true
    void pecasProntas().then(() => {
      if (!vivo) return
      if (jaAbriu() || estado.entrada > 0) { Object.assign(estado, REPOUSO); return }
      abertura.current = criarAbertura(estado).delay(espera(ABERTURA_EM, desdeAbrir()))
    })
    return () => { vivo = false; abertura.current?.kill() }
  }, [calmo])

  const sair = (acao: () => void) => { pagina.classList.add('pronto'); abertura.current?.progress(1); acao() }
  const apertar = (fundo: boolean) => {
    if (!placa.current) return
    gsap.to(placa.current, {
      y: fundo ? 8 : 0, '--afunda': fundo ? '8px' : '0px', overwrite: 'auto',
      duration: calmo ? 0.01 : fundo ? 0.08 : 0.5, ease: fundo ? 'power2.out' : 'elastic.out(1.1, 0.45)',
    })
  }

  return (
    <div className={saindo ? 'pe saindo' : 'pe'}>
      <button ref={placa} className="placa" onClick={() => sair(aoEntrar)} disabled={saindo}
        onPointerDown={() => apertar(true)} onPointerUp={() => apertar(false)} onPointerLeave={() => apertar(false)} onPointerCancel={() => apertar(false)}>
        <span>Entrar</span>
      </button>
      {s.temSalvo && (
        <button className="retomar" disabled={saindo || s.download === 'baixando' || s.download === 'nada'}
          onClick={() => (s.download === 'pronto' ? sair(aoContinuar) : aoBaixar())}>
          {s.download === 'pronto' ? 'Continuar a viagem' : s.download === 'erro' ? 'Sem conexão. Tentar de novo' : `Trazendo sua viagem: ${s.progresso}%`}
        </button>
      )}
      {recusado && <p role="alert">O som não começou. Toque de novo.</p>}
    </div>
  )
}
