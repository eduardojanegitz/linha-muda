import { useEffect, useState } from 'react'
import type { Episodio, Situacao } from '../jogo/Episodio.ts'
import { Titulo } from './Titulo.tsx'

/** Quase tudo apagado: poucas peças, e só CSS se mexe. */
export function EmViagem({ s, ep, calmo, aoSair }: { s: Situacao; ep: Episodio; calmo: boolean; aoSair: () => void }) {
  const [recusado, setRecusado] = useState(false)
  const pausada = s.fase === 'pausada'
  useEffect(() => {
    const cor = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
    const antes = cor?.content ?? ''
    if (cor) cor.content = '#020807'
    return () => { if (cor) cor.content = antes }
  }, [])
  const continuar = () => { setRecusado(false); ep.continuar().catch(() => setRecusado(true)) }

  return (
    <section className={calmo ? 'escuro parado' : 'escuro'}>
      <div className={pausada ? 'janelinha quieta' : 'janelinha'} aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <Titulo key={String(pausada)}>{pausada ? 'Viagem pausada' : 'Pode bloquear a tela.'}</Titulo>
      {pausada ? (
        <>
          {recusado && <p role="alert">O som não voltou. Toque de novo.</p>}
          <div className="dupla">
            <button className="papel fraco" onClick={aoSair}>Sair</button>
            <button className="papel" onClick={continuar}>Continuar</button>
          </div>
        </>
      ) : (
        <>
          <div className={s.perguntando ? 'dupla esperando' : 'dupla'}>
            <button className="tecla" onClick={() => ep.responder('nao')}>Não</button>
            <button className="tecla" onClick={() => ep.responder('sim')}>Sim</button>
          </div>
          <button className="pausar" onClick={() => ep.pausar()}>Pausar</button>
        </>
      )}
    </section>
  )
}
