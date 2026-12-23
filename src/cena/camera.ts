import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { PORTA } from './medidas.ts'

/** Quanto a rua está virada: mostra a cara do ônibus e a porta ao mesmo tempo. */
export const VIRADA = -0.88

const giro = new Vector3(0, 1, 0)
const naRua = (x: number, y: number, z: number) => new Vector3(x, y, z).applyAxisAngle(giro, VIRADA)

/** Na horizontal, o nome fica à esquerda e o ônibus à direita. Fração da largura. */
export const DESVIO = 0.2
export const deitada = (aspecto: number) => aspecto > 1.05

export interface Enquadramento { fov: number; desvio: number; posicao: CatmullRomCurve3; alvo: CatmullRomCurve3 }

/** O ônibus precisa caber na largura do celular e deixar o alto da tela para o lettering. */
export function enquadrar(aspecto: number): Enquadramento {
  const fov = 28
  const meia = Math.tan(MathUtils.degToRad(fov / 2))
  const larga = deitada(aspecto)
  const distancia = larga ? Math.max(12.6 / (2 * meia * aspecto), 6.7 / (2 * meia)) : Math.max(6.15 / (2 * meia * aspecto), 8.6 / (2 * meia))
  // Altura do mundo que cabe na tela: decide o quanto o alvo sobe para o ônibus descer.
  const altura = 2 * meia * distancia
  const alvo = new Vector3(-0.2, 1.55 + altura * (larga ? 0.035 : 0.125), 0)
  const elevacao = 0.13
  const inicio = new Vector3(0, alvo.y + Math.sin(elevacao) * distancia, Math.cos(elevacao) * distancia)
  return {
    fov,
    desvio: larga ? DESVIO : 0,
    posicao: new CatmullRomCurve3([
      inicio, naRua(PORTA.x + 0.5, 2.0, 5.2), naRua(PORTA.x, 1.86, 1.7), naRua(PORTA.x + 0.12, 1.86, 0.55), naRua(1.62, 1.88, 0.04),
    ], false, 'centripetal'),
    alvo: new CatmullRomCurve3([
      alvo, naRua(PORTA.x, 1.6, 1), naRua(PORTA.x - 0.15, 1.6, -0.5), naRua(-0.6, 1.6, -0.35), naRua(-1.9, 1.5, 0),
    ], false, 'centripetal'),
  }
}
export const FOV_DENTRO = 74
