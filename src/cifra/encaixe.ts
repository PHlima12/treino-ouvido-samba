import type { NotaCantada } from '../canto/notasDoCanto'
import type { Silaba } from './silabas'

/**
 * Encaixa as sílabas da letra nas notas cantadas.
 *
 * Normalmente é uma sílaba por nota, mas no canto acontece:
 * - melisma: uma sílaba esticada em várias notas ("a-mor" com o "mor" em 3 notas);
 * - elisão: duas sílabas cantadas numa nota só, quando uma palavra termina em
 *   vogal e a próxima começa com vogal ("que_eu", "de_um").
 *
 * Escolhe o encaixe de menor custo (programação dinâmica). Pausas na voz
 * ajudam: o começo de cada linha da letra costuma vir depois de uma pausa.
 */

const CUSTO_DE_MELISMA = 1
const CUSTO_DE_JUNTAR = 1.2
const CUSTO_DE_ELISAO = 0.3 // juntar fim de palavra com vogal + palavra que começa com vogal
const BONUS_LINHA_DEPOIS_DE_PAUSA = 0.6
const PAUSA_MINIMA_S = 0.35

const VOGAL_NO_FIM = /[aeiouáéíóúâêôãõày]$/i
const VOGAL_NO_INICIO = /^[aeiouáéíóúâêôãõàhy]/i

/** Para cada sílaba, o índice da nota em que ela começa. */
export function encaixarSilabas(silabas: Silaba[], notas: NotaCantada[]): number[] {
  const S = silabas.length
  const N = notas.length
  if (S === 0 || N === 0) return silabas.map(() => 0)

  const pausaAntes = notas.map((n, i) => (i === 0 ? Infinity : n.inicio - (notas[i - 1].inicio + notas[i - 1].duracao)))
  const ehElisao = (s: number) =>
    s + 1 < S &&
    silabas[s].fimDePalavra &&
    silabas[s + 1].inicioDePalavra &&
    silabas[s].linha === silabas[s + 1].linha &&
    VOGAL_NO_FIM.test(silabas[s].texto) &&
    VOGAL_NO_INICIO.test(silabas[s + 1].texto)
  const bonusDeLinha = (s: number, n: number) =>
    s > 0 && silabas[s].linha !== silabas[s - 1].linha && pausaAntes[n] >= PAUSA_MINIMA_S ? BONUS_LINHA_DEPOIS_DE_PAUSA : 0

  // custo[s][n] = menor custo para encaixar as sílabas 0..s-1 nas notas 0..n-1
  // (a sílaba s começa na nota n).
  const custo: number[][] = Array.from({ length: S + 1 }, () => new Array(N + 1).fill(Infinity))
  const deOnde: [number, number][][] = Array.from({ length: S + 1 }, () => new Array(N + 1).fill([-1, -1]))
  custo[0][0] = 0

  for (let s = 0; s < S; s++) {
    for (let n = 0; n < N; n++) {
      const atual = custo[s][n]
      if (atual === Infinity) continue
      const bonus = bonusDeLinha(s, n)
      // 1) a sílaba s fica com k notas (k = 1 normal; k > 1 melisma)
      for (let k = 1; n + k <= N; k++) {
        const valor = atual + (k - 1) * CUSTO_DE_MELISMA - bonus
        if (valor < custo[s + 1][n + k]) {
          custo[s + 1][n + k] = valor
          deOnde[s + 1][n + k] = [s, n]
        }
        if (k > 6) break // melismas maiores que isso são raros
      }
      // 2) as sílabas s e s+1 dividem uma nota só
      if (s + 2 <= S && n + 1 <= N) {
        const valor = atual + (ehElisao(s) ? CUSTO_DE_ELISAO : CUSTO_DE_JUNTAR) - bonus
        if (valor < custo[s + 2][n + 1]) {
          custo[s + 2][n + 1] = valor
          deOnde[s + 2][n + 1] = [s, n]
        }
      }
    }
  }

  // Se sobrarem sílabas ou notas, encaixa o que der: escolhe o melhor ponto final.
  let melhor: [number, number] = [S, N]
  if (custo[S][N] === Infinity) {
    let menor = Infinity
    for (let s = 0; s <= S; s++)
      for (let n = 0; n <= N; n++) {
        const sobra = (S - s) * 2 + (N - n) * 0.5
        if (custo[s][n] + sobra < menor) {
          menor = custo[s][n] + sobra
          melhor = [s, n]
        }
      }
  }

  const inicioDaSilaba = new Array(S).fill(-1)
  let [s, n] = melhor
  while (s > 0) {
    const [sa, na] = deOnde[s][n]
    for (let i = sa; i < s; i++) inicioDaSilaba[i] = na
    ;[s, n] = [sa, na]
  }
  // Sílabas que sobraram no fim ficam na última nota.
  for (let i = 0; i < S; i++) if (inicioDaSilaba[i] < 0) inicioDaSilaba[i] = Math.min(N - 1, i > 0 ? inicioDaSilaba[i - 1] : 0)
  return inicioDaSilaba
}
