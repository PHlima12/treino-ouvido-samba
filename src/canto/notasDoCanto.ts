import type { Quadro } from './altura'

/**
 * Transforma as medições de altura (várias por segundo) em notas.
 *
 * Passos:
 * 1. Afinação geral: quem canta pode estar todo um pouco acima ou abaixo
 *    do lá 440. Calculamos esse desvio e descontamos, para não arredondar
 *    metade das notas para o lado errado.
 * 2. Suavização: a mediana das medições vizinhas tira "pulos" isolados
 *    (erros de oitava, consoantes).
 * 3. Agrupamento: medições seguidas na mesma nota viram uma nota.
 *    Silêncios separam notas (assim notas repetidas continuam separadas).
 * 4. Limpeza: trechos curtos demais são descartados, e também as "escorregadas"
 *    (a voz deslizando de uma nota para outra), que aparecem como notas curtas
 *    com a altura mudando o tempo todo entre duas notas firmes.
 * 5. Certeza: cada nota ganha uma nota de 0 a 1 pela estabilidade da voz e pela
 *    duração; as incertas aparecem marcadas para conferir de ouvido.
 */

export interface NotaCantada {
  midi: number
  /** Segundos desde o começo da gravação. */
  inicio: number
  duracao: number
  /** De 0 a 1: quão firme e longa foi a nota (ausente = não medido). */
  certeza?: number
}

/** Abaixo disso, a nota aparece como incerta ("?"). */
export const CERTEZA_MINIMA = 0.6

export interface OpcoesDeSegmentacao {
  /** Duração mínima de uma nota, em segundos. */
  duracaoMinima?: number
  /** Quantas medições vizinhas entram na mediana (ímpar). */
  janelaDaMediana?: number
}

function mediana(valores: number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  return ordenados.length % 2 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2
}

/** Desvio médio de afinação, em semitons (entre -0,5 e +0,5). */
export function desvioDeAfinacao(quadros: Quadro[]): number {
  const desvios = quadros.filter((q) => q.midi !== null).map((q) => q.midi! - Math.round(q.midi!))
  if (desvios.length === 0) return 0
  return mediana(desvios)
}

/** Duração abaixo da qual uma nota "escorregando" é tratada como passagem da voz, não como nota. */
const DURACAO_DE_ESCORREGADA = 0.16
/** Inclinação (semitons por segundo) a partir da qual a altura está "deslizando". */
const INCLINACAO_DE_ESCORREGADA = 6

function inclinacao(tempos: number[], alturas: number[]): number {
  const n = tempos.length
  if (n < 2) return 0
  const mt = tempos.reduce((s, t) => s + t, 0) / n
  const ma = alturas.reduce((s, a) => s + a, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (tempos[i] - mt) * (alturas[i] - ma)
    den += (tempos[i] - mt) ** 2
  }
  return den === 0 ? 0 : num / den
}

function desvioPadrao(valores: number[]): number {
  if (valores.length < 2) return 0
  const m = valores.reduce((s, v) => s + v, 0) / valores.length
  return Math.sqrt(valores.reduce((s, v) => s + (v - m) ** 2, 0) / valores.length)
}

interface Grupo {
  midi: number
  inicio: number
  fim: number
  tempos: number[]
  alturas: number[]
}

export function segmentarNotas(quadros: Quadro[], opcoes: OpcoesDeSegmentacao = {}): NotaCantada[] {
  const duracaoMinima = opcoes.duracaoMinima ?? 0.09
  const meiaJanela = Math.floor((opcoes.janelaDaMediana ?? 3) / 2)
  if (quadros.length === 0) return []

  const desvio = desvioDeAfinacao(quadros)
  const passo = quadros.length > 1 ? (quadros[quadros.length - 1].tempo - quadros[0].tempo) / (quadros.length - 1) : 0.02

  // 1 e 2: desconta a afinação geral e suaviza com a mediana dos vizinhos com voz.
  const notasPorQuadro: (number | null)[] = quadros.map((quadro, i) => {
    if (quadro.midi === null) return null
    const vizinhos: number[] = []
    for (let j = Math.max(0, i - meiaJanela); j <= Math.min(quadros.length - 1, i + meiaJanela); j++) {
      const m = quadros[j].midi
      if (m !== null) vizinhos.push(m - desvio)
    }
    return Math.round(mediana(vizinhos))
  })

  // 3: agrupa medições seguidas com a mesma nota (guardando as alturas originais).
  const grupos: Grupo[] = []
  let atual: Grupo | null = null
  notasPorQuadro.forEach((midi, i) => {
    const { tempo, midi: bruto } = quadros[i]
    if (atual && midi === atual.midi) {
      atual.fim = tempo + passo
      atual.tempos.push(tempo)
      atual.alturas.push(bruto! - desvio)
      return
    }
    if (atual) grupos.push(atual)
    atual = midi === null ? null : { midi, inicio: tempo, fim: tempo + passo, tempos: [tempo], alturas: [bruto! - desvio] }
  })
  if (atual) grupos.push(atual)

  // 4: descarta trechos curtos demais e escorregadas entre duas notas.
  const longos = grupos.filter((g) => g.fim - g.inicio >= duracaoMinima - 1e-9)
  const semEscorregadas = longos.filter((g, i) => {
    const duracao = g.fim - g.inicio
    if (duracao >= DURACAO_DE_ESCORREGADA) return true
    const antes = longos[i - 1]
    const depois = longos[i + 1]
    if (!antes || !depois) return true
    const colado = g.inicio - antes.fim < 0.05 && depois.inicio - g.fim < 0.05
    const noMeio = (antes.midi < g.midi && g.midi < depois.midi) || (antes.midi > g.midi && g.midi > depois.midi)
    const deslizando = Math.abs(inclinacao(g.tempos, g.alturas)) >= INCLINACAO_DE_ESCORREGADA
    return !(colado && noMeio && deslizando)
  })

  // 5: certeza pela estabilidade e pela duração.
  return semEscorregadas.map((g) => {
    const duracao = g.fim - g.inicio
    const instabilidade = desvioPadrao(g.alturas.map((a) => a - g.midi))
    const firmeza = Math.max(0, Math.min(1, 1 - (instabilidade - 0.15) / 0.5))
    const tamanho = Math.min(1, duracao / 0.15)
    return { midi: g.midi, inicio: g.inicio, duracao, certeza: Math.round(firmeza * tamanho * 100) / 100 }
  })
}
