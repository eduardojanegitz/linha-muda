/** O que o GSAP anima e a cena lê a cada quadro, fora do React. */
export const estado = {
  lua: 0, fio: 0, chegada: 0, luzes: 0,
  /** 0: do lado de fora. 1: dentro do ônibus. */
  entrada: 0,
  /** Para onde a câmera olha dentro do ônibus, no desenho de 1600 × 844. `y` é a altura que fica parada no zoom. */
  camera: { x: 800, y: 0, z: 1 },
  /** Quantas das 8 fileiras de luz já apagaram. */
  escuro: 0,
  olhar: { x: 0, y: 0 },
}
export const REPOUSO = { lua: 1, fio: 1, chegada: 1, luzes: 1 }
