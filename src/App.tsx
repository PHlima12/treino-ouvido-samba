import { useState } from 'react'
import CampoHarmonicoView from './CampoHarmonicoView'
import CantoView from './CantoView'
import DicionarioView from './DicionarioView'
import ProgressoesView from './ProgressoesView'
import TreinoView from './TreinoView'
import { motorDeSom } from './som/motorDeSom'
import SeletorDeInstrumento from './som/SeletorDeInstrumento'

const etapas = [
  { numero: 0, nome: 'Esqueleto no ar', feita: true },
  { numero: 1, nome: 'Motor do campo harmônico', feita: true },
  { numero: 2, nome: 'Som dos acordes', feita: true },
  { numero: 3, nome: 'Primeiro treino', feita: true },
  { numero: 4, nome: 'Progressões do samba', feita: true },
  { numero: 5, nome: 'Desenho dos acordes', feita: false },
  { numero: 6, nome: 'Progresso e uso offline', feita: true },
  { numero: 7, nome: 'Cante e descubra: notas e tom', feita: true },
  { numero: 8, nome: 'Cante e descubra: acordes', feita: true },
  { numero: 9, nome: 'Notas da melodia no braço', feita: true },
  { numero: 10, nome: 'Minhas músicas', feita: false },
  { numero: 11, nome: 'Harmonia mais rica', feita: false },
  { numero: 12, nome: 'Melodias mais difíceis', feita: false },
  { numero: 13, nome: 'Dicionário de acordes', feita: true },
]

type Aba = 'treino' | 'progressoes' | 'cantar' | 'campo' | 'acordes'

export default function App() {
  const [aba, setAba] = useState<Aba>('treino')

  return (
    <main className="pagina">
      <header>
        <p className="selo">🎸 violão · 🪕 cavaquinho</p>
        <h1>Treino de Ouvido · Samba</h1>
        <p className="subtitulo">
          Aprenda a tirar música de ouvido pelo campo harmônico, em qualquer tom.
        </p>
      </header>

      <nav className="abas" aria-label="Seções">
        {(
          [
            ['treino', 'Graus'],
            ['progressoes', 'Progressões'],
            ['cantar', 'Cantar'],
            ['campo', 'Campo'],
            ['acordes', 'Acordes'],
          ] as const
        ).map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            className={aba === id ? 'ativa' : ''}
            aria-pressed={aba === id}
            onClick={() => {
              motorDeSom.pararTudo()
              setAba(id)
            }}
          >
            {rotulo}
          </button>
        ))}
      </nav>

      <SeletorDeInstrumento />

      {aba === 'treino' && <TreinoView />}
      {aba === 'progressoes' && <ProgressoesView />}
      {aba === 'cantar' && <CantoView />}
      {aba === 'campo' && <CampoHarmonicoView />}
      {aba === 'acordes' && <DicionarioView />}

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
