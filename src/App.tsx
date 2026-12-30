import CampoHarmonicoView from './CampoHarmonicoView'

const etapas = [
  { numero: 0, nome: 'Esqueleto no ar', feita: true },
  { numero: 1, nome: 'Motor do campo harmônico', feita: true },
  { numero: 2, nome: 'Som dos acordes', feita: false },
  { numero: 3, nome: 'Primeiro treino', feita: false },
  { numero: 4, nome: 'Progressões do samba', feita: false },
  { numero: 5, nome: 'Desenho dos acordes', feita: false },
  { numero: 6, nome: 'Progresso e uso offline', feita: false },
]

export default function App() {
  return (
    <main className="pagina">
      <header>
        <p className="selo">🎸 violão · cavaquinho</p>
        <h1>Treino de Ouvido · Samba</h1>
        <p className="subtitulo">
          Aprenda a tirar música de ouvido pelo campo harmônico, em qualquer tom.
        </p>
      </header>

      <CampoHarmonicoView />

      <section className="cartao">
        <h2>Em construção</h2>
        <ol className="etapas">
          {etapas.map((etapa) => (
            <li key={etapa.numero} className={etapa.feita ? 'feita' : ''}>
              <span aria-hidden="true">{etapa.feita ? '✅' : '⬜'}</span>
              Etapa {etapa.numero} — {etapa.nome}
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
