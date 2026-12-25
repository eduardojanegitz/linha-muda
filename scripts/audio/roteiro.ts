import type { Destino } from '../../src/jogo/marcas.ts'

export const EFEITOS = ['aviso', 'sim', 'nao', 'chiado', 'solavanco', 'sino', 'tunel', 'freada', 'respiracao', 'desliga'] as const
/** Como a fala chega: pela ligação, sem telefone, ou pelo alto-falante do ônibus. */
export const SONS = ['telefone', 'perto', 'aviso'] as const
export type Som = (typeof SONS)[number]
export type Efeito = (typeof EFEITOS)[number]

export type Item =
  /** Mude a `tomada` para a voz interpretar a mesma fala de outro jeito. */
  | { tipo: 'fala'; id: string; texto: string; som?: Som; tomada?: number }
  | { tipo: 'pausa'; segundos: number }
  | { tipo: 'efeito'; nome: Efeito }
  | { tipo: 'ponto'; id: string }
  /** Liga ou desliga o chiado de fundo da ligação. */
  | { tipo: 'linha'; aberta: boolean }
  /** Daqui até o fim do desvio, o ônibus quase some. */
  | { tipo: 'ambiente'; nivel: 'baixo' }
  | { tipo: 'janela'; pergunta: string; segundos: number }

export interface Roteiro {
  id: string
  titulo: string
  /** Nome do início e o ponto da linha principal em que ele começa. */
  inicios: Record<string, string>
  /** Linha do silêncio: toca do início ao fim sem nenhum JavaScript. */
  principal: Item[]
  perguntas: Record<string, { sim: Destino; nao: Destino }>
  desvios: { id: string; retorno: string; final?: string; itens: Item[] }[]
  final?: string
  finais?: Record<string, string>
  trechos?: { id: string; itens: Item[] }[]
}

const objeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const texto = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const positivo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0

/** Devolve todos os problemas de uma vez, para corrigir o roteiro em uma passada. */
export function problemasDoRoteiro(r: unknown): string[] {
  if (!objeto(r)) return ['O roteiro precisa ser um objeto JSON.']
  const erros: string[] = []
  const falas = new Set<string>()
  const pontos = new Map<string, number>()
  const janelas = new Map<string, number>()

  if (!texto(r.id)) erros.push('Falta o "id" do episódio.')
  if (!texto(r.titulo)) erros.push('Falta o "titulo" do episódio.')

  const perguntas = objeto(r.perguntas) ? r.perguntas : {}
  const desvios = Array.isArray(r.desvios) ? (r.desvios as unknown[]) : []

  const verItens = (itens: unknown, onde: string, principal: boolean) => {
    if (!Array.isArray(itens) || itens.length === 0) {
      erros.push(`${onde} está sem itens.`)
      return
    }
    itens.forEach((item: unknown, i) => {
      const aqui = `${onde}, item ${i + 1}`
      if (!objeto(item)) return void erros.push(`${aqui}: não é um objeto.`)
      switch (item.tipo) {
        case 'fala':
          if (!texto(item.id) || !/^[a-z0-9-]+$/.test(item.id))
            erros.push(`${aqui}: a fala precisa de um "id" com letras minúsculas, números e hífen.`)
          else if (falas.has(item.id)) erros.push(`${aqui}: a fala "${item.id}" está repetida.`)
          else falas.add(item.id)
          if (!texto(item.texto)) erros.push(`${aqui}: a fala está sem texto.`)
          if (item.tomada !== undefined && !positivo(item.tomada)) erros.push(`${aqui}: a tomada precisa ser um número maior que zero.`)
          if (item.som !== undefined && !SONS.includes(item.som as Som)) erros.push(`${aqui}: o som "${String(item.som)}" não existe. Use: ${SONS.join(', ')}.`)
          break
        case 'pausa':
          if (!positivo(item.segundos)) erros.push(`${aqui}: a pausa precisa durar mais de zero.`)
          break
        case 'efeito':
          if (!EFEITOS.includes(item.nome as Efeito))
            erros.push(`${aqui}: o efeito "${String(item.nome)}" não existe. Use: ${EFEITOS.join(', ')}.`)
          break
        case 'ambiente':
          if (principal) erros.push(`${aqui}: o ambiente só pode baixar dentro de um desvio.`)
          if (item.nivel !== 'baixo') erros.push(`${aqui}: o nível do ambiente precisa ser "baixo".`)
          break
        case 'linha':
          if (typeof item.aberta !== 'boolean') erros.push(`${aqui}: a linha precisa dizer se está "aberta".`)
          break
        case 'ponto':
          if (!principal) erros.push(`${aqui}: pontos só podem ficar na linha principal.`)
          else if (!texto(item.id)) erros.push(`${aqui}: o ponto está sem "id".`)
          else if (pontos.has(item.id)) erros.push(`${aqui}: o ponto "${item.id}" está repetido.`)
          else pontos.set(item.id, i)
          break
        case 'janela':
          if (!principal) {
            erros.push(`${aqui}: janelas de resposta só podem ficar na linha principal.`)
            break
          }
          if (!texto(item.pergunta) || !Object.hasOwn(perguntas, item.pergunta))
            erros.push(`${aqui}: a janela aponta para a pergunta "${String(item.pergunta)}", que não existe.`)
          else if (janelas.has(item.pergunta))
            erros.push(`${aqui}: a pergunta "${item.pergunta}" já tem outra janela.`)
          else janelas.set(item.pergunta, i)
          if (!positivo(item.segundos))
            erros.push(`${aqui}: a janela de resposta "${String(item.pergunta)}" está vazia (0 segundos).`)
          break
        default:
          erros.push(`${aqui}: tipo "${String(item.tipo)}" desconhecido.`)
      }
    })
  }

  verItens(r.principal, 'Linha principal', true)

  const finais = objeto(r.finais) ? r.finais : {}
  const verFinal = (f: unknown, onde: string) => {
    if (f !== undefined && (!texto(f) || !texto(finais[f]))) erros.push(`${onde} termina no final "${String(f)}", que não existe em "finais".`)
  }
  verFinal(r.final, 'A linha principal')
  if (Array.isArray(r.trechos)) r.trechos.forEach((t: unknown, i) => {
    if (!objeto(t) || !texto(t.id)) return void erros.push(`Trecho ${i + 1}: falta o "id".`)
    verItens(t.itens, `Trecho "${t.id}"`, false)
  })

  const porId = new Map<string, Record<string, unknown>>()
  desvios.forEach((d, i) => {
    if (!objeto(d) || !texto(d.id)) return void erros.push(`Desvio ${i + 1}: falta o "id".`)
    if (porId.has(d.id)) erros.push(`O desvio "${d.id}" está repetido.`)
    porId.set(d.id, d)
    verItens(d.itens, `Desvio "${d.id}"`, false)
    verFinal(d.final, `O desvio "${d.id}"`)
    if (!texto(d.retorno)) erros.push(`O desvio "${d.id}" não tem retorno para a linha principal.`)
    else if (!pontos.has(d.retorno))
      erros.push(`O desvio "${d.id}" volta para o ponto "${d.retorno}", que não existe na linha principal.`)
  })

  const usados = new Set<string>()
  for (const [id, p] of Object.entries(perguntas)) {
    const janela = janelas.get(id)
    if (janela === undefined) erros.push(`A pergunta "${id}" não tem janela de resposta.`)
    for (const r of ['sim', 'nao'] as const) {
      const bruto = objeto(p) ? p[r] : undefined
      if (objeto(bruto)) {
        const antes = texto(bruto.se) ? janelas.get(bruto.se) : undefined
        if (antes === undefined || janela === undefined || antes >= janela)
          erros.push(`A pergunta "${id}", em "${r}", depende de "${String(bruto.se)}", que não é uma pergunta anterior.`)
        if (!Array.isArray(bruto.foi) || !bruto.foi.length || bruto.foi.some((x) => !['sim', 'nao', 'silencio'].includes(x as string)))
          erros.push(`A pergunta "${id}", em "${r}", precisa de "foi" com sim, nao ou silencio.`)
      }
     for (const destino of objeto(bruto) ? [bruto.vai, bruto.senao] : [bruto]) {
      if (!texto(destino)) {
        erros.push(`A pergunta "${id}" não tem destino para "${r}".`)
        continue
      }
      usados.add(destino)
      const desvio = porId.get(destino)
      if (!desvio) {
        erros.push(`A pergunta "${id}" leva "${r}" para o desvio "${destino}", que não existe.`)
        continue
      }
      const volta = texto(desvio.retorno) ? pontos.get(desvio.retorno) : undefined
      if (volta !== undefined && janela !== undefined && volta < janela)
        erros.push(`O desvio "${destino}" volta para antes da pergunta "${id}": a história entraria em círculo.`)
     }
    }
  }
  for (const id of porId.keys()) if (!usados.has(id)) erros.push(`Nenhuma pergunta leva ao desvio "${id}".`)

  const inicios = objeto(r.inicios) ? Object.entries(r.inicios) : []
  if (inicios.length === 0) erros.push('Falta pelo menos um início em "inicios".')
  for (const [nome, ponto] of inicios)
    if (!texto(ponto) || !pontos.has(ponto))
      erros.push(`O início "${nome}" aponta para o ponto "${String(ponto)}", que não existe.`)

  return erros
}
