import { gsap } from 'gsap'

type Alvo = { chegada: number; porta: number }

/** Segundos desde que a página abriu em que o ônibus começa a chegar, com o lettering ainda se escrevendo. */
export const ONIBUS_EM = 0.7
/** O botão não depende do 3D: aparece mesmo que o ônibus se atrase. */
export const PLACA_EM = 2.05
export const PLACA_DURA = 0.75
export const LIMITE = 3

/** O ônibus chega, freia e só então abre a porta. O balanço da freada é a mola que faz. */
export function criarAbertura(alvo: Alvo): gsap.core.Timeline {
  return gsap.timeline()
    .to(alvo, { chegada: 1, duration: 1.4, ease: 'power3.out' }, 0)
    .to(alvo, { porta: 1, duration: 0.5, ease: 'back.out(1.4)' }, 1.45)
}

/** Quanto esperar para que a chegada caia no tempo certo, dado há quanto tempo a página abriu. */
export const espera = (momento: number, agora: number) => Math.max(0, momento - agora)
