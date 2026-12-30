import { describe, expect, it } from 'vitest'
import { Note } from 'tonal'
import { FUNDAMENTAIS, montarAcorde, TIPOS_DE_ACORDE } from './tipos'
import { AFINACOES, alturasDoDesenho, desenhoEmTexto, desenharAcorde, desenhosDoAcorde } from './desenhos'

const tipo = (id: string) => TIPOS_DE_ACORDE.find((t) => t.id === id)!
const forma = (raiz: string, id: string, instrumento: 'violao' | 'cavaquinho') => {
  const acorde = montarAcorde(raiz, tipo(id))
  return desenhoEmTexto(desenharAcorde(acorde.notas, instrumento, acorde.essenciais)!)
}

describe('tipos de acorde', () => {
  it('cifras e notas em Dó', () => {
    const c = (id: string) => montarAcorde('C', tipo(id))
    expect(c('7M').cifra).toBe('C7M')
    expect(c('7M').notas).toEqual(['C', 'E', 'G', 'B'])
    expect(c('dim').cifra).toBe('C°')
    expect(c('dim').notas).toEqual(['C', 'Eb', 'Gb', 'A'])
    expect(c('m7b5').cifra).toBe('Cm7(b5)')
    expect(c('7(9)').notas).toEqual(['C', 'E', 'G', 'Bb', 'D'])
    expect(c('6(9)').cifra).toBe('C6(9)')
  })

  it('do mais fácil ao mais difícil', () => {
    const ordem = { fácil: 0, médio: 1, difícil: 2 }
    TIPOS_DE_ACORDE.slice(1).forEach((t, i) => expect(ordem[t.nivel]).toBeGreaterThanOrEqual(ordem[TIPOS_DE_ACORDE[i].nivel]))
  })

  it('sem dobrados esquisitos (G#7(#5) não vira D##)', () => {
    expect(montarAcorde('G#', tipo('7(#5)')).notas).toEqual(['G#', 'B#', 'E', 'F#'])
  })
})

describe('formas conhecidas', () => {
  it('violão: C7M = x32000', () => expect(forma('C', '7M', 'violao')).toBe('x32000'))
  it('violão: Am7 = x02010', () => expect(forma('A', 'm7', 'violao')).toBe('x02010'))
  it('violão: Bm7 = x24232 (pestana) ou x20202', () => expect(['x24232', 'x20202']).toContain(forma('B', 'm7', 'violao')))
  it('violão: Dm7 = xx0211', () => expect(forma('D', 'm7', 'violao')).toBe('xx0211'))
  it('violão: A7M = x02120', () => expect(forma('A', '7M', 'violao')).toBe('x02120'))
  it('cavaquinho (pegadas do samba): G = 5435, D = 4234, D7 = 4534 ou 7577, B7 = 4244', () => {
    expect(forma('G', 'maior', 'cavaquinho')).toBe('5435')
    expect(forma('D', 'maior', 'cavaquinho')).toBe('4234')
    expect(['4534', '7577']).toContain(forma('D', '7', 'cavaquinho'))
    expect(forma('B', '7', 'cavaquinho')).toBe('4244')
  })
})

describe('todos os acordes do dicionário', () => {
  for (const instrumento of ['violao', 'cavaquinho'] as const) {
    it(`${instrumento}: 12 notas × ${TIPOS_DE_ACORDE.length} tipos têm desenho tocável e certo`, () => {
      const cordas = AFINACOES[instrumento].cordas
      for (const raiz of FUNDAMENTAIS) {
        for (const t of TIPOS_DE_ACORDE) {
          const acorde = montarAcorde(raiz, t)
          const desenhos = desenhosDoAcorde(acorde.notas, instrumento, acorde.essenciais)
          expect(desenhos.length, `${acorde.cifra} no ${instrumento}`).toBeGreaterThan(0)
          const permitidas = new Set(acorde.notas.map((n) => Note.chroma(n)))
          for (const desenho of desenhos) {
            const tocadas = alturasDoDesenho(desenho, instrumento).map((m) => m % 12)
            tocadas.forEach((c) => expect(permitidas.has(c), `${acorde.cifra}: nota fora`).toBe(true))
            acorde.essenciais.forEach((e) => expect(tocadas, `${acorde.cifra}: falta ${e}`).toContain(Note.chroma(e)))
            if (instrumento === 'violao') expect(tocadas[0], `${acorde.cifra}: baixo`).toBe(Note.chroma(raiz))
            expect(alturasDoDesenho(desenho, instrumento).length).toBeLessThanOrEqual(cordas.length)
          }
          // outras posições ficam em regiões diferentes do braço
          for (let i = 1; i < desenhos.length; i++) {
            for (let j = 0; j < i; j++) expect(Math.abs(desenhos[i].casaInicial - desenhos[j].casaInicial)).toBeGreaterThanOrEqual(3)
          }
        }
      }
    })
  }
})
