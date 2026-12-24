import { gsap } from 'gsap'
import { useEffect, useRef, type CSSProperties } from 'react'
import type { Resposta } from '../jogo/marcas.ts'
import { Mola } from '../movimento/mola.ts'
import { Dentro } from './Dentro.tsx'
import { estado } from './estado.ts'
import { altura, tracar } from './fio.ts'
import { enquadrar, type Quadro } from './quadro.ts'
import './cartaz.css'

/** Medidas do desenho do ônibus: quadro de 660 × 300. */
const RODAS = [160, 510] as const
const RODA_Y = 238, RODA_R = 38
/** Janelas que acendem, em ordem, no desenho: [esquerda, largura]. */
const LUZES = [[146, 78], [226, 78], [306, 78], [390, 72], [470, 122]] as const
/** A câmera entra por esta: acesa e sem ninguém. */
const ENTRADA = { x: 345, y: 113, l: 70, a: 70 }

const limitar = (n: number) => Math.max(0, Math.min(1, n))
const arte = (nome: string) => `/arte/${nome}.webp`

export function Cartaz({ parado, aceno = null }: { parado: boolean; aceno?: { quem: Resposta; vez: number } | null }) {
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const r = raiz.current!
    const um = <T extends Element = HTMLElement>(s: string) => r.querySelector<T & ElementCSSInlineStyle>(s)!
    const e = {
      fora: um('.fora'), dentro: um('.dentro-do-onibus'), lua: um('.lua'), estrelas: um('.estrelas'), nuvens: [...r.querySelectorAll<HTMLElement>('.nuvem')],
      longe: um('.longe'), cidade: um('.cidade'), perto: um('.perto'), postes: [...r.querySelectorAll<HTMLElement>('.poste')],
      fio: um<SVGPathElement>('.fio'), finos: [...r.querySelectorAll<SVGPathElement>('.fino')], onibus: um('.onibus'), rodas: [...r.querySelectorAll<HTMLElement>('.roda')],
      luzes: [...r.querySelectorAll<HTMLElement>('.luz')], facho: um('.facho'), salao: um('.salao'), sombras: [...r.querySelectorAll<HTMLElement>('.sombra')],
    }
    let q: Quadro
    const mola = { x: new Mola(0, 60, 14), y: new Mola(0, 60, 14), pulo: new Mola(0, 150, 7), corda: new Mola(0, 2600, 9) }
    let relogio = 0, antes = 0, freou = false

    const medir = () => {
      q = enquadrar(r.clientWidth, r.clientHeight)
      const css = r.style
      const px = (nome: string, v: number) => css.setProperty(nome, `${v.toFixed(2)}px`)
      px('--lua', q.lua.r * 2); px('--onibus', q.onibus.l); px('--poste', q.poste * 200); px('--morro', q.morro * 1600)
      css.setProperty('--m', q.morro.toFixed(4))
      e.postes.forEach((p, i) => { p.style.left = `${q.fio.postes[i]! - q.poste * 100}px`; p.style.top = `${q.fio.topo - q.poste * 108}px` })
      const y = q.fio.topo - q.poste * 82
      e.finos.forEach((f, k) => f.setAttribute('d', q.fio.postes.slice(1).map((x, i) => {
        const de = q.fio.postes[i]!, lado = (k ? 76 : -76) * q.poste
        return `M${de + lado} ${y}Q${(de + x) / 2 + lado} ${y + q.fio.cede * (0.34 + k * 0.12)} ${x + lado} ${y}`
      }).join('')))
      const s = Math.max(q.a / 844, (q.l + 120) / 1600)
      css.setProperty('--salao', s.toFixed(4))
      px('--salao-y', -(844 * s - q.a) * 0.5)
    }

    const quadro = (_: number, ms: number) => {
      const dt = Math.min(ms, 50) / 1000
      relogio += dt
      const t = estado.entrada
      const vivo = parado ? 0 : 1
      mola.x.alvo = estado.olhar.x * vivo; mola.y.alvo = estado.olhar.y * vivo
      const ox = mola.x.passo(dt), oy = mola.y.passo(dt)
      const pulo = mola.pulo.passo(dt), corda = mola.corda.passo(dt)
      const mover = (el: HTMLElement, x: number, y: number, resto = '') => { el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${resto}` }

      if (t < 1) {
        const nasce = (1 - estado.lua) * q.a * 0.42
        mover(e.lua, q.lua.x - q.lua.r - ox * 5, q.lua.y - q.lua.r - oy * 4 + nasce)
        mover(e.estrelas, -ox * 3, -oy * 2)
        e.nuvens.forEach((n, i) => {
          const passo = ((relogio * (5 + i * 3) + i * 420 + 180) % (q.l + 900)) - 700
          mover(n, passo - ox * (8 + i * 3), q.lua.y + q.lua.r * [-0.6, 0.02][i]! - oy * 6)
        })
        const centro = (q.l - q.morro * 1600) / 2 + (q.l > q.a ? q.l * 0.17 : 0) * (q.morro * 1600 > q.l * 1.34 ? 1 : 0)
        mover(e.longe, centro - ox * 9, q.longe - 150 * q.morro - oy * 5)
        mover(e.cidade, centro - ox * 15, q.cidade - 172 * q.morro - oy * 8)
        mover(e.perto, centro - ox * 26, q.perto - 236 * q.morro - oy * 13)

        // O ônibus rola pelo fio, e o fio cede debaixo dele.
        const esc = q.onibus.l / 660
        const vento = vivo * (Math.sin(relogio * 0.9) * 1.6 + Math.sin(relogio * 2.3) * 0.5)
        const x = q.onibus.x - (1 - estado.chegada) * (q.onibus.x + q.onibus.l)
        if (!freou && estado.chegada > 0.86) { freou = true; if (vivo) mola.pulo.empurrar(q.a * 0.17) }
        const balanco = (pulo + vento) * limitar(estado.chegada * 2)
        const [r1, r2] = RODAS.map((rx) => { const wx = x + (rx - 335) * esc; return [wx, altura(q.fio, wx, x) + balanco] as const }) as [readonly [number, number], readonly [number, number]]
        const giro = Math.atan2(r2[1] - r1[1], r2[0] - r1[0]) + vivo * Math.sin(relogio * 0.9 + 0.8) * 0.012
        e.fio.setAttribute('d', tracar(q.fio, [r1, r2], corda))
        e.fio.style.strokeDashoffset = `${1 - estado.fio}`
        const apoio = { x: 335, y: RODA_Y + RODA_R + 1 }
        const meio = { x: (r1[0] + r2[0]) / 2, y: (r1[1] + r2[1]) / 2 }
        e.onibus.style.transform = `translate3d(${(meio.x - apoio.x * esc).toFixed(2)}px,${(meio.y - apoio.y * esc).toFixed(2)}px,0) rotate(${giro.toFixed(4)}rad)`
        const volta = (x - q.onibus.x) / (RODA_R * esc)
        for (const w of e.rodas) w.style.transform = `rotate(${volta.toFixed(3)}rad)`
        e.luzes.forEach((l, i) => { l.style.opacity = `${limitar(estado.luzes * LUZES.length - i)}` })
        e.facho.style.opacity = `${limitar(estado.luzes * 3 - 2) * 0.8}`

        // Mergulho: a janela vai para o meio da tela e cresce até virar a tela.
        const co = Math.cos(giro), se = Math.sin(giro)
        const dx = (ENTRADA.x - apoio.x) * esc, dy = (ENTRADA.y - apoio.y) * esc
        const c = { x: meio.x + dx * co - dy * se, y: meio.y + dx * se + dy * co }
        const jl = ENTRADA.l * esc, ja = ENTRADA.a * esc
        const fim = q.l / jl, z = fim ** t
        const px = c.x + (q.l / 2 - c.x) * t, py = c.y + (q.a / 2 - c.y) * t
        e.fora.style.transform = t > 0 ? `translate(${px}px,${py}px) scale(${z}) translate(${-c.x}px,${-c.y}px)` : 'none'
        if (t > 0) {
          const s = z / fim
          const metade = (ja * fim) / 2 + (q.a / 2 - (ja * fim) / 2) * t ** 2.4
          e.dentro.style.transform = `translate(${px}px,${py}px) scale(${s}) translate(${-q.l / 2}px,${-q.a / 2}px)`
          e.dentro.style.clipPath = `inset(${Math.max(0, q.a / 2 - metade)}px 0 round ${(1 - t) * q.l * 0.15}px)`
          e.dentro.style.opacity = `${limitar(t * 4)}`
        }
      } else {
        e.dentro.style.transform = 'none'; e.dentro.style.clipPath = 'none'; e.dentro.style.opacity = '1'
      }
      if (t > 0) {
        // A câmera nunca mostra além das pontas do ônibus.
        const c = estado.camera, base = Number(r.style.getPropertyValue('--salao'))
        const z = Math.max(c.z, q.l / (1600 * base)), largo = 1600 * base * z
        const anda = Math.max(q.l - largo, Math.min(0, q.l / 2 - c.x * base * z))
        const folga = Math.min(24, -anda, anda + largo - q.l)
        mover(e.salao, anda - ox * folga, c.y * base * (1 - z), ` scale(${z.toFixed(4)})`)
        e.sombras.forEach((s, i) => { s.style.opacity = `${limitar(estado.escuro - i) * 0.94}` })
      }
      if ((t > 0) !== antes > 0 || (t === 1) !== (antes === 1)) {
        e.dentro.style.visibility = t > 0 ? 'visible' : 'hidden'
        e.fora.style.visibility = t < 1 ? 'visible' : 'hidden'
      }
      antes = t
    }

    /** Tocou no fio ou no ônibus: a corda vibra e ele pula. */
    const dedilhar = (ev: PointerEvent) => {
      if (parado || estado.entrada > 0 || estado.chegada < 0.9 || (ev.target as Element).closest('button')) return
      const longe = Math.abs(ev.clientY - altura(q.fio, ev.clientX, q.onibus.x))
      const noOnibus = Math.abs(ev.clientX - q.onibus.x) < q.onibus.l / 2 && ev.clientY < altura(q.fio, q.onibus.x, q.onibus.x) + 20 && ev.clientY > altura(q.fio, q.onibus.x, q.onibus.x) - q.onibus.l * 0.46
      if (longe > 44 && !noOnibus) return
      mola.corda.empurrar(q.a * 0.75); mola.pulo.empurrar(-q.a * 0.16)
    }

    medir()
    quadro(0, 16)
    const olho = new ResizeObserver(medir)
    olho.observe(r)
    gsap.ticker.add(quadro)
    window.addEventListener('pointerdown', dedilhar, { passive: true })
    return () => { olho.disconnect(); gsap.ticker.remove(quadro); window.removeEventListener('pointerdown', dedilhar) }
  }, [parado])

  return (
    <div ref={raiz} className={parado ? 'cartaz parado' : 'cartaz'} aria-hidden>
      <div className="fora">
        <img className="estrelas" src={arte('estrelas')} alt="" />
        <div className="lua"><img src={arte('lua')} alt="" /></div>
        {[0, 1].map((k) => <img key={k} className="nuvem" src={arte('nuvem')} alt="" />)}
        <img className="morro longe" src={arte('morro-longe')} alt="" />
        <img className="morro cidade" src={arte('morro-cidade')} alt="" />
        <svg className="fios"><path className="fino" /><path className="fino" /></svg>
        {[0, 1, 2, 3].map((k) => <img key={k} className="poste" src={arte('poste')} alt="" />)}
        <svg className="fios"><path className="fio" pathLength={1} /></svg>
        <img className="morro perto" src={arte('morro-perto')} alt="" />
        <div className="onibus">
          <img className="facho" src={arte('facho')} alt="" />
          {RODAS.map((x) => <img key={x} className="roda" src={arte('roda')} alt="" style={{ left: `${(x - 42) / 6.6}%` }} />)}
          <img className="lata" src={arte('onibus')} alt="" />
          {LUZES.map(([x, l]) => <img key={x} className="luz" src={arte('onibus-luz')} alt="" style={{ clipPath: `inset(0 ${(660 - x - l) / 6.6}% 0 ${x / 6.6}%)` } as CSSProperties} />)}
        </div>
      </div>
      <Dentro aceno={aceno} />
      <div className="grao" />
    </div>
  )
}
