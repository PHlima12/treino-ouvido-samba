import { motorDeSom } from '../som/motorDeSom'
import { useInstrumento } from '../som/useEstadoDoSom'
import { AFINACOES } from './desenhos'

/**
 * Mapa de todas as notas do braço, da corda solta até a 12ª casa, como nas
 * tabelas "Notas no braço": cordas na vertical (a mais grave à esquerda),
 * casas na horizontal; notas naturais em destaque, as outras com os dois nomes.
 */

const NATURAIS: Record<number, string> = { 0: 'Dó', 2: 'Ré', 4: 'Mi', 5: 'Fá', 7: 'Sol', 9: 'Lá', 11: 'Si' }
const ACIDENTES: Record<number, [string, string]> = {
  1: ['Dó♯', 'Ré♭'],
  3: ['Ré♯', 'Mi♭'],
  6: ['Fá♯', 'Sol♭'],
  8: ['Sol♯', 'Lá♭'],
  10: ['Lá♯', 'Si♭'],
}
const CASAS = 12
const CASAS_MARCADAS = new Set([5, 7, 9, 12])

export default function NotasNoBraco() {
  const instrumento = useInstrumento()
  const cordas = AFINACOES[instrumento].cordas

  async function ouvir(midi: number) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    motorDeSom.tocarMelodia([{ midi, inicio: 0, duracao: 1 }])
  }

  return (
    <div className={`notas-no-braco ${cordas.length > 4 ? 'seis-cordas' : ''}`}>
      <div className="mapa-do-braco" style={{ gridTemplateColumns: `3.6rem repeat(${cordas.length}, minmax(0, 1fr))` }}>
        {Array.from({ length: CASAS + 1 }, (_, casa) => (
          <div key={casa} className={`casa-do-mapa ${casa === 0 ? 'soltas' : ''}`} style={{ display: 'contents' }}>
            <span className="rotulo-da-casa">{casa === 0 ? 'Soltas' : CASAS_MARCADAS.has(casa) ? `${casa}ª casa` : ''}</span>
            {cordas.map((solta, corda) => {
              const midi = solta + casa
              const classe = midi % 12
              const natural = NATURAIS[classe]
              return (
                <button
                  key={corda}
                  type="button"
                  className={`nota-do-mapa ${natural ? 'natural' : 'acidente'} ${casa === 0 ? 'solta' : ''}`}
                  onClick={() => ouvir(midi)}
                  aria-label={`${natural ?? ACIDENTES[classe].join(' ou ')}, ${casa === 0 ? 'corda solta' : `casa ${casa}`}`}
                >
                  {natural ?? (
                    <>
                      <span>{ACIDENTES[classe][0]}</span>
                      <span>{ACIDENTES[classe][1]}</span>
                    </>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <p className="explicacao pequena">
        Toque numa nota para ouvir. Na 12ª casa as notas se repetem, uma oitava acima.
      </p>
    </div>
  )
}
