import '@fontsource-variable/anybody/standard.css'
import '@fontsource-variable/figtree/index.css'
import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Inicio } from './telas/Inicio.tsx'

const Teste = lazy(() => import('./teste/Teste.tsx').then((m) => ({ default: m.Teste })))
const noTeste = location.pathname.replace(/\/$/, '') === '/teste'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>{noTeste ? <Suspense><Teste /></Suspense> : <Inicio />}</StrictMode>,
)
