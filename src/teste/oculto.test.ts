import { expect, it } from 'vitest'
import { MedidorOculto, veredito } from './oculto.ts'

it('desconta os pulos ao comparar o áudio com o relógio', () => {
  const m = new MedidorOculto()
  m.comecar(1000, 10)
  m.sinal(4000)
  m.pulou(20, 80)
  m.sinal(5000)
  const r = m.terminar(31000, 99.8)!
  expect(r).toMatchObject({ relogio: 30, maiorSilencioJs: 26, houvePausa: false })
  expect(r.audio).toBeCloseTo(29.8)
  expect(veredito(r)).toBe('SEGUIU TOCANDO')
})

it('acusa parada', () => {
  const m = new MedidorOculto()
  m.comecar(0, 10)
  expect(veredito(m.terminar(60000, 12)!)).toContain('PAROU')
})

it('não dá veredito quando houve pausa', () => {
  const m = new MedidorOculto()
  m.comecar(0, 10)
  m.pausou()
  expect(veredito(m.terminar(60000, 12)!)).toContain('não vale')
})
