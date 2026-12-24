/** Máquina de estados da viagem. Pura: não conhece React, áudio nem armazenamento. */
import { escolher, type Marcas, type Resposta, type Resposta3 } from './marcas.ts'

export interface Viagem {
  fase: 'parada' | 'tocando' | 'pausada' | 'fim'
  posicao: number
  /** Desvio em que a pessoa está, ou `null` na linha principal. */
  desvio: string | null
  respostas: Record<string, Resposta3>
}

export type EventoViagem =
  | { tipo: 'comecou'; posicao: number }
  | { tipo: 'tocou' }
  | { tipo: 'pausou'; posicao: number }
  | { tipo: 'posicao'; posicao: number }
  | { tipo: 'comando'; resposta: Resposta; posicao: number }

export type MotivoIgnorado = 'fora da janela' | 'já respondida' | 'durante um desvio' | 'áudio parado'

export type Efeito =
  | { tipo: 'irPara'; posicao: number; motivo: 'escolha' | 'retorno' }
  | { tipo: 'pausar' }
  | { tipo: 'salvar' }
  | { tipo: 'aceito'; pergunta: string; resposta: Resposta }
  | { tipo: 'ignorado'; motivo: MotivoIgnorado }

export const viagemParada: Viagem = { fase: 'parada', posicao: 0, desvio: null, respostas: {} }

export function avancar(v: Viagem, e: EventoViagem, m: Marcas): [Viagem, Efeito[]] {
  switch (e.tipo) {
    case 'comecou':
      return [{ ...viagemParada, posicao: e.posicao }, []]

    case 'tocou':
      // Depois do fim só existem os desvios: o play da tela de bloqueio não pode entrar neles.
      return v.fase === 'fim' ? [v, [{ tipo: 'pausar' }]] : [{ ...v, fase: 'tocando' }, []]

    case 'pausou':
      return v.fase === 'tocando'
        ? [{ ...v, fase: 'pausada', posicao: e.posicao }, [{ tipo: 'salvar' }]]
        : [v, []]

    case 'comando':
      return responder(v, e.resposta, e.posicao, m)

    case 'posicao':
      return v.fase === 'tocando' ? andar(v, e.posicao, m) : [v, []]
  }
}

function responder(v: Viagem, resposta: Resposta, posicao: number, m: Marcas): [Viagem, Efeito[]] {
  const ignorar = (motivo: MotivoIgnorado): [Viagem, Efeito[]] => [v, [{ tipo: 'ignorado', motivo }]]
  if (v.fase !== 'tocando') return ignorar('áudio parado')
  if (v.desvio) return ignorar('durante um desvio')
  const p = m.perguntas.find((p) => posicao >= p.abre && posicao < p.fecha)
  if (!p) return ignorar('fora da janela')
  if (v.respostas[p.id]) return ignorar('já respondida')

  const desvio = escolher(p[resposta], v.respostas)
  const destino = m.desvios[desvio]!.inicio
  return [
    { ...v, desvio, posicao: destino, respostas: { ...v.respostas, [p.id]: resposta } },
    [
      { tipo: 'irPara', posicao: destino, motivo: 'escolha' },
      { tipo: 'aceito', pergunta: p.id, resposta },
      { tipo: 'salvar' },
    ],
  ]
}

function andar(v: Viagem, posicao: number, m: Marcas): [Viagem, Efeito[]] {
  if (v.desvio) {
    const d = m.desvios[v.desvio]!
    if (posicao >= d.fim)
      return [
        { ...v, desvio: null, posicao: d.retorno },
        [{ tipo: 'irPara', posicao: d.retorno, motivo: 'retorno' }, { tipo: 'salvar' }],
      ]
    // O sistema arrastou a posição para fora do desvio: a linha principal reassume.
    if (posicao >= d.inicio - 0.5) return [{ ...v, posicao }, []]
    v = { ...v, desvio: null }
  }

  if (posicao >= m.fim)
    return [{ ...v, fase: 'fim', posicao: m.fim }, [{ tipo: 'pausar' }, { tipo: 'salvar' }]]

  // Só conta como silêncio a janela que a pessoa atravessou, e não a que ficou antes do início escolhido.
  const calada = m.perguntas.find((p) => !v.respostas[p.id] && v.posicao < p.fecha && posicao >= p.fecha)
  if (calada)
    return [{ ...v, posicao, respostas: { ...v.respostas, [calada.id]: 'silencio' } }, [{ tipo: 'salvar' }]]

  return [{ ...v, posicao }, []]
}

/** Id do final em que as respostas dão. A última pergunta que leva a um final é a que vale. */
export function finalDe(respostas: Viagem['respostas'], m: Marcas): string | undefined {
  let final = m.final
  for (const p of m.perguntas) {
    const r = respostas[p.id]
    if (r === 'sim' || r === 'nao') final = m.desvios[escolher(p[r], respostas)]!.final ?? final
  }
  return final
}
