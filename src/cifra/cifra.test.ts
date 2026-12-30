import { describe, expect, it } from 'vitest'
import { montarCifra } from './cifra'
import type { NotaCantada } from '../canto/notasDoCanto'

/** Uma nota por sílaba, 0,5 s cada, com pausa de 0,8 s antes dos índices em `pausas`. */
function notas(quantas: number, pausas: number[] = []): NotaCantada[] {
  let t = 0
  return Array.from({ length: quantas }, (_, i) => {
    if (pausas.includes(i)) t += 0.8
    const nota = { midi: 60, inicio: t, duracao: 0.45 }
    t += 0.5
    return nota
  })
}

describe('cifra', () => {
  // "Vem pro samba" = Vem pro sam ba (4 sílabas) / "Canta comigo" = Can ta co mi go (5)
  const letra = 'Vem pro samba\nCanta comigo'
  const cantado = notas(9, [4]) // tempos: 0 0.5 1 1.5 | 2.8 3.3 3.8 4.3 4.8

  it('põe o tom no topo e cada acorde em cima da sílaba onde ele muda', () => {
    const cifra = montarCifra(letra, cantado, [
      { inicio: 0, fim: 1, cifra: 'D' },
      { inicio: 1, fim: 2.8, cifra: 'Bm7' }, // muda no "sam"
      { inicio: 2.8, fim: 3.8, cifra: 'Em7' }, // "Can"
      { inicio: 3.8, fim: 5, cifra: 'A7' }, // "co"
    ], 'D')
    expect(cifra.texto).toBe(['Tom: D', '', 'D       Bm7', 'Vem pro samba', 'Em7   A7', 'Canta comigo'].join('\n'))
  })

  it('não repete o acorde quando ele continua igual', () => {
    const cifra = montarCifra('Vem pro samba', notas(4), [
      { inicio: 0, fim: 1, cifra: 'D' },
      { inicio: 1, fim: 2, cifra: 'D' },
    ], 'D')
    expect(cifra.linhas[0].linhaDeAcordes).toBe('D')
    expect(cifra.totalDeAcordes).toBe(1)
  })

  it('acorde que muda na pausa vai para a primeira sílaba depois dela', () => {
    const cifra = montarCifra(letra, cantado, [
      { inicio: 0, fim: 2.2, cifra: 'D' },
      { inicio: 2.2, fim: 5, cifra: 'G' }, // muda no meio da pausa (2.0 a 2.8)
    ], 'D')
    expect(cifra.linhas[1].linhaDeAcordes).toBe('G')
  })

  it('acordes colados não se sobrepõem', () => {
    const cifra = montarCifra('Vem pro samba', notas(4), [
      { inicio: 0, fim: 0.5, cifra: 'Bm7' },
      { inicio: 0.5, fim: 2, cifra: 'E7' }, // "pro" fica na coluna 4, mas Bm7 ocupa 0-2
    ], 'A')
    expect(cifra.linhas[0].linhaDeAcordes).toBe('Bm7 E7')
  })

  it('ajuste manual move o acorde uma sílaba', () => {
    const trechos = [
      { inicio: 0, fim: 1, cifra: 'D' },
      { inicio: 1, fim: 2, cifra: 'Bm7' },
    ]
    const cifra = montarCifra('Vem pro samba', notas(4), trechos, 'D', { 1: 1 })
    expect(cifra.linhas[0].linhaDeAcordes).toBe('D          Bm7') // agora em cima do "ba"
  })

  it('tom menor aparece com "m"', () => {
    expect(montarCifra('Lá', notas(1), [{ inicio: 0, fim: 1, cifra: 'Am' }], 'Am').texto.startsWith('Tom: Am')).toBe(true)
  })

  it('linha vazia da letra continua vazia', () => {
    const cifra = montarCifra('Vem\n\nSamba', notas(3), [{ inicio: 0, fim: 2, cifra: 'C' }], 'C')
    expect(cifra.texto.split('\n')).toEqual(['Tom: C', '', 'C', 'Vem', '', 'Samba'])
  })
})
