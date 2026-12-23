import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { marca } from './src/marca.ts'

const manifesto = JSON.stringify({
  name: marca.nome,
  short_name: marca.nome,
  description: marca.subtitulo,
  lang: 'pt-BR',
  display: 'standalone',
  orientation: 'portrait',
  start_url: '/teste', // fase 1: o app instalado abre direto no teste
  scope: '/',
  background_color: '#fff1dc',
  theme_color: '#fff1dc',
  icons: [{ src: '/icone-512.png', sizes: '512x512', type: 'image/png' }],
})

/** Leva o nome do jogo de `src/marca.ts` para o HTML e o manifesto. */
const daMarca = (): Plugin => ({
  name: 'marca',
  transformIndexHtml: (html) =>
    html.replaceAll('%NOME%', marca.nome).replaceAll('%SUBTITULO%', marca.subtitulo),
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

export default defineConfig({
  plugins: [react(), daMarca()],
  define: { __VERSAO__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local') },
})
