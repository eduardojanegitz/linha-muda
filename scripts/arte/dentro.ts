/** O salão do ônibus visto do corredor, de lado: oito janelas de 200 de largura. */
import { folha, mancha, papel, recorte, spray } from './formas.ts'

const VAOS = [0, 1, 2, 3, 4, 5, 6, 7]
const caixa = (x: number, y: number, l: number, a: number, r: number, volta = 1) => volta
  ? `M${x + r} ${y}H${x + l - r}Q${x + l} ${y} ${x + l} ${y + r}V${y + a - r}Q${x + l} ${y + a} ${x + l - r} ${y + a}H${x + r}Q${x} ${y + a} ${x} ${y + a - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`
  : `M${x + r} ${y}Q${x} ${y} ${x} ${y + r}V${y + a - r}Q${x} ${y + a} ${x + r} ${y + a}H${x + l - r}Q${x + l} ${y + a} ${x + l} ${y + a - r}V${y + r}Q${x + l} ${y} ${x + l - r} ${y}Z`

export function salao(): string {
  // A parede tem furos de verdade: a noite passa por trás.
  const furos = VAOS.map((k) => caixa(k * 200 + 18, 200, 164, 178, 28, 0)).join('')
  const parede = `M-20 -20H1620V864H-20Z${furos}`
  const banco = (x: number) => papel(
    `<path d="M${x + 44} 640V706M${x + 142} 640V706" stroke="#071c19" stroke-width="9"/>` +
    recorte(caixa(x + 22, 596, 144, 48, 18), '#14453c', spray('071c19', x + 22, 604, 144, 40, 0, 0.9)) +
    recorte(`M${x + 30} 412Q${x + 28} 394 ${x + 46} 394H${x + 56}Q${x + 72} 394 ${x + 73} 412L${x + 82} 604Q${x + 82} 624 ${x + 62} 624H${x + 40}Q${x + 22} 624 ${x + 22} 604Z`, '#1a5a4d', spray('071c19', x + 20, 394, 34, 236, 0.95, 0, 'h') + spray('4f9a80', x + 56, 400, 28, 200, 0, 0.5, 'h')) +
    recorte(caixa(x + 26, 384, 52, 46, 16), '#f6e6c4', spray('c99b5c', x + 26, 392, 52, 40, 0, 0.9)), 2.5)
  return folha(1600, 844, [
    `<clipPath id="p"><path d="${parede}"/></clipPath><g clip-path="url(#p)"><rect x="-20" y="-20" width="1640" height="884" fill="#eec98a"/>`,
    '<rect y="-20" width="1600" height="150" fill="#f8e4b6"/>',
    ...[1, 3, 5, 7].map((k) => mancha('fff7dc', k * 200, 46, 210, 150, 1, 0.1)),
    spray('d39a4e', 0, 96, 1600, 40, 0, 0.9), spray('c98a41', 0, 130, 1600, 80, 0.85, 0), spray('d39a4e', 0, 300, 1600, 130, 0, 0.8),
    '<rect y="424" width="1600" height="290" fill="#b5652c"/>', spray('7a3a17', 0, 424, 1600, 290, 0, 1), spray('7a3a17', 0, 424, 1600, 34, 0.9, 0),
    ...VAOS.map((k) => `<path d="M${k * 200} 440V700" stroke="#7a3a17" stroke-width="3"/><path d="M${k * 200 + 1} -20Q${k * 200 - 6} 70 ${k * 200 + 1} 130" stroke="#d9ab66" stroke-width="3" fill="none"/>`),
    '<rect y="708" width="1600" height="160" fill="#0b2824"/>', spray('174a40', 0, 712, 1600, 60, 0.9, 0), spray('051815', 0, 740, 1600, 110, 0, 1), '</g>',
    '<path d="M0 424H1600M0 710H1600" stroke="#f6e6c4" stroke-width="7"/>',
    ...[1, 3, 5, 7].map((k) => papel(`<path d="${caixa(k * 200 - 74, 34, 148, 24, 12)}" fill="#fffbe9" stroke="#cf9a52" stroke-width="4"/>`, 2)),
    papel(VAOS.map((k) => `<path d="${caixa(k * 200 + 18, 200, 164, 178, 28)}" fill="none" stroke="#5a2b12" stroke-width="15"/><path d="${caixa(k * 200 + 18, 200, 164, 178, 28)}" fill="none" stroke="#f6e6c4" stroke-width="9"/><path d="M${k * 200 + 22} 262H${k * 200 + 178}" stroke="#f6e6c4" stroke-width="6"/>`).join(''), 2.5),
    // A cordinha. É o único vermelho aqui dentro.
    papel(`<path d="M0 170${VAOS.map((k) => `Q${k * 200 + 100} 186 ${k * 200 + 200} 170`).join('')}" stroke="#e23a22" stroke-width="5" fill="none"/>${VAOS.map((k) => `<path d="M${k * 200 - 6} 158H${k * 200 + 6}V178H${k * 200 - 6}Z" fill="#5a2b12"/>`).join('')}`, 1.5),
    ...VAOS.map((k) => banco(k * 200)),
  ].join(''))
}

export const canos = () => folha(1600, 844, papel([
  '<path d="M-10 132H1610" stroke="#5a2b12" stroke-width="13"/><path d="M-10 129H1610" stroke="#f6e6c4" stroke-width="7"/>',
  ...[2, 4, 6, 8, 0].map((k) => `<path d="M${k * 200 - 8} 128V716" stroke="#5a2b12" stroke-width="13"/><path d="M${k * 200 - 10} 128V716" stroke="#f6e6c4" stroke-width="7"/>`),
].join(''), 2))

export const alca = () => folha(60, 130, papel('<path d="M24 0H36V62H24Z" fill="#5a2b12"/><path d="M30 58L52 104Q54 114 44 114H16Q6 114 8 104Z" fill="none" stroke="#5a2b12" stroke-width="11" stroke-linejoin="round"/><path d="M30 58L52 104Q54 114 44 114H16Q6 114 8 104Z" fill="none" stroke="#f6e6c4" stroke-width="6.5" stroke-linejoin="round"/>', 1.5))

interface Roupa { casaco: string; sombra: string; calca: string; pele: string; sapato?: string }
const L = 220, A = 400
/** Gente sentada de lado, olhando para a frente do ônibus. */
const corpo = (r: Roupa, extra = '') => folha(L, A, papel(
  recorte('M64 226H160Q190 226 190 256V360H154V272H64Z', r.calca, spray('050f0d', 60, 226, 130, 140, 0, 0.6)) +
  `<path d="M150 354H190Q212 356 212 378H150Z" fill="${r.sapato ?? '#1c0d07'}"/>` +
  recorte('M78 104Q48 118 48 172V276H130V172Q130 120 110 104Z', r.casaco, spray(r.sombra, 48, 100, 50, 180, 0.95, 0, 'h') + spray(r.sombra, 48, 210, 84, 70, 0, 0.8)) + extra, 2.5))
const braco = (r: Roupa) => recorte('M80 128Q104 124 108 152L114 196L152 206Q164 210 160 222Q154 232 142 229L98 220Q84 215 82 198Z', r.casaco, spray(r.sombra, 78, 150, 90, 82, 0.1, 1)) + `<circle cx="158" cy="216" r="11" fill="${r.pele}"/>`
const PERFIL = 'M68 62Q68 28 98 28Q126 28 127 56L136 72L127 77V88Q127 100 112 100H102V118H78V90Q68 80 68 62Z'
const cabeca = (pele: string, sombra: string, resto: string) => papel(recorte(PERFIL, pele, spray(sombra, 66, 28, 40, 90, 0.9, 0, 'h')) + resto, 2)

const moca: Roupa = { casaco: '#e0a135', sombra: 'a8641a', calca: '#14453c', pele: '#8a4b2a' }
const senhor: Roupa = { casaco: '#1b5a4d', sombra: '0b2f29', calca: '#4a2614', pele: '#d99a6c' }
const jovem: Roupa = { casaco: '#f3e0b8', sombra: 'c0925a', calca: '#123a4a', pele: '#5e3019', sapato: '#f6e6c4' }
const dona: Roupa = { casaco: '#c96f3b', sombra: '86401a', calca: '#c96f3b', pele: '#b8744a' }
const cinza: Roupa = { casaco: '#747c79', sombra: '434b49', calca: '#3b4341', pele: '#c9a585', sapato: '#20292a' }

export const PASSAGEIROS: { nome: string; corpo: () => string; gesto?: () => string }[] = [
  { nome: 'moca',
    corpo: () => corpo(moca, `${braco(moca)}<path d="M158 184L176 188L168 220L151 215Z" fill="#071c19"/>${mancha('fff3c9', 150, 170, 40, 44, 0.55)}`),
    gesto: () => folha(L, A, cabeca(moca.pele, '5e2c14', '<path d="M64 66Q60 22 98 20Q128 20 128 46Q108 44 98 54Q94 74 80 80Q66 78 64 66Z" fill="#24100a"/><circle cx="62" cy="34" r="20" fill="#24100a"/><path d="M112 66Q118 70 124 66" stroke="#24100a" stroke-width="3" fill="none"/><circle cx="84" cy="88" r="5" fill="#f6e6c4"/>')) },
  { nome: 'senhor',
    corpo: () => corpo(senhor, braco(senhor)),
    gesto: () => folha(L, A, cabeca(senhor.pele, 'a5643a', '<path d="M66 60Q66 80 76 84L82 62Z" fill="#e9dcc0"/><path d="M116 78Q130 74 136 82Q126 90 112 86Z" fill="#e9dcc0"/><path d="M112 64Q118 68 125 64" stroke="#4a2614" stroke-width="3" fill="none"/><path d="M54 50Q100 32 146 52L140 58Q100 46 58 58Z" fill="#33190c"/><path d="M66 48Q68 12 98 14Q126 14 128 46Q98 36 66 48Z" fill="#4a2614"/><path d="M66 48Q98 34 128 46L128 39Q98 28 67 41Z" fill="#e0a135"/>')) },
  { nome: 'jovem',
    corpo: () => corpo(jovem, `<path d="M52 116Q60 136 92 132Q116 128 113 108Q100 122 76 114Z" fill="#c0925a"/>${braco(jovem)}`),
    gesto: () => folha(L, A, cabeca(jovem.pele, '34170b', '<path d="M64 60Q58 16 98 16Q132 16 130 44Q116 38 104 46Q92 60 86 74Q70 76 64 60Z" fill="#140806"/><path d="M78 66Q74 16 104 16" stroke="#2f8a77" stroke-width="7" fill="none"/><path d="M70 58H88Q94 58 94 66V80Q94 88 86 88H72Q66 88 66 80V64Q66 58 70 58Z" fill="#2f8a77"/><path d="M112 66Q118 70 124 66" stroke="#140806" stroke-width="3" fill="none"/>')) },
  { nome: 'dona',
    corpo: () => corpo(dona, cabeca(dona.pele, '7e4424', '<path d="M62 70Q54 18 98 18Q130 18 129 48Q112 42 102 54Q100 78 88 92Q64 96 62 70Z" fill="#5c5a50"/><path d="M112 66H124" stroke="#33190c" stroke-width="3"/><circle cx="84" cy="96" r="6" fill="#e0a135"/>')),
    gesto: () => folha(L, A, papel('<path d="M150 214L128 132Q152 112 178 122Q196 134 196 156Z" fill="#f6e6c4"/><path d="M150 214L140 126M150 214L156 118M150 214L174 122M150 214L190 138" stroke="#c96f3b" stroke-width="3"/>' + braco(dona), 2)) },
  { nome: 'cinza',
    corpo: () => corpo(cinza, `${cabeca(cinza.pele, '94755a', '<path d="M65 62Q62 20 98 20Q128 20 128 46Q110 40 100 50Q94 66 82 74Q68 74 65 62Z" fill="#262d2c"/><path d="M113 66H124" stroke="#262d2c" stroke-width="3"/>')}${papel(`<path d="M66 122L74 88Q92 104 116 98L122 122Q92 134 66 122Z" fill="#5c6461"/>`, 2)}${braco(cinza)}`) },
]
