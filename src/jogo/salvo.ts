import type { Marcas } from './marcas.ts'
import type { Viagem } from './viagem.ts'

const CHAVE = 'linha-muda:viagem'

interface Salvo {
  episodio: string
  versao: string
  viagem: Viagem
}

/** O armazenamento pode faltar (navegação privada, cota). O jogo segue sem ele. */
export function salvar(m: Marcas, viagem: Viagem): boolean {
  try {
    const s: Salvo = { episodio: m.id, versao: m.versao, viagem }
    localStorage.setItem(CHAVE, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}

/** Devolve `null` se não há viagem em aberto ou se o áudio mudou desde então. */
export function lerSalvo(m: Marcas): Viagem | null {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Partial<Salvo> | null
    const v = s?.viagem
    if (!v || s.episodio !== m.id || s.versao !== m.versao || v.fase === 'fim') return null
    if (!Number.isFinite(v.posicao) || typeof v.respostas !== 'object' || v.respostas === null) return null
    if (v.desvio && !m.desvios[v.desvio]) return null
    return { fase: 'pausada', posicao: v.posicao, desvio: v.desvio ?? null, respostas: v.respostas }
  } catch {
    return null
  }
}

export function apagarSalvo(): void {
  try {
    localStorage.removeItem(CHAVE)
  } catch { /* sem armazenamento, não há o que apagar */ }
}
