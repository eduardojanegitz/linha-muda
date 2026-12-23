/** O que o GSAP anima e a cena lê a cada quadro. Fora do React: muda 60 vezes por segundo. */
export const estado = {
  /** 0: longe, na rua. 1: parado no ponto. */
  chegada: 0,
  porta: 0,
  /** 0: câmera na calçada. 1: câmera no corredor. */
  entrada: 0,
  noite: 0,
  /** Para onde os olhos olham, de -1 a 1 na tela. */
  olhar: { x: 0, y: 0 },
  /** Momento do último toque ou movimento, em ms. */
  ultimoGesto: 0,
  /** Toques no ônibus que ainda não viraram pulinho. */
  cutucadas: 0,
}
