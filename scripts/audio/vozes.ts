import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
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

type Espeak = (o: { arguments: string[]; print: () => void; printErr: (t: string) => void }) =>
  Promise<{ FS: { readFile(nome: string): Uint8Array } }>

async function provisoria(texto: string): Promise<Uint8Array> {
  const { default: espeak } = (await import('espeak-ng' as string)) as { default: Espeak }
  const erros: string[] = []
  const m = await espeak({
    arguments: ['-v', 'pt-br', '-s', '150', '-p', '62', '-w', 'fala.wav', texto],
    print: () => {},
    printErr: (t) => erros.push(t),
  })
  try {
    return m.FS.readFile('fala.wav')
  } catch {
    throw new Error(`O espeak-ng não gerou a fala "${texto}". ${erros.join(' ')}`)
  }
}

const TELEFONE = 'highpass=f=280,lowpass=f=3400,acompressor=threshold=0.1:ratio=3'

/** Usa a gravação, se existir. Se não, gera a voz provisória. As duas passam pelo mesmo telefone. */
export async function voz(gravacao: string, texto: string): Promise<{ som: Float32Array; gravada: boolean }> {
  const gravada = existsSync(gravacao)
  const saida = ['-af', TELEFONE, '-f', 'f32le', '-ac', '1', '-ar', String(TAXA), 'pipe:1']
  const pcm = gravada
    ? await ffmpeg(['-i', gravacao, ...saida])
    : await ffmpeg(['-f', 'wav', '-i', 'pipe:0', ...saida], await provisoria(texto))
  const som = paraFloat(pcm)
  if (som.length === 0) throw new Error(`A fala "${texto}" ficou sem som.`)
  return { som: nivelar(som), gravada }
}
