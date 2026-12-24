/** Ferramentas de desenho: sorteio com semente, curvas e o grão de impressão. */
export const sorteio = (semente: number) => () => (semente = (semente * 16807) % 2147483647) / 2147483647

export type P = readonly [number, number]

/** Linha suave que passa pelos pontos. */
export function suave(p: readonly P[], mover = true): string {
  let d = mover ? `M${p[0]![0]} ${p[0]![1]}` : ''
  for (let k = 0; k < p.length - 1; k++) {
    const a = p[k - 1] ?? p[k]!, b = p[k]!, c = p[k + 1]!, e = p[k + 2] ?? c
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1]}`
  }
  return d
}

/** Usa a transparência da forma como quantidade de tinta e a transforma em pontinhos. */
const grao = (cor: string) => `
<filter id="grao-${cor}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="2" seed="${parseInt(cor.slice(0, 3), 16) % 97}"/>
  <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.7 0 0 0 -.85" result="n"/>
  <feComposite in="SourceAlpha" in2="n" operator="arithmetic" k2="1" k3="1" k4="-1"/>
  <feComponentTransfer result="m"><feFuncA type="linear" slope="5"/></feComponentTransfer>
  <feFlood flood-color="#${cor}"/><feComposite operator="in" in2="m"/>
</filter>`

let serie = 0
/** Sombra ou luz em grão dentro de um retângulo. `de` e `ate`: quantidade de tinta nas pontas. */
export function spray(cor: string, x: number, y: number, l: number, a: number, de: number, ate: number, rumo: 'v' | 'h' = 'v', forma?: string): string {
  const id = `s${serie++}`
  const ponta = rumo === 'v' ? 'x2="0" y2="1"' : 'x2="1" y2="0"'
  return `<linearGradient id="${id}" x1="0" y1="0" ${ponta}><stop offset="0" stop-opacity="${de}"/><stop offset="1" stop-opacity="${ate}"/></linearGradient>
<g filter="url(#grao-${cor})">${forma ? `<path d="${forma}" fill="url(#${id})"/>` : `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="url(#${id})"/>`}</g>`
}
/** Mancha redonda de grão, mais densa no meio. */
export function mancha(cor: string, x: number, y: number, rx: number, ry: number, forca = 1, miolo = 0): string {
  const id = `s${serie++}`
  return `<radialGradient id="${id}"><stop offset="${miolo}" stop-opacity="${forca}"/><stop offset="1" stop-opacity="0"/></radialGradient>
<g filter="url(#grao-${cor})"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/></g>`
}
/** Tudo que estiver dentro só aparece por cima da forma. */
export function recorte(forma: string, cor: string, dentro: string): string {
  const id = `c${serie++}`
  return `<clipPath id="${id}"><path d="${forma}"/></clipPath><path d="${forma}" fill="${cor}"/><g clip-path="url(#${id})">${dentro}</g>`
}
/** Borda de papel cortado à mão. */
export const papel = (conteudo: string, forca = 4) => `<g filter="url(#papel${forca})">${conteudo}</g>`

export function folha(l: number, a: number, conteudo: string): string {
  const cores = new Set([...conteudo.matchAll(/url\(#grao-([0-9a-f]{6})\)/g)].map((m) => m[1]!))
  const forcas = new Set([...conteudo.matchAll(/url\(#papel([\d.]+)\)/g)].map((m) => m[1]!))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${a}" width="${l}" height="${a}"><defs>${[...cores].map(grao).join('')}${[...forcas].map((f) => `
<filter id="papel${f}" x="-.05" y="-.05" width="1.1" height="1.1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" xChannelSelector="R" yChannelSelector="G" scale="${f}"/></filter>`).join('')}</defs>${conteudo}</svg>`
}
