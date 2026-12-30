import { TONICAS_MAIORES, TONICAS_MENORES } from '../teoria/campoHarmonico'
import { Note } from 'tonal'
import type { NotaCantada } from './notasDoCanto'

/**
 * Descobre o tom provável de uma melodia.
 *
 * Soma quanto tempo a melodia passa em cada uma das 12 notas e compara com o
 * "perfil" de cada tom (quanto cada nota costuma pesar num tom maior ou
 * menor: a tônica e a quinta pesam mais, notas fora da escala pesam pouco).
 * São os perfis de Krumhansl e Kessler, um método clássico.
 *
 * Além disso, a última nota ganha peso extra: a melodia quase sempre
 * termina na tônica (é onde a música "repousa"). Sem isso, melodias curtas
 * confundem tons vizinhos (o "Parabéns" em Dó parece Sol maior, porque
 * passa muito pelo Sol e nunca pelo Fá).
 *
 * Limitação conhecida: tom maior e o relativo menor (Dó maior × Lá menor)
 * usam as mesmas notas e costumam empatar. Por isso devolvemos os mais
 * prováveis para a pessoa escolher.
 */

export type ModoDoTom = 'maior' | 'menor'

export interface TomProvavel {
  tonica: string
  modo: ModoDoTom
  /** Nome em cifra: "F" ou "Dm". */
  nome: string
  /** Correlação com o perfil, de -1 a 1 (quanto maior, mais provável). */
  pontuacao: number
}

const PERFIL_MAIOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
const PERFIL_MENOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

function correlacao(a: number[], b: number[]): number {
  const media = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length
  const ma = media(a)
  const mb = media(b)
  let num = 0
  let da = 0
  let db = 0
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb)
    da += (a[i] - ma) ** 2
    db += (b[i] - mb) ** 2
  }
  return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db)
}

/** Peso extra da última nota, em relação ao tempo total cantado. */
const PESO_DA_NOTA_FINAL = 0.25

/** Tempo total em cada uma das 12 notas (0 = Dó), com o peso extra da nota final. */
export function histogramaDeNotas(notas: NotaCantada[]): number[] {
  const tempos = new Array(12).fill(0)
  for (const nota of notas) tempos[((nota.midi % 12) + 12) % 12] += nota.duracao
  if (notas.length > 0) {
    const total = tempos.reduce((s, t) => s + t, 0)
    const ultima = notas[notas.length - 1]
    tempos[((ultima.midi % 12) + 12) % 12] += total * PESO_DA_NOTA_FINAL
  }
  return tempos
}

export function estimarTons(notas: NotaCantada[], quantos = 3): TomProvavel[] {
  const histograma = histogramaDeNotas(notas)
  if (histograma.every((t) => t === 0)) return []

  const candidatos: TomProvavel[] = []
  for (const [modo, perfil, tonicas] of [
    ['maior', PERFIL_MAIOR, TONICAS_MAIORES],
    ['menor', PERFIL_MENOR, TONICAS_MENORES],
  ] as const) {
    for (const tonica of tonicas) {
      const deslocamento = Note.chroma(tonica)!
      // Gira o perfil para começar na tônica deste tom.
      const perfilNoTom = perfil.map((_, i) => perfil[(i - deslocamento + 12) % 12])
      candidatos.push({
        tonica,
        modo,
        nome: modo === 'maior' ? tonica : `${tonica}m`,
        pontuacao: correlacao(histograma, perfilNoTom),
      })
    }
  }
  return candidatos.sort((a, b) => b.pontuacao - a.pontuacao).slice(0, quantos)
}
