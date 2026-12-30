import { useEffect, useState } from 'react'
import { paraExibir } from '../teoria/campoHarmonico'
import { apagarMusica, listarMusicas, type MusicaSalva } from './musicas'
import BotaoComConfirmacao from '../comum/BotaoComConfirmacao'

function dataCurta(ms: number) {
  const d = new Date(ms)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Lista das músicas salvas no celular, para abrir ou apagar. */
export default function MinhasMusicas({ aoAbrir }: { aoAbrir: (musica: MusicaSalva) => void }) {
  const [musicas, setMusicas] = useState<MusicaSalva[] | null>(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    listarMusicas()
      .then(setMusicas)
      .catch(() => setErro(true))
  }, [])

  async function apagar(musica: MusicaSalva) {
    await apagarMusica(musica.id)
    setMusicas((lista) => lista?.filter((m) => m.id !== musica.id) ?? null)
  }

  if (erro) return <p className="explicacao pequena">Não foi possível abrir as músicas salvas neste navegador.</p>
  if (!musicas || musicas.length === 0) return null

  return (
    <div className="minhas-musicas">
      <h3 className="subtitulo-secao">📂 Minhas músicas</h3>
      <ul>
        {musicas.map((m) => {
          const tom = m.tomCantado.modo === 'maior' ? m.tonicaDestino : `${m.tonicaDestino}m`
          return (
            <li key={m.id}>
              <button type="button" className="abrir-musica" onClick={() => aoAbrir(m)}>
                <span className="nome-musica">{m.nome}</span>
                <span className="detalhes-musica">
                  Tom {paraExibir(tom)} · {dataCurta(m.atualizadaEm)}
                  {m.temGravacao ? ' · 🎤 com voz' : ''}
                  {m.letra.trim() ? ' · 📝 com letra' : ''}
                </span>
              </button>
              <BotaoComConfirmacao
                className="apagar-musica"
                rotuloAcessivel={`Apagar ${m.nome}`}
                confirmar="Apagar?"
                aoConfirmar={() => apagar(m)}
              >
                🗑️
              </BotaoComConfirmacao>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
