import { gsap } from 'gsap'
import { describe, expect, it } from 'vitest'
import { CAMINHO, PARADA } from '../lettering/caminho.ts'
import { LIMITE, ONIBUS_EM, PLACA_DURA, PLACA_EM, criarAbertura, espera } from './abertura.ts'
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
  it('só abre a porta depois que o ônibus parou', () => {
    const alvo = { chegada: 0, porta: 0 }
    const t = criarAbertura(alvo).pause()
    t.seek(1.3)
    expect(alvo.porta).toBe(0)
    t.progress(1)
    expect(alvo).toMatchObject({ chegada: 1, porta: 1 })
    gsap.globalTimeline.clear()
  })
  it('cabe em menos de 3 segundos', () => {
    expect(ONIBUS_EM + criarAbertura({ chegada: 0, porta: 0 }).pause().duration()).toBeLessThan(LIMITE)
    expect(PLACA_EM + PLACA_DURA).toBeLessThan(LIMITE)
  })
  it('não espera se a página já demorou para carregar', () => {
    expect(espera(0.7, 0.2)).toBeCloseTo(0.5)
    expect(espera(0.7, 4)).toBe(0)
  })
})

describe('lettering', () => {
  it('é um traço só, sem levantar a caneta', () => {
    expect(CAMINHO.match(/M/g)).toHaveLength(1)
    expect(CAMINHO).toMatch(/^M[-\d. ]+(C[-\d. ]+)+$/)
  })
  it('deixa a parada do "i" fora do traço', () => expect(PARADA[1]).toBeLessThan(-120))
})
