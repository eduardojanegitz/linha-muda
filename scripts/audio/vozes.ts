import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { falarComEspeak } from './espeak.ts'
import { TAXA_KOKORO, falarComKokoro, temKokoro } from './kokoro.ts'
import { TAXA, nivelar } from './som.ts'

const require = createRequire(import.meta.url)
const FFMPEG = require('ffmpeg-static') as string | null

export function ffmpeg(args: string[], entrada?: Uint8Array): Promise<Buffer> {
  if (!FFMPEG || !existsSync(FFMPEG))
    throw new Error('O ffmpeg não foi baixado. Rode: npm rebuild ffmpeg-static')
  return new Promise((ok, falha) => {
    const p = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args])
    const saida: Buffer[] = []
    let erro = ''
    p.stdout.on('data', (b: Buffer) => saida.push(b))
    p.stderr.on('data', (b: Buffer) => (erro += b.toString()))
    p.stdin.on('error', () => {}) // o motivo real chega pelo código de saída
    p.on('error', falha)
    p.on('close', (c) => (c === 0 ? ok(Buffer.concat(saida)) : falha(new Error(`ffmpeg falhou: ${erro}`))))
    p.stdin.end(entrada)
  })
}

export function paraFloat(b: Buffer): Float32Array {
  const copia = new Uint8Array(b.length - (b.length % 4))
  copia.set(b.subarray(0, copia.length))
  return new Float32Array(copia.buffer)
}

const TELEFONE = 'highpass=f=280,lowpass=f=3400,acompressor=threshold=0.1:ratio=3'

export type Origem = 'gravada' | 'Kokoro' | 'espeak-ng'

/** Usa a gravação, se existir. Se não, a melhor voz provisória disponível. Todas passam pelo mesmo telefone. */
export async function voz(gravacao: string, texto: string): Promise<{ som: Float32Array; origem: Origem }> {
  const saida = ['-af', TELEFONE, '-f', 'f32le', '-ac', '1', '-ar', String(TAXA), 'pipe:1']
  let origem: Origem
  let pcm: Buffer
  if (existsSync(gravacao)) {
    origem = 'gravada'
    pcm = await ffmpeg(['-i', gravacao, ...saida])
  } else if (temKokoro()) {
    origem = 'Kokoro'
    const fala = await falarComKokoro(texto)
    pcm = await ffmpeg(['-f', 'f32le', '-ar', String(TAXA_KOKORO), '-ac', '1', '-i', 'pipe:0', ...saida], new Uint8Array(fala.buffer))
  } else {
    origem = 'espeak-ng'
    pcm = await ffmpeg(['-f', 'wav', '-i', 'pipe:0', ...saida], await falarComEspeak(texto))
  }
  const som = paraFloat(pcm)
  if (som.length === 0) throw new Error(`A fala "${texto}" ficou sem som.`)
  return { som: nivelar(som), origem }
}
