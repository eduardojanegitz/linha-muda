/** O fio de telefone que segura o ônibus. Só contas: quem desenha é a cena. */
export interface Fio {
  /** Onde ficam os postes, da esquerda para a direita. */
  postes: readonly number[]
  /** Altura em que o fio se prende. */
  topo: number
  /** Quanto o meio do vão desce com o ônibus em cima. */
  cede: number
}
/** Sem peso, o fio desce só uma parte. */
const VAZIO = 0.3

export function vao(fio: Fio, x: number): [number, number] {
  const p = fio.postes
  for (let i = 1; i < p.length; i++) if (x <= p[i]! || i === p.length - 1) return [p[i - 1]!, p[i]!]
  throw new Error('O fio precisa de dois postes.')
}
const barriga = ([a, b]: [number, number], x: number) => { const s = (x - a) / (b - a); return Math.max(0, 4 * s * (1 - s)) }

/** Altura do fio em x, com o ônibus em `onde`. */
export function altura(fio: Fio, x: number, onde: number): number {
  const v = vao(fio, x)
  const peso = onde >= v[0] && onde <= v[1] ? Math.sqrt(barriga(v, onde)) : 0
  return fio.topo + fio.cede * (VAZIO + (1 - VAZIO) * peso) * barriga(v, x)
}

type Ponto = readonly [number, number]
/** Traço único que passa pelos postes e por baixo das rodas. `tremor` é a corda vibrando. */
export function tracar(fio: Fio, rodas: readonly Ponto[], tremor = 0): string {
  const presos: Ponto[] = [...fio.postes.map((x) => [x, fio.topo] as const), ...rodas].sort((a, b) => a[0] - b[0])
  let d = `M${presos[0]![0].toFixed(1)} ${presos[0]![1].toFixed(1)}`
  for (let i = 1; i < presos.length; i++) {
    const [a, b] = [presos[i - 1]!, presos[i]!]
    const l = b[0] - a[0]
    const entreRodas = rodas.includes(a) && rodas.includes(b)
    const temRoda = rodas.includes(a) || rodas.includes(b)
    const sobra = entreRodas ? 0 : temRoda ? l * 0.09 : fio.cede * VAZIO * 2
    d += `Q${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 + sobra + tremor * (entreRodas ? 0.2 : i % 2 ? 1 : -1)).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`
  }
  return d
}
