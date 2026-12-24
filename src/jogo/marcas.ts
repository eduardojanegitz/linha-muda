/** Tempos do episódio, em segundos, gerados por `npm run audio`. */
export type Resposta = 'sim' | 'nao'
export type Resposta3 = Resposta | 'silencio'

/** Id de um desvio, ou uma escolha entre dois conforme o que a pessoa respondeu antes. */
export type Destino = string | { se: string; foi: Resposta3[]; vai: string; senao: string }

/** Pergunta que a pessoa não chegou a ouvir conta como silêncio. */
export const escolher = (d: Destino, respostas: Record<string, Resposta3>): string =>
  typeof d === 'string' ? d : d.foi.includes(respostas[d.se] ?? 'silencio') ? d.vai : d.senao

export interface Trecho { inicio: number; fim: number }

export interface Pergunta {
  id: string
  abre: number
  fecha: number
  /** Ids dos desvios. O silêncio não tem destino: a linha principal segue sozinha. */
  sim: Destino
  nao: Destino
}

export interface Desvio {
  inicio: number
  /** A partir daqui só há ambiente: é a hora de voltar. */
  fim: number
  /** Fim do ambiente de folga. Depois disso começa outro desvio. */
  limite: number
  retorno: number
  /** Quem passa por aqui termina neste final. */
  final?: string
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
  /** Final da linha principal, que é o do silêncio, e o nome de cada um. */
  final?: string
  finais?: Record<string, string>
  /** Partes fora da história, como o ensaio do fone. */
  trechos?: Record<string, Trecho>
}
