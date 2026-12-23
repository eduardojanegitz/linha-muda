/**
 * "Linha Muda" desenhado à mão como o trajeto de uma linha de ônibus, que também é um fio de telefone.
 * São os pontos por onde a caneta passa, na ordem, sem nunca sair do papel. y cresce para baixo.
 */
type Ponto = readonly [x: number, y: number]

const L: Ponto[] = [[-34, -118], [18, -146], [72, -196], [78, -244], [48, -246], [34, -190], [34, -100], [20, -24], [-14, 2], [-34, -16], [-8, -36], [44, -12], [92, -2], [128, -34]]
const i: Ponto[] = [[148, -100], [144, -34], [162, 0], [192, -28]]
const n: Ponto[] = [[212, -98], [210, -2], [226, -64], [258, -102], [286, -76], [284, -26], [302, 0], [332, -34]]
const h: Ponto[] = [[372, -150], [386, -226], [366, -252], [348, -206], [346, -100], [344, -2], [362, -66], [394, -102], [422, -76], [420, -26], [436, -1], [458, -24]]
const a: Ponto[] = [[474, -76], [512, -104], [534, -92], [508, -104], [474, -78], [463, -36], [486, -1], [522, -22], [548, -98], [546, -30], [568, 0]]
/** Fim da primeira palavra: o fio faz o retorno e desce para a linha de baixo. */
const curva: Ponto[] = [[628, -16], [674, 28], [640, 74], [520, 82], [330, 68], [140, 80], [22, 122], [-14, 186]]
const M: Ponto[] = [[14, 214], [26, 262], [22, 346], [42, 238], [82, 164], [110, 222], [106, 346], [126, 238], [168, 164], [196, 222], [194, 316], [212, 348], [244, 316]]
const u: Ponto[] = [[260, 250], [256, 314], [278, 348], [314, 318], [330, 250], [328, 316], [344, 347], [366, 322]]
const d: Ponto[] = [[384, 268], [422, 243], [444, 256], [418, 243], [384, 269], [373, 311], [396, 347], [432, 326], [460, 240], [470, 124], [460, 240], [458, 318], [474, 347], [496, 322]]
const a2: Ponto[] = [[514, 268], [552, 243], [574, 256], [548, 243], [514, 269], [503, 311], [526, 347], [562, 326], [590, 250], [588, 318], [608, 348]]
const cauda: Ponto[] = [[646, 338], [688, 314]]
/** Depois do corte: a ponta que fica pendurada para fora da tela. */
const resto: Ponto[] = [[688, 314], [728, 300], [790, 312], [900, 300], [1300, 318]]

const arredondar = (n: number) => Math.round(n * 10) / 10

/** Curva que passa por todos os pontos (Catmull-Rom centrípeta), convertida em Béziers de SVG. */
export function curvar(p: readonly Ponto[]): string {
  let d = `M${p[0]![0]} ${p[0]![1]}`
  for (let k = 0; k < p.length - 1; k++) {
    const p1 = p[k]!, p2 = p[k + 1]!
    const p0 = p[k - 1] ?? p1, p3 = p[k + 2] ?? p2
    const passo = (a: Ponto, b: Ponto) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-3
    const d1 = passo(p0, p1), d2 = passo(p1, p2), d3 = passo(p2, p3)
    const c = (e: 0 | 1): [number, number] => {
      const b1 = k === 0 ? p1[e] : (d1 * d1 * p2[e] - d2 * d2 * p0[e] + (2 * d1 * d1 + 3 * d1 * d2 + d2 * d2) * p1[e]) / (3 * d1 * (d1 + d2))
      const b2 = k === p.length - 2 ? p2[e] : (d3 * d3 * p1[e] - d2 * d2 * p3[e] + (2 * d3 * d3 + 3 * d3 * d2 + d2 * d2) * p2[e]) / (3 * d3 * (d3 + d2))
      return [b1, b2]
    }
    const [x1, x2] = c(0), [y1, y2] = c(1)
    d += `C${[x1, y1, x2, y2, p2[0], p2[1]].map(arredondar).join(' ')}`
  }
  return d
}

/** Espaço entre as duas palavras, para a haste do "d" não encostar na curva. */
const descer = (p: Ponto[]): Ponto[] => p.map(([x, y]) => [x, y + 22])

export const CAMINHO = curvar([...L, ...i, ...n, ...h, ...a, ...curva, ...descer([...M, ...u, ...d, ...a2, ...cauda])])
export const RESTO = curvar(descer(resto))
export const CORTE = descer(cauda).at(-1)!
/** O pingo do "i" é uma parada: não interrompe o traço. */
export const PARADA: Ponto = [152, -152]
export const QUADRO = '-70 -290 790 700'
