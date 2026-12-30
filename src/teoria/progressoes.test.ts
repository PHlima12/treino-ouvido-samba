import { describe, expect, it } from 'vitest'
import { acordesDaProgressao, progressaoPorId, PROGRESSOES, PROGRESSOES_POR_NIVEL } from './progressoes'
import { TONICAS_MAIORES } from './campoHarmonico'

const cifras = (id: string, tonica: string) => acordesDaProgressao(progressaoPorId(id), tonica).map((a) => a.cifra)

describe('progressões em Dó maior', () => {
  it('a volta: C – Am – Dm – G7', () => expect(cifras('volta', 'C')).toEqual(['C', 'Am', 'Dm', 'G7']))
  it('sobe pro IV: C – C7 – F – C', () => expect(cifras('sobe-pro-iv', 'C')).toEqual(['C', 'C7', 'F', 'C']))
  it('ida ao relativo: C – E7 – Am', () => expect(cifras('relativo', 'C')).toEqual(['C', 'E7', 'Am']))
  it('II7 – V7: C – D7 – G7 – C', () => expect(cifras('ii7-v7', 'C')).toEqual(['C', 'D7', 'G7', 'C']))
  it('VI7 pro IIm: C – A7 – Dm – G7', () => expect(cifras('vi7-iim', 'C')).toEqual(['C', 'A7', 'Dm', 'G7']))
  it('IV menor: C – F – Fm – C', () => expect(cifras('iv-menor', 'C')).toEqual(['C', 'F', 'Fm', 'C']))
})

describe('progressões em outros tons', () => {
  it('a volta em Fá: F – Dm – Gm – C7', () => expect(cifras('volta', 'F')).toEqual(['F', 'Dm', 'Gm', 'C7']))
  it('sobe pro IV em Fá vai para Si♭', () => expect(cifras('sobe-pro-iv', 'F')).toEqual(['F', 'F7', 'Bb', 'F']))
  it('ida ao relativo em Sol: G – B7 – Em', () => expect(cifras('relativo', 'G')).toEqual(['G', 'B7', 'Em']))
  it('VI7 em Mi♭ é C7', () => expect(cifras('vi7-iim', 'Eb')).toEqual(['Eb', 'C7', 'Fm', 'Bb7']))
  it('IV menor em Ré: D – G – Gm – D', () => expect(cifras('iv-menor', 'D')).toEqual(['D', 'G', 'Gm', 'D']))

  it('notas do E7 (III7 de Dó)', () => {
    expect(acordesDaProgressao(progressaoPorId('relativo'), 'C')[1].notas).toEqual(['E', 'G#', 'B', 'D'])
  })

  it.each(TONICAS_MAIORES.map((t) => [t]))('todas as progressões funcionam em %s maior', (tonica) => {
    for (const progressao of PROGRESSOES) {
      const acordes = acordesDaProgressao(progressao, tonica)
      expect(acordes).toHaveLength(progressao.passos.length)
      for (const acorde of acordes) {
        expect(acorde.notas.length).toBeGreaterThanOrEqual(3)
        expect(acorde.cifra).not.toMatch(/##|bb/) // grafia sem dobrados nas cifras
      }
    }
  })
})

describe('níveis', () => {
  it('cada nível só usa progressões que existem e cresce', () => {
    const ids = new Set(PROGRESSOES.map((p) => p.id))
    for (const lista of Object.values(PROGRESSOES_POR_NIVEL)) lista.forEach((id) => expect(ids.has(id)).toBe(true))
    expect(PROGRESSOES_POR_NIVEL[1].length).toBeLessThan(PROGRESSOES_POR_NIVEL[2].length)
    expect(PROGRESSOES_POR_NIVEL[3]).toHaveLength(PROGRESSOES.length)
  })

  it('progressão desconhecida dá erro claro', () => {
    expect(() => progressaoPorId('xyz')).toThrow('Progressão desconhecida')
  })
})
