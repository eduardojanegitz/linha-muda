/**
 * Transforma os desenhos em imagens: `npm run arte`.
 * O grão e o papel cortado são caros para o celular calcular, então o navegador deste computador faz isso uma vez.
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import * as dentro from './dentro.ts'
import * as fora from './fora.ts'

interface Folha { arquivo: string; svg: string; largura: number; qualidade?: number }
const FOLHAS: Folha[] = [
  { arquivo: 'arte/lua.webp', svg: fora.lua(), largura: 760, qualidade: 0.5 },
  { arquivo: 'arte/nuvem.webp', svg: fora.nuvem(), largura: 900 },
  { arquivo: 'arte/estrelas.webp', svg: fora.estrelas(), largura: 1600 },
  { arquivo: 'arte/morro-longe.webp', svg: fora.morroLonge(), largura: 1600, qualidade: 0.35 },
  { arquivo: 'arte/morro-cidade.webp', svg: fora.morroCidade(), largura: 1800, qualidade: 0.45 },
  { arquivo: 'arte/morro-perto.webp', svg: fora.morroPerto(), largura: 1800, qualidade: 0.45 },
  { arquivo: 'arte/poste.webp', svg: fora.poste(), largura: 400 },
  { arquivo: 'arte/onibus.webp', svg: fora.onibus(), largura: 1100, qualidade: 0.62 },
  { arquivo: 'arte/onibus-luz.webp', svg: fora.onibusLuz(), largura: 1100, qualidade: 0.8 },
  { arquivo: 'arte/roda.webp', svg: fora.roda(), largura: 140 },
  { arquivo: 'arte/facho.webp', svg: fora.facho(), largura: 520, qualidade: 0.3 },
  { arquivo: 'arte/grao.webp', svg: fora.grao(), largura: 192, qualidade: 0.15 },
  { arquivo: 'arte/dentro.webp', svg: dentro.salao(), largura: 2200, qualidade: 0.4 },
  { arquivo: 'arte/canos.webp', svg: dentro.canos(), largura: 1800, qualidade: 0.6 },
  { arquivo: 'arte/alca.webp', svg: dentro.alca(), largura: 120 },
  ...dentro.PASSAGEIROS.flatMap((p) => [
    { arquivo: `arte/${p.nome}.webp`, svg: p.corpo(), largura: 440 },
    ...(p.gesto ? [{ arquivo: `arte/${p.nome}-gesto.webp`, svg: p.gesto(), largura: 440 }] : []),
  ]),
  { arquivo: 'icone-512.png', svg: fora.icone(), largura: 512 },
  { arquivo: 'icone-180.png', svg: fora.icone(), largura: 180 },
]

const navegador = [process.env.NAVEGADOR, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => c && existsSync(c))
if (!navegador) throw new Error('Preciso do Chrome ou do Edge para gerar as imagens. Aponte o caminho em NAVEGADOR.')

const querem = process.argv.slice(2)
const lista = FOLHAS.filter((f) => !querem.length || querem.some((q) => f.arquivo.includes(q)))
const pasta = await mkdtemp(join(tmpdir(), 'linha-muda-arte-'))
try {
  await Promise.all(lista.map(async (f, i) => {
    const pagina = join(pasta, `${i}.html`)
    await writeFile(pagina, `<!doctype html><meta charset="utf-8"><body><script>
const f = ${JSON.stringify(f)}
const i = new Image()
i.onerror = () => { document.body.textContent = 'ERRO: o SVG não abriu' }
i.onload = () => {
  const c = document.createElement('canvas')
  c.width = f.largura; c.height = Math.round(f.largura * i.naturalHeight / i.naturalWidth)
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height)
  document.body.textContent = c.toDataURL(f.arquivo.endsWith('png') ? 'image/png' : 'image/webp', f.qualidade ?? 0.75)
}
i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(f.svg)
</script></body>`)
    const { stdout } = await promisify(execFile)(navegador, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(pasta, `p${i}`)}`, '--virtual-time-budget=20000', '--dump-dom', pathToFileURL(pagina).href], { maxBuffer: 1e8 })
    const dados = /data:image\/\w+;base64,([\w+/=]+)/.exec(stdout)?.[1]
    if (!dados) throw new Error(`${f.arquivo}: ${/ERRO[^<]*/.exec(stdout)?.[0] ?? 'o navegador não devolveu a imagem'}`)
    const destino = join('public', f.arquivo)
    await mkdir(join(destino, '..'), { recursive: true })
    const bytes = Buffer.from(dados, 'base64')
    await writeFile(destino, bytes)
    console.log(`${f.arquivo.padEnd(26)} ${(bytes.length / 1024).toFixed(0)} KB`)
  }))
} finally {
  await rm(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
