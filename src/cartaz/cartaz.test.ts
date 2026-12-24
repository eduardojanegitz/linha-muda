import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Mola } from '../movimento/mola.ts'
import { marca } from '../marca.ts'
import { altura, tracar, vao, type Fio } from './fio.ts'
import { nomeEmSvg } from './nome.ts'
import { enquadrar } from './quadro.ts'

const fio: Fio = { postes: [-300, 30, 360, 690], topo: 400, cede: 90 }

describe('fio', () => {
  it('fica preso nos postes, com ou sem peso', () => {
    for (const p of fio.postes) for (const onde of [-200, 195, 500]) expect(altura(fio, p, onde)).toBeCloseTo(400)
  })
  it('cede mais no vão em que o ônibus está', () => {
    expect(altura(fio, 195, 195)).toBeCloseTo(490)
    expect(altura(fio, 195, -200)).toBeLessThan(440)
  })
  it('muda de vão sem dar tranco', () => {
    expect(Math.abs(altura(fio, 29.9, 29.9) - altura(fio, 30.1, 30.1))).toBeLessThan(1)
  })
  it('usa o último vão para quem está além dele', () => expect(vao(fio, 9999)).toEqual([360, 690]))
  it('é um traço só, que passa por baixo das duas rodas', () => {
    const d = tracar(fio, [[150, 480], [240, 482]])
    expect(d.match(/M/g)).toHaveLength(1)
    expect(d).toContain('150.0 480.0Q')
    expect(d).toContain('240.0 482.0Q')
    expect(d).not.toContain('NaN')
  })
  it('a corda vibra, não explode com quadro longo e para', () => {
    const corda = new Mola(0, 2600, 9)
    corda.empurrar(630)
    let maior = 0
    for (const dt of [0.016, 3, 0.4, 0.016]) maior = Math.max(maior, Math.abs(corda.passo(dt)))
    expect(maior).toBeLessThan(20)
    for (let i = 0; i < 240; i++) corda.passo(1 / 60)
    expect(Math.abs(corda.valor)).toBeLessThan(0.1)
  })
})

describe('quadro', () => {
  it.each([[390, 844], [390, 664], [375, 553], [844, 390], [1440, 900], [2560, 1080], [768, 1024]])('em %i × %i o ônibus cabe entre os postes e os morros cobrem a tela', (l, a) => {
    const q = enquadrar(l, a)
    const [, x1, x2] = q.fio.postes as [number, number, number, number]
    expect(q.onibus.l).toBeLessThan(x2 - x1)
    expect(q.morro * 1600).toBeGreaterThan(l + 80)
    // A base do poste some atrás do morro da frente.
    expect(q.fio.topo + q.poste * 650).toBeGreaterThan(q.perto)
  })
})

describe('desenho', () => {
  it('tem todas as letras do nome', () => expect(nomeEmSvg(marca.nome).match(/<path/g)).toHaveLength(marca.nome.replace(' ', '').length))
  it('tem todas as imagens que a cena pede', () => {
    const codigo = ['Cartaz.tsx', 'Dentro.tsx'].map((f) => readFileSync(`src/cartaz/${f}`, 'utf8')).join('')
    const nomes = [...codigo.matchAll(/arte\('([\w-]+)'\)/g)].map((m) => m[1]!)
    const gente = [...codigo.matchAll(/nome: '(\w+)', vao: \d(, gesto)?/g)].flatMap((m) => (m[2] ? [m[1]!, `${m[1]}-gesto`] : [m[1]!]))
    expect(nomes.length).toBeGreaterThan(9)
    for (const n of [...nomes, ...gente, 'morro-longe', 'morro-cidade', 'grao']) expect(existsSync(`public/arte/${n}.webp`), n).toBe(true)
  })
})
