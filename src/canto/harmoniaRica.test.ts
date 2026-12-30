import { describe, expect, it } from 'vitest'
import { ACORDES_POSSIVEIS, escreverAcorde } from './harmonizar'
import { eventosDeAcorde, type TrechoParaEnriquecer } from './harmoniaRica'
import type { NotaCantada } from './notasDoCanto'

const acorde = (grau: string, tonica = 'C', modo: 'maior' | 'menor' = 'maior') =>
  escreverAcorde(ACORDES_POSSIVEIS[modo].find((a) => a.grau === grau)!, tonica)

/** Trecho de 1,2 s com as notas (midi, duração) cantadas em sequência. */
function trecho(inicio: number, grau: string, notas: [number, number][], tonica = 'C', modo: 'maior' | 'menor' = 'maior'): TrechoParaEnriquecer {
  let t = inicio
  const cantadas: NotaCantada[] = notas.map(([midi, d]) => {
    const n = { midi, inicio: t, duracao: d }
    t += d
    return n
  })
  return { inicio, fim: inicio + 1.2, notas: cantadas, acorde: acorde(grau, tonica, modo) }
}

const cifras = (trechos: TrechoParaEnriquecer[], tonicaDestino = 'C', chroma = 0, modo: 'samba' | 'simples' = 'samba') =>
  eventosDeAcorde(trechos, modo, chroma, tonicaDestino).map((e) => e.acorde.cifra)

describe('harmonia samba: acordes mais ricos', () => {
  it('I com a 7ª maior na melodia vira 7M', () => {
    expect(cifras([trecho(0, 'I', [[71, 1.2]])])).toEqual(['C7M'])
  })

  it('I com a melodia na fundamental vira 6 (7M esbarraria na voz)', () => {
    expect(cifras([trecho(0, 'I', [[72, 1.2]])])).toEqual(['C6'])
  })

  it('IIm com a nona na melodia vira m7(9); sem ela, m7', () => {
    expect(cifras([trecho(0, 'IIm', [[64, 1.2]])])).toEqual(['Dm7(9)'])
    expect(cifras([trecho(0, 'IIm', [[65, 1.2]])])).toEqual(['Dm7'])
  })

  it('V7 com 9, 13 ou b9 na melodia', () => {
    expect(cifras([trecho(0, 'V7', [[69, 1.2]])])).toEqual(['G7(9)'])
    expect(cifras([trecho(0, 'V7', [[64, 1.2]])])).toEqual(['G7(13)'])
    expect(cifras([trecho(0, 'V7', [[68, 1.2]])])).toEqual(['G7(b9)'])
    expect(cifras([trecho(0, 'V7', [[67, 1.2]])])).toEqual(['G7'])
  })

  it('dominante secundária também ganha tensão: III7 com b9 → E7(b9)', () => {
    expect(cifras([trecho(0, 'III7', [[65, 1.2]])])).toEqual(['E7(b9)'])
  })

  it('tom menor: Im com a 6ª maior vira Im6; IVm vira IVm6 ou IVm7', () => {
    expect(cifras([trecho(0, 'Im', [[66, 1.2]], 'A', 'menor')], 'A', 9)).toEqual(['Am6'])
    expect(cifras([trecho(0, 'Im', [[67, 1.2]], 'A', 'menor')], 'A', 9)).toEqual(['Am7'])
    expect(cifras([trecho(0, 'bVI', [[65, 1.2]], 'A', 'menor')], 'A', 9)).toEqual(['F7M'])
  })

  it('escreve no tom de destino (transposto)', () => {
    // melodia cantada em Dó, tocando em Fá: I com 7ª maior → F7M
    expect(cifras([trecho(0, 'I', [[71, 1.2]])], 'F')).toEqual(['F7M'])
  })

  it('no estilo simples, nada muda', () => {
    expect(cifras([trecho(0, 'I', [[71, 1.2]])], 'C', 0, 'simples')).toEqual(['C'])
  })
})

describe('diminuto de passagem', () => {
  it('C → Dm vira C – C#° – Dm (subindo)', () => {
    const t = [trecho(0, 'I', [[64, 0.6], [67, 0.6]]), trecho(1.2, 'IIm', [[65, 1.2]])]
    const eventos = eventosDeAcorde(t, 'samba', 0, 'C')
    expect(eventos.map((e) => e.acorde.cifra)).toEqual(['C7M', 'C#°', 'Dm7'])
    expect(eventos[1]).toMatchObject({ passagem: true, inicio: 0.6, fim: 1.2, trecho: 0 })
    expect(eventos[1].acorde.grau).toBe('#I°')
  })

  it('Em → Dm vira Em – Eb° – Dm (descendo, a "descida" do samba)', () => {
    const t = [trecho(0, 'IIIm', [[67, 0.6], [69, 0.6]]), trecho(1.2, 'IIm', [[65, 1.2]])]
    const eventos = eventosDeAcorde(t, 'samba', 0, 'C')
    expect(eventos.map((e) => e.acorde.cifra)).toEqual(['Em7', 'Eb°', 'Dm7'])
    expect(eventos[1].acorde.grau).toBe('bIII°')
  })

  it('Em → Dm com Sol na melodia: sem diminuto (o Sol briga com o Eb°)', () => {
    const t = [trecho(0, 'IIIm', [[67, 0.6], [67, 0.6]]), trecho(1.2, 'IIm', [[65, 1.2]])]
    expect(cifras(t)).toEqual(['Em7', 'Dm7'])
  })

  it('não coloca o diminuto se a melodia brigar com ele', () => {
    // Dó longo na segunda metade: C# ° (C# E G Bb) não tem Dó
    const t = [trecho(0, 'I', [[64, 0.6], [72, 0.6]]), trecho(1.2, 'IIm', [[65, 1.2]])]
    expect(cifras(t)).toEqual(['C6', 'Dm7'])
  })

  it('trecho curto demais não ganha diminuto', () => {
    const curto: TrechoParaEnriquecer = { ...trecho(0, 'I', [[64, 0.5]]), fim: 0.5 }
    expect(cifras([curto, trecho(0.5, 'IIm', [[65, 1.2]])])).toEqual(['C7M', 'Dm7'])
  })
})
