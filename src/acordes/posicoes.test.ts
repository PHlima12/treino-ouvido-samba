import { describe, expect, it } from 'vitest'
import { melodiaNoBraco, oitavasParaCaber, posicoesDaNota } from './posicoes'

describe('posições de uma nota', () => {
  it('Mi4 no violão: 1ª solta, 2ª casa 5, 3ª casa 9, 4ª casa 14', () => {
    const p = posicoesDaNota(64, 'violao').map((x) => `${x.numeroDaCorda}ª/${x.casa}`)
    expect(p).toEqual(['4ª/14', '3ª/9', '2ª/5', '1ª/0'])
  })

  it('Ré4 no cavaquinho: 4ª corda solta (a mais grave)', () => {
    expect(posicoesDaNota(62, 'cavaquinho')[0]).toEqual({ corda: 0, numeroDaCorda: 4, casa: 0 })
  })

  it('nota grave demais para o cavaquinho não tem posição', () => {
    expect(posicoesDaNota(55, 'cavaquinho')).toEqual([])
  })
})

describe('oitava', () => {
  it('voz grave (Sol3 a Ré4) sobe uma oitava no cavaquinho', () => {
    expect(oitavasParaCaber([55, 57, 60, 62], 'cavaquinho')).toBe(1)
  })

  it('a mesma melodia cabe no violão sem mudar', () => {
    expect(oitavasParaCaber([55, 57, 60, 62], 'violao')).toBe(0)
  })

  it('melodia já no agudo não muda no cavaquinho', () => {
    expect(oitavasParaCaber([67, 71, 74], 'cavaquinho')).toBe(0)
  })
})

describe('melodia no braço', () => {
  it('escala de Dó no violão fica numa região só, sem a mão pular', () => {
    const { posicoes } = melodiaNoBraco([60, 62, 64, 65, 67, 69, 71, 72], 'violao')
    const apertadas = posicoes.map((p) => p.casa).filter((c) => c > 0)
    expect(Math.max(...apertadas) - Math.min(...apertadas)).toBeLessThanOrEqual(3)
  })

  it('escala de Dó no violão começa na 5ª corda casa 3 (primeira posição)', () => {
    const { posicoes } = melodiaNoBraco([48, 50, 52, 53, 55], 'violao')
    expect(posicoes.map((p) => `${p.numeroDaCorda}/${p.casa}`)).toEqual(['5/3', '4/0', '4/2', '4/3', '3/0'])
  })

  it('Parabéns cantado em voz grave sobe uma oitava no cavaquinho e cabe no braço', () => {
    const resultado = melodiaNoBraco([55, 55, 57, 55, 60, 59, 55, 55, 57, 55, 62, 60], 'cavaquinho')
    expect(resultado.oitavas).toBe(1)
    expect(resultado.posicoes).toHaveLength(12)
    resultado.posicoes.forEach((p) => expect(p.casa).toBeLessThanOrEqual(15))
    // Sol4 = 3ª corda (Sol) solta
    expect(resultado.posicoes[0]).toMatchObject({ numeroDaCorda: 3, casa: 0 })
  })

  it('prefere a corda solta quando a mão não precisa mudar', () => {
    // Dó4 (2ª casa 1) e Si3: a 2ª corda solta é mais fácil que a 3ª corda casa 4
    const { posicoes } = melodiaNoBraco([60, 59], 'violao')
    expect(posicoes[1]).toMatchObject({ numeroDaCorda: 2, casa: 0 })
  })

  it('no cavaquinho, o Ré5 depois do Dó5 é a 1ª corda solta', () => {
    const { posicoes } = melodiaNoBraco([72, 74], 'cavaquinho')
    expect(posicoes[1]).toMatchObject({ numeroDaCorda: 1, casa: 0 })
  })

  it('melodia vazia', () => {
    expect(melodiaNoBraco([], 'violao')).toEqual({ posicoes: [], oitavas: 0 })
  })
})
