/** Uso: npm run voz. Baixa a voz provisória neural (cerca de 330 MB) e o que ela precisa para rodar. */
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import { ARQUIVOS, CACHE, ONNXRUNTIME } from './kokoro.ts'

async function soma(caminho: string): Promise<string> {
  const h = createHash('sha256')
  await pipeline(createReadStream(caminho), h)
  return h.digest('hex')
}

mkdirSync(CACHE, { recursive: true })
if (!existsSync(join(CACHE, 'node_modules', 'onnxruntime-node')))
  execSync(`npm install --prefix "${CACHE}" --no-audit --no-fund --save-exact ${ONNXRUNTIME}`, { stdio: 'inherit' })

await Promise.all(ARQUIVOS.map(async (a) => {
  const destino = join(CACHE, a.nome)
  if (existsSync(destino) && (await soma(destino)) === a.sha256) return console.log(`${a.nome}: já estava aqui.`)
  const parcial = `${destino}.parcial`
  const r = await fetch(a.url)
  if (!r.ok || !r.body) throw new Error(`Não consegui baixar ${a.nome} (${r.status}).`)
  await pipeline(Readable.fromWeb(r.body as ReadableStream), createWriteStream(parcial))
  if ((await soma(parcial)) !== a.sha256) {
    rmSync(parcial)
    throw new Error(`${a.nome} chegou diferente do esperado e foi descartado.`)
  }
  renameSync(parcial, destino)
  console.log(`${a.nome}: baixado e conferido.`)
}))
