import { describe, expect, it } from 'vitest'
import { encaixarSilabas } from './encaixe'
import { separarLetra } from './silabas'
import type { NotaCantada } from '../canto/notasDoCanto'

/** Notas a partir de durações; `pausas` marca índices com uma pausa longa antes. */
function notas(duracoes: number[], pausas: number[] = []): NotaCantada[] {
  let t = 0
  return duracoes.map((d, i) => {
    if (pausas.includes(i)) t += 0.8
    const nota = { midi: 60 + (i % 5), inicio: t, duracao: d * 0.9 }
    t += d
    return nota
  })
}

const silabasDe = (letra: string) => separarLetra(letra).silabas

describe('encaixe de sílabas nas notas', () => {
  it('uma sílaba por nota quando as contas batem', () => {
    const s = silabasDe('Vem pro samba') // Vem pro sam ba
    expect(encaixarSilabas(s, notas([0.5, 0.5, 0.5, 0.5]))).toEqual([0, 1, 2, 3])
  })

  it('melisma: sílaba esticada em mais notas', () => {
    const s = silabasDe('Ai amor') // Ai a mor (3 sílabas, 5 notas)
    const r = encaixarSilabas(s, notas([0.5, 0.5, 0.5, 0.3, 0.3]))
    expect(r).toHaveLength(3)
    expect(r[0]).toBe(0)
    // cada sílaba começa numa nota diferente e em ordem
    expect(r[1]).toBeGreaterThan(r[0])
    expect(r[2]).toBeGreaterThan(r[1])
  })

  it('elisão: "que eu" cantado numa nota só', () => {
    const s = silabasDe('Sei que eu vou') // Sei que eu vou (4 sílabas, 3 notas)
    expect(encaixarSilabas(s, notas([0.5, 0.5, 0.5]))).toEqual([0, 1, 1, 2])
  })

  it('a pausa na voz marca o começo da linha seguinte', () => {
    // Linha 1: "Vem cantar" (3 sílabas); linha 2: "Vem sambar" (3 sílabas)
    // Cantado com 7 notas: uma sobra (melisma). A pausa vem antes da nota 4.
    const s = silabasDe('Vem cantar\nVem sambar')
    const r = encaixarSilabas(s, notas([0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4], [4]))
    expect(r[3]).toBe(4) // "Vem" da 2ª linha começa logo depois da pausa
  })

  it('sem notas ou sem letra não quebra', () => {
    expect(encaixarSilabas([], notas([1]))).toEqual([])
    expect(encaixarSilabas(silabasDe('Lá'), [])).toEqual([0])
  })

  it('mais sílabas que notas e sem elisão possível: ainda encaixa tudo em ordem', () => {
    const s = silabasDe('Cantando samba') // Can tan do sam ba (5), 3 notas
    const r = encaixarSilabas(s, notas([0.5, 0.5, 0.5]))
    expect(r).toHaveLength(5)
    r.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(r[i]))
    expect(Math.max(...r)).toBeLessThanOrEqual(2)
  })
})
