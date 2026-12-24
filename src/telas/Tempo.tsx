import { gsap } from 'gsap'
import { useEffect, useRef, useState, type PointerEvent as Toque } from 'react'
import { altura, tracar, type Fio } from '../cartaz/fio.ts'
import { Mola } from '../movimento/mola.ts'
import { PARADAS, paradaPerto } from './fluxo.ts'
import { Titulo, Voltar } from './Titulo.tsx'

/** O desenho do ônibus tem 660 × 300, e as rodas ficam em 160 e 510. */
const ONIBUS = 92, ESC = ONIBUS / 660

/** O tempo se escolhe arrastando o ônibus pelo fio até uma parada. */
export function Tempo({ calmo, aoEscolher, aoVoltar }: { calmo: boolean; aoEscolher: () => void; aoVoltar: () => void }) {
  const [min, setMin] = useState<number>(10)
  const linha = useRef<HTMLDivElement>(null)
  const mola = useRef(new Mola(PARADAS[0].em, 130, 13))
  const arrasto = useRef<number | null>(null)
  const parada = PARADAS.find((p) => p.min === min)!

  useEffect(() => {
    const r = linha.current!
    const fio = r.querySelector<SVGPathElement>('path')!, onibus = r.querySelector<HTMLElement>('.miudo')!
    const placas = [...r.querySelectorAll<HTMLElement>('.parada')]
    const rodas = [...r.querySelectorAll<HTMLElement>('.miudo-roda')]
    const quadro = (_: number, ms: number) => {
      const l = r.clientWidth, m = mola.current
      if (calmo && arrasto.current === null) m.assentar()
      const x = m.passo(ms / 1000) * l
      const f: Fio = { postes: [-l * 0.12, l * 1.12], topo: r.clientHeight * 0.39, cede: r.clientHeight * 0.61 - 53 }
      const [a, b] = [160, 510].map((w) => { const wx = x + (w - 335) * ESC; return [wx, altura(f, wx, x)] as const }) as [readonly [number, number], readonly [number, number]]
      fio.setAttribute('d', tracar(f, [a, b]))
      const giro = Math.atan2(b[1] - a[1], b[0] - a[0])
      onibus.style.transform = `translate(${x - 335 * ESC}px,${(a[1] + b[1]) / 2 - 277 * ESC}px) rotate(${giro}rad)`
      for (const w of rodas) w.style.transform = `rotate(${x / (38 * ESC)}rad)`
      placas.forEach((p, i) => { p.style.transform = `translate(-50%,${altura(f, PARADAS[i]!.em * l, x)}px)` })
    }
    quadro(0, 16)
    gsap.ticker.add(quadro)
    return () => gsap.ticker.remove(quadro)
  }, [calmo])

  const escolher = (m: number) => { setMin(m); mola.current.alvo = PARADAS.find((p) => p.min === m)!.em }
  const onde = (e: Toque) => { const c = linha.current!.getBoundingClientRect(); return (e.clientX - c.left) / c.width }
  const pegar = (e: Toque) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    arrasto.current = onde(e) - mola.current.valor
  }
  const levar = (e: Toque) => {
    if (arrasto.current === null) return
    mola.current.alvo = Math.max(0.12, Math.min(0.88, onde(e) - arrasto.current))
    setMin(paradaPerto(mola.current.alvo).min)
  }
  const soltar = () => {
    if (arrasto.current === null) return
    arrasto.current = null
    escolher(paradaPerto(mola.current.alvo).min)
  }

  return (
    <>
      <Voltar ao={aoVoltar} />
      <section className="painel">
        <Titulo>Quanto tempo você tem?</Titulo>
        <div ref={linha} className="linha" role="radiogroup" aria-label="Tempo de viagem">
          <svg aria-hidden="true"><path /></svg>
          <i className="mastro" /><i className="mastro" />
          {PARADAS.map((p) => (
            <label key={p.min} className="parada" style={{ left: `${p.em * 100}%` }}>
              <input type="radio" name="tempo" checked={min === p.min} onChange={() => escolher(p.min)}
                aria-label={p.pronta ? `${p.min} minutos` : `${p.min} minutos, em obras`} />
              <span className="tabuleta">
                {!p.pronta && <svg className="cone" viewBox="0 0 40 40" aria-hidden="true"><path d="M17 3L23 2L32 32L8 33Z" fill="#d98b2b" /><path d="M14.5 13L26 12L28 19L12.4 20Z" fill="#f6e6c4" /><path d="M3 32L37 31L38 37L2 38Z" fill="#a5651b" /></svg>}
                {p.min} min
              </span>
            </label>
          ))}
          <div className="miudo" aria-hidden="true" onPointerDown={pegar} onPointerMove={levar} onPointerUp={soltar} onPointerCancel={soltar}>
            {[160, 510].map((x) => <img key={x} className="miudo-roda" src="/arte/roda.webp" alt="" style={{ left: `${(x - 42) / 6.6}%` }} />)}
            <img src="/arte/onibus.webp" alt="" /><img src="/arte/onibus-luz.webp" alt="" />
          </div>
        </div>
        <button className="papel" onClick={aoEscolher} disabled={!parada.pronta}>{parada.pronta ? `Tenho ${min} minutos` : 'Parada em obras'}</button>
      </section>
    </>
  )
}
