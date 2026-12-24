const arte = (nome: string) => `/arte/${nome}.webp`

/** Quem está em cada banco. Um deles não tem gesto. */
const GENTE = [
  { nome: 'senhor', vao: 2, gesto: 'cochilar' },
  { nome: 'moca', vao: 3, gesto: 'ler' },
  { nome: 'cinza', vao: 4 },
  { nome: 'jovem', vao: 5, gesto: 'curtir' },
  { nome: 'dona', vao: 6, gesto: 'abanar' },
] as const

/** Dentro do ônibus. A noite passa por trás das janelas. */
export function Dentro() {
  return (
    <div className="dentro-do-onibus">
      <div className="salao">
        <div className="la-fora">
          <img className="lua-la" src={arte('lua')} alt="" fetchPriority="low" />
          {(['longe', 'cidade'] as const).map((m) => (
            <div key={m} className={`passa ${m}-passa`}>{[0, 1, 2].map((k) => <img key={k} src={arte(`morro-${m}`)} alt="" fetchPriority="low" />)}</div>
          ))}
          <img className="poste-passa" src={arte('poste')} alt="" fetchPriority="low" />
        </div>
        <img className="tudo" src={arte('dentro')} alt="" fetchPriority="low" />
        {GENTE.map((g) => (
          <div key={g.nome} className="gente" style={{ left: `${(g.vao * 200 + 14) / 16}%` }}>
            <img src={arte(g.nome)} alt="" fetchPriority="low" />
            {'gesto' in g && <img className={g.gesto} src={arte(`${g.nome}-gesto`)} alt="" fetchPriority="low" />}
          </div>
        ))}
        <img className="tudo" src={arte('canos')} alt="" fetchPriority="low" />
        {Array.from({ length: 12 }, (_, k) => k * 133 + 60).map((x, k) => (
          <img key={x} className="alca" src={arte('alca')} alt="" fetchPriority="low" style={{ left: `${x / 16}%`, animationDelay: `${-k * 0.37}s` }} />
        ))}
      </div>
    </div>
  )
}
