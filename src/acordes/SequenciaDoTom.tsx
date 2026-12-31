import { campoHarmonico, paraExibir, type Modo } from '../teoria/campoHarmonico'
import { useInstrumento } from '../som/useEstadoDoSom'
import { desenharAcorde } from './desenhos'
import AcordeQueMuda from './AcordeQueMuda'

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
          <li key={`${tonica}-${modo}-${tetrade}-${instrumento}-${acorde.posicao}`} className="trecho">
            <AcordeQueMuda
              cifra={cifra}
              subtitulo={paraExibir(tetrade ? acorde.grauTetrade : acorde.grauTriade)}
              notas={notas}
              padrao={desenho}
            />
          </li>
        )
      })}
    </ol>
  )
}
