/** Tempos do episódio, em segundos, gerados por `npm run audio`. */
export type Resposta = 'sim' | 'nao'

export interface Pergunta {
  id: string
  abre: number
  fecha: number
  /** Ids dos desvios. O silêncio não tem destino: a linha principal segue sozinha. */
  sim: string
  nao: string
}

export interface Desvio {
  inicio: number
  /** A partir daqui só há ambiente: é a hora de voltar. */
  fim: number
  /** Fim do ambiente de folga. Depois disso começa outro desvio. */
  limite: number
  retorno: number
}

export interface Marcas {
  id: string
  titulo: string
  arquivo: string
  /** Muda quando o áudio muda. Evita cache velho e salvamento de outra versão. */
  versao: string
  bytes: number
  duracao: number
  /** Fim da linha principal. Depois vêm a cauda de ambiente e os desvios. */
  fim: number
  inicios: Record<string, number>
  perguntas: Pergunta[]
  desvios: Record<string, Desvio>
}
