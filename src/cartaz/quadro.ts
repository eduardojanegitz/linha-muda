import type { Fio } from './fio.ts'

/** Onde cada peça fica, em px, para um tamanho de tela. */
export interface Quadro {
  l: number; a: number
  lua: { x: number; y: number; r: number }
  fio: Fio
  /** Onde o ônibus para e a largura do desenho dele. */
  onibus: { x: number; l: number }
  poste: number
  /** Escala dos morros e altura da crista de cada linha. */
  morro: number; longe: number; cidade: number; perto: number
}
export const deitado = (l: number, a: number) => l / a > 1.05

export function enquadrar(l: number, a: number): Quadro {
  const larga = deitado(l, a)
  const [x1, x2] = larga ? [l * 0.505, l * 0.965] : [l * 0.075, l * 0.94]
  const vaoL = x2 - x1
  return {
    l, a,
    lua: larga ? { x: l * 0.735, y: a * 0.42, r: Math.min(a * 0.36, l * 0.21) } : { x: l * 0.6, y: a * 0.55, r: Math.min(l * 0.42, a * 0.212) },
    fio: { postes: [x1 - vaoL, x1, x2, x2 + vaoL], topo: a * (larga ? 0.4 : 0.475), cede: a * (larga ? 0.17 : 0.115) },
    onibus: { x: (x1 + x2) / 2, l: larga ? Math.min(vaoL * 0.62, a * 0.62) : Math.min(l * 0.67, a * 0.37) },
    poste: larga ? a * 0.00082 : Math.max(l * 0.0012, a * 0.00068),
    morro: Math.max(a / 844, (l + 90) / 1600), longe: a * 0.69, cidade: a * 0.765, perto: a * (larga ? 0.87 : 0.835),
  }
}
