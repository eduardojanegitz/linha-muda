/** Uso: npm run audio            gera todos os episódios
 *       npm run audio -- 00-teste gera só um */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Marcas } from '../../src/jogo/marcas.ts'
import { montar } from './montar.ts'
import { prepararElenco, type Pedido } from './qwen.ts'
import { problemasDoRoteiro, type Item, type Roteiro } from './roteiro.ts'
import { TAXA, efeito, somar, somarAmbiente } from './som.ts'
import { ffmpeg, paraFloat, voz, type Origem } from './vozes.ts'

const RAIZ = resolve(import.meta.dirname, '../..')
const KBPS = 64

async function gerar(episodio: string): Promise<void> {
  const pasta = join(RAIZ, 'episodios', episodio)
  const caminho = join(pasta, 'roteiro.json')
  if (!existsSync(caminho)) throw new Error(`Não encontrei episodios/${episodio}/roteiro.json.`)

  let bruto: unknown
  try {
    bruto = JSON.parse(readFileSync(caminho, 'utf8'))
  } catch (e) {
    throw new Error(`episodios/${episodio}/roteiro.json não é um JSON válido: ${(e as Error).message}`)
  }
  const problemas = problemasDoRoteiro(bruto)
  if (problemas.length) throw new Error(`O roteiro "${episodio}" tem problemas:\n${problemas.map((p) => `  - ${p}`).join('\n')}`)
  const roteiro = bruto as Roteiro

  const falas = [...roteiro.principal, ...roteiro.desvios.flatMap((d) => d.itens), ...(roteiro.trechos ?? []).flatMap((t) => t.itens)]
    .filter((i): i is Extract<Item, { tipo: 'fala' }> => i.tipo === 'fala')
  const gravacao = (id: string) => join(pasta, 'vozes', `${id}.wav`)
  const pedido = (f: (typeof falas)[number]): Pedido => ({ texto: f.texto, som: f.som ?? 'telefone', tomada: f.tomada ?? 1 })
  const doElenco = await prepararElenco(pasta, falas.filter((f) => !existsSync(gravacao(f.id))).map(pedido))
  const sons = new Map<string, Float32Array>()
  const origens = new Map<Origem, number>()
  const fila = [...falas]
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f = fila.shift(); f; f = fila.shift()) {
      const v = await voz(gravacao(f.id), f.texto, f.som, doElenco(pedido(f)))
      sons.set(f.id, v.som)
      origens.set(v.origem, (origens.get(v.origem) ?? 0) + 1)
    }
  }))

  const planta = montar(roteiro, (id) => sons.get(id)!.length / TAXA, (nome) => efeito(nome).length / TAXA)
  const pista = new Float32Array(Math.ceil(planta.duracao * TAXA))
  somarAmbiente(pista, planta.linha, planta.baixo)
  for (const s of planta.sons)
    somar(pista, 'fala' in s ? sons.get(s.fala)! : efeito(s.efeito), Math.round(s.em * TAXA))
  for (let i = 0; i < pista.length; i++) pista[i] = Math.max(-0.89, Math.min(0.89, pista[i]!))

  const destino = join(RAIZ, 'public', 'episodios', episodio)
  mkdirSync(destino, { recursive: true })
  const mp3 = join(destino, 'episodio.mp3')
  await ffmpeg(
    ['-f', 'f32le', '-ar', String(TAXA), '-ac', '1', '-i', 'pipe:0',
      '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', `${KBPS}k`, '-abr', '0', mp3],
    new Uint8Array(pista.buffer),
  )

  // Confere o arquivo pronto, e não só o que foi pedido ao ffmpeg.
  const real = paraFloat(await ffmpeg(['-i', mp3, '-f', 'f32le', '-ac', '1', '-ar', String(TAXA), 'pipe:1'])).length / TAXA
  if (Math.abs(real - planta.duracao) > 0.1)
    throw new Error(`O MP3 saiu com ${real.toFixed(2)} s, mas o roteiro soma ${planta.duracao.toFixed(2)} s.`)

  const conteudo = readFileSync(mp3)
  const { sons: _sons, linha: _linha, baixo: _baixo, ...tempos } = planta
  const marcas: Marcas = {
    id: roteiro.id,
    titulo: roteiro.titulo,
    arquivo: `/episodios/${episodio}/episodio.mp3`,
    versao: createHash('sha256').update(conteudo).update(JSON.stringify(tempos)).digest('hex').slice(0, 8),
    bytes: conteudo.length,
    ...tempos,
    ...(roteiro.final && { final: roteiro.final, finais: roteiro.finais }),
  }
  const arredondar = (_: string, v: unknown) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)
  writeFileSync(join(destino, 'marcas.json'), JSON.stringify(marcas, arredondar, 2) + '\n')
  console.log(
    `${episodio}: ${real.toFixed(1)} s, ${(conteudo.length / 1e6).toFixed(2)} MB, ` +
    `falas: ${[...origens].map(([o, n]) => `${n} ${o}`).join(', ')}.`)
  if (origens.has('espeak-ng')) console.log('Para uma voz provisória melhor, rode antes: npm run voz')
}

try {
  const pedidos = process.argv.slice(2)
  const lista = pedidos.length ? pedidos : readdirSync(join(RAIZ, 'episodios'))
  for (const e of lista) await gerar(e)
} catch (e) {
  console.error(`\nErro ao gerar o áudio.\n${(e as Error).message}\n`)
  process.exitCode = 1
}
