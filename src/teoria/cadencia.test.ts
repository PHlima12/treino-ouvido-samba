import { describe, expect, it } from 'vitest'
import { cadencia } from './cadencia'

describe('cadência de referência', () => {
  it('Dó maior: C – F – G7 – C', () => {
    expect(cadencia('C', 'maior').map((a) => a.cifra)).toEqual(['C', 'F', 'G7', 'C'])
  })

  it('Lá menor: Am – Dm – E7 – Am (V7 do menor harmônico)', () => {
    expect(cadencia('A', 'menor-natural').map((a) => a.cifra)).toEqual(['Am', 'Dm', 'E7', 'Am'])
    expect(cadencia('A', 'menor-harmonico').map((a) => a.cifra)).toEqual(['Am', 'Dm', 'E7', 'Am'])
  })

  it('graus da cadência em Fá maior', () => {
    expect(cadencia('F', 'maior').map((a) => a.grau)).toEqual(['I', 'IV', 'V7', 'I'])
  })

  it('tríades têm 3 notas e o V7 tem 4', () => {
    expect(cadencia('G', 'maior').map((a) => a.notas.length)).toEqual([3, 3, 4, 3])
  })
})
