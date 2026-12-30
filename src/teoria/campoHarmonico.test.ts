import { describe, expect, it } from 'vitest'
import {
  campoHarmonico,
  nomeEmPortugues,
  paraExibir,
  TONICAS_MAIORES,
  TONICAS_MENORES,
  type Modo,
} from './campoHarmonico'

const cifras = (tonica: string, modo: Modo) =>
  campoHarmonico(tonica, modo).acordes.map((a) => a.cifraTetrade)

describe('campo harmônico maior', () => {
  it('Dó maior', () => {
    expect(cifras('C', 'maior')).toEqual(['C7M', 'Dm7', 'Em7', 'F7M', 'G7', 'Am7', 'Bm7(b5)'])
  })

  it('Fá maior usa Si♭, não Lá♯', () => {
    const campo = campoHarmonico('F', 'maior')
    expect(campo.acordes[3].cifraTriade).toBe('Bb')
    expect(cifras('F', 'maior')).toEqual(['F7M', 'Gm7', 'Am7', 'Bb7M', 'C7', 'Dm7', 'Em7(b5)'])
  })

  it('Mi♭ maior', () => {
    expect(cifras('Eb', 'maior')).toEqual(['Eb7M', 'Fm7', 'Gm7', 'Ab7M', 'Bb7', 'Cm7', 'Dm7(b5)'])
  })

  it('Fá♯ maior escreve Mi♯ no VII grau', () => {
    expect(campoHarmonico('F#', 'maior').acordes[6].cifraTetrade).toBe('E#m7(b5)')
  })

  it('graus em romano como se fala na roda', () => {
    const campo = campoHarmonico('G', 'maior')
    expect(campo.acordes.map((a) => a.grauTriade)).toEqual(['I', 'IIm', 'IIIm', 'IV', 'V', 'VIm', 'VII°'])
    expect(campo.acordes.map((a) => a.grauTetrade)).toEqual([
      'I7M', 'IIm7', 'IIIm7', 'IV7M', 'V7', 'VIm7', 'VIIm7(b5)',
    ])
  })

  it('funções: tônica, subdominante e dominante', () => {
    const funcoes = campoHarmonico('D', 'maior').acordes.map((a) => a.funcao)
    expect(funcoes).toEqual([
      'tônica', 'subdominante', 'tônica', 'subdominante', 'dominante', 'tônica', 'dominante',
    ])
  })

  it('notas da tétrade do V7 de Ré maior', () => {
    expect(campoHarmonico('D', 'maior').acordes[4].notas).toEqual(['A', 'C#', 'E', 'G'])
  })
})

describe('campo harmônico menor', () => {
  it('Lá menor natural', () => {
    expect(cifras('A', 'menor-natural')).toEqual(['Am7', 'Bm7(b5)', 'C7M', 'Dm7', 'Em7', 'F7M', 'G7'])
  })

  it('Lá menor harmônico tem o V7 (E7) que puxa para a tônica', () => {
    expect(cifras('A', 'menor-harmonico')).toEqual([
      'Am(7M)', 'Bm7(b5)', 'C7M(#5)', 'Dm7', 'E7', 'F7M', 'G#°7',
    ])
  })

  it('Dó menor natural marca ♭III, ♭VI e ♭VII', () => {
    const campo = campoHarmonico('C', 'menor-natural')
    expect(campo.acordes.map((a) => a.cifraTetrade)).toEqual([
      'Cm7', 'Dm7(b5)', 'Eb7M', 'Fm7', 'Gm7', 'Ab7M', 'Bb7',
    ])
    expect(campo.acordes.map((a) => a.grauTriade)).toEqual([
      'Im', 'II°', 'bIII', 'IVm', 'Vm', 'bVI', 'bVII',
    ])
  })

  it('Sol♯ menor harmônico escreve Fá dobrado sustenido', () => {
    expect(campoHarmonico('G#', 'menor-harmonico').acordes[6].fundamental).toBe('F##')
  })

  it('nome do tom menor leva "m"', () => {
    expect(campoHarmonico('E', 'menor-natural').nome).toBe('Em')
  })
})

describe('todos os 12 tons', () => {
  const casos: [string, Modo][] = [
    ...TONICAS_MAIORES.map((t): [string, Modo] => [t, 'maior']),
    ...TONICAS_MENORES.map((t): [string, Modo] => [t, 'menor-natural']),
    ...TONICAS_MENORES.map((t): [string, Modo] => [t, 'menor-harmonico']),
  ]

  it.each(casos)('%s %s usa as 7 letras em sequência, sem repetir', (tonica, modo) => {
    const letras = campoHarmonico(tonica, modo).escala.map((n) => n[0])
    const ordem = 'CDEFGAB'
    const inicio = ordem.indexOf(tonica[0])
    const esperado = Array.from({ length: 7 }, (_, i) => ordem[(inicio + i) % 7])
    expect(letras).toEqual(esperado)
  })

  it.each(TONICAS_MAIORES.map((t) => [t]))('%s maior segue o padrão I7M IIm7 IIIm7 IV7M V7 VIm7 VIIm7(b5)', (tonica) => {
    expect(campoHarmonico(tonica, 'maior').acordes.map((a) => a.grauTetrade)).toEqual([
      'I7M', 'IIm7', 'IIIm7', 'IV7M', 'V7', 'VIm7', 'VIIm7(b5)',
    ])
  })

  it('tônica inválida dá erro claro', () => {
    expect(() => campoHarmonico('H', 'maior')).toThrow('Tônica inválida')
  })
})

describe('exibição', () => {
  it('troca b e # por ♭ e ♯ só na nota', () => {
    expect(paraExibir('Bb7M')).toBe('B♭7M')
    expect(paraExibir('Em7(b5)')).toBe('Em7(b5)')
    expect(paraExibir('F#m7')).toBe('F♯m7')
    expect(paraExibir('bVI')).toBe('♭VI')
  })

  it('nome da nota em português', () => {
    expect(nomeEmPortugues('Bb')).toBe('Si♭')
    expect(nomeEmPortugues('F#')).toBe('Fá♯')
    expect(nomeEmPortugues('C')).toBe('Dó')
  })
})
