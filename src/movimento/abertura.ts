import { gsap } from 'gsap'

type Alvo = { lua: number; fio: number; chegada: number; luzes: number }

/** Segundos desde que a página abriu. O nome já está na tela; o resto se monta em volta dele. */
export const ABERTURA_EM = 0.25
export const PLACA_EM = 1.7
export const PLACA_DURA = 0.7
export const LIMITE = 3

/** A lua sobe, o fio se estica, o ônibus chega por ele e só então as janelas acendem. */
export function criarAbertura(alvo: Alvo): gsap.core.Timeline {
  return gsap.timeline()
    .to(alvo, { lua: 1, duration: 1.5, ease: 'power3.out' }, 0)
    .to(alvo, { fio: 1, duration: 0.7, ease: 'power2.inOut' }, 0.1)
    .to(alvo, { chegada: 1, duration: 1.35, ease: 'power3.out' }, 0.55)
    .to(alvo, { luzes: 1, duration: 0.6, ease: 'none' }, 1.8)
}

/** Quanto esperar para que a cena caia no tempo certo, dado há quanto tempo a página abriu. */
export const espera = (momento: number, agora: number) => Math.max(0, momento - agora)
