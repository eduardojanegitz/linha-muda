/** O que o GSAP anima e a cena lê a cada quadro, fora do React. */
export const estado = {
  lua: 0, fio: 0, chegada: 0, luzes: 0,
  /** 0: do lado de fora. 1: dentro do ônibus. */
  entrada: 0,
  olhar: { x: 0, y: 0 },
}
export const REPOUSO = { lua: 1, fio: 1, chegada: 1, luzes: 1 }
