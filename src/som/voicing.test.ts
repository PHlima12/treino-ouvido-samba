import { describe, expect, it } from 'vitest'
import { Note } from 'tonal'
import { voicing, voicingCavaquinho } from './voicing'
import { campoHarmonico, TONICAS_MAIORES } from '../teoria/campoHarmonico'

describe('voicing', () => {
  it('Dó maior: Dó3 no baixo, depois Mi3, Sol3, Dó4', () => {
    expect(voicing(['C', 'E', 'G'])).toEqual([48, 52, 55, 60])
  })

  it('G7: Sol2 no baixo, depois Si3, Ré4, Fá4, Sol4', () => {
    expect(voicing(['G', 'B', 'D', 'F'])).toEqual([43, 59, 62, 65, 67])
  })

  it('aceita bemóis e sustenidos', () => {
    expect(voicing(['Bb', 'D', 'F'])).toEqual(voicing(['A#', 'D', 'F']))
  })

  it('lista vazia não toca nada', () => {
    expect(voicing([])).toEqual([])
  })

  it.each(TONICAS_MAIORES.map((t) => [t]))('todos os acordes de %s maior ficam na região do violão', (tonica) => {
    for (const acorde of campoHarmonico(tonica, 'maior').acordes) {
      const alturas = voicing(acorde.notas)
      const [baixo, ...cima] = alturas
      expect(baixo).toBeGreaterThanOrEqual(40)
      expect(baixo).toBeLessThanOrEqual(51)
      expect(Math.max(...alturas)).toBeLessThanOrEqual(81)
      // em ordem crescente, sem repetir
      cima.forEach((altura, i) => expect(altura).toBeGreaterThan(i === 0 ? baixo : cima[i - 1]))
      // todas as notas do acorde aparecem
      const presentes = new Set(alturas.map((a) => a % 12))
      for (const nota of acorde.notas) expect(presentes.has(Note.chroma(nota)!)).toBe(true)
    }
  })
})

describe('voicing de cavaquinho', () => {
  it('Dó maior: Mi4, Sol4, Dó5, Mi5', () => {
    expect(voicingCavaquinho(['C', 'E', 'G'])).toEqual([64, 67, 72, 76])
  })

  it('G7: Ré4, Fá4, Sol4, Si4 (forma comum de G7 no cavaco)', () => {
    expect(voicingCavaquinho(['G', 'B', 'D', 'F'])).toEqual([62, 65, 67, 71])
  })

  it('Ré maior começa na corda Ré solta', () => {
    expect(voicingCavaquinho(['D', 'F#', 'A'])).toEqual([62, 66, 69, 74])
  })

  it('lista vazia não toca nada', () => {
    expect(voicingCavaquinho([])).toEqual([])
  })

  it.each(TONICAS_MAIORES.map((t) => [t]))('acordes de %s maior: 4 notas no agudo, sem baixo', (tonica) => {
    for (const acorde of campoHarmonico(tonica, 'maior').acordes) {
      for (const notas of [acorde.notas.slice(0, 3), acorde.notas]) {
        const alturas = voicingCavaquinho(notas)
        expect(alturas).toHaveLength(4)
        expect(Math.min(...alturas)).toBeGreaterThanOrEqual(62)
        expect(Math.max(...alturas)).toBeLessThanOrEqual(81)
        alturas.slice(1).forEach((a, i) => expect(a).toBeGreaterThan(alturas[i]))
        // só notas do acorde
        const permitidas = new Set(notas.map((n) => Note.chroma(n)))
        alturas.forEach((a) => expect(permitidas.has(a % 12)).toBe(true))
      }
    }
  })
})
