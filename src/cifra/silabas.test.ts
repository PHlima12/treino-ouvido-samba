import { describe, expect, it } from 'vitest'
import { separarLetra, separarPalavra } from './silabas'

const s = (p: string) => separarPalavra(p).join('-')

describe('separação silábica', () => {
  it.each([
    ['casa', 'ca-sa'],
    ['saudade', 'sau-da-de'],
    ['tristonhos', 'tris-to-nhos'],
    ['quando', 'quan-do'],
    ['querida', 'que-ri-da'],
    ['guitarra', 'gui-tar-ra'],
    ['encantador', 'en-can-ta-dor'],
    ['terminar', 'ter-mi-nar'],
    ['cansados', 'can-sa-dos'],
    ['pássaro', 'pás-sa-ro'],
    ['nascer', 'nas-cer'],
    ['palhaço', 'pa-lha-ço'],
    ['chorar', 'cho-rar'],
    ['problema', 'pro-ble-ma'],
    ['coração', 'co-ra-ção'],
    ['mãe', 'mãe'],
    ['saúde', 'sa-ú-de'],
    ['dia', 'di-a'],
    ['rua', 'ru-a'],
    ['feliz', 'fe-liz'],
    ['pandeiro', 'pan-dei-ro'],
    ['cavaquinho', 'ca-va-qui-nho'],
    ['samba', 'sam-ba'],
    ['luar', 'lu-ar'],
    ['céu', 'céu'],
    ['foi', 'foi'],
    ['abraço', 'a-bra-ço'],
    ['perdão', 'per-dão'],
    ['madrugada', 'ma-dru-ga-da'],
    ['mar', 'mar'],
  ])('%s → %s', (palavra, esperado) => {
    expect(s(palavra)).toBe(esperado)
  })

  it('mantém maiúsculas', () => {
    expect(s('Saudade')).toBe('Sau-da-de')
  })
})

describe('letra inteira', () => {
  it('guarda linha e coluna de cada sílaba', () => {
    const { linhas, silabas } = separarLetra('Vem pro samba\nCanta comigo')
    expect(linhas).toEqual(['Vem pro samba', 'Canta comigo'])
    expect(silabas.map((x) => x.texto)).toEqual(['Vem', 'pro', 'sam', 'ba', 'Can', 'ta', 'co', 'mi', 'go'])
    const ba = silabas[3]
    expect(ba).toMatchObject({ linha: 0, coluna: 11, inicioDePalavra: false, fimDePalavra: true })
    expect(silabas[4]).toMatchObject({ linha: 1, coluna: 0, inicioDePalavra: true })
  })

  it('ignora pontuação e linhas vazias', () => {
    const { silabas } = separarLetra('Ai, que saudade!\n\n(lá lá)')
    expect(silabas.map((x) => x.texto)).toEqual(['Ai', 'que', 'sau', 'da', 'de', 'lá', 'lá'])
  })
})
