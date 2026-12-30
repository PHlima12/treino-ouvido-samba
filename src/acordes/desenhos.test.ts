import { describe, expect, it } from 'vitest'
import { Note } from 'tonal'
import { AFINACOES, desenharAcorde, desenhoEmTexto } from './desenhos'
import { escreverAcorde, ACORDES_POSSIVEIS } from '../canto/harmonizar'
import { TONICAS_MAIORES } from '../teoria/campoHarmonico'

const texto = (notas: string[], instrumento: 'violao' | 'cavaquinho') => desenhoEmTexto(desenharAcorde(notas, instrumento)!)

describe('desenhos de violão: as formas que todo mundo usa', () => {
  it('C = x32010', () => expect(texto(['C', 'E', 'G'], 'violao')).toBe('x32010'))
  it('G = 320003 ou 320033', () => expect(['320003', '320033']).toContain(texto(['G', 'B', 'D'], 'violao')))
  it('D = xx0232', () => expect(texto(['D', 'F#', 'A'], 'violao')).toBe('xx0232'))
  it('Am = x02210', () => expect(texto(['A', 'C', 'E'], 'violao')).toBe('x02210'))
  it('E = 022100', () => expect(texto(['E', 'G#', 'B'], 'violao')).toBe('022100'))
  it('Em = 022000', () => expect(texto(['E', 'G', 'B'], 'violao')).toBe('022000'))
  it('A = x02220', () => expect(texto(['A', 'C#', 'E'], 'violao')).toBe('x02220'))
  it('Dm = xx0231', () => expect(texto(['D', 'F', 'A'], 'violao')).toBe('xx0231'))
  it('G7 = 320001', () => expect(texto(['G', 'B', 'D', 'F'], 'violao')).toBe('320001'))
  it('E7 = 020100', () => expect(texto(['E', 'G#', 'B', 'D'], 'violao')).toBe('020100'))
  it('Gm = 355333, Bb = x13331, Cm = x35543 (pestana, e não posições com corda solta)', () => {
    expect(texto(['G', 'Bb', 'D'], 'violao')).toBe('355333')
    expect(texto(['Bb', 'D', 'F'], 'violao')).toBe('x13331')
    expect(texto(['C', 'Eb', 'G'], 'violao')).toBe('x35543')
  })
  it('Bm = x24432 (pestana na 2ª)', () => expect(texto(['B', 'D', 'F#'], 'violao')).toBe('x24432'))
  it('C7 = x32310', () => expect(texto(['C', 'E', 'G', 'Bb'], 'violao')).toBe('x32310'))
  it('B7 = x21202', () => expect(texto(['B', 'D#', 'F#', 'A'], 'violao')).toBe('x21202'))
  it('C#m = x46654 e G#m = 466444 (pestana, sem abafar a 1ª corda)', () => {
    expect(texto(['C#', 'E', 'G#'], 'violao')).toBe('x46654')
    expect(texto(['G#', 'B', 'D#'], 'violao')).toBe('466444')
  })
  it('B = x24442', () => expect(texto(['B', 'D#', 'F#'], 'violao')).toBe('x24442'))
  it('F: pestana na 1ª (133211) ou xx3211', () => expect(['133211', 'xx3211']).toContain(texto(['F', 'A', 'C'], 'violao')))
})

describe('desenhos de cavaquinho (Ré-Sol-Si-Ré)', () => {
  it('G = 5435 (pegada fechada do samba)', () => expect(texto(['G', 'B', 'D'], 'cavaquinho')).toBe('5435'))
  it('C = 2012', () => expect(texto(['C', 'E', 'G'], 'cavaquinho')).toBe('2012'))
  it('D = 4234', () => expect(texto(['D', 'F#', 'A'], 'cavaquinho')).toBe('4234'))
  it('Am = 2212 (sozinho; na sequência de Ré é 7557)', () => expect(texto(['A', 'C', 'E'], 'cavaquinho')).toBe('2212'))
  it('Em = 5455', () => expect(texto(['E', 'G', 'B'], 'cavaquinho')).toBe('5455'))
  it('G7 = 3435', () => expect(texto(['G', 'B', 'D', 'F'], 'cavaquinho')).toBe('3435'))
  it('F = 3213', () => expect(texto(['F', 'A', 'C'], 'cavaquinho')).toBe('3213'))
  it('Bm = 4434 ou 4400', () => expect(['4434', '4400']).toContain(texto(['B', 'D', 'F#'], 'cavaquinho')))
  it('D7 = 4534 ou 7577', () => expect(['4534', '7577']).toContain(texto(['D', 'F#', 'A', 'C'], 'cavaquinho')))
})

describe('pestana', () => {
  it('não aceita pestana passando por cima de corda solta', () => {
    // 103211 precisaria de pestana na 1ª casa com a corda Lá solta no meio.
    expect(texto(['F', 'A', 'C'], 'violao')).not.toBe('103211')
  })
})

describe('todos os acordes possíveis, em todos os tons', () => {
  for (const instrumento of ['violao', 'cavaquinho'] as const) {
    it(`${instrumento}: sempre acha um desenho tocável com as notas do acorde`, () => {
      const afinacao = AFINACOES[instrumento]
      for (const tonica of TONICAS_MAIORES) {
        for (const modo of ['maior', 'menor'] as const) {
          for (const possivel of ACORDES_POSSIVEIS[modo]) {
            const acorde = escreverAcorde(possivel, tonica)
            const desenho = desenharAcorde(acorde.notas, instrumento)
            expect(desenho, `${acorde.cifra} no ${instrumento}`).not.toBeNull()
            const chromas = new Set(acorde.notas.map((n) => Note.chroma(n)))
            const tocadas = desenho!.casas.flatMap((c, i) => (c === null ? [] : [(afinacao.cordas[i] + c) % 12]))
            tocadas.forEach((t) => expect(chromas.has(t), `${acorde.cifra}: nota fora do acorde`).toBe(true))
            const apertadas = desenho!.casas.filter((c): c is number => c !== null && c > 0)
            if (apertadas.length) expect(Math.max(...apertadas) - Math.min(...apertadas)).toBeLessThanOrEqual(3)
            if (instrumento === 'violao') expect(tocadas[0], `${acorde.cifra}: baixo`).toBe(Note.chroma(acorde.notas[0]))
          }
        }
      }
    })
  }
})
