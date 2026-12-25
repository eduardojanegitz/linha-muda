import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { falarComEspeak } from './espeak.ts'
import { CACHE, TAXA_KOKORO, VERSAO_VOZ, apararSilencio, falarComKokoro, temKokoro } from './kokoro.ts'
import type { Som } from './roteiro.ts'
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

const FILTROS: Record<Som, string> = {
  telefone: 'highpass=f=280,lowpass=f=3400,acompressor=threshold=0.1:ratio=3',
  // Sem telefone: grave, macia e colada no ouvido.
  perto: 'asetrate=24000*0.97,aresample=44100,atempo=0.94,bass=g=5:f=180,lowpass=f=7500,acompressor=threshold=0.08:ratio=4',
  // Alto-falante do ônibus: mais grave que a mulher, para ninguém confundir as duas.
  aviso: 'asetrate=24000*0.84,aresample=44100,atempo=1.16,highpass=f=200,lowpass=f=5200,aecho=0.8:0.5:28:0.22',
}
/** As vozes do elenco já são pessoas diferentes: não precisam mudar de tom nem de velocidade. */
const FILTROS_ELENCO: Record<Som, string> = {
  telefone: FILTROS.telefone,
  perto: 'bass=g=4:f=180,lowpass=f=9000,acompressor=threshold=0.08:ratio=4',
  aviso: 'highpass=f=200,lowpass=f=5200,aecho=0.8:0.5:28:0.22',
}
const VOLUMES: Record<Som, number> = { telefone: 0.11, perto: 0.075, aviso: 0.1 }

/** A fala crua fica guardada: corrigir uma frase não refaz as outras. */
async function falaGuardada(texto: string): Promise<Uint8Array> {
  const pasta = join(CACHE, 'falas')
  const arquivo = join(pasta, `${createHash('sha256').update(`${VERSAO_VOZ}|${texto}`).digest('hex').slice(0, 24)}.f32`)
  if (existsSync(arquivo)) return new Uint8Array(readFileSync(arquivo))
  const fala = await falarComKokoro(texto)
  const bytes = new Uint8Array(fala.buffer, fala.byteOffset, fala.byteLength)
  mkdirSync(pasta, { recursive: true })
  writeFileSync(arquivo, bytes)
  return bytes
}

export type Origem = 'gravada' | 'Qwen3-TTS' | 'Kokoro' | 'espeak-ng'

/** Usa a gravação, se existir. Depois, a voz do elenco. Se não, a melhor voz provisória disponível. */
export async function voz(gravacao: string, texto: string, som: Som = 'telefone', elenco?: string): Promise<{ som: Float32Array; origem: Origem }> {
  // Os filtros que mexem no tom contam com 24 kHz na entrada.
  const filtros = !existsSync(gravacao) && elenco ? FILTROS_ELENCO : FILTROS
  const saida = ['-af', `aresample=24000,${filtros[som]}`, '-f', 'f32le', '-ac', '1', '-ar', String(TAXA), 'pipe:1']
  let origem: Origem
  let pcm: Buffer
  if (existsSync(gravacao)) {
    origem = 'gravada'
    pcm = await ffmpeg(['-i', gravacao, ...saida])
  } else if (elenco) {
    origem = 'Qwen3-TTS'
    const crua = apararSilencio(paraFloat(await ffmpeg(['-i', elenco, '-f', 'f32le', '-ac', '1', '-ar', String(TAXA_KOKORO), 'pipe:1'])))
    pcm = await ffmpeg(['-f', 'f32le', '-ar', String(TAXA_KOKORO), '-ac', '1', '-i', 'pipe:0', ...saida], new Uint8Array(crua.buffer, crua.byteOffset, crua.byteLength))
  } else if (temKokoro()) {
    origem = 'Kokoro'
    pcm = await ffmpeg(['-f', 'f32le', '-ar', String(TAXA_KOKORO), '-ac', '1', '-i', 'pipe:0', ...saida], await falaGuardada(texto))
  } else {
    origem = 'espeak-ng'
    pcm = await ffmpeg(['-f', 'wav', '-i', 'pipe:0', ...saida], await falarComEspeak(texto))
  }
  const pronta = paraFloat(pcm)
  if (pronta.length === 0) throw new Error(`A fala "${texto}" ficou sem som.`)
  return { som: nivelar(pronta, VOLUMES[som]), origem }
}
