import { describe, expect, it } from 'vitest'
import { harmonizar } from './harmonizar'
import { estimarAndamento } from './andamento'
import type { NotaCantada } from './notasDoCanto'

/** Monta notas a partir de [midi, duração em tempos], com a batida dada. */
function melodia(notas: [number, number][], batida: number, inicio = 0): NotaCantada[] {
  let t = inicio
  return notas.map(([midi, tempos]) => {
    const nota = { midi, inicio: t, duracao: tempos * batida * 0.95 }
    t += tempos * batida
    return nota
  })
}

const cifras = (trechos: ReturnType<typeof harmonizar>) => trechos.map((t) => t.acorde.cifra)

describe('harmonização', () => {
  const batida = 0.6 // 100 bpm
  const opcoes = { bpm: 100, temposPorCompasso: 2, compassosPorAcorde: 1 }

  it('arpejos da volta em Dó: C – Am – Dm – G7 – C', () => {
    const notas = melodia(
      [
        [60, 0.5], [64, 0.5], [67, 1], // C
        [69, 0.5], [72, 0.5], [64, 1], // Am
        [62, 0.5], [65, 0.5], [69, 1], // Dm
        [67, 0.5], [71, 0.5], [65, 1], // G7
        [60, 2], // C
      ],
      batida,
    )
    expect(cifras(harmonizar(notas, 'C', 'maior', 'C', opcoes))).toEqual(['C', 'Am', 'Dm', 'G7', 'C'])
  })

  it('o mesmo, escrito em Fá: F – Dm – Gm – C7 – F', () => {
    const notas = melodia(
      [[60, 0.5], [64, 0.5], [67, 1], [69, 0.5], [72, 0.5], [64, 1], [62, 0.5], [65, 0.5], [69, 1], [67, 0.5], [71, 0.5], [65, 1], [60, 2]],
      batida,
    )
    expect(cifras(harmonizar(notas, 'C', 'maior', 'F', opcoes))).toEqual(['F', 'Dm', 'Gm', 'C7', 'F'])
  })

  it('Sol♯ na melodia puxa o III7 (E7) antes do Lá menor', () => {
    const notas = melodia(
      [
        [60, 1], [67, 1], // C
        [68, 1], [71, 1], // E7 (Sol♯, Si)
        [69, 1], [72, 1], // Am
        [67, 1], [65, 1], // G7
        [60, 2], // C
      ],
      batida,
    )
    expect(cifras(harmonizar(notas, 'C', 'maior', 'C', opcoes))).toEqual(['C', 'E7', 'Am', 'G7', 'C'])
  })

  it('Parabéns em Dó (3/4, com anacruse): C ... G7 ... G7 ... C', () => {
    const b = 0.5
    const notas = melodia(
      [
        [55, 0.75], [55, 0.25], // "Pa-ra" (anacruse)
        [57, 1], [55, 1], [60, 1], // "béns pra vo-"
        [59, 2], [55, 0.75], [55, 0.25], // "cê" + "nes-ta"
        [57, 1], [55, 1], [62, 1], // "da-ta que-"
        [60, 3], // "ri-da"
      ],
      b,
    )
    const trechos = harmonizar(notas, 'C', 'maior', 'C', { bpm: 120, temposPorCompasso: 3, compassosPorAcorde: 1 })
    const acordeDaNota = (midi: number) => trechos.find((t) => t.notas.some((n) => n.midi === midi && n.duracao > 0.4))!.acorde.cifra
    expect(acordeDaNota(59)).toBe('G7') // "cê" no Si
    expect(acordeDaNota(62)).toBe('G7') // "que-" no Ré
    expect(cifras(trechos).at(-1)).toBe('C') // termina no I
    expect(cifras(trechos)).toContain('C')
  })

  it('tom menor: Am – Dm – E7 – Am', () => {
    const notas = melodia(
      [[57, 0.5], [60, 0.5], [64, 1], [62, 0.5], [65, 0.5], [69, 1], [64, 0.5], [68, 0.5], [71, 1], [69, 2]],
      batida,
    )
    expect(cifras(harmonizar(notas, 'A', 'menor', 'A', opcoes))).toEqual(['Am', 'Dm', 'E7', 'Am'])
  })

  it('cada trecho traz 2 alternativas diferentes da escolhida', () => {
    const notas = melodia([[60, 2], [67, 2], [60, 2]], batida)
    for (const trecho of harmonizar(notas, 'C', 'maior', 'C', opcoes)) {
      expect(trecho.alternativas).toHaveLength(2)
      expect(trecho.alternativas.map((a) => a.cifra)).not.toContain(trecho.acorde.cifra)
    }
  })

  it('sem notas, sem acordes', () => {
    expect(harmonizar([], 'C', 'maior', 'C', opcoes)).toEqual([])
  })
})

describe('andamento', () => {
  it('notas a cada 0,6 s → 100 bpm', () => {
    const notas = melodia(Array.from({ length: 16 }, (_, i): [number, number] => [60 + (i % 3), 1]), 0.6)
    expect(estimarAndamento(notas)).toBeGreaterThanOrEqual(98)
    expect(estimarAndamento(notas)).toBeLessThanOrEqual(102)
  })

  it('com colcheias no meio, ainda acha a batida', () => {
    const ritmo: [number, number][] = []
    for (let i = 0; i < 8; i++) ritmo.push([60, 0.5], [62, 0.5], [64, 1])
    const bpm = estimarAndamento(melodia(ritmo, 0.5))
    expect([60, 120].some((alvo) => Math.abs(bpm - alvo) <= 2)).toBe(true)
  })

  it('poucas notas: usa 90 como padrão', () => {
    expect(estimarAndamento([])).toBe(90)
  })
})
