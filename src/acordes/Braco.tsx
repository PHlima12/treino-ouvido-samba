import { useEffect, useRef } from 'react'
import type { Instrumento } from '../som/motorDeSom'
import { AFINACOES } from './desenhos'
import type { Posicao } from './posicoes'

/**
 * Braço do instrumento na horizontal, como visto por quem toca olhando para baixo:
 * a corda mais aguda (1ª) em cima, a mais grave embaixo; a cabeça do braço à esquerda.
 * Mostra a nota atual em destaque e as próximas, numeradas, mais claras.
 */

const LARGURA_CASA = 30
const ESPACO_CORDA = 18
const MARGEM_ESQ = 42
const MARGEM_TOPO = 14
const MARCAS = [3, 5, 7, 9, 12, 15]

export default function Braco({
  instrumento,
  atual,
  proximas,
  casas = 15,
}: {
  instrumento: Instrumento
  atual: Posicao | null
  proximas: Posicao[]
  casas?: number
}) {
  const afinacao = AFINACOES[instrumento]
  const n = afinacao.cordas.length
  const largura = MARGEM_ESQ + casas * LARGURA_CASA + 8
  const altura = MARGEM_TOPO + (n - 1) * ESPACO_CORDA + 22
  // corda 0 (grave) embaixo
  const y = (corda: number) => MARGEM_TOPO + (n - 1 - corda) * ESPACO_CORDA
  const xCasa = (casa: number) => (casa === 0 ? MARGEM_ESQ - 12 : MARGEM_ESQ + (casa - 0.5) * LARGURA_CASA)

  // Rola o braço até a nota atual (ele é mais largo que a tela do celular).
  const rolagem = useRef<HTMLDivElement>(null)
  const casaAtual = atual?.casa ?? 0
  useEffect(() => {
    const el = rolagem.current
    if (!el) return
    el.scrollTo({ left: Math.max(0, xCasa(casaAtual) - el.clientWidth / 2), behavior: 'smooth' })
    // xCasa só depende de constantes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [casaAtual])

  const marcador = (p: Posicao, destaque: boolean, rotulo: string, chave: string) => (
    <g key={chave}>
      <circle
        cx={xCasa(p.casa)}
        cy={y(p.corda)}
        r={destaque ? 8 : 6.5}
        fill={destaque ? '#a23b2a' : '#f6f1e7'}
        stroke={destaque ? '#a23b2a' : '#6b6b63'}
        strokeWidth={1.2}
      />
      <text x={xCasa(p.casa)} y={y(p.corda) + 3.5} fontSize="9" fontWeight="700" textAnchor="middle" fill={destaque ? '#fff' : '#4a4a44'}>
        {rotulo}
      </text>
    </g>
  )

  return (
    <div className="braco-rolagem" ref={rolagem}>
      <svg
        className="braco"
        viewBox={`0 0 ${largura} ${altura}`}
        width={largura}
        height={altura}
        role="img"
        aria-label={atual ? `${atual.numeroDaCorda}ª corda, casa ${atual.casa === 0 ? 'solta' : atual.casa}` : 'braço'}
      >
        {/* marcações do braço */}
        {MARCAS.filter((m) => m <= casas).map((m) => (
          <circle key={m} cx={MARGEM_ESQ + (m - 0.5) * LARGURA_CASA} cy={altura - 6} r={m === 12 ? 3 : 2.2} fill="#b9b1a0" />
        ))}
        {/* pestana da cabeça e trastes */}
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
        {/* cordas, com o nome à esquerda */}
        {afinacao.cordas.map((_, corda) => (
          <g key={corda}>
            <line x1={MARGEM_ESQ} x2={largura - 8} y1={y(corda)} y2={y(corda)} stroke="#6b6b63" strokeWidth={0.8 + corda * 0.15} />
            <text x={4} y={y(corda) + 3.5} fontSize="9" fill="#6b6b63">
              {afinacao.nomes[corda]}
            </text>
          </g>
        ))}
        {proximas
          .map((p, i) => ({ p, rotulo: String(i + 1) }))
          // Mesma posição repetida (ex.: Sol, Sol): mostra uma vez só, com o número da primeira.
          .filter(({ p }, i, lista) => {
            const mesma = (q: Posicao) => q.corda === p.corda && q.casa === p.casa
            return !(atual && mesma(atual)) && lista.findIndex((o) => mesma(o.p)) === i
          })
          .map(({ p, rotulo }, i) => marcador(p, false, rotulo, `p${i}`))}
        {atual && marcador(atual, true, '●', 'atual')}
      </svg>
    </div>
  )
}
