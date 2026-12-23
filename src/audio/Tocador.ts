import type { Resposta } from '../jogo/marcas.ts'

export type EventoTocador =
  /** `origem` diz quem avisou: o próprio áudio ou o relógio de reserva. */
  | { tipo: 'posicao'; segundos: number; origem: 'audio' | 'relogio' }
  | { tipo: 'tocou' }
  | { tipo: 'pausou' }
  /** `comando` é o nome que o sistema entregou, como `nexttrack`. */
  | { tipo: 'comando'; resposta: Resposta; comando: string }
  /** Tempos em ms desde o pedido. `ateAvancar` é quando o áudio voltou a andar. */
  | { tipo: 'pulou'; de: number; para: number; ateBuscar: number | null; ateAvancar: number }
  | { tipo: 'aviso'; texto: string }

export interface Capa {
  titulo: string
  artista: string
  imagem: string
}

/**
 * Tudo o que o jogo sabe sobre tocar áudio. Se o Safari não der conta,
 * só a implementação muda, por uma nativa com Capacitor.
 */
export interface Tocador {
  readonly posicao: number
  /** Baixa o episódio inteiro. `progresso` vai de 0 a 1. */
  carregar(url: string, bytes: number, capa: Capa, progresso: (p: number) => void): Promise<void>
  /** Chame dentro do gesto da pessoa: o iOS exige. */
  tocar(de?: number): Promise<void>
  pausar(): void
  irPara(segundos: number): void
  ouvir(ouvinte: (e: EventoTocador) => void): () => void
  descartar(): void
}
