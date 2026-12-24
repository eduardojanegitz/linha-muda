/** Ordem das telas. Pura: não conhece React, cena nem áudio. */
export type Tela = 'ponto' | 'tempo' | 'ensaio' | 'aviso' | 'cordinha' | 'viagem' | 'chegada'
export type Passo =
  | 'avancar' | 'voltar'
  /** Retomar a viagem salva, direto do ponto. */
  | 'continuar'
  /** O navegador recusou começar o som. */
  | 'recusou'
  | 'chegou' | 'sair'

export function seguinte(tela: Tela, passo: Passo, jaAvisado: boolean): Tela {
  switch (passo) {
    case 'avancar':
      if (tela === 'ensaio') return jaAvisado ? 'cordinha' : 'aviso'
      return ({ ponto: 'tempo', tempo: 'ensaio', aviso: 'cordinha', cordinha: 'viagem', viagem: 'viagem', chegada: 'tempo' } as const)[tela]
    case 'voltar':
      return ({ ponto: 'ponto', tempo: 'ponto', ensaio: 'tempo', aviso: 'ensaio', cordinha: 'ensaio', viagem: 'viagem', chegada: 'ponto' } as const)[tela]
    case 'continuar': return tela === 'ponto' ? 'viagem' : tela
    case 'recusou': return tela === 'viagem' ? 'cordinha' : tela
    case 'chegou': return tela === 'viagem' ? 'chegada' : tela
    case 'sair': return tela === 'viagem' ? 'ponto' : tela
  }
}

const CHAVE = 'linha-muda:avisado'
export const foiAvisado = () => { try { return localStorage.getItem(CHAVE) === '1' } catch { return false } }
export const marcarAvisado = () => { try { localStorage.setItem(CHAVE, '1') } catch { /* o aviso volta na próxima vez */ } }

/** Paradas da linha, de 0 a 1 no comprimento do fio. */
export const PARADAS = [
  { min: 10, em: 0.17, pronta: true },
  { min: 25, em: 0.5, pronta: false },
  { min: 45, em: 0.83, pronta: false },
] as const
export const paradaPerto = (em: number) => PARADAS.reduce((a, b) => (Math.abs(b.em - em) < Math.abs(a.em - em) ? b : a))

/** Quanto a corda desce para o dedo: resiste mais quanto mais se puxa. */
export const PUXAO_MAXIMO = 190
export const TOCA_COM = 62
export const esticar = (dedo: number) => PUXAO_MAXIMO * (1 - Math.exp(-Math.max(0, dedo) / PUXAO_MAXIMO))
