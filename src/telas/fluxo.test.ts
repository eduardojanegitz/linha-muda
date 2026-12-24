import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EventoTocador, Tocador } from '../audio/Tocador.ts'
import { Episodio } from '../jogo/Episodio.ts'
import type { Marcas } from '../jogo/marcas.ts'
import { PARADAS, PUXAO_MAXIMO, TOCA_COM, esticar, foiAvisado, marcarAvisado, paradaPerto, seguinte, type Passo, type Tela } from './fluxo.ts'

const andar = (de: Tela, passos: Passo[], avisado = false) => passos.reduce((t, p) => seguinte(t, p, avisado), de)

describe('fluxo das telas', () => {
  it('leva do ponto à viagem, com o aviso só na primeira vez', () => {
    expect(andar('ponto', ['avancar', 'avancar', 'avancar'])).toBe('aviso')
    expect(andar('ponto', ['avancar', 'avancar', 'avancar', 'avancar', 'avancar'])).toBe('viagem')
    expect(andar('ponto', ['avancar', 'avancar', 'avancar'], true)).toBe('cordinha')
  })
  it('continua a viagem salva direto do ponto', () => expect(andar('ponto', ['continuar'])).toBe('viagem'))
  it('volta à cordinha se o som for recusado, e só chega quem estava viajando', () => {
    expect(seguinte('viagem', 'recusou', true)).toBe('cordinha')
    expect(seguinte('viagem', 'chegou', true)).toBe('chegada')
    expect(seguinte('tempo', 'chegou', true)).toBe('tempo')
  })
  it('sempre permite voltar ao ponto', () => {
    for (const t of ['tempo', 'ensaio', 'aviso', 'cordinha', 'chegada'] as const) expect(andar(t, ['voltar', 'voltar', 'voltar', 'voltar'])).toBe('ponto')
  })
  it('segue sem armazenamento', () => {
    vi.stubGlobal('localStorage', { getItem() { throw new Error('x') }, setItem() { throw new Error('x') } })
    expect(() => marcarAvisado()).not.toThrow()
    expect(foiAvisado()).toBe(false)
  })
})

describe('gestos', () => {
  it('encaixa na parada mais perto', () => {
    expect([0, 0.3, 0.36, 0.6, 1].map((x) => paradaPerto(x).min)).toEqual([10, 10, 25, 25, 45])
    expect(PARADAS.filter((p) => p.pronta).map((p) => p.min)).toEqual([10])
  })
  it('a corda resiste, não passa do limite e toca com um puxão curto', () => {
    expect(esticar(-40)).toBe(0)
    expect(esticar(5000)).toBeLessThanOrEqual(PUXAO_MAXIMO)
    expect(esticar(25)).toBeLessThan(TOCA_COM)
    expect(esticar(100)).toBeGreaterThan(TOCA_COM)
  })
})

describe('episódio', () => {
  const m: Marcas = {
    id: 'x', titulo: 'x', arquivo: '/x.mp3', versao: '1', bytes: 1, duracao: 200, fim: 60, inicios: { inicio: 0 }, final: 'aqui', finais: { aqui: 'Aqui' },
    perguntas: [{ id: 'p', abre: 10, fecha: 20, sim: 's', nao: 'n' }],
    desvios: { s: { inicio: 70, fim: 78, limite: 83, retorno: 25 }, n: { inicio: 83, fim: 90, limite: 95, retorno: 25 } },
    trechos: { ensaio: { inicio: 100, fim: 120 }, 'ensaio-sim': { inicio: 125, fim: 140 }, 'ensaio-nao': { inicio: 145, fim: 160 } },
  }
  class Falso implements Tocador {
    posicao = 0; pulos: number[] = []; falhas = 0
    private o = new Set<(e: EventoTocador) => void>()
    async carregar(_u: string, _b: number, _c: unknown, p: (n: number) => void) { if (this.falhas-- > 0) throw new Error('rede'); p(1) }
    async tocar(de?: number) { if (de !== undefined) this.posicao = de; this.emitir({ tipo: 'tocou' }) }
    pausar() { this.emitir({ tipo: 'pausou' }) }
    irPara(s: number) { this.posicao = s; this.pulos.push(s) }
    ouvir(f: (e: EventoTocador) => void) { this.o.add(f); return () => this.o.delete(f) }
    descartar() {}
    emitir(e: EventoTocador) { for (const f of [...this.o]) f(e) }
    andar(s: number) { this.posicao = s; this.emitir({ tipo: 'posicao', segundos: s, origem: 'audio' }) }
  }
  beforeEach(() => {
    const g = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => g.get(k) ?? null, setItem: (k: string, v: string) => g.set(k, v), removeItem: (k: string) => g.delete(k) })
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => m }))
  })

  it('tenta baixar de novo depois de uma falha', async () => {
    const t = new Falso(); t.falhas = 1
    const e = new Episodio('x', t)
    await e.baixar(); expect(e.ler().download).toBe('erro')
    await e.baixar(); expect(e.ler()).toMatchObject({ download: 'pronto', progresso: 100 })
  })

  it('no ensaio, responde ao fone, repete o ambiente e não vira viagem', async () => {
    const t = new Falso(), e = new Episodio('x', t)
    await e.baixar(); await e.ensaiar()
    t.emitir({ tipo: 'comando', resposta: 'sim', comando: 'nexttrack' })
    t.andar(140.1)
    expect(t.pulos).toEqual([125, 109])
    expect(e.ler()).toMatchObject({ fase: 'parada', aceno: { quem: 'sim' } })
    e.pararEnsaio()
    t.emitir({ tipo: 'comando', resposta: 'nao', comando: 'previoustrack' })
    expect(e.ler().aceno).toBeNull()
  })

  it('avisa quando há pergunta, chega ao final e guarda a viagem de quem sai', async () => {
    const t = new Falso(), e = new Episodio('x', t)
    await e.baixar(); await e.comecar()
    t.andar(12); expect(e.ler().perguntando).toBe(true)
    e.pausar(); e.sair(); expect(e.ler()).toMatchObject({ fase: 'parada', temSalvo: true })
    await e.continuar(); expect(t.posicao).toBe(12)
    t.andar(21); t.andar(60.1)
    expect(e.ler()).toMatchObject({ fase: 'fim', final: 'aqui' }); expect(e.nomeDoFinal()).toBe('Aqui')
  })
})
