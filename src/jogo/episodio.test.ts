/** O episódio pronto: o que está no roteiro e nos tempos que vão para o ar. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { problemasDoRoteiro, type Item, type Roteiro } from '../../scripts/audio/roteiro.ts'
import type { Marcas, Resposta3 } from './marcas.ts'
import { avancar, finalDe, viagemParada, type EventoViagem, type Viagem } from './viagem.ts'

const m = JSON.parse(readFileSync('public/episodios/01/marcas.json', 'utf8')) as Marcas
const r = JSON.parse(readFileSync('episodios/01/roteiro.json', 'utf8')) as Roteiro
const tres: Resposta3[] = ['sim', 'nao', 'silencio']

/** Viaja do começo ao fim, um quarto de segundo por vez, respondendo no meio de cada janela. */
function viajar(respostas: Resposta3[]) {
  let v: Viagem = viagemParada, pos = 0, pulos = 0
  const receber = (e: EventoViagem) => {
    const [nova, efeitos] = avancar(v, e, m)
    v = nova
    for (const f of efeitos) if (f.tipo === 'irPara') { pos = f.posicao; pulos++ }
  }
  receber({ tipo: 'comecou', posicao: 0 })
  receber({ tipo: 'tocou' })
  for (let i = 0; i < 8000 && v.fase !== 'fim'; i++) {
    pos += 0.25
    const n = m.perguntas.findIndex((p) => pos >= p.abre + 4 && pos < p.fecha && !v.respostas[p.id])
    const dar = n < 0 ? undefined : respostas[n]
    if (!v.desvio && dar && dar !== 'silencio') receber({ tipo: 'comando', resposta: dar, posicao: pos })
    else receber({ tipo: 'posicao', posicao: pos })
  }
  return { v, pulos }
}

describe('A mulher do outro lado', () => {
  it('tem um roteiro sem problemas', () => expect(problemasDoRoteiro(r)).toEqual([]))

  it.each(tres.flatMap((a) => tres.flatMap((b) => tres.map((c) => [a, b, c] as const))))('%s, %s, %s dá no final certo', (a, b, c) => {
    const { v, pulos } = viajar([a, b, c])
    expect(v.fase).toBe('fim')
    expect(v.respostas).toEqual({ viu: a, ouve: b, confia: c })
    expect(finalDe(v.respostas, m)).toBe(c === 'sim' && b !== 'silencio' ? 'ai' : 'aqui')
    expect(pulos).toBe([a, b, c].filter((x) => x !== 'silencio').length * 2)
  })

  it('dura cerca de 10 minutos, com folga depois de cada desvio', () => {
    expect(m.fim).toBeGreaterThan(570)
    expect(m.fim).toBeLessThan(630)
    for (const d of Object.values(m.desvios)) expect(d.limite - d.fim).toBeGreaterThanOrEqual(2)
  })

  const falas = (itens: Item[]) => itens.flatMap((i) => (i.tipo === 'fala' ? [i.texto] : []))
  it('deixa escapar "aqui" uma única vez antes da última pergunta', () => {
    const ate = r.principal.findIndex((i) => i.tipo === 'janela' && i.pergunta === 'confia')
    const antes = [...falas(r.principal.slice(0, ate)), ...r.desvios.filter((d) => /^(viu|ouve)/.test(d.id)).flatMap((d) => falas(d.itens))]
    expect(antes.join(' ').match(/\bd?aqui\b/gi)).toHaveLength(1)
  })

  it('nunca manda descer, mudar de trajeto, olhar, seguir ou abordar alguém', () => {
    const ordens = /(?<!não )\b(desça|desce|olha|olhe|siga|segue|procura|procure|levante|muda de|mude|troca de|vá|vai até|saia|sai daí|fala com ele|pergunta pra ele|chega perto)\b/i
    for (const f of falas([...r.principal, ...r.desvios.flatMap((d) => d.itens)]).filter((f) => !/ele não olha/i.test(f))) expect(f).not.toMatch(ordens)
  })

  it('tem o ensaio inteiro depois da história', () => {
    const ultimo = Math.max(...Object.values(m.desvios).map((d) => d.limite))
    for (const t of ['ensaio', 'ensaio-sim', 'ensaio-nao']) expect(m.trechos![t]!.inicio).toBeGreaterThanOrEqual(ultimo)
  })
})
