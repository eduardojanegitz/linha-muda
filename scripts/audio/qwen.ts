/** Vozes do elenco. A Qwen3-TTS roda neste computador e copia a voz das referências do episódio. */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CACHE } from './kokoro.ts'
import type { Som } from './roteiro.ts'

const PASTA = join(CACHE, 'qwen')
const PYTHON = join(PASTA, 'py', 'python.exe')
const MODELO = join(PASTA, 'base')
const REVISAO = 'fd4b254389122332181a7c3db7f27e918eec64e3'

type Papel = 'mulher' | 'locutor'
const papelDe = (som: Som): Papel => (som === 'aviso' ? 'locutor' : 'mulher')

export interface Pedido { texto: string; som: Som; tomada: number }
interface Referencia { audio: string; texto: string; soma: string }

function referencias(episodio: string): Record<Papel, Referencia> | null {
  const pasta = join(episodio, 'referencias')
  if (!existsSync(join(pasta, 'textos.json'))) return null
  const textos = JSON.parse(readFileSync(join(pasta, 'textos.json'), 'utf8')) as Record<Papel, string>
  const uma = (p: Papel): Referencia => {
    const audio = join(pasta, `${p}.flac`)
    return { audio, texto: textos[p], soma: createHash('sha256').update(readFileSync(audio)).digest('hex') }
  }
  return { mulher: uma('mulher'), locutor: uma('locutor') }
}

const arquivoDe = (r: Referencia, p: Pedido) =>
  join(PASTA, 'falas', `${createHash('sha256').update([REVISAO, r.soma, p.tomada, p.texto].join('|')).digest('hex').slice(0, 24)}.wav`)

/** Gera de uma vez as falas que faltam e devolve onde cada uma está. Sem o modelo ou sem elenco, devolve só o que já existe. */
export async function prepararElenco(episodio: string, pedidos: Pedido[]): Promise<(p: Pedido) => string | undefined> {
  const refs = referencias(episodio)
  if (!refs) return () => undefined
  const onde = (p: Pedido) => arquivoDe(refs[papelDe(p.som)], p)
  const faltam = new Map(pedidos.map((p) => [onde(p), p] as const).filter(([a]) => !existsSync(a)))
  if (faltam.size && existsSync(PYTHON) && existsSync(join(MODELO, 'model.safetensors'))) {
    mkdirSync(join(PASTA, 'falas'), { recursive: true })
    await falar({
      vozes: refs,
      falas: [...faltam].map(([arquivo, p]) => ({ arquivo, papel: papelDe(p.som), texto: p.texto, semente: p.tomada })),
    })
  }
  return (p) => (existsSync(onde(p)) ? onde(p) : undefined)
}

function falar(pedido: object): Promise<void> {
  return new Promise((ok, falha) => {
    const p = spawn(PYTHON, ['-X', 'utf8', join(import.meta.dirname, 'qwen.py'), MODELO], {
      stdio: ['pipe', 'ignore', 'inherit'], env: { ...process.env, HF_HUB_OFFLINE: '1' },
    })
    p.stdin.on('error', () => {}) // o motivo real chega pelo código de saída
    p.on('error', falha)
    p.on('close', (c) => (c === 0 ? ok() : falha(new Error('A Qwen3-TTS não terminou as falas.'))))
    p.stdin.end(JSON.stringify(pedido))
  })
}
