/** Põe cada item no tempo. Não gera som: recebe a duração dos sons e devolve a planta do arquivo. */
import type { Desvio, Pergunta } from '../../src/jogo/marcas.ts'
import type { Efeito, Item, Roteiro } from './roteiro.ts'

/** Ambiente depois do fim, para o JavaScript ter tempo de pausar antes dos desvios. */
export const CAUDA_FINAL = 20
/** Ambiente depois de cada desvio. O mínimo pedido é 2 s; a folga extra cobre atraso com tela bloqueada. */
export const CAUDA_DESVIO = 5

export type Colocado = { em: number } & ({ fala: string } | { efeito: Efeito })

export interface Planta {
  sons: Colocado[]
  duracao: number
  fim: number
  inicios: Record<string, number>
  perguntas: Pergunta[]
  desvios: Record<string, Desvio>
}

export function montar(
  r: Roteiro,
  duracaoFala: (id: string) => number,
  duracaoEfeito: (nome: Efeito) => number,
): Planta {
  const sons: Colocado[] = []
  const pontos: Record<string, number> = {}
  const perguntas: Pergunta[] = []
  let t = 0

  const colocar = (itens: Item[]) => {
    for (const item of itens) {
      switch (item.tipo) {
        case 'fala': sons.push({ em: t, fala: item.id }); t += duracaoFala(item.id); break
        case 'efeito': sons.push({ em: t, efeito: item.nome }); t += duracaoEfeito(item.nome); break
        case 'pausa': t += item.segundos; break
        case 'ponto': pontos[item.id] = t; break
        case 'janela':
          perguntas.push({ id: item.pergunta, abre: t, fecha: t + item.segundos, ...r.perguntas[item.pergunta]! })
          t += item.segundos
      }
    }
  }

  colocar(r.principal)
  const fim = t
  t += CAUDA_FINAL

  const desvios: Record<string, Desvio> = {}
  for (const d of r.desvios) {
    const inicio = t
    colocar(d.itens)
    const fimDesvio = t
    t += CAUDA_DESVIO
    desvios[d.id] = { inicio, fim: fimDesvio, limite: t, retorno: pontos[d.retorno]! }
  }

  const inicios = Object.fromEntries(Object.entries(r.inicios).map(([n, p]) => [n, pontos[p]!]))
  return { sons, duracao: t, fim, inicios, perguntas, desvios }
}
