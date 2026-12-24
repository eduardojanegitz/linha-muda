import { Titulo, Voltar } from './Titulo.tsx'

export const Aviso = ({ aoSeguir, aoVoltar }: { aoSeguir: () => void; aoVoltar: () => void }) => (
  <>
    <Voltar ao={aoVoltar} />
    <section className="painel">
      <Titulo>Antes de ir</Titulo>
      <p>Não jogue dirigindo. Deixe o volume num nível em que dê para ouvir o que está em volta.</p>
      <p>Tudo o que a voz conta é ficção. Se o seu ponto chegar, pause: a viagem espera.</p>
      <button className="papel" onClick={aoSeguir}>Combinado</button>
    </section>
  </>
)
