import { writeFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { lettering } from './src/lettering/lettering.ts'
import { marca } from './src/marca.ts'

const manifesto = JSON.stringify({
  name: marca.nome,
  short_name: marca.nome,
  description: marca.subtitulo,
  lang: 'pt-BR',
  display: 'standalone',
  orientation: 'portrait',
  start_url: '/',
  scope: '/',
  background_color: '#fff1dc',
  theme_color: '#fff1dc',
  icons: [{ src: '/icone-512.png', sizes: '512x512', type: 'image/png' }],
})

/** Leva o nome do jogo de `src/marca.ts` para o HTML e o manifesto. */
const daMarca = (): Plugin => ({
  name: 'marca',
  transformIndexHtml: (html) =>
    html.replace('<!--lettering-->', lettering(marca.nome)).replaceAll('%NOME%', marca.nome).replaceAll('%SUBTITULO%', marca.subtitulo),
  configureServer(s) {
    s.middlewares.use('/manifest.webmanifest', (_, r) => {
      r.setHeader('content-type', 'application/manifest+json')
      r.end(manifesto)
    })
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifesto })
  },
})

/** Só em desenvolvimento: guarda as imagens usadas quando não há WebGL, tiradas da própria cena. */
const fotografo = (): Plugin => ({
  name: 'fotografo',
  apply: 'serve',
  configureServer(s) {
    s.middlewares.use('/__foto', (pedido, r) => {
      const nome = /^\/((?:ponto|corredor)-(?:vertical|horizontal))$/.exec(pedido.url ?? '')?.[1]
      if (!nome || pedido.method !== 'POST') { r.statusCode = 400; r.end(); return }
      const partes: Buffer[] = []
      pedido.on('data', (b: Buffer) => partes.push(b))
      pedido.on('end', () => void writeFile(`public/cenas/${nome}.webp`, Buffer.concat(partes)).then(() => r.end('ok')))
    })
  },
})

export default defineConfig({
  plugins: [react(), daMarca(), fotografo()],
  define: { __VERSAO__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local') },
})
