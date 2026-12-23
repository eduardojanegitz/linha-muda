const CHAVE = 'linha-muda:registro'
const LIMITE = 800

/** Registro em texto, salvo a cada linha para sobreviver se o iOS encerrar o app. */
export class Registro {
  linhas: readonly string[] = []
  private ouvintes = new Set<() => void>()

  constructor() {
    try {
      const l: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]')
      if (Array.isArray(l)) this.linhas = l.filter((x): x is string => typeof x === 'string')
    } catch { /* começa vazio */ }
  }

  anotar = (texto: string): void => {
    const agora = new Date()
    const hora = `${agora.toLocaleTimeString('pt-BR')}.${String(agora.getMilliseconds()).padStart(3, '0')}`
    this.trocar([...this.linhas, `${hora}  ${texto}`].slice(-LIMITE))
  }

  limpar = (): void => this.trocar([])

  assinar = (f: () => void): (() => void) => {
    this.ouvintes.add(f)
    return () => this.ouvintes.delete(f)
  }

  ler = (): readonly string[] => this.linhas

  private trocar(linhas: readonly string[]): void {
    this.linhas = linhas
    try {
      localStorage.setItem(CHAVE, JSON.stringify(linhas))
    } catch { /* continua só na memória */ }
    for (const f of this.ouvintes) f()
  }
}
