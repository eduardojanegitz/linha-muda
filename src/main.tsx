import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { marca } from './marca.ts'
import { Teste } from './teste/Teste.tsx'
import './estilo.css'

const noTeste = location.pathname.replace(/\/$/, '') === '/teste'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    {noTeste ? <Teste /> : (
      <main>
        <h1>{marca.nome}</h1>
        <p>{marca.subtitulo}. Ainda em construção.</p>
        <p><a href="/teste">Abrir o teste de áudio</a></p>
      </main>
    )}
  </StrictMode>,
)
