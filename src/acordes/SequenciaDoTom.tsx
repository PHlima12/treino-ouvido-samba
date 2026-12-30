import { campoHarmonico, paraExibir, type Modo } from '../teoria/campoHarmonico'
import { motorDeSom } from '../som/motorDeSom'
import { useInstrumento } from '../som/useEstadoDoSom'
import { alturasDoDesenho, desenharAcorde, desenhoEmTexto } from './desenhos'
import DiagramaDeAcorde from './DiagramaDeAcorde'

/**
 * Os 7 acordes do campo harmônico de um tom, na ordem (I, IIm, IIIm...),
 * cada um com o desenho no instrumento escolhido. Tocando no desenho, ouve-se
 * exatamente aquela posição.
 */
export default function SequenciaDoTom({ tonica, modo, tetrade }: { tonica: string; modo: Modo; tetrade: boolean }) {
  const instrumento = useInstrumento()
  const campo = campoHarmonico(tonica, modo)

  return (
    <ol className="trechos sequencia-do-tom">
      {campo.acordes.map((acorde) => {
        const notas = tetrade ? acorde.notas : acorde.notas.slice(0, 3)
        const cifra = tetrade ? acorde.cifraTetrade : acorde.cifraTriade
        const desenho = desenharAcorde(notas, instrumento)
        return (
          <li key={acorde.posicao} className="trecho">
            <button
              type="button"
              className="acorde-do-trecho"
              aria-label={`Ouvir ${cifra}`}
              onClick={async () => {
                if (!desenho) return
                await motorDeSom.iniciar()
                motorDeSom.pararTudo()
                motorDeSom.tocarAlturas(alturasDoDesenho(desenho, instrumento))
              }}
            >
              <span className="grau-da-sequencia">{paraExibir(tetrade ? acorde.grauTetrade : acorde.grauTriade)}</span>
              <span className="cifra-grande">{paraExibir(cifra)}</span>
              {desenho && <DiagramaDeAcorde desenho={desenho} cifra={cifra} />}
              {desenho && <span className="desenho-texto">{desenhoEmTexto(desenho)}</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
