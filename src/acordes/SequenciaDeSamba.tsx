import { motorDeSom } from '../som/motorDeSom'
import { useInstrumento } from '../som/useEstadoDoSom'
import { desenharAcorde, type Desenho } from './desenhos'
import AcordeQueMuda from './AcordeQueMuda'
import { notasDoAcorde, pegadasDaSequenciaDoTom, sequenciaDoTom } from './cavaquinhoSamba'

const LINHAS = [
  { numero: 1, nome: '1ª linha · a volta', graus: 'I – VI7 – IIm – V7' },
  { numero: 2, nome: '2ª linha · caída para o IV', graus: 'Vm – I7 – IV – IVm' },
  { numero: 3, nome: '3ª linha · caída pelo III', graus: 'IIIm – VI7 – IIm – V7' },
]

/**
 * A sequência de um tom maior, em 3 linhas de 4 acordes, como nas tabelas de
 * cavaco e violão de samba. No cavaquinho, as posições são escolhidas para a
 * sequência inteira: a mão anda pouco e acorde repetido fica na mesma posição.
 */
export default function SequenciaDeSamba({ tonica }: { tonica: string }) {
  const instrumento = useInstrumento()
  const acordes = sequenciaDoTom(tonica)
  const desenhos: (Desenho | null)[] =
    instrumento === 'cavaquinho'
      ? pegadasDaSequenciaDoTom(tonica).map((casas) => ({
          casas,
          casaInicial: Math.min(...casas.filter((c) => c > 0).concat([99])) % 99,
        }))
      : acordes.map((a) => desenharAcorde(notasDoAcorde(a.fundamental, a.qualidade), 'violao'))

  async function ouvirLinha(linha: number) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    const daLinha = acordes.filter((a) => a.linha === linha)
    motorDeSom.tocarSequencia(daLinha.map((a) => notasDoAcorde(a.fundamental, a.qualidade)), 1.2)
  }

  return (
    <div className="sequencia-de-samba">
      {LINHAS.map((linha) => (
        <div key={linha.numero} className="linha-da-sequencia">
          <div className="cabecalho-da-linha">
            <div>
              <p className="nome-da-linha">{linha.nome}</p>
              <p className="graus-da-linha">{linha.graus}</p>
            </div>
            <button type="button" className="botao-troca" onClick={() => ouvirLinha(linha.numero)}>
              ▶ ouvir
            </button>
          </div>
          <ol className="trechos quatro-colunas">
            {acordes.map((a, i) =>
              a.linha !== linha.numero ? null : (
                <li key={`${tonica}-${instrumento}-${i}`} className="trecho">
                  <AcordeQueMuda
                    cifra={a.cifra}
                    subtitulo={a.grau}
                    notas={notasDoAcorde(a.fundamental, a.qualidade)}
                    padrao={desenhos[i]}
                  />
                </li>
              ),
            )}
          </ol>
        </div>
      ))}
    </div>
  )
}
