import { useRef } from 'react'
import type { Episodio, Situacao } from '../jogo/Episodio.ts'
import type { Resposta } from '../jogo/marcas.ts'
import { Titulo, Voltar } from './Titulo.tsx'

/** Os mesmos desenhos que o iPhone mostra na tela de bloqueio. */
const Seta = ({ para }: { para: Resposta }) => (
  <svg viewBox="0 0 44 24" aria-hidden="true" style={para === 'nao' ? { scale: '-1 1' } : undefined}><path d="M4 3L21 12L4 21ZM21 3L38 12L21 21ZM38.500 3H41.500V21H38.500Z" /></svg>
)

export function Ensaio({ s, ep, aoSeguir, aoVoltar }: { s: Situacao; ep: Episodio; aoSeguir: () => void; aoVoltar: () => void }) {
  const seguir = useRef<HTMLButtonElement>(null)
  const ligado = s.ensaiando || s.aceno !== null
  const ouviu = s.aceno && (s.aceno.quem === 'sim' ? 'Sim. Chegou.' : 'Não. Chegou.')
  return (
    <>
      <Voltar ao={aoVoltar} />
      <section className="painel">
        <Titulo>Teste o fone</Titulo>
        <p className="regra"><b>2 toques</b> é sim. <b>3 toques</b> é não. Na tela de bloqueio, use estas setas:</p>
        <div className="dupla">
          <button className="tecla" onClick={() => ep.acenar('nao')}><Seta para="nao" />Não</button>
          <button className="tecla" onClick={() => ep.acenar('sim')}><Seta para="sim" />Sim</button>
        </div>
        <p className="ouviu" role="status">{ouviu ?? (s.ensaiando ? 'Pode tocar no fone.' : '')}</p>
        <div className="dupla">
          <button className={ligado ? 'papel' : 'papel fraco'} ref={seguir} onClick={aoSeguir}>{s.aceno ? 'Tudo certo' : 'Pular'}</button>
          {!ligado && (
            <button className="papel" disabled={s.download === 'baixando'} onClick={() => {
              if (s.download !== 'pronto') return void ep.baixar()
              void ep.ensaiar()
              // Este botão some: o foco passa para o que fica.
              seguir.current?.focus({ preventScroll: true })
            }}>
              {s.download === 'pronto' ? 'Ligar o som' : s.download === 'erro' ? 'Baixar de novo' : `Baixando ${s.progresso}%`}
            </button>
          )}
        </div>
      </section>
    </>
  )
}
