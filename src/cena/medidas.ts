/** Medidas do ônibus, com a frente em +x e a porta em +z. O chão é y = 0. */
export const CORPO = { x: 4.2, y: 2.6, z: 2.2, base: 0.42, raio: 0.44 }
export const JANELAS = [-1.42, -0.58, 0.26]
export const JANELA = { y: 1.98, l: 0.68, a: 0.78, r: 0.2 }
/** Uma delas não acende. */
export const JANELA_APAGADA = 0
export const PORTA = { x: 1.2, y: 1.48, l: 0.86, a: 1.8, r: 0.2 }
export const PARABRISA = { y: 2.06, l: 1.62, a: 0.86, r: 0.28 }
export const PISO = 0.62
export const FAIXA = 1.28

const v = (n: number) => n.toFixed(3)
const furo = (p: string, x: number, y: number, l: number, a: number, r: number) =>
  `sdf(${p}, vec2(${v(x)}, ${v(y)}), vec2(${v(l / 2)}, ${v(a / 2)}), ${v(r)}) < 0.0`

/** Abre as janelas, a porta e os vidros na lataria e na parede de dentro. */
export const FUROS = /* glsl */ `
  if (abs(vMassa.z) > 0.7) {
    ${JANELAS.map((x) => `if (${furo('vMassa.xy', x, JANELA.y, JANELA.l, JANELA.a, JANELA.r)}) discard;`).join('\n')}
    if (vMassa.z > 0.0 && ${furo('vMassa.xy', PORTA.x, PORTA.y, PORTA.l, PORTA.a, PORTA.r)}) discard;
    if (vMassa.z < 0.0 && ${furo('vMassa.xy', 1.1, JANELA.y, JANELA.l, JANELA.a, JANELA.r)}) discard;
  }
  if (abs(vMassa.x) > 1.75 && ${furo('vMassa.zy', 0, PARABRISA.y, PARABRISA.l, PARABRISA.a, PARABRISA.r)}) discard;`
