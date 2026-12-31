import { describe, expect, it } from 'vitest'
import { Note } from 'tonal'
import {
  dedosDaPegada,
  notasDoAcorde,
  pegadasDaSequencia,
  pegadasDaSequenciaDoTom,
  pegadasDoAcorde,
  qualidadeDoCavaco,
  sequenciaDoTom,
} from './cavaquinhoSamba'

const texto = (casas: number[]) => casas.join('')

describe('sequência de cavaquinho (padrão das tabelas)', () => {
  it('Ré maior: as 12 posições exatamente como na tabela de referência', () => {
    const seq = sequenciaDoTom('D')
    expect(seq.map((a) => a.cifra)).toEqual(['D', 'B7', 'Em', 'A7', 'Am', 'D7', 'G', 'Gm', 'F#m', 'B7', 'Em', 'A7'])
    expect(pegadasDaSequenciaDoTom('D').map(texto)).toEqual([
      '4234', '4244', '5455', '5657',
      '7557', '7577', '5435', '5335',
      '4224', '4244', '5455', '5657',
    ])
  })

  it('Dó maior (calculado): as formas clássicas (C 2012, F 3213, G7 3435...)', () => {
    const seq = sequenciaDoTom('C')
    expect(seq.map((a) => a.cifra)).toEqual(['C', 'A7', 'Dm', 'G7', 'Gm', 'C7', 'F', 'Fm', 'Em', 'A7', 'Dm', 'G7'])
    expect(pegadasDaSequencia(seq).map(texto)).toEqual([
      '2012', '2022', '3233', '3435',
      '5335', '2312', '3213', '3113',
      '2002', '2022', '3233', '3435',
    ])
  })

  it('Mi maior: como na tabela de Mi', () => {
    const seq = sequenciaDoTom('E')
    expect(seq.map((a) => a.cifra)).toEqual(['E', 'C#7', 'F#m', 'B7', 'Bm', 'E7', 'A', 'Am', 'G#m', 'C#7', 'F#m', 'B7'])
    expect(pegadasDaSequenciaDoTom('E').map(texto)).toEqual([
      '2102', '3423', '4224', '4244',
      '4434', '2132', '2222', '2212',
      '6446', '3423', '4224', '4244',
    ])
  })

  it('Si maior: como na tabela de Si (com sustenidos: G#7, C#m, D#m)', () => {
    const seq = sequenciaDoTom('B')
    expect(seq.map((a) => a.cifra)).toEqual(['B', 'G#7', 'C#m', 'F#7', 'F#m', 'B7', 'E', 'Em', 'D#m', 'G#7', 'C#m', 'F#7'])
    expect(pegadasDaSequenciaDoTom('B').map(texto)).toEqual([
      '4444', '4546', '2122', '2324',
      '4224', '4244', '2102', '2002',
      '4344', '4546', '2122', '2324',
    ])
  })

  it('calculado sem tabela, ainda reproduz Mi quase inteiro (no máximo 1 diferença)', () => {
    const calculado = pegadasDaSequencia(sequenciaDoTom('E')).map(texto)
    const tabela = pegadasDaSequenciaDoTom('E').map(texto)
    expect(calculado.filter((c, i) => c !== tabela[i]).length).toBeLessThanOrEqual(1)
  })

  it('nunca usa corda solta fora das formas abertas conhecidas (nada de G#m 1101)', () => {
    for (const t of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
      for (const p of pegadasDaSequenciaDoTom(t)) {
        if (Math.min(...p) === 0) expect(['2012', '2022', '2102', '2002'], `${t}: ${texto(p)}`).toContain(texto(p))
      }
    }
  })

  it('confere com o que dá para ler nas tabelas de Fá, Sol e Lá: B♭ 3333, C 5555, A 2222, F#7 2324, Bm 4434', () => {
    const la = pegadasDaSequenciaDoTom('A').map(texto)
    expect(la.slice(0, 3)).toEqual(['2222', '2324', '4434'])
    const fa = sequenciaDoTom('F'), sol = sequenciaDoTom('G')
    expect(fa[6].cifra).toBe('Bb')
    expect(texto(pegadasDaSequenciaDoTom('F')[6])).toBe('3333')
    expect(sol[6].cifra).toBe('C')
    expect(texto(pegadasDaSequenciaDoTom('G')[6])).toBe('5555')
  })

  it('em todos os tons: acorde repetido usa a mesma posição, e todas as notas estão certas', () => {
    for (const t of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
      const seq = sequenciaDoTom(t)
      const pegadas = pegadasDaSequenciaDoTom(t)
      seq.forEach((a) => expect(a.cifra, `${t}: grafia`).not.toMatch(/##|bb|Cb|Fb|E#|B#/))
      const vistas = new Map<string, string>()
      seq.forEach((a, i) => {
        const p = texto(pegadas[i])
        if (vistas.has(a.cifra)) expect(p, `${t}: ${a.cifra}`).toBe(vistas.get(a.cifra))
        vistas.set(a.cifra, p)
        // as notas tocadas são do acorde, e a terça está lá
        const tocadas = pegadas[i].map((c, corda) => ([62, 67, 71, 74][corda] + c) % 12)
        const doAcorde = notasDoAcorde(a.fundamental, a.qualidade).map((n) => Note.chroma(n)!)
        tocadas.forEach((n) => expect(doAcorde, `${t}: ${a.cifra}`).toContain(n))
        expect(Math.max(...pegadas[i])).toBeLessThanOrEqual(12)
      })
    }
  })
})

describe('acorde sozinho no cavaquinho', () => {
  it('pegadas das tabelas: D 4234, G 5435, F 3213, C 2012, Am 2212, B7 4244', () => {
    expect(texto(pegadasDoAcorde('D', '')[0])).toBe('4234')
    expect(texto(pegadasDoAcorde('G', '')[0])).toBe('5435')
    expect(texto(pegadasDoAcorde('F', '')[0])).toBe('3213')
    expect(texto(pegadasDoAcorde('C', '')[0])).toBe('2012')
    expect(texto(pegadasDoAcorde('A', 'm')[0])).toBe('2212')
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

  it('todas as cordas na mesma casa (A 2222) é pestana: sem numerar', () => {
    expect(dedosDaPegada([2, 2, 2, 2])).toBeNull()
  })

  it('com corda solta no meio (A7 2022) não é pestana: dedos separados', () => {
    expect(dedosDaPegada([2, 0, 2, 2])).toEqual([1, null, 2, 3])
  })

  it('corda solta e abafada não levam dedo; violão com 5 apertadas não numera', () => {
    expect(dedosDaPegada([2, 0, 1, 2])).toEqual([2, null, 1, 3])
    expect(dedosDaPegada([1, 3, 3, 2, 1, 1])).toBeNull()
    expect(dedosDaPegada([null, 3, 2, 0, 1, 0])).toEqual([null, 3, 2, null, 1, null])
  })
})
