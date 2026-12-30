import { Note } from 'tonal'

/**
 * Escreve e transpõe as notas cantadas a partir do tom escolhido.
 *
 * Cada nota é guardada como "distância da tônica" (intervalo). Assim, para
 * mudar de tom basta aplicar a mesma distância a partir da nova tônica — e a
 * grafia sai certa (em Fá maior o 4º grau é Si♭, não Lá♯).
 */

/** Intervalo a partir da tônica para cada distância em semitons, preferindo as notas da escala. */
const INTERVALO_POR_SEMITOM = ['1P', '2m', '2M', '3m', '3M', '4P', '4A', '5P', '6m', '6M', '7m', '7M']

/**
 * Grau da nota, contado sempre a partir da escala maior ("1", "3", "♭7"...).
 * No tom menor aparecem ♭3, ♭6 e ♭7, que é como se estuda melodia em tom menor.
 */
const GRAU_POR_SEMITOM = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7']

export interface NotaNoTom {
  /** Altura MIDI já transposta. */
  midi: number
  /** Nome da nota com a grafia do tom: "Bb", "F#". */
  nome: string
  /** Grau na escala do tom: "1", "5", "♭7"... */
  grau: string
}

function semitonsDaTonica(midi: number, tonica: string): number {
  return (((midi - Note.chroma(tonica)!) % 12) + 12) % 12
}

/**
 * Quanto subir ou descer (em semitons) para ir de uma tônica a outra,
 * escolhendo o caminho mais curto (no máximo 6 semitons para cada lado).
 */
export function deslocamentoEntreTons(origem: string, destino: string): number {
  const d = (((Note.chroma(destino)! - Note.chroma(origem)!) % 12) + 12) % 12
  return d > 6 ? d - 12 : d
}

/**
 * Notas fora da escala maior que, subindo meio tom para a próxima nota, se
 * escrevem com sustenido (Sol♯ → Lá em Dó, como no E7 → Am), e não com bemol.
 */
const SUBINDO: Record<number, [string, string]> = {
  1: ['1A', '♯1'],
  3: ['2A', '♯2'],
  8: ['5A', '♯5'],
  10: ['6A', '♯6'],
}

/**
 * `proximaMidi`: a nota seguinte da melodia, se houver. Uma nota de fora da escala
 * que sobe meio tom se escreve com sustenido (♯5 em vez de ♭6); descendo, com bemol.
 */
export function notaNoTom(midi: number, tonicaOrigem: string, tonicaDestino: string, proximaMidi?: number): NotaNoTom {
  const semitons = semitonsDaTonica(midi, tonicaOrigem)
  const subindoMeioTom = proximaMidi !== undefined && proximaMidi - midi === 1 && SUBINDO[semitons]
  const descendoMeioTom = proximaMidi !== undefined && midi - proximaMidi === 1 && semitons === 6
  const [intervalo, grau] = subindoMeioTom
    ? SUBINDO[semitons]
    : descendoMeioTom
      ? ['5d', '♭5']
      : [INTERVALO_POR_SEMITOM[semitons], GRAU_POR_SEMITOM[semitons]]
  const nome = Note.transpose(tonicaDestino, intervalo)
  return {
    midi: midi + deslocamentoEntreTons(tonicaOrigem, tonicaDestino),
    nome,
    grau,
  }
}
