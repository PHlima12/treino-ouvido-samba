import { describe, expect, it } from 'vitest'
import { novaRodadaDeProgressao, type ConfiguracaoDeProgressao } from './rodadaDeProgressao'
import { PROGRESSOES_POR_NIVEL } from '../teoria/progressoes'

const base: ConfiguracaoDeProgressao = { nivel: 1, tomAleatorio: false, tonicaFixa: 'C' }

describe('rodada de progressão', () => {
  it('nível 1 oferece 3 progressões', () => {
    expect(novaRodadaDeProgressao(base, null, () => 0).opcoes.map((p) => p.id)).toEqual(PROGRESSOES_POR_NIVEL[1])
  })

  it('monta os acordes do alvo no tom', () => {
    const r = novaRodadaDeProgressao(base, null, () => 0)
    expect(r.alvo.id).toBe('volta')
    expect(r.acordes.map((a) => a.cifra)).toEqual(['C', 'Am', 'Dm', 'G7'])
  })

  it('o alvo é sempre uma das opções e não repete a anterior', () => {
    for (const nivel of [1, 2, 3] as const) {
      let anterior = novaRodadaDeProgressao({ ...base, nivel, tomAleatorio: true }, null)
      for (let i = 0; i < 40; i++) {
        const r = novaRodadaDeProgressao({ ...base, nivel, tomAleatorio: true }, anterior)
        expect(r.opcoes).toContain(r.alvo)
        expect(r.alvo.id).not.toBe(anterior.alvo.id)
        anterior = r
      }
    }
  })

  it('tom fixo: primeira rodada toca a cadência, as seguintes não', () => {
    const primeira = novaRodadaDeProgressao(base, null)
    expect(primeira.tomNovo).toBe(true)
    expect(novaRodadaDeProgressao(base, primeira).tomNovo).toBe(false)
  })

  it('tom fixo inválido cai em Dó', () => {
    expect(novaRodadaDeProgressao({ ...base, tonicaFixa: 'X' }, null).tonica).toBe('C')
  })
})
