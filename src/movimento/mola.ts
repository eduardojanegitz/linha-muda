/** Mola amortecida. Passos fixos: um quadro longo não a faz explodir. */
export class Mola {
  valor: number
  alvo: number
  velocidade = 0
  private sobra = 0
  private rigidez: number
  private amortecimento: number

  constructor(valor = 0, rigidez = 170, amortecimento = 14) {
    this.valor = this.alvo = valor
    this.rigidez = rigidez
    this.amortecimento = amortecimento
  }

  empurrar(velocidade: number): void {
    this.velocidade += velocidade
  }

  passo(dt: number): number {
    const h = 1 / 240
    this.sobra += Math.min(dt, 0.1)
    while (this.sobra >= h) {
      this.velocidade += ((this.alvo - this.valor) * this.rigidez - this.velocidade * this.amortecimento) * h
      this.valor += this.velocidade * h
      this.sobra -= h
    }
    return this.valor
  }

  assentar(valor = this.alvo): void {
    this.valor = this.alvo = valor
    this.velocidade = 0
  }
}
