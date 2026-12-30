import { paraExibir } from '../teoria/campoHarmonico'
import { acordesDoTreino } from '../treino/treino'
import { PROGRESSOES } from '../teoria/progressoes'
import { aproveitamento, maisDificil, type Contagem } from './progresso'
import { progresso as acoes, useProgresso } from './useProgresso'

interface Linha {
  chave: string
  rotulo: string
  contagem: Contagem | undefined
}

function Barras({ linhas, dificil }: { linhas: Linha[]; dificil: string | null }) {
  return (
    <ul className="barras">
      {linhas.map(({ chave, rotulo, contagem }) => {
        const taxa = aproveitamento(contagem)
        return (
          <li key={chave} className={chave === dificil ? 'dificil' : ''}>
            <span className="rotulo-barra">{rotulo}</span>
            <span className="trilho" aria-hidden="true">
              <span className="preenchido" style={{ width: `${taxa ?? 0}%` }} />
            </span>
            <span className="numero-barra">
              {contagem ? `${contagem.acertos}/${contagem.total}` : '—'}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Cartão com os acertos guardados no celular: por grau ou por progressão. */
export default function SeuProgresso({ tipo }: { tipo: 'graus' | 'progressoes' }) {
  const progresso = useProgresso()

  const grupos =
    tipo === 'graus'
      ? (['maior', 'menor'] as const).map((escala) => {
          const linhas = acordesDoTreino('C', escala).map((o) => {
            const chave = `${escala}:${o.grau}`
            return { chave, rotulo: paraExibir(o.grau), contagem: progresso.graus[chave] }
          })
          const contagens = Object.fromEntries(linhas.filter((l) => l.contagem).map((l) => [l.chave, l.contagem!]))
          return { titulo: `Tom ${escala}`, linhas, dificil: maisDificil(contagens) }
        })
      : [
          (() => {
            const linhas = PROGRESSOES.map((p) => ({ chave: p.id, rotulo: p.nome, contagem: progresso.progressoes[p.id] }))
            return { titulo: '', linhas, dificil: maisDificil(progresso.progressoes) }
          })(),
        ]

  const total = grupos.flatMap((g) => g.linhas).reduce((s, l) => s + (l.contagem?.total ?? 0), 0)
  const rotuloDoDificil = grupos.map((g) => g.linhas.find((l) => l.chave === g.dificil)).find(Boolean)

  return (
    <details className="cartao progresso">
      <summary>Seu progresso {total > 0 ? `· ${total} respostas` : ''}</summary>
      {total === 0 ? (
        <p className="explicacao pequena">Ainda sem respostas. Seus acertos ficam guardados neste celular.</p>
      ) : (
        <>
          {rotuloDoDificil && (
            <p className="destaque-dificil">
              🎯 Onde você mais erra: <strong>{rotuloDoDificil.rotulo}</strong>. Vale treinar mais ele.
            </p>
          )}
          {grupos
            .filter((g) => g.linhas.some((l) => l.contagem))
            .map((g) => (
              <div key={g.titulo || 'unico'}>
                {g.titulo && <p className="titulo-grupo">{g.titulo}</p>}
                <Barras linhas={g.linhas} dificil={g.dificil} />
              </div>
            ))}
          <button
            type="button"
            className="botao-zerar"
            onClick={() => {
              if (window.confirm('Apagar todo o progresso guardado neste celular?')) acoes.zerar()
            }}
          >
            Zerar progresso
          </button>
        </>
      )}
    </details>
  )
}
