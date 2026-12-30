import { useState } from 'react'
import CampoHarmonicoView from './CampoHarmonicoView'
import TreinoView from './TreinoView'

const etapas = [
  { numero: 0, nome: 'Esqueleto no ar', feita: true },
  { numero: 1, nome: 'Motor do campo harmônico', feita: true },
  { numero: 2, nome: 'Som dos acordes', feita: true },
  { numero: 3, nome: 'Primeiro treino', feita: true },
  { numero: 4, nome: 'Progressões do samba', feita: false },
  { numero: 5, nome: 'Desenho dos acordes', feita: false },
  { numero: 6, nome: 'Progresso e uso offline', feita: false },
]

type Aba = 'treino' | 'campo'

export default function App() {
  const [aba, setAba] = useState<Aba>('treino')

  return (
    <main className="pagina">
      <header>
        <p className="selo">🎸 violão · cavaquinho</p>
        <h1>Treino de Ouvido · Samba</h1>
        <p className="subtitulo">
          Aprenda a tirar música de ouvido pelo campo harmônico, em qualquer tom.
        </p>
      </header>

      <nav className="abas" aria-label="Seções">
        <button type="button" className={aba === 'treino' ? 'ativa' : ''} aria-pressed={aba === 'treino'} onClick={() => setAba('treino')}>
          Treino
        </button>
        <button type="button" className={aba === 'campo' ? 'ativa' : ''} aria-pressed={aba === 'campo'} onClick={() => setAba('campo')}>
          Campo harmônico
        </button>
      </nav>

      {aba === 'treino' ? <TreinoView /> : <CampoHarmonicoView />}

      <details className="cartao">
        <summary>Etapas do projeto</summary>
        <ol className="etapas">
          {etapas.map((etapa) => (
            <li key={etapa.numero} className={etapa.feita ? 'feita' : ''}>
              <span aria-hidden="true">{etapa.feita ? '✅' : '⬜'}</span>
              Etapa {etapa.numero} — {etapa.nome}
            </li>
          ))}
        </ol>
      </details>
    </main>
  )
}
