import { describe, expect, it } from 'vitest'
import { limparTexto, montarLetra } from './montarLetra'

describe('letra a partir do reconhecedor', () => {
  it('quebra linha nas pausas da voz', () => {
    expect(
      montarLetra([
        { texto: ' vem cantar o meu samba', inicio: 0, fim: 2.5 },
        { texto: ' na roda de bamba', inicio: 3.4, fim: 5 },
      ]),
    ).toBe('Vem cantar o meu samba\nNa roda de bamba')
  })

  it('junta pedaços colados na mesma linha', () => {
    expect(
      montarLetra([
        { texto: 'vem cantar', inicio: 0, fim: 1 },
        { texto: 'o meu samba', inicio: 1.1, fim: 2 },
      ]),
    ).toBe('Vem cantar o meu samba')
  })

  it('linha comprida demais é quebrada', () => {
    const texto = 'um dois três quatro cinco seis sete oito nove dez onze'
    expect(montarLetra([{ texto, inicio: 0, fim: 5 }]).split('\n')).toHaveLength(2)
  })

  it('tira marcações do reconhecedor', () => {
    expect(limparTexto(' [Música] vem ♪ cantar (risos) ')).toBe('vem cantar')
    expect(montarLetra([{ texto: '[Música]', inicio: 0, fim: 1 }])).toBe('')
  })
})
