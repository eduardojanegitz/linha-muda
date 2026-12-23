import { expect, it } from 'vitest'
import { SIMBOLOS, adaptar, apararSilencio, simbolos } from './kokoro.ts'

it('mantém a numeração do modelo', () => {
  // Amostra do tokenizer.json, com o primeiro e o último de vários grupos.
  const certos = { $: 0, '?': 6, '—': 9, ' ': 16, '\u0303': 17, I: 25, Y: 41, f: 48, h: 50, z: 68, æ: 72, ç: 78,
    ʤ: 82, ɜ: 87, ɡ: 92, ʝ: 103, ø: 116, œ: 120, ɾ: 125, ʧ: 133, ʊ: 135, ɤ: 140, ʎ: 143, ʔ: 148, ː: 158, '↘': 173, ᵻ: 177 }
  for (const [s, n] of Object.entries(certos)) expect([s, SIMBOLOS.get(s)]).toEqual([s, n])
  expect(SIMBOLOS.size).toBe(115)
})

it('adapta os fonemas do espeak ao modelo', () => {
  expect(adaptar('t^ʃˈiɐ  kˌoɲˈɛsy')).toBe('ʧˈiɐ kˌoɲˈɛsi')
  expect(adaptar('nˈãʊ̃')).toBe('nˈa\u0303ʊ\u0303')
  expect(() => simbolos('a#')).toThrow('não conhece')
})

it('apara o silêncio das pontas', () => {
  expect([...apararSilencio(new Float32Array([0, 0, 0, 0.5, 0, 0.5, 0, 0]), 0.01, 1)]).toEqual([0, 0.5, 0, 0.5, 0])
})
