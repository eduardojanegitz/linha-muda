/** Voz provisória neural. Roda neste computador e fica em `.cache-audio`, fora do Git e do app. */
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fonemas } from './espeak.ts'

export const CACHE = resolve(import.meta.dirname, '../../.cache-audio')
const REVISAO = '1939ad2a8e416c0acfeecc08a694d14ef25f2231'
const BASE = `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/${REVISAO}`
export const ONNXRUNTIME = 'onnxruntime-node@1.31.1'
export const ARQUIVOS = [
  { nome: 'model.onnx', url: `${BASE}/onnx/model.onnx`, sha256: '8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb' },
  { nome: 'pf_dora.bin', url: `${BASE}/voices/pf_dora.bin`, sha256: '3da7b5b2d91847ebf5646f57631af6ececae3c29a89cd300f06edf9aa6cfe9ee' },
] as const

export const TAXA_KOKORO = 24000
const MAXIMO = 510
const ESTILO = 256
/** Um pouco mais calma que o normal, para ser entendida dentro do ônibus. */
const VELOCIDADE = 0.9
export const VERSAO_VOZ = `${REVISAO}|pf_dora|${VELOCIDADE}`

/** Símbolos que o modelo conhece, do `tokenizer.json` da revisão acima. */
const GRUPOS: [numero: number, simbolos: string][] = [
  [0, '$;:,.!?'], [9, '—…"()“” \u0303ʣʥʦʨᵝꭧAI'], [31, 'O'], [33, 'Q'], [35, 'ST'], [39, 'W'], [41, 'Yᵊabcdef'],
  [50, 'hijklmnopqrstuvwxyzɑɐɒæ'], [75, 'βɔɕç'], [80, 'ɖðʤə'], [85, 'ɚɛɜ'], [90, 'ɟ'], [92, 'ɡ'], [99, 'ɥ'],
  [101, 'ɨɪʝ'], [110, 'ɯɰŋɳɲɴø'], [118, 'ɸθœ'], [123, 'ɹ'], [125, 'ɾɻ'], [128, 'ʁɽʂʃʈʧ'], [135, 'ʊʋ'], [138, 'ʌɣɤ'],
  [142, 'χʎ'], [147, 'ʒʔ'], [156, 'ˈˌː'], [162, 'ʰ'], [164, 'ʲ'], [169, '↓'], [171, '→↗↘'], [177, 'ᵻ'],
]
export const SIMBOLOS = new Map(GRUPOS.flatMap(([n, s]) => [...s].map((c, i) => [c, n + i] as const)))

/** O modelo foi treinado com um símbolo só para estes sons. */
const UNIDOS: [string, string][] = [
  ['a^ɪ', 'I'], ['a^ʊ', 'W'], ['e^ɪ', 'A'], ['o^ʊ', 'O'], ['ə^ʊ', 'Q'], ['ɔ^ɪ', 'Y'],
  ['d^z', 'ʣ'], ['d^ʒ', 'ʤ'], ['t^s', 'ʦ'], ['t^ʃ', 'ʧ'], ['s^s', 'S'],
]

export function adaptar(ipa: string): string {
  for (const [de, para] of UNIDOS) ipa = ipa.replaceAll(de, para)
  // O "e" final átono sai como "y", que em IPA é outra vogal. Em português soa "i".
  return ipa.normalize('NFD').replaceAll('c\u0327', 'ç').replaceAll('^', '').replaceAll('-', '')
    .replaceAll('y', 'i').replace(/\s+/g, ' ').trim()
}

export function simbolos(ipa: string): number[] {
  return [...ipa].map((c) => {
    const n = SIMBOLOS.get(c)
    if (n === undefined) throw new Error(`A Kokoro não conhece o fonema "${c}" (em "${ipa}").`)
    return n
  })
}

/** O espeak-ng descarta a pontuação, que é o que dá entonação à voz. Lemos trecho a trecho para mantê-la. */
async function lerComPontuacao(texto: string): Promise<string> {
  const partes = texto.split(/([.,;:!?…—]+)/).map((p) => p.trim()).filter(Boolean)
  const lidas = await Promise.all(partes.map(async (p) => /^[.,;:!?…—]/.test(p) ? p : ` ${adaptar(await fonemas(p))}`))
  return lidas.join('').trim()
}

interface Tensor { data: Float32Array }
interface Ort {
  Tensor: new (tipo: string, dados: BigInt64Array | Float32Array, forma: number[]) => Tensor
  InferenceSession: { create(caminho: string): Promise<{ run(e: Record<string, Tensor>): Promise<Record<string, Tensor>> }> }
}

export const temKokoro = () =>
  ARQUIVOS.every((a) => existsSync(join(CACHE, a.nome))) && existsSync(join(CACHE, 'node_modules', 'onnxruntime-node'))

let pronta: ReturnType<typeof abrir> | undefined
async function abrir() {
  const ort = createRequire(join(CACHE, 'package.json'))('onnxruntime-node') as Ort
  const b = readFileSync(join(CACHE, 'pf_dora.bin'))
  const estilos = new Float32Array(new Uint8Array(b).buffer)
  return { ort, estilos, sessao: await ort.InferenceSession.create(join(CACHE, 'model.onnx')) }
}

/** Uma fala por vez: o modelo já usa todos os núcleos. */
let vez: Promise<unknown> = Promise.resolve()

export async function falarComKokoro(texto: string): Promise<Float32Array> {
  const ids = simbolos(await lerComPontuacao(texto))
  if (ids.length > MAXIMO) throw new Error(`Fala longa demais para a Kokoro. Divida em duas: "${texto.slice(0, 60)}..."`)
  const minha = vez.then(async () => {
    const { ort, estilos, sessao } = await (pronta ??= abrir())
    const inicio = Math.min(ids.length, estilos.length / ESTILO - 1) * ESTILO
    const saida = await sessao.run({
      input_ids: new ort.Tensor('int64', BigInt64Array.from([0, ...ids, 0], BigInt), [1, ids.length + 2]),
      style: new ort.Tensor('float32', estilos.slice(inicio, inicio + ESTILO), [1, ESTILO]),
      speed: new ort.Tensor('float32', new Float32Array([VELOCIDADE]), [1]),
    })
    return apararSilencio(Object.values(saida)[0]!.data)
  })
  vez = minha.catch(() => {})
  return minha
}

/** O modelo deixa silêncio nas pontas, que atrasaria as respostas. Sobra só um respiro. */
export function apararSilencio(som: Float32Array, limite = 0.01, respiro = TAXA_KOKORO * 0.06): Float32Array {
  const ini = som.findIndex((x) => Math.abs(x) > limite)
  const fim = som.findLastIndex((x) => Math.abs(x) > limite)
  return ini < 0 ? som.slice(0, 0) : som.slice(Math.max(0, ini - respiro), fim + 1 + respiro)
}
