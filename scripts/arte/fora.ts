/** Tudo que se vê do lado de fora: céu, lua, nuvens, morros, postes e o ônibus. */
import { folha, mancha, papel, recorte, sorteio, spray, suave, type P } from './formas.ts'

export function lua(): string {
  const disco = 'M320 28A292 292 0 1 1 319.9 28Z'
  return folha(640, 640, papel(recorte(disco, '#ffefcb', [
    mancha('f0c987', 320, 320, 330, 330, 0.0),
    // Mares, em grão cada vez mais denso.
    mancha('eec684', 215, 235, 130, 105, 0.95, 0.2), mancha('e6b56d', 190, 250, 74, 56, 0.8, 0.2),
    mancha('eec684', 395, 190, 95, 62, 0.8, 0.1), mancha('eec684', 330, 420, 150, 92, 0.75, 0.1), mancha('e6b56d', 400, 446, 66, 42, 0.8, 0.2),
    mancha('eec684', 500, 330, 60, 80, 0.7, 0.1), mancha('eec684', 150, 420, 50, 40, 0.8, 0.2),
    // Sombra do lado de baixo.
    `<g filter="url(#grao-dfa45f)"><path d="M612 320A292 292 0 0 1 60 456Q300 610 612 320Z" fill-opacity=".34"/><path d="M604 390A292 292 0 0 1 130 542Q380 610 604 390Z" fill-opacity=".34"/></g>`,
  ].join('')), 6))
}

export function nuvem(): string {
  const r = sorteio(5)
  let s = ''
  for (let i = 0; i < 9; i++) {
    const x = 170 + i * 68 + r() * 30, y = 74 + (r() - 0.5) * 44, l = 110 + r() * 130, a = 5 + r() * 8
    s += `<path d="M${x - l} ${y}Q${x - l * 0.3} ${y - a * 1.7} ${x + l * 0.2} ${y - a}T${x + l} ${y + 2}Q${x} ${y + a} ${x - l} ${y}Z" fill="#0f403a"/>`
  }
  return folha(900, 150, papel(s, 6) + mancha('0f403a', 440, 84, 400, 50, 0.7))
}

export function estrelas(): string {
  const r = sorteio(77)
  let s = ''
  for (let i = 0; i < 130; i++) {
    const x = r() * 1600, y = r() ** 1.4 * 560, t = 0.7 + r() ** 5 * 2.2
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${t.toFixed(2)}" fill="#f6e6c4" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`
  }
  return folha(1600, 600, s)
}

const chao = (p: readonly P[], a: number) => `${suave(p)}V${a}H${p[0]![0]}Z`

export function morroLonge(): string {
  const serra: P[] = [[-20, 210], [90, 150], [190, 176], [300, 96], [372, 128], [470, 178], [580, 150], [664, 60], [716, 52], [764, 120], [850, 176], [950, 140], [1060, 190], [1170, 104], [1230, 96], [1310, 168], [1420, 130], [1520, 176], [1620, 140]]
  const f = chao(serra, 420)
  const atras = chao(serra.map(([x, y]) => [x + 74, y - 34 + Math.sin(x) * 18] as P), 420)
  return folha(1600, 420, papel(
    recorte(atras.replace(/^M54/, 'M-20'), '#4b8a70', spray('6fa883', 0, 60, 1600, 260, 0, 0.95)) +
    recorte(f, '#2f6c5b', spray('1f5449', 0, 40, 1600, 190, 0.75, 0) + spray('639c7d', 0, 190, 1600, 200, 0, 1) +
      // Encostas viradas para a lua.
      [[664, 60], [300, 96], [1200, 98]].map(([x, y]) => mancha('79b08b', x! + 88, y! + 74, 74, 84, 0.72)).join('')), 5))
}

export function morroCidade(): string {
  const r = sorteio(21)
  const linha: P[] = [[-20, 150], [120, 120], [260, 146], [420, 176], [560, 168], [700, 176], [860, 172], [1010, 150], [1140, 104], [1290, 128], [1450, 96], [1620, 140]]
  const casas: string[] = [], luzes: string[] = []
  const casa = (x: number, y: number, l: number, a: number, tom: string) => {
    casas.push(`<path d="M${x} ${y}V${y - a}L${x + l * 0.5} ${y - a - l * 0.34}L${x + l} ${y - a}V${y}Z" fill="${tom}"/><path d="M${x - 2} ${y - a + 1}L${x + l * 0.5} ${y - a - l * 0.38}L${x + l + 2} ${y - a + 1}L${x + l * 0.5} ${y - a - l * 0.25}Z" fill="#0c2f2a"/>`)
    for (let k = 0; k < Math.floor(l / 11); k++) if (r() > 0.42) luzes.push(`<rect x="${(x + 4 + k * 10).toFixed(1)}" y="${(y - a * 0.62).toFixed(1)}" width="4.4" height="6" fill="#ffe09a"/>`)
  }
  for (let i = 0; i < 38; i++) { const x = 500 + r() * 420; casa(x, 168 + r() * 30 - Math.abs(x - 710) * 0.02, 20 + r() * 20, 14 + r() * 13, r() > 0.5 ? '#17493f' : '#1d574b') }
  // A igreja.
  casas.push('<path d="M702 196V120L716 92L730 120V196Z" fill="#123f37"/><path d="M700 122L716 86L732 122Z" fill="#0c2f2a"/><path d="M714.6 88V72M710 78H719.4" stroke="#0c2f2a" stroke-width="2.6"/><path d="M728 196V150H768V196Z" fill="#17493f"/><path d="M724 152L748 134L772 152Z" fill="#0c2f2a"/>')
  luzes.push('<circle cx="716" cy="132" r="5" fill="#ffe09a"/><path d="M742 176V166Q747 159 752 166V176Z" fill="#ffe09a"/>')
  const f = chao(linha, 420)
  return folha(1600, 420, papel(`<g transform="translate(0 -6)">${casas.join('')}</g>`, 2) + luzes.join('') + papel(
    recorte(f, '#1b5247', spray('123f38', 0, 80, 1600, 120, 0.7, 0.1) + spray('3f7d67', 0, 180, 1600, 200, 0, 0.95)).replace('<path d="M-20 150', '<path d="M-20 200'), 5))
}

function araucaria(x: number, y: number, h: number): string {
  let s = `<path d="M${x - h * 0.016} ${y}L${x - h * 0.008} ${y - h}H${x + h * 0.008}L${x + h * 0.022} ${y}Z"/>`
  for (const [k, l] of [[1, 0.27], [0.9, 0.36], [0.79, 0.29], [0.68, 0.17]] as const) {
    const t = y - h * k, w = h * l
    s += `<path d="M${x} ${t + h * 0.07}Q${x - w * 0.6} ${t + h * 0.09} ${x - w} ${t - h * 0.03}Q${x - w * 0.8} ${t - h * 0.075} ${x - w * 0.55} ${t - h * 0.02}Q${x - w * 0.3} ${t - h * 0.09} ${x} ${t - h * 0.035}Q${x + w * 0.3} ${t - h * 0.09} ${x + w * 0.55} ${t - h * 0.02}Q${x + w * 0.8} ${t - h * 0.075} ${x + w} ${t - h * 0.03}Q${x + w * 0.6} ${t + h * 0.09} ${x} ${t + h * 0.07}Z"/>`
  }
  return s
}

export function morroPerto(): string {
  const r = sorteio(9)
  const linha: P[] = [[-20, 210], [140, 184], [300, 206], [470, 236], [620, 246], [780, 252], [930, 236], [1080, 200], [1240, 214], [1400, 180], [1620, 206]]
  let mato = ''
  for (let x = -10; x < 1610; x += 9 + r() * 12) {
    const y = 212 + Math.sin(x / 150) * 6 + (Math.abs(x - 740) < 330 ? 34 : 0)
    mato += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(8 + r() * 15).toFixed(0)}" ry="${(7 + r() * 13).toFixed(0)}"/>`
  }
  const arvores = [[532, 250, 176], [578, 254, 124], [982, 240, 196], [1034, 226, 132], [214, 206, 180], [330, 222, 130], [1330, 214, 190], [1424, 200, 140], [60, 206, 150]].map(([x, y, h]) => araucaria(x!, y!, h!)).join('')
  const f = chao(linha, 640)
  return folha(1600, 640, papel(`<g fill="#0a2824">${arvores}${mato}</g>` + recorte(f, '#0a2824', spray('051815', 0, 230, 1600, 260, 0, 1) + spray('174a40', 0, 190, 1600, 110, 0.5, 0) + '<rect y="480" width="1600" height="200" fill="#051815"/>'), 4))
}

export function poste(): string {
  const tora = 'M88 760L93 14Q100 8 107 14L114 760Z'
  return folha(200, 760, papel([
    '<path d="M100 150L36 60M100 150L164 60" stroke="#071c19" stroke-width="6"/>',
    recorte(tora, '#0b2420', spray('2f6353', 84, 0, 16, 760, 0.75, 0, 'h') + spray('030f0d', 98, 0, 18, 760, 0, 0.8, 'h')),
    recorte('M14 44H186V60H14Z', '#0b2420', spray('2f6353', 14, 42, 172, 16, 0.7, 0)), recorte('M40 104H160V118H40Z', '#0b2420', spray('2f6353', 40, 103, 120, 14, 0.7, 0)),
    ...[24, 62, 138, 176].map((x) => `<path d="M${x - 5} 44V34H${x - 7}V28H${x - 4}V22H${x + 4}V28H${x + 7}V34H${x + 5}V44Z" fill="#dcd3b0"/>`),
    ...[250, 300, 350].map((y, i) => `<path d="M${i % 2 ? 108 : 78} ${y}H${i % 2 ? 122 : 92}" stroke="#071c19" stroke-width="5"/>`),
    // Transformador.
    recorte('M116 146H154Q158 146 158 152V214Q158 220 152 220H120Q114 220 114 214V152Q114 146 116 146Z', '#123a33', spray('4d8570', 114, 146, 20, 74, 0.75, 0, 'h')),
    '<path d="M124 146V134M136 146V130M148 146V134" stroke="#dcd3b0" stroke-width="5"/>',
  ].join(''), 3))
}

const CORPO = 'M50 72Q52 36 92 34H540Q580 34 592 70L611 150Q614 162 614 178V224Q614 242 596 242H62Q42 242 41 222L40 120Q42 92 50 72Z'
const janela = (x: number, l = 70, a = 70, y = 78) => `M${x + 10} ${y}H${x + l - 10}Q${x + l} ${y} ${x + l} ${y + 10}V${y + a - 10}Q${x + l} ${y + a} ${x + l - 10} ${y + a}H${x + 10}Q${x} ${y + a} ${x} ${y + a - 10}V${y + 10}Q${x} ${y} ${x + 10} ${y}Z`
export const JANELAS_X = [70, 150, 230, 310]
const FRENTE = 'M484 78H548Q566 79 572 96L588 140Q590 148 580 148H484Q474 148 474 138V88Q474 78 484 78Z'
const PORTA = janela(394, 64, 156)

export function onibus(): string {
  const escuro = (f: string) => `<path d="${f}" fill="#f6e6c4" stroke="#f6e6c4" stroke-width="9" stroke-linejoin="round"/>` + recorte(f, '#0e2a27', spray('2c5d50', 0, 70, 640, 80, 0.6, 0) + '<path d="M40 190L150 50H190L80 190ZM300 190L410 50H430L320 190Z" fill="#fff" opacity=".07"/>')
  return folha(660, 300, papel([
    // Bagageiro no teto, com malas amarradas.
    '<path d="M120 34V20H330V34M160 20V34M205 20V34M250 20V34M290 20V34" stroke="#f6e6c4" stroke-width="4" fill="none"/>',
    '<path d="M138 20V6H186V20ZM240 20V2H304V20Z" fill="#7b3a1d"/><path d="M192 20V8Q194 4 200 4H226Q232 4 234 10V20Z" fill="#d9a441"/><path d="M150 6V20M174 6V20M254 2V20M290 2V20" stroke="#f6e6c4" stroke-width="2.4"/>',
    recorte(CORPO, '#e23a22', [
      '<path d="M30 20H630V60H30Z" fill="#f6e6c4"/><path d="M30 164H630V176H30Z" fill="#f6e6c4"/>', spray('d9b887', 30, 40, 600, 22, 0, 0.9),
      '<path d="M30 206H630V250H30Z" fill="#a51f12"/>',
      spray('9c1a10', 40, 176, 580, 66, 0.1, 0.95), spray('9c1a10', 40, 60, 190, 190, 0.8, 0, 'h'), spray('ff8455', 400, 62, 220, 100, 0, 0.75, 'h'), spray('5f0d08', 40, 212, 580, 34, 0, 1),
      '<path d="M60 192H380" stroke="#8c170d" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round"/>',
    ].join('')),
    '<path d="M108 244A52 52 0 0 1 212 244ZM468 244A52 52 0 0 1 572 244Z" fill="#071c19"/>',
    '<path d="M102 244A58 58 0 0 1 218 244M462 244A58 58 0 0 1 578 244" stroke="#f6e6c4" stroke-width="5" fill="none"/>',
    ...JANELAS_X.map((x) => escuro(janela(x))), escuro(PORTA), escuro(FRENTE), '<path d="M426 80V234" stroke="#f6e6c4" stroke-width="5"/>',
    // Letreiro com um telefone no lugar do destino.
    '<path d="M462 40H556Q566 40 566 50V62Q566 70 556 70H462Q454 70 454 62V48Q454 40 462 40Z" fill="#071c19"/>',
    '<path d="M486 56Q486 47 510 47T534 56V60Q534 63 530 63H522Q519 63 519 60V57Q510 54 501 57V60Q501 63 498 63H490Q486 63 486 60Z" fill="#ffd978"/>',
    // Para-choques, farol, lanterna e espelho.
    '<path d="M592 214H632Q640 214 640 222V228Q640 236 632 236H592Z" fill="#f6e6c4"/><path d="M22 214H60V236H22Q16 236 16 228V222Q16 214 22 214Z" fill="#f6e6c4"/>', spray('b08d5c', 16, 224, 624, 12, 0, 0.0),
    '<path d="M600 180Q622 182 622 196T600 212Z" fill="#fff2c4" stroke="#f6e6c4" stroke-width="5"/><path d="M40 184H52V206H40Z" fill="#ff6a3d"/>',
    '<path d="M584 88Q608 74 620 84" stroke="#071c19" stroke-width="5" fill="none"/><path d="M614 82Q628 80 628 96V112Q628 120 620 120T612 112Z" fill="#071c19"/>',
  ].join(''), 2.5))
}

/** As janelas acesas, no mesmo quadro do ônibus. A primeira fica de fora: ela não acende. */
export function onibusLuz(): string {
  const id = 'q'
  const luz = (f: string, dentro = '') => recorte(f, `url(#${id})`, spray('f0a845', 0, 100, 640, 60, 0, 0.75) + dentro)
  const banco = (x: number) => `<path d="M${x} 150V124Q${x} 114 ${x + 10} 114H${x + 20}Q${x + 28} 114 ${x + 28} 124V150Z" fill="#a8501f"/>`
  return folha(660, 300, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="78" x2="0" y2="150"><stop offset="0" stop-color="#fff3c9"/><stop offset="1" stop-color="#ffd27a"/></linearGradient>` + papel([
    luz(janela(150), banco(154) + '<path d="M170 150Q170 124 186 122L190 116Q178 110 180 98T198 88T212 100Q213 112 203 117L206 122Q220 126 220 150Z" fill="#59625f"/>'),
    luz(janela(230), banco(232)), luz(janela(310), banco(314)),
    recorte(PORTA, `url(#${id})`, spray('f0a845', 390, 150, 70, 90, 0, 0.9) + '<path d="M394 206H458V240H394ZM394 222H470V240H394Z" fill="#a8501f"/><path d="M404 84V206" stroke="#a8501f" stroke-width="4"/>'),
    luz(FRENTE, '<path d="M496 150Q496 126 514 124L516 116Q506 112 507 102H504Q504 90 520 90T537 100H542V104H535Q535 113 527 117L528 124Q546 128 548 150Z" fill="#5a2410"/><path d="M556 150L564 122" stroke="#5a2410" stroke-width="5"/>'),
    '<path d="M426 80V234" stroke="#f6e6c4" stroke-width="5"/>',
  ].join(''), 2.5))
}

export const roda = () => folha(84, 84, papel(
  '<circle cx="42" cy="42" r="38" fill="#071c19"/><circle cx="42" cy="42" r="24" fill="#f6e6c4"/>' + mancha('b89058', 48, 50, 26, 26, 0.7) + '<circle cx="42" cy="42" r="8" fill="#a51f12"/>' +
  [0, 1, 2, 3, 4].map((k) => `<circle cx="${42 + Math.cos(k * 1.2566) * 15}" cy="${42 + Math.sin(k * 1.2566) * 15}" r="2.6" fill="#071c19"/>`).join(''), 2))

export const facho = () => folha(520, 300, `<linearGradient id="f" x2="1" y2="0"><stop offset="0" stop-opacity=".72"/><stop offset="1" stop-opacity="0"/></linearGradient><g filter="url(#grao-ffe6a3)"><path d="M0 74L520 40V290L0 96Z" fill="url(#f)"/></g>`)

/** Papel impresso: um azulejo que se repete sobre tudo. */
export const grao = () => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><filter id="g" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".8125" numOctaves="3" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .02 0 0 0 0 .07 0 0 0 0 .06 2.4 0 0 0 -1.02"/></filter><rect width="256" height="256" filter="url(#g)"/></svg>`

export const icone = () => folha(512, 512, `<rect width="512" height="512" fill="#0f3d37"/>${mancha('1f6155', 256, 300, 330, 300, 0.9)}<circle cx="256" cy="236" r="176" fill="#ffefcb"/>${mancha('eec684', 200, 190, 90, 70, 0.9)}${mancha('eec684', 340, 300, 90, 60, 0.9)}
<g transform="translate(66 190) scale(.58)">${onibus().replace(/^<svg[^>]*>/, '').replace('</svg>', '')}${onibusLuz().replace(/^<svg[^>]*>/, '').replace('</svg>', '')}<g transform="translate(122 200)">${roda().replace(/^<svg[^>]*>/, '').replace('</svg>', '')}</g><g transform="translate(478 200)">${roda().replace(/^<svg[^>]*>/, '').replace('</svg>', '')}</g></g><path d="M-10 290Q60 352 150 354H350Q460 352 522 290" stroke="#061816" stroke-width="9" fill="none"/><path d="M-10 440Q130 392 270 430T522 410V522H-10Z" fill="#061816"/>`)
