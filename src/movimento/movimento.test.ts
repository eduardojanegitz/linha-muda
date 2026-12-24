import { gsap } from 'gsap'
import { describe, expect, it } from 'vitest'
import { ABERTURA_EM, LIMITE, PLACA_DURA, PLACA_EM, criarAbertura, espera } from './abertura.ts'
import { Mola } from './mola.ts'

describe('mola', () => {
  it('passa do alvo e assenta', () => {
    const m = new Mola(0, 170, 9)
    m.alvo = 1
    let maior = 0
    for (let i = 0; i < 180; i++) maior = Math.max(maior, m.passo(1 / 60))
    expect(maior).toBeGreaterThan(1.1)
    expect(m.valor).toBeCloseTo(1, 2)
  })
  it('não explode depois de um quadro longo', () => {
    const m = new Mola(0, 260, 9)
    m.alvo = 1
    for (const dt of [5, 0.4, 0.001, 2, 1 / 60]) expect(Math.abs(m.passo(dt))).toBeLessThan(3)
  })
  it('dá o mesmo resultado a 60 e a 120 quadros', () => {
    const [a, b] = [new Mola(), new Mola()]
    a.alvo = b.alvo = 1
    for (let i = 0; i < 30; i++) a.passo(1 / 60)
    for (let i = 0; i < 60; i++) b.passo(1 / 120)
    expect(a.valor).toBeCloseTo(b.valor, 1)
  })
})

describe('abertura', () => {
  const inicio = () => ({ lua: 0, fio: 0, chegada: 0, luzes: 0 })
  it('só acende as janelas depois que o ônibus chegou', () => {
    const alvo = inicio()
    const t = criarAbertura(alvo).pause()
    t.seek(1.75)
    expect(alvo.luzes).toBe(0)
    expect(alvo.chegada).toBeGreaterThan(0.98)
    t.progress(1)
    expect(alvo).toMatchObject({ lua: 1, fio: 1, chegada: 1, luzes: 1 })
    gsap.globalTimeline.clear()
  })
  it('cabe em menos de 3 segundos', () => {
    expect(ABERTURA_EM + criarAbertura(inicio()).pause().duration()).toBeLessThan(LIMITE)
    expect(PLACA_EM + PLACA_DURA).toBeLessThan(LIMITE)
  })
  it('não espera se a página já demorou para carregar', () => {
    expect(espera(0.7, 0.2)).toBeCloseTo(0.5)
    expect(espera(0.7, 4)).toBe(0)
  })
})
