/** Síntese dos sons do jogo em PCM mono. Tudo é calculado aqui: nenhum arquivo de terceiros. */
import type { Trecho } from '../../src/jogo/marcas.ts'
import type { Efeito } from './roteiro.ts'

export const TAXA = 44100

/** Ruído com semente fixa: o mesmo roteiro gera sempre o mesmo arquivo. */
export function ruido(semente: number): () => number {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2147483648 - 1
  }
}

const amostras = (s: number) => Math.round(s * TAXA)
/** Entrada e saída suaves, para não estalar. */
const envelope = (i: number, n: number, borda = amostras(0.008)) =>
  Math.min(1, i / borda, (n - 1 - i) / borda)

function notas(lista: [hz: number, segundos: number][], volume: number): Float32Array {
  const partes = lista.map(([hz, seg]) => {
    const n = amostras(seg)
    return Float32Array.from({ length: n }, (_, i) =>
      hz === 0 ? 0 : Math.sin((2 * Math.PI * hz * i) / TAXA) * envelope(i, n) * volume)
  })
  const saida = new Float32Array(partes.reduce((t, p) => t + p.length, 0))
  let em = 0
  for (const p of partes) { saida.set(p, em); em += p.length }
  return saida
}

const criadores: Record<Efeito, () => Float32Array> = {
  aviso: () => notas([[520, 0.16]], 0.2),
  sim: () => notas([[523, 0.09], [0, 0.03], [784, 0.16]], 0.25),
  nao: () => notas([[440, 0.09], [0, 0.03], [294, 0.18]], 0.25),
  chiado: () => {
    const r = ruido(7), n = amostras(0.7)
    let baixo = 0
    return Float32Array.from({ length: n }, (_, i) => {
      const x = r()
      baixo += 0.25 * (x - baixo)
      const falha = Math.sin(i / 900) * Math.sin(i / 2300) > -0.2 ? 1 : 0.25
      return (x - baixo) * 0.16 * falha * envelope(i, n, amostras(0.05))
    })
  },
  solavanco: () => {
    const r = ruido(11), n = amostras(0.6)
    let baixo = 0
    return Float32Array.from({ length: n }, (_, i) => {
      const t = i / TAXA
      baixo += 0.05 * (r() - baixo)
      return (Math.sin(2 * Math.PI * (95 - 50 * t) * t) * 0.4 + baixo * 0.8) * Math.exp(-7 * t) * envelope(i, n)
    })
  },
  // Sinal de parada: duas batidas de sineta, com parciais que não são harmônicas.
  sino: () => {
    const n = amostras(2.2)
    const batida = (t: number) => t < 0 ? 0 : [[830, 1, 3.2], [2290, 0.35, 6], [4480, 0.12, 11]]
      .reduce((s, [hz, v, queda]) => s + Math.sin(2 * Math.PI * hz! * t) * v! * Math.exp(-queda! * t), 0)
    return Float32Array.from({ length: n }, (_, i) => (batida(i / TAXA) + batida(i / TAXA - 0.32) * 0.8) * 0.15 * envelope(i, n, amostras(0.004)))
  },
  // O ar fecha em volta e abre de novo.
  tunel: () => {
    const r = ruido(13), n = amostras(4.5)
    let a = 0, b = 0
    return Float32Array.from({ length: n }, (_, i) => {
      const t = i / TAXA
      a += 0.035 * (r() - a); b += 0.035 * (a - b)
      return (b * 2.6 + Math.sin(2 * Math.PI * 61 * t) * 0.05) * Math.sin(Math.PI * i / n) ** 1.5
    })
  },
  // Freio a ar: um rangido baixo e um sopro no fim.
  freada: () => {
    const r = ruido(17), n = amostras(2.4)
    let baixo = 0
    return Float32Array.from({ length: n }, (_, i) => {
      const t = i / TAXA, x = r()
      baixo += 0.3 * (x - baixo)
      const rangido = Math.sin(2 * Math.PI * (610 * t - 55 * t * t)) * 0.022 * Math.max(0, Math.sin(Math.PI * Math.min(1, t / 1.5)))
      const sopro = t < 1.5 ? 0 : baixo * 0.22 * Math.exp(-5 * (t - 1.5)) * Math.min(1, (t - 1.5) / 0.04)
      return (rangido + sopro) * envelope(i, n)
    })
  },
  // Ar entrando e saindo, sem voz.
  respiracao: () => {
    const r = ruido(23), n = amostras(3)
    let a = 0, b = 0
    return Float32Array.from({ length: n }, (_, i) => {
      const t = i / TAXA, x = r()
      const dentro = t < 1.2
      const fecho = dentro ? 0.22 : 0.12
      a += fecho * (x - a); b += 0.02 * (a - b)
      const forma = dentro ? Math.sin(Math.PI * t / 1.2) ** 1.6 * 0.7 : t < 1.4 ? 0 : Math.sin(Math.PI * ((t - 1.4) / 1.6) ** 0.6) ** 1.4
      return (a - b) * 0.45 * forma * envelope(i, n)
    })
  },
  desliga: () => notas([[180, 0.03], [0, 0.35], [425, 0.22], [0, 0.22], [425, 0.22], [0, 0.22], [425, 0.22]], 0.09),
}

export const efeito = (nome: Efeito) => criadores[nome]()

/** Interior do ônibus: ronco grave que respira, ar em volta e, onde a linha está aberta, chiado de ligação. */
export function somarAmbiente(pista: Float32Array, linha: Trecho[] = [], baixo: Trecho[] = []): void {
  const r = ruido(1)
  let grave = 0, ar = 0
  for (let i = 0; i < pista.length; i++) {
    const t = i / TAXA
    const x = r()
    grave += 0.012 * (x - grave)
    ar += 0.12 * (x - ar)
    const balanco = 1 + 0.25 * Math.sin(2 * Math.PI * 0.11 * t) + 0.12 * Math.sin(2 * Math.PI * 0.37 * t)
    const motor = Math.sin(2 * Math.PI * 82 * t) * 0.012 + Math.sin(2 * Math.PI * 123.5 * t) * 0.008
    pista[i]! += (grave * 0.55 + ar * 0.045 + motor) * balanco + x * 0.0025
  }
  // Roda antes das falas entrarem na pista, então só mexe no ambiente.
  for (const { inicio, fim } of baixo) {
    const de = amostras(inicio), n = Math.min(amostras(fim), pista.length) - de
    for (let i = 0; i < n; i++) pista[de + i]! *= 1 - 0.8 * Math.max(0, envelope(i, n, amostras(1.8)))
  }
  for (const { inicio, fim } of linha) {
    const r = ruido(5), de = amostras(inicio), n = Math.min(amostras(fim), pista.length) - de
    let a = 0, b = 0
    for (let i = 0; i < n; i++) {
      const x = r()
      a += 0.38 * (x - a); b += 0.05 * (a - b)
      pista[de + i]! += (a - b) * 0.014 * envelope(i, n, amostras(0.03))
    }
  }
}

export function somar(pista: Float32Array, som: Float32Array, em: number): void {
  const n = Math.min(som.length, pista.length - em)
  for (let i = 0; i < n; i++) pista[em + i]! += som[i]!
}

/** Mesma intensidade para toda fala, gravada ou sintetizada, com teto contra picos. */
export function nivelar(som: Float32Array, alvo = 0.11): Float32Array {
  let soma = 0, n = 0
  for (const x of som) if (Math.abs(x) > 0.01) { soma += x * x; n++ }
  if (n === 0) return som
  const ganho = alvo / Math.sqrt(soma / n)
  return som.map((x) => Math.tanh(x * ganho * 1.2) / 1.2)
}
