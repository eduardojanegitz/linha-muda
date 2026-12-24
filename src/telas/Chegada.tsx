import { Titulo } from './Titulo.tsx'

/** Provisória: o cartaz de cada caminho chega na fase 4. */
export const Chegada = ({ titulo, aoRepetir, aoSair }: { titulo: string; aoRepetir: () => void; aoSair: () => void }) => (
  <section className="painel fim">
    <Titulo><small>Seu final</small> {titulo}</Titulo>
    <p>Existe outro. Ele depende do que você responde, e do que não responde.</p>
    <div className="dupla">
      <button className="papel fraco" onClick={aoSair}>Voltar</button>
      <button className="papel" onClick={aoRepetir}>Viajar de novo</button>
    </div>
  </section>
)
