import { describe, expect, it } from 'vitest'
import { dedosDaPegada, notasDoAcorde, pegadasDaSequencia, pegadasDoAcorde, qualidadeDoCavaco, sequenciaDoTom } from './cavaquinhoSamba'

const texto = (casas: number[]) => casas.join('')

describe('sequência de cavaquinho (padrão das tabelas)', () => {
  it('Ré maior: as 12 posições exatamente como na tabela de referência', () => {
    const seq = sequenciaDoTom('D')
    expect(seq.map((a) => a.cifra)).toEqual(['D', 'B7', 'Em', 'A7', 'Am', 'D7', 'G', 'Gm', 'F#m', 'B7', 'Em', 'A7'])
    expect(pegadasDaSequencia(seq).map(texto)).toEqual([
      '4234', '4244', '5455', '5657',
      '7557', '7577', '5435', '5335',
      '4224', '4244', '5455', '5657',
    ])
  })

  it('Dó maior: as formas clássicas (C 2012, F 3213, G7 3435...)', () => {
    const seq = sequenciaDoTom('C')
    expect(seq.map((a) => a.cifra)).toEqual(['C', 'A7', 'Dm', 'G7', 'Gm', 'C7', 'F', 'Fm', 'Em', 'A7', 'Dm', 'G7'])
    expect(pegadasDaSequencia(seq).map(texto)).toEqual([
      '2012', '2022', '3233', '3435',
      '5335', '5355', '3213', '3113',
      '2002', '2022', '3233', '3435',
    ])
  })

  it('em todos os tons: acorde repetido usa a mesma posição, e todas as notas estão certas', () => {
    for (const t of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
      const seq = sequenciaDoTom(t)
      const pegadas = pegadasDaSequencia(seq)
      const vistas = new Map<string, string>()
      seq.forEach((a, i) => {
        const p = texto(pegadas[i])
        if (vistas.has(a.cifra)) expect(p, `${t}: ${a.cifra}`).toBe(vistas.get(a.cifra))
        vistas.set(a.cifra, p)
        // as notas tocadas são do acorde, e a terça está lá
        const tocadas = pegadas[i].map((c, corda) => ([62, 67, 71, 74][corda] + c) % 12)
        const doAcorde = notasDoAcorde(a.fundamental, a.qualidade).map((n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[n[0] as 'C'] + (n.includes('#') ? 1 : 0) - (n.slice(1).includes('b') ? 1 : 0))
        tocadas.forEach((n) => expect(doAcorde.map((x) => (x + 12) % 12), `${t}: ${a.cifra}`).toContain(n))
        expect(Math.max(...pegadas[i])).toBeLessThanOrEqual(12)
      })
    }
  })
})

describe('acorde sozinho no cavaquinho', () => {
  it('pegadas do padrão: D 4234, G 5435, F 3213, C 2012, Am 7557, B7 4244', () => {
    expect(texto(pegadasDoAcorde('D', '')[0])).toBe('4234')
    expect(texto(pegadasDoAcorde('G', '')[0])).toBe('5435')
    expect(texto(pegadasDoAcorde('F', '')[0])).toBe('3213')
    expect(texto(pegadasDoAcorde('C', '')[0])).toBe('2012')
    expect(texto(pegadasDoAcorde('A', 'm')[0])).toBe('7557')
    expect(texto(pegadasDoAcorde('B', '7')[0])).toBe('4244')
  })

  it('acorde que ficaria alto ganha a pegada do mesmo estilo: Bm 4434', () => {
    expect(texto(pegadasDoAcorde('B', 'm')[0])).toBe('4434')
  })

  it('reconhece o tipo pelas notas', () => {
    expect(qualidadeDoCavaco(['D', 'F#', 'A'])).toBe('')
    expect(qualidadeDoCavaco(['E', 'G', 'B'])).toBe('m')
    expect(qualidadeDoCavaco(['A', 'C#', 'E', 'G'])).toBe('7')
    expect(qualidadeDoCavaco(['C', 'E', 'G', 'B'])).toBeNull()
  })
})

describe('dedos', () => {
  it('como na tabela: D 4234 → dedos 3 1 2 4; A7 5657 → 1 3 2 4', () => {
    expect(dedosDaPegada([4, 2, 3, 4])).toEqual([3, 1, 2, 4])
    expect(dedosDaPegada([5, 6, 5, 7])).toEqual([1, 3, 2, 4])
    expect(dedosDaPegada([4, 2, 4, 4])).toEqual([2, 1, 3, 4])
  })

  it('corda solta e abafada não levam dedo; violão com 5 apertadas não numera', () => {
    expect(dedosDaPegada([2, 0, 1, 2])).toEqual([2, null, 1, 3])
    expect(dedosDaPegada([1, 3, 3, 2, 1, 1])).toBeNull()
    expect(dedosDaPegada([null, 3, 2, 0, 1, 0])).toEqual([null, 3, 2, null, 1, null])
  })
})
