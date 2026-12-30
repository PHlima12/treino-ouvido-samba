import { useEffect, useRef } from 'react'
import type { Instrumento } from '../som/motorDeSom'
import { AFINACOES } from './desenhos'

/**
 * Braço do instrumento na horizontal, como visto por quem toca olhando para baixo:
 * a corda mais aguda (1ª) em cima, a mais grave embaixo; a cabeça do braço à esquerda.
 */

export interface MarcaNoBraco {
  /** Índice da corda, da mais grave (0) para a mais aguda. */
  corda: number
  casa: number
  rotulo: string
  /** destaque = a nota/acorde escolhido; normal = as outras. */
  estilo: 'destaque' | 'forte' | 'normal'
}

const LARGURA_CASA = 30
const ESPACO_CORDA = 18
const MARGEM_ESQ = 42
const MARGEM_TOPO = 14
const MARCAS_DO_BRACO = [3, 5, 7, 9, 12, 15]

const CORES = {
  destaque: { fundo: '#a23b2a', borda: '#a23b2a', texto: '#fff', raio: 8 },
  forte: { fundo: '#1f3a2e', borda: '#1f3a2e', texto: '#fff', raio: 7.5 },
  normal: { fundo: '#f6f1e7', borda: '#6b6b63', texto: '#4a4a44', raio: 7 },
}

export default function Braco({
  instrumento,
  marcas,
  foco,
  casas = 15,
  descricao,
}: {
  instrumento: Instrumento
  marcas: MarcaNoBraco[]
  /** Casa para onde rolar o braço (ele é mais largo que a tela do celular). */
  foco: number
  casas?: number
  descricao: string
}) {
  const afinacao = AFINACOES[instrumento]
  const n = afinacao.cordas.length
  const largura = MARGEM_ESQ + casas * LARGURA_CASA + 8
  const altura = MARGEM_TOPO + (n - 1) * ESPACO_CORDA + 22
  const y = (corda: number) => MARGEM_TOPO + (n - 1 - corda) * ESPACO_CORDA // corda 0 (grave) embaixo
  const xCasa = (casa: number) => (casa === 0 ? MARGEM_ESQ - 12 : MARGEM_ESQ + (casa - 0.5) * LARGURA_CASA)

  const rolagem = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = rolagem.current
    if (!el) return
    const x = foco === 0 ? 0 : MARGEM_ESQ + (foco - 0.5) * LARGURA_CASA
    el.scrollTo({ left: Math.max(0, x - el.clientWidth / 2), behavior: 'smooth' })
  }, [foco])

  // Os destaques por último, para ficarem por cima.
  const ordem = { normal: 0, forte: 1, destaque: 2 }
  const ordenadas = [...marcas].sort((a, b) => ordem[a.estilo] - ordem[b.estilo])

  return (
    <div className="braco-rolagem" ref={rolagem}>
      <svg className="braco" viewBox={`0 0 ${largura} ${altura}`} width={largura} height={altura} role="img" aria-label={descricao}>
        {MARCAS_DO_BRACO.filter((m) => m <= casas).map((m) => (
          <circle key={m} cx={MARGEM_ESQ + (m - 0.5) * LARGURA_CASA} cy={altura - 6} r={m === 12 ? 3 : 2.2} fill="#b9b1a0" />
        ))}
        <rect x={MARGEM_ESQ - 3} y={y(n - 1) - 2} width={3} height={(n - 1) * ESPACO_CORDA + 4} fill="#1d1d1b" />
        {Array.from({ length: casas }, (_, i) => (
          <line
            key={i}
            x1={MARGEM_ESQ + (i + 1) * LARGURA_CASA}
            x2={MARGEM_ESQ + (i + 1) * LARGURA_CASA}
            y1={y(n - 1)}
            y2={y(0)}
            stroke="#c9c1b0"
          />
        ))}
        {afinacao.cordas.map((_, corda) => (
          <g key={corda}>
            <line x1={MARGEM_ESQ} x2={largura - 8} y1={y(corda)} y2={y(corda)} stroke="#6b6b63" strokeWidth={0.8 + corda * 0.15} />
            <text x={4} y={y(corda) + 3.5} fontSize="9" fill="#6b6b63">
              {afinacao.nomes[corda]}
            </text>
          </g>
        ))}
        {ordenadas.map((m, i) => {
          const cor = CORES[m.estilo]
          return (
            <g key={i}>
              <circle cx={xCasa(m.casa)} cy={y(m.corda)} r={cor.raio} fill={cor.fundo} stroke={cor.borda} strokeWidth={1.2} />
              <text
                x={xCasa(m.casa)}
                y={y(m.corda) + 3.2}
                fontSize={m.rotulo.length > 2 ? 6.5 : 8.5}
                fontWeight="700"
                textAnchor="middle"
                fill={cor.texto}
              >
                {m.rotulo}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
