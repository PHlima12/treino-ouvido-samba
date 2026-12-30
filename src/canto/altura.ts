import { PitchDetector } from 'pitchy'

/**
 * Detecção da altura (nota) da voz num pedaço curto de áudio.
 *
 * A voz cantada é "monofônica" (uma nota por vez), que é o caso mais fácil
 * para esse tipo de algoritmo (McLeod, da biblioteca `pitchy`).
 */

/** Uma medição: em que momento (s) e qual altura MIDI com casas decimais (ou null = silêncio/ruído). */
export interface Quadro {
  tempo: number
  midi: number | null
}

/** Clareza mínima (0 a 1) para aceitar a medição como nota cantada. */
const CLAREZA_MINIMA = 0.9
/** Volume mínimo (raiz da média dos quadrados) para não confundir ruído com voz. */
const VOLUME_MINIMO = 0.01
/** Faixa da voz humana cantada, com folga: ~Dó2 a ~Dó6. */
const FREQUENCIA_MINIMA = 60
const FREQUENCIA_MAXIMA = 1100

export function frequenciaParaMidi(frequencia: number): number {
  return 69 + 12 * Math.log2(frequencia / 440)
}

export function volume(amostras: ArrayLike<number>): number {
  let soma = 0
  for (let i = 0; i < amostras.length; i++) soma += amostras[i] * amostras[i]
  return Math.sqrt(soma / amostras.length)
}

export function criarDetector(tamanho: number) {
  const detector = PitchDetector.forFloat32Array(tamanho)
  /** Devolve a altura MIDI (com decimais) ou null se não for uma nota clara. */
  return function detectarAltura(amostras: Float32Array, taxaDeAmostragem: number): number | null {
    if (volume(amostras) < VOLUME_MINIMO) return null
    const [frequencia, clareza] = detector.findPitch(amostras, taxaDeAmostragem)
    if (clareza < CLAREZA_MINIMA) return null
    if (frequencia < FREQUENCIA_MINIMA || frequencia > FREQUENCIA_MAXIMA) return null
    return frequenciaParaMidi(frequencia)
  }
}
