import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CAUDA_DESVIO, CAUDA_FINAL, montar } from './montar.ts'
import { problemasDoRoteiro, type Roteiro } from './roteiro.ts'

const base = (): Roteiro => ({
  id: 'x', titulo: 'X', inicios: { a: 'comeco' },
  principal: [
    { tipo: 'ponto', id: 'comeco' }, { tipo: 'fala', id: 'oi', texto: 'Oi?' },
    { tipo: 'janela', pergunta: 'p', segundos: 8 }, { tipo: 'ponto', id: 'depois' }, { tipo: 'pausa', segundos: 3 },
  ],
  perguntas: { p: { sim: 's', nao: 'n' } },
  desvios: [
    { id: 's', retorno: 'depois', itens: [{ tipo: 'efeito', nome: 'sim' }, { tipo: 'fala', id: 'fs', texto: 'Sim.' }] },
    { id: 'n', retorno: 'depois', itens: [{ tipo: 'efeito', nome: 'nao' }] },
  ],
})

describe('validação', () => {
  it('aceita um roteiro correto e o do teste', () => {
    expect(problemasDoRoteiro(base())).toEqual([])
    expect(problemasDoRoteiro(JSON.parse(readFileSync('episodios/00-teste/roteiro.json', 'utf8')))).toEqual([])
  })

  const quebras: [string, (r: any) => void, string][] = [
    ['desvio sem retorno', (r) => delete r.desvios[0].retorno, 'O desvio "s" não tem retorno'],
    ['retorno inexistente', (r) => (r.desvios[0].retorno = 'nada'), 'não existe na linha principal'],
    ['retorno em círculo', (r) => (r.desvios[0].retorno = 'comeco'), 'em círculo'],
    ['janela vazia', (r) => (r.principal[2].segundos = 0), 'está vazia'],
    ['janela sem duração', (r) => delete r.principal[2].segundos, 'está vazia'],
    ['pergunta sem janela', (r) => r.principal.splice(2, 1), 'não tem janela'],
    ['resposta sem destino', (r) => delete r.perguntas.p.nao, 'não tem destino para "nao"'],
    ['destino inexistente', (r) => (r.perguntas.p.sim = 'z'), 'que não existe'],
    ['fala repetida', (r) => (r.desvios[0].itens[1].id = 'oi'), 'está repetida'],
    ['fala vazia', (r) => (r.principal[1].texto = ' '), 'sem texto'],
    ['efeito inexistente', (r) => (r.desvios[1].itens[0].nome = 'grito'), 'efeito "grito" não existe'],
    ['início inexistente', (r) => (r.inicios.a = 'z'), 'O início "a"'],
  ]
  it.each(quebras)('recusa %s', (_, quebrar, mensagem) => {
    const r = structuredClone(base())
    quebrar(r)
    expect(problemasDoRoteiro(r).join('\n')).toContain(mensagem)
  })
})

it('monta os desvios depois da linha principal, com folga de ambiente', () => {
  const p = montar(base(), () => 2, () => 0.5)
  expect(p.fim).toBe(13)
  expect(p.perguntas[0]).toMatchObject({ abre: 2, fecha: 10 })
  expect(p.desvios.s).toEqual({ inicio: 13 + CAUDA_FINAL, fim: 35.5, limite: 35.5 + CAUDA_DESVIO, retorno: 10 })
  expect(p.desvios.n!.inicio).toBe(p.desvios.s!.limite)
  expect(p.duracao).toBe(p.desvios.n!.limite)
  expect(CAUDA_DESVIO).toBeGreaterThanOrEqual(2)
})
