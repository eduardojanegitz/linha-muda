import { describe, expect, it } from 'vitest'
import type { Marcas } from './marcas.ts'
import { avancar, viagemParada, type EventoViagem, type Viagem } from './viagem.ts'

const m: Marcas = {
  id: 'x', titulo: 'x', arquivo: '', versao: '1', bytes: 1, duracao: 100, fim: 60, inicios: { curto: 0 },
  perguntas: [{ id: 'p', abre: 10, fecha: 20, sim: 's', nao: 'n' }],
  desvios: { s: { inicio: 70, fim: 78, limite: 83, retorno: 25 }, n: { inicio: 83, fim: 90, limite: 95, retorno: 25 } },
}
const tocando: Viagem = { ...viagemParada, fase: 'tocando' }
const seguir = (v: Viagem, ...es: EventoViagem[]) => {
  let efeitos: ReturnType<typeof avancar>[1] = []
  for (const e of es) [v, efeitos] = avancar(v, e, m)
  return { v, efeitos }
}
const pos = (posicao: number): EventoViagem => ({ tipo: 'posicao', posicao })
const cmd = (resposta: 'sim' | 'nao', posicao: number): EventoViagem => ({ tipo: 'comando', resposta, posicao })

describe('viagem', () => {
  it.each([['sim', 70], ['nao', 83]] as const)('leva "%s" ao desvio certo, com o pulo como primeiro efeito', (r, destino) => {
    const { v, efeitos } = seguir(tocando, cmd(r, 12))
    expect(efeitos[0]).toEqual({ tipo: 'irPara', posicao: destino, motivo: 'escolha' })
    expect(v.respostas).toEqual({ p: r })
  })

  it('no silêncio, registra e não mexe no áudio', () => {
    const { v, efeitos } = seguir(tocando, pos(19), pos(20.2))
    expect(v.respostas).toEqual({ p: 'silencio' })
    expect(efeitos).toEqual([{ tipo: 'salvar' }])
  })

  it('não inventa silêncio para pergunta anterior ao início escolhido', () => {
    expect(seguir(viagemParada, { tipo: 'comecou', posicao: 30 }, { tipo: 'tocou' }, pos(31)).v.respostas).toEqual({})
  })

  it.each([9.9, 20])('ignora comando fora da janela (%s s)', (t) => {
    const { v, efeitos } = seguir(tocando, cmd('sim', t))
    expect(efeitos).toEqual([{ tipo: 'ignorado', motivo: 'fora da janela' }])
    expect(v).toEqual(tocando)
  })

  it('ignora um segundo comando durante o desvio', () => {
    expect(seguir(tocando, cmd('sim', 12), cmd('nao', 71)).efeitos).toEqual([{ tipo: 'ignorado', motivo: 'durante um desvio' }])
  })

  it('ignora pergunta já respondida, se a posição voltar', () => {
    expect(seguir(tocando, cmd('sim', 12), pos(78), cmd('nao', 13)).efeitos)
      .toEqual([{ tipo: 'ignorado', motivo: 'já respondida' }])
  })

  it('ignora comando com o áudio pausado', () => {
    expect(seguir(tocando, { tipo: 'pausou', posicao: 12 }, cmd('sim', 12)).efeitos)
      .toEqual([{ tipo: 'ignorado', motivo: 'áudio parado' }])
  })

  it('volta do desvio uma única vez e só no fim dele', () => {
    const antes = seguir(tocando, cmd('sim', 12), pos(77.9))
    expect(antes.efeitos).toEqual([])
    const volta = seguir(antes.v, pos(78.3))
    expect(volta.efeitos[0]).toEqual({ tipo: 'irPara', posicao: 25, motivo: 'retorno' })
    expect(volta.v.desvio).toBeNull()
    expect(seguir(volta.v, pos(25.1)).efeitos).toEqual([])
  })

  it('para no fim, e o play da tela de bloqueio não entra nos desvios', () => {
    const { v, efeitos } = seguir(tocando, pos(60.2))
    expect(v.fase).toBe('fim')
    expect(efeitos[0]).toEqual({ tipo: 'pausar' })
    expect(seguir(v, { tipo: 'pausou', posicao: 60.3 }).v.fase).toBe('fim')
    expect(seguir(v, { tipo: 'tocou' }).efeitos).toEqual([{ tipo: 'pausar' }])
  })

  it('pausa dentro do desvio, salva e continua de onde estava', () => {
    const { v, efeitos } = seguir(tocando, cmd('nao', 12), { tipo: 'pausou', posicao: 86 })
    expect(efeitos).toEqual([{ tipo: 'salvar' }])
    expect(v).toMatchObject({ fase: 'pausada', posicao: 86, desvio: 'n', respostas: { p: 'nao' } })
    expect(seguir(v, { tipo: 'tocou' }, pos(90)).efeitos[0]).toMatchObject({ motivo: 'retorno' })
  })

  it('se o sistema arrastar para fora do desvio, a linha principal reassume', () => {
    expect(seguir(tocando, cmd('sim', 12), pos(40)).v.desvio).toBeNull()
  })
})
