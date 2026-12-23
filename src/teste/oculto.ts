/** Mede se o áudio andou junto com o relógio enquanto a página esteve oculta. */
export interface Medida {
  relogio: number
  audio: number
  /** Maior intervalo sem o JavaScript rodar, em segundos. */
  maiorSilencioJs: number
  houvePausa: boolean
}

export class MedidorOculto {
  private inicio: { ms: number; posicao: number } | null = null
  private pulos = 0
  private ultimoSinal = 0
  private maior = 0
  private pausa = false

  get ativo(): boolean {
    return this.inicio !== null
  }

  comecar(ms: number, posicao: number): void {
    this.inicio = { ms, posicao }
    this.pulos = 0
    this.maior = 0
    this.pausa = false
    this.ultimoSinal = ms
  }

  sinal(ms: number): void {
    this.maior = Math.max(this.maior, ms - this.ultimoSinal)
    this.ultimoSinal = ms
  }

  pulou(de: number, para: number): void {
    this.pulos += para - de
  }

  pausou(): void {
    this.pausa = true
  }

  terminar(ms: number, posicao: number): Medida | null {
    if (!this.inicio) return null
    this.sinal(ms)
    const m: Medida = {
      relogio: (ms - this.inicio.ms) / 1000,
      audio: posicao - this.inicio.posicao - this.pulos,
      maiorSilencioJs: this.maior / 1000,
      houvePausa: this.pausa,
    }
    this.inicio = null
    return m
  }
}

export function veredito(m: Medida): string {
  if (m.houvePausa) return 'houve pausa nesse tempo, então a comparação não vale'
  const diferenca = m.relogio - m.audio
  // Cada pulo custa uma fração de segundo; 1,5 s separa isso de uma parada de verdade.
  return Math.abs(diferenca) <= 1.5 ? 'SEGUIU TOCANDO' : `PAROU ou travou por ${diferenca.toFixed(1)} s`
}
