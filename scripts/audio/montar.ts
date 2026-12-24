/** Põe cada item no tempo. Não gera som: recebe a duração dos sons e devolve a planta do arquivo. */
import type { Desvio, Pergunta, Trecho } from '../../src/jogo/marcas.ts'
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
  trechos: Record<string, Trecho>
  /** Onde há chiado de ligação. Vazio quando o roteiro não controla a linha. */
  linha: Trecho[]
  /** Onde o ambiente fica quase mudo. */
  baixo: Trecho[]
}

export function montar(
  r: Roteiro,
  duracaoFala: (id: string) => number,
  duracaoEfeito: (nome: Efeito) => number,
): Planta {
  const sons: Colocado[] = []
  const pontos: Record<string, number> = {}
  const perguntas: Pergunta[] = []
  const linha: Trecho[] = []
  const baixo: Trecho[] = []
  let baixou: number | null = null
  let t = 0
  let abriu: number | null = null
  const fechar = () => { if (abriu !== null) linha.push({ inicio: abriu, fim: t }); abriu = null }
  const controla = r.principal.some((i) => i.tipo === 'linha')

  const colocar = (itens: Item[]) => {
    for (const item of itens) {
      switch (item.tipo) {
        case 'fala': sons.push({ em: t, fala: item.id }); t += duracaoFala(item.id); break
        case 'efeito': sons.push({ em: t, efeito: item.nome }); t += duracaoEfeito(item.nome); break
        case 'pausa': t += item.segundos; break
        case 'ponto': pontos[item.id] = t; break
        case 'linha': if (item.aberta) abriu ??= t; else fechar(); break
        case 'ambiente': baixou ??= t; break
        case 'janela':
          perguntas.push({ id: item.pergunta, abre: t, fecha: t + item.segundos, ...r.perguntas[item.pergunta]! })
          t += item.segundos
      }
    }
  }

  colocar(r.principal)
  fechar()
  const fim = t
  t += CAUDA_FINAL

  const desvios: Record<string, Desvio> = {}
  for (const d of r.desvios) {
    const inicio = t
    // Todo desvio nasce dentro da ligação.
    if (controla) abriu = t
    colocar(d.itens)
    const fimDesvio = t
    // Depois de um final não pode haver risco de cair em outro desvio.
    t += d.final ? CAUDA_FINAL : CAUDA_DESVIO
    fechar()
    if (baixou !== null) baixo.push({ inicio: baixou, fim: t })
    baixou = null
    desvios[d.id] = { inicio, fim: fimDesvio, limite: t, retorno: pontos[d.retorno]!, ...(d.final && { final: d.final }) }
  }

  const trechos: Record<string, Trecho> = {}
  for (const p of r.trechos ?? []) {
    const inicio = t
    colocar(p.itens)
    trechos[p.id] = { inicio, fim: t }
    t += CAUDA_DESVIO
  }

  const inicios = Object.fromEntries(Object.entries(r.inicios).map(([n, p]) => [n, pontos[p]!]))
  return { sons, duracao: t, fim, inicios, perguntas, desvios, trechos, linha, baixo }
}
