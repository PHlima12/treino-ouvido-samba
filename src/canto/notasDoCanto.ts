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
 * 4. Limpeza: trechos curtos demais (escorregadas entre notas) são descartados.
 */

export interface NotaCantada {
  midi: number
  /** Segundos desde o começo da gravação. */
  inicio: number
  duracao: number
}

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

export function segmentarNotas(quadros: Quadro[], opcoes: OpcoesDeSegmentacao = {}): NotaCantada[] {
  const duracaoMinima = opcoes.duracaoMinima ?? 0.12
  const meiaJanela = Math.floor((opcoes.janelaDaMediana ?? 5) / 2)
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

  // 3: agrupa medições seguidas com a mesma nota.
  const grupos: NotaCantada[] = []
  let atual: { midi: number; inicio: number; fim: number } | null = null
  notasPorQuadro.forEach((midi, i) => {
    const tempo = quadros[i].tempo
    if (atual && midi === atual.midi) {
      atual.fim = tempo + passo
      return
    }
    if (atual) grupos.push({ midi: atual.midi, inicio: atual.inicio, duracao: atual.fim - atual.inicio })
    atual = midi === null ? null : { midi, inicio: tempo, fim: tempo + passo }
  })
  if (atual) {
    const ultimo = atual as { midi: number; inicio: number; fim: number }
    grupos.push({ midi: ultimo.midi, inicio: ultimo.inicio, duracao: ultimo.fim - ultimo.inicio })
  }

  // 4: descarta trechos curtos demais.
  return grupos.filter((nota) => nota.duracao >= duracaoMinima - 1e-9)
}
