import type { Instrumento } from '../som/motorDeSom'
import { AFINACOES } from './desenhos'

/**
 * Onde tocar cada nota de uma melodia no braço.
 *
 * A mesma nota existe em vários lugares do braço (ex.: o Mi4 do violão é a
 * 1ª corda solta, a 2ª corda na casa 5, a 3ª na casa 9...). Para a melodia,
 * escolhemos a sequência de posições em que a mão anda menos — como um
 * professor faria ao escrever a tablatura —, preferindo a região mais perto
 * da cabeça do braço.
 */

export const ULTIMA_CASA_DA_MELODIA = 15
const ALCANCE_DA_MAO = 3 // casas que a mão alcança sem mudar de posição

export interface Posicao {
  /** Índice da corda, da mais grave (0) para a mais aguda. */
  corda: number
  /** Número da corda como se fala: 1ª = a mais aguda. */
  numeroDaCorda: number
  casa: number
}

export interface MelodiaNoBraco {
  posicoes: Posicao[]
  /** Quantas oitavas a melodia foi deslocada para caber no instrumento (+1 = uma acima). */
  oitavas: number
}

export function posicoesDaNota(midi: number, instrumento: Instrumento): Posicao[] {
  const cordas = AFINACOES[instrumento].cordas
  const resultado: Posicao[] = []
  cordas.forEach((solta, corda) => {
    const casa = midi - solta
    if (casa >= 0 && casa <= ULTIMA_CASA_DA_MELODIA) {
      resultado.push({ corda, numeroDaCorda: cordas.length - corda, casa })
    }
  })
  return resultado
}

/** Quantas oitavas subir (ou descer) para a melodia caber no braço. */
export function oitavasParaCaber(midis: number[], instrumento: Instrumento): number {
  if (midis.length === 0) return 0
  const cordas = AFINACOES[instrumento].cordas
  const menorPossivel = cordas[0]
  const maiorPossivel = cordas[cordas.length - 1] + ULTIMA_CASA_DA_MELODIA
  let oitavas = 0
  const menor = Math.min(...midis)
  const maior = Math.max(...midis)
  while (menor + 12 * oitavas < menorPossivel) oitavas++
  while (maior + 12 * oitavas > maiorPossivel && menor + 12 * (oitavas - 1) >= menorPossivel) oitavas--
  return oitavas
}

/** Custo de deslocar a mão uma casa (mudar de posição). */
const CUSTO_DE_DESLOCAR = 1
/** Pequena preferência pela região perto da cabeça do braço. */
const CUSTO_DA_REGIAO = 0.05
/** Apertar uma casa custa um pouco mais que tocar a corda solta. */
const CUSTO_DE_APERTAR = 0.1
/** Dedos mais longe do indicador (o mindinho na 4ª casa da posição) são mais fracos. */
const CUSTO_DO_ESTICAMENTO = 0.04

function custoDaNota(p: Posicao, mao: number): number {
  if (p.casa === 0) return 0
  return CUSTO_DE_APERTAR + (p.casa - mao) * CUSTO_DO_ESTICAMENTO
}

/**
 * Casas onde o dedo indicador pode estar para alcançar esta posição.
 * Corda solta não depende da mão: qualquer posição serve.
 */
function maosPossiveis(p: Posicao): number[] {
  if (p.casa === 0) return Array.from({ length: ULTIMA_CASA_DA_MELODIA }, (_, i) => i + 1)
  const maos: number[] = []
  for (let mao = Math.max(1, p.casa - ALCANCE_DA_MAO); mao <= p.casa; mao++) maos.push(mao)
  return maos
}

export function melodiaNoBraco(midis: number[], instrumento: Instrumento): MelodiaNoBraco {
  const oitavas = oitavasParaCaber(midis, instrumento)
  const alturas = midis.map((m) => m + 12 * oitavas)
  const opcoes = alturas.map((m) => posicoesDaNota(m, instrumento))
  if (opcoes.length === 0) return { posicoes: [], oitavas }
  // Nota que mesmo assim não cabe (melodia larga demais): usa a mais perto do limite.
  opcoes.forEach((lista, i) => {
    if (lista.length === 0) {
      const cordas = AFINACOES[instrumento].cordas
      const casa = Math.max(0, Math.min(ULTIMA_CASA_DA_MELODIA, alturas[i] - cordas[cordas.length - 1]))
      lista.push({ corda: cordas.length - 1, numeroDaCorda: 1, casa })
    }
  })

  // Programação dinâmica sobre (posição da nota, posição da mão): o custo é
  // quanto a mão se desloca ao longo da melodia, mais uma pequena preferência
  // pelas primeiras casas. Assim a mão fica numa região enquanto der.
  type Estado = { opcao: number; mao: number; custo: number; anterior: number }
  const etapas: Estado[][] = []
  opcoes.forEach((lista, i) => {
    const estados: Estado[] = []
    lista.forEach((posicao, opcao) => {
      for (const mao of maosPossiveis(posicao)) {
        let melhor = { custo: 0, anterior: -1 }
        if (i > 0) {
          melhor = { custo: Infinity, anterior: -1 }
          etapas[i - 1].forEach((antes, k) => {
            const valor = antes.custo + Math.abs(mao - antes.mao) * CUSTO_DE_DESLOCAR
            if (valor < melhor.custo) melhor = { custo: valor, anterior: k }
          })
        }
        const custo = melhor.custo + mao * CUSTO_DA_REGIAO + custoDaNota(posicao, mao)
        estados.push({ opcao, mao, custo, anterior: melhor.anterior })
      }
    })
    etapas.push(estados)
  })

  const ultima = etapas[etapas.length - 1]
  let k = ultima.reduce((m, e, j) => (e.custo < ultima[m].custo ? j : m), 0)
  const escolhidas: Posicao[] = []
  for (let i = etapas.length - 1; i >= 0; i--) {
    escolhidas.unshift(opcoes[i][etapas[i][k].opcao])
    k = etapas[i][k].anterior
  }
  return { posicoes: escolhidas, oitavas }
}
