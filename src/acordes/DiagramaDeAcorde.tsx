import type { Desenho } from './desenhos'
import { dedosDaPegada } from './cavaquinhoSamba'

/**
 * Desenho do acorde no braço, como nas revistinhas de cifra:
 * cordas na vertical (grave à esquerda), casas na horizontal,
 * bolinhas onde apertar, "o" corda solta, "x" não tocar.
 */

const CASAS_VISIVEIS = 4
const ESPACO_CORDA = 16
const ALTURA_CASA = 20
const MARGEM_ESQ = 22
const MARGEM_TOPO = 18

/** Há pestana (várias cordas na casa mais baixa, sem corda solta no meio)? */
function temPestanaCalculada(desenho: Desenho): boolean {
  const apertadas = desenho.casas.filter((c): c is number => c !== null && c > 0)
  if (apertadas.length <= 4) return false
  const menor = Math.min(...apertadas)
  const naMenor = desenho.casas.flatMap((c, i) => (c === menor ? [i] : []))
  return naMenor.length > 1
}

export default function DiagramaDeAcorde({ desenho, cifra }: { desenho: Desenho; cifra: string }) {
  const cordas = desenho.casas.length
  const apertadas = desenho.casas.filter((c): c is number => c !== null && c > 0)
  const maisAlta = apertadas.length ? Math.max(...apertadas) : 0
  // Se cabe nas primeiras casas, mostra a partir da 1ª (com a pestana da cabeça do braço).
  const primeira = maisAlta <= CASAS_VISIVEIS ? 1 : desenho.casaInicial
  const largura = MARGEM_ESQ + (cordas - 1) * ESPACO_CORDA + 12
  const altura = MARGEM_TOPO + CASAS_VISIVEIS * ALTURA_CASA + 6
  const x = (corda: number) => MARGEM_ESQ + corda * ESPACO_CORDA
  const yCentroDaCasa = (casa: number) => MARGEM_TOPO + (casa - primeira + 0.5) * ALTURA_CASA

  // Pestana: várias cordas seguidas na casa mais baixa, sem corda solta no meio.
  const menor = apertadas.length ? Math.min(...apertadas) : 0
  const naMenor = desenho.casas.flatMap((c, i) => (c === menor ? [i] : []))
  const temPestana =
    naMenor.length > 1 &&
    desenho.casas.slice(naMenor[0], naMenor[naMenor.length - 1] + 1).every((c) => c !== null && c >= menor)

  const textoDasCasas = desenho.casas.map((c) => (c === null ? 'x' : c)).join(' ')
  // Número do dedo em cada bolinha (como nas tabelas), quando bastam 4 dedos sem pestana.
  const dedos = temPestanaCalculada(desenho) ? null : dedosDaPegada(desenho.casas)
  const ehPestanaInteira = !dedos && apertadas.length === desenho.casas.length && apertadas.every((c) => c === apertadas[0])

  return (
    <svg
      className="diagrama"
      viewBox={`0 0 ${largura} ${altura}`}
      width={largura * 1.6}
      height={altura * 1.6}
      role="img"
      aria-label={`${cifra}: ${textoDasCasas}`}
    >
      {/* cabeça do braço ou número da casa */}
      {primeira === 1 ? (
        <rect x={x(0) - 1} y={MARGEM_TOPO - 3} width={x(cordas - 1) - x(0) + 2} height={3} fill="#1d1d1b" />
      ) : (
        <text x={4} y={yCentroDaCasa(primeira) + 4} fontSize="10" fill="#4a4a44">
          {primeira}ª
        </text>
      )}

      {/* casas */}
      {Array.from({ length: CASAS_VISIVEIS + 1 }, (_, i) => (
        <line
          key={`casa${i}`}
          x1={x(0)}
          x2={x(cordas - 1)}
          y1={MARGEM_TOPO + i * ALTURA_CASA}
          y2={MARGEM_TOPO + i * ALTURA_CASA}
          stroke="#b9b1a0"
          strokeWidth={1}
        />
      ))}

      {/* cordas */}
      {desenho.casas.map((_, corda) => (
        <line
          key={`corda${corda}`}
          x1={x(corda)}
          x2={x(corda)}
          y1={MARGEM_TOPO}
          y2={MARGEM_TOPO + CASAS_VISIVEIS * ALTURA_CASA}
          stroke="#6b6b63"
          strokeWidth={1.2}
        />
      ))}

      {(temPestana || ehPestanaInteira) && !dedos && (
        <rect
          x={x(naMenor[0]) - 6}
          y={yCentroDaCasa(menor) - 6}
          width={x(naMenor[naMenor.length - 1]) - x(naMenor[0]) + 12}
          height={12}
          rx={6}
          fill="#1f3a2e"
        />
      )}

      {desenho.casas.map((casa, corda) => {
        if (casa === null)
          return (
            <text key={corda} x={x(corda)} y={MARGEM_TOPO - 6} fontSize="10" textAnchor="middle" fill="#a23b2a">
              ×
            </text>
          )
        if (casa === 0)
          return (
            <circle key={corda} cx={x(corda)} cy={MARGEM_TOPO - 9} r={3.5} fill="none" stroke="#1d1d1b" strokeWidth={1.2} />
          )
        return (
          <g key={corda}>
            <circle cx={x(corda)} cy={yCentroDaCasa(casa)} r={6.5} fill="#1f3a2e" />
            {dedos?.[corda] && (
              <text x={x(corda)} y={yCentroDaCasa(casa) + 3.2} fontSize="8.5" fontWeight="700" textAnchor="middle" fill="#fff">
                {dedos[corda]}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
