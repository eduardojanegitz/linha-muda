import { gsap } from 'gsap'
import { useEffect, useRef, type PointerEvent as Toque } from 'react'
import type { Situacao } from '../jogo/Episodio.ts'
import { Mola } from '../movimento/mola.ts'
import { TOCA_COM, esticar } from './fluxo.ts'
import { Titulo, Voltar } from './Titulo.tsx'

interface Props { calmo: boolean; s: Situacao; recusado: boolean; aoTocar: () => void; aoVoltar: () => void; aoBaixar: () => void }

/** O gesto principal: puxar a corda e soltar. O som começa ao soltar, que é quando o iPhone aceita. */
export function Cordinha({ calmo, s, recusado, aoTocar, aoVoltar, aoBaixar }: Props) {
  const raiz = useRef<HTMLDivElement>(null)
  const mola = useRef(new Mola(0, 420, 9))
  const dedo = useRef<{ y: number; x: number } | null>(null)
  const pronto = s.download === 'pronto'

  useEffect(() => {
    const r = raiz.current!
    const corda = r.querySelector<SVGPathElement>('.corda')!, sombra = r.querySelector<SVGPathElement>('.corda-sombra')!, pega = r.querySelector<HTMLElement>('.pega')!
    let t = 0
    const quadro = (_: number, ms: number) => {
      const dt = ms / 1000
      t += dt
      const m = mola.current
      if (calmo && !dedo.current) m.assentar()
      // De tempos em tempos a corda se mexe sozinha: é um convite.
      if (!calmo && !dedo.current && t > 3.2) { t = 0; m.empurrar(260) }
      const y = m.passo(dt), l = r.clientWidth, a = r.clientHeight * 0.2, x = l / 2
      const d = `M-10 ${a - 14}Q${x * 0.5} ${a + y * 0.42 + 8} ${x} ${a + 16 + y}Q${x * 1.5} ${a + y * 0.42 + 8} ${l + 10} ${a - 14}`
      corda.setAttribute('d', d); sombra.setAttribute('d', d)
      pega.style.transform = `translate(${x}px,${a + 16 + y}px) translateX(-50%)`
    }
    quadro(0, 16)
    gsap.ticker.add(quadro)
    return () => gsap.ticker.remove(quadro)
  }, [calmo])

  const pegar = (e: Toque) => { e.currentTarget.setPointerCapture(e.pointerId); dedo.current = { y: e.clientY, x: e.clientX }; mola.current.alvo = 8 }
  const levar = (e: Toque) => { if (dedo.current) mola.current.alvo = esticar(e.clientY - dedo.current.y) }
  const soltar = (vale: boolean) => {
    if (!dedo.current) return
    dedo.current = null
    const puxou = mola.current.alvo
    mola.current.alvo = 0
    if (vale && pronto && puxou >= TOCA_COM) aoTocar()
  }

  return (
    <>
      <Voltar ao={aoVoltar} />
      <div ref={raiz} className="varal" aria-hidden="true">
        <svg><path className="corda-sombra" /><path className="corda" /></svg>
        <div className="pega" onPointerDown={pegar} onPointerMove={levar} onPointerUp={() => soltar(true)} onPointerCancel={() => soltar(false)}>
          <svg viewBox="0 0 90 120"><path d="M42 0L49 1L50 30L41 31Z" fill="#b3281a" /><path d="M20 28L70 26L78 92Q77 112 45 113Q13 112 12 94Z" fill="#e23a22" /><path d="M29 49L61 48M29 63L62 62M28 77L63 76" stroke="#8f1f13" strokeWidth="5" strokeLinecap="round" /><path d="M24 34L66 32" stroke="#f98a6d" strokeWidth="4" strokeLinecap="round" /></svg>
        </div>
      </div>
      <section className="painel">
        <Titulo>Puxe a cordinha</Titulo>
        {recusado ? <p role="alert">O som não começou. Puxe de novo ou use o botão.</p>
          : pronto ? <>
            <p>Puxe e solte. Depois é só bloquear a tela e guardar o celular.</p>
            <p>Quem vai ligar não nasceu neste país. Você vai notar pelo sotaque.</p>
          </>
          : s.download === 'erro' ? <p role="alert">O episódio não chegou inteiro. Confira a conexão.</p>
          : <><p id="baixando">Trazendo o episódio: {s.progresso}%</p><progress aria-labelledby="baixando" value={s.progresso} max={100} /></>}
        {s.download === 'erro'
          ? <button className="papel" onClick={aoBaixar}>Baixar de novo</button>
          : <button className="papel" disabled={!pronto} onClick={aoTocar}>Tocar o sinal</button>}
      </section>
    </>
  )
}
