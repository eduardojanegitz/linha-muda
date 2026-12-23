import { beforeEach, expect, it, vi } from 'vitest'
import type { EventoTocador, Tocador } from '../audio/Tocador.ts'
import type { Marcas } from './marcas.ts'
import { Partida } from './Partida.ts'

const m: Marcas = {
  id: 'x', titulo: 'x', arquivo: '', versao: '1', bytes: 1, duracao: 100, fim: 60, inicios: { curto: 5 },
  perguntas: [{ id: 'p', abre: 10, fecha: 20, sim: 's', nao: 'n' }],
  desvios: { s: { inicio: 70, fim: 78, limite: 83, retorno: 25 }, n: { inicio: 83, fim: 90, limite: 95, retorno: 25 } },
}

class TocadorFalso implements Tocador {
  posicao = 0
  pulos: number[] = []
  private o = new Set<(e: EventoTocador) => void>()
  async carregar() {}
  async tocar(de?: number) { if (de !== undefined) this.posicao = de; this.emitir({ tipo: 'tocou' }) }
  pausar() { this.emitir({ tipo: 'pausou' }) }
  irPara(s: number) { this.posicao = s; this.pulos.push(s) }
  ouvir(f: (e: EventoTocador) => void) { this.o.add(f); return () => this.o.delete(f) }
  descartar() {}
  emitir(e: EventoTocador) { for (const f of this.o) f(e) }
  andar(s: number) { this.posicao = s; this.emitir({ tipo: 'posicao', segundos: s, origem: 'audio' }) }
}

let guardado: Map<string, string>
beforeEach(() => {
  guardado = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => guardado.set(k, v),
    removeItem: (k: string) => guardado.delete(k),
  })
})
const nova = (marcas = m) => { const t = new TocadorFalso(); return { t, p: new Partida(t, marcas, () => {}) } }

it('pula no mesmo instante do comando do fone e volta ao fim do desvio', async () => {
  const { t, p } = nova()
  await p.comecar('curto')
  t.andar(12)
  t.emitir({ tipo: 'comando', resposta: 'sim', comando: 'nexttrack' })
  expect(t.pulos).toEqual([70])
  t.andar(78.1)
  expect(t.pulos).toEqual([70, 25])
})

it('reabre o app no meio de um desvio e ainda volta para a linha principal', async () => {
  const a = nova()
  await a.p.comecar('curto')
  a.t.andar(12)
  a.p.responder('nao')
  a.t.andar(86)
  a.t.pausar()

  const b = nova()
  await b.p.continuar()
  expect(b.t.posicao).toBe(86)
  b.t.andar(90)
  expect(b.t.pulos).toEqual([25])
  expect(b.p.viagem.respostas).toEqual({ p: 'nao' })
})

it('não continua uma viagem salva com outra versão do áudio', async () => {
  const a = nova()
  await a.p.comecar('curto')
  a.t.andar(12)
  a.t.pausar()
  expect(() => nova({ ...m, versao: '2' }).p.continuar()).toThrow('Não há viagem')
})

it('segue jogando quando o armazenamento falha', async () => {
  vi.stubGlobal('localStorage', {
    getItem() { throw new Error('bloqueado') }, setItem() { throw new Error('cheio') }, removeItem() { throw new Error('bloqueado') },
  })
  const { t, p } = nova()
  await p.comecar('curto')
  t.andar(12)
  p.responder('sim')
  expect(t.pulos).toEqual([70])
})
