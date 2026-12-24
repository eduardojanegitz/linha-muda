/**
 * O nome em letras próprias, como recortes de papel: nenhum canto é igual ao outro.
 * Vai pronto dentro do HTML e aparece antes de tudo.
 */
const LETRAS: Record<string, readonly [largura: number, forma: string]> = {
  L: [53, 'M1 2L26 0L25 73L52 71L53 100L0 99Z'],
  I: [26, 'M0 0L25 2L26 100L2 98Z'],
  N: [67, 'M0 1L24 0L43 50L41 1L66 2L67 100L45 99L24 48L26 100L1 99Z'],
  H: [64, 'M0 0L25 2L24 36L39 37L38 1L63 0L64 99L39 100L39 62L25 61L26 99L1 100Z'],
  A: [72, 'M17 1L55 0L72 100L47 99L45 82L28 82L26 100L0 99ZM31 61L41 61L37 26L35 26Z'],
  M: [88, 'M0 1L31 0L45 46L57 1L87 0L88 100L63 99L63 46L51 81L38 81L25 47L26 100L1 99Z'],
  U: [66, 'M0 0L26 1V64Q26 77 33 77T40 64L39 1L65 0L66 62Q66 101 33 101T1 62Z'],
  D: [66, 'M0 1L31 0Q66 3 66 50T31 100L1 99ZM25 24L26 76Q40 76 40 50T25 24Z'],
}
export const LARGURA = 306
const ESPACO = 5, ENTRELINHA = 11

function linha(palavra: string, y: number): { d: string; largura: number }[] {
  const letras = [...palavra].map((l) => {
    const forma = LETRAS[l]
    if (!forma) throw new Error(`Falta desenhar a letra ${l}.`)
    return forma
  })
  const total = letras.reduce((s, [l]) => s + l, ESPACO * (letras.length - 1))
  const cheia = LARGURA / total
  let x = 0
  return letras.map(([l, d]) => {
    const peca = { d: `<path transform="translate(${x.toFixed(1)} ${y}) scale(${cheia.toFixed(4)} 1.06)" d="${d}"/>`, largura: l * cheia }
    x += (l + ESPACO) * cheia
    return peca
  })
}

export function nomeEmSvg(nome: string): string {
  const palavras = nome.toUpperCase().split(' ')
  const alto = palavras.length * 107 + (palavras.length - 1) * ENTRELINHA
  return `<h1 class="nome" aria-label="${nome}"><svg viewBox="0 0 ${LARGURA} ${alto}" fill-rule="evenodd" aria-hidden="true">${palavras.map((p, i) => linha(p, i * (107 + ENTRELINHA)).map((l) => l.d).join('')).join('')}</svg></h1>`
}
