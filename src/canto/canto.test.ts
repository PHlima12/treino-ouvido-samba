import { describe, expect, it } from 'vitest'
import { criarDetector, frequenciaParaMidi, type Quadro } from './altura'
import { desvioDeAfinacao, segmentarNotas, type NotaCantada } from './notasDoCanto'
import { estimarTons } from './tom'
import { deslocamentoEntreTons, notaNoTom } from './transpor'

const PASSO = 0.02 // 50 medições por segundo

/** Simula as medições de uma melodia: [midi, duração em s] com um silêncio curto entre as notas. */
function quadrosDe(melodia: [number, number][], opcoes: { desvio?: number; tremor?: number; silencio?: number } = {}): Quadro[] {
  const quadros: Quadro[] = []
  let t = 0
  let semente = 1
  const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647) * 2 - 1
  for (const [midi, duracao] of melodia) {
    for (let i = 0; i < Math.round(duracao / PASSO); i++) {
      quadros.push({ tempo: t, midi: midi + (opcoes.desvio ?? 0) + (opcoes.tremor ?? 0) * aleatorio() })
      t += PASSO
    }
    for (let i = 0; i < Math.round((opcoes.silencio ?? 0.06) / PASSO); i++) {
      quadros.push({ tempo: t, midi: null })
      t += PASSO
    }
  }
  return quadros
}

// "Parabéns pra você" em Dó maior (começa em Sol3): Sol Sol Lá Sol Dó Si | Sol Sol Lá Sol Ré Dó
const PARABENS: [number, number][] = [
  [55, 0.3], [55, 0.2], [57, 0.5], [55, 0.5], [60, 0.5], [59, 1.0],
  [55, 0.3], [55, 0.2], [57, 0.5], [55, 0.5], [62, 0.5], [60, 1.0],
]

describe('detecção de altura', () => {
  const taxa = 44100
  const detectar = criarDetector(2048)

  /** Som parecido com voz: fundamental + harmônicos decrescentes. */
  function tom(frequencia: number, amplitude = 0.3) {
    const buffer = new Float32Array(2048)
    for (let i = 0; i < buffer.length; i++) {
      const t = i / taxa
      buffer[i] = amplitude * (Math.sin(2 * Math.PI * frequencia * t) + 0.5 * Math.sin(4 * Math.PI * frequencia * t) + 0.25 * Math.sin(6 * Math.PI * frequencia * t))
    }
    return buffer
  }

  it('reconhece o Lá 440 e o Dó central', () => {
    expect(Math.round(detectar(tom(440), taxa)!)).toBe(69)
    expect(Math.round(detectar(tom(261.63), taxa)!)).toBe(60)
  })

  it('reconhece notas graves e agudas da voz', () => {
    expect(Math.round(detectar(tom(110), taxa)!)).toBe(45) // Lá2
    expect(Math.round(detectar(tom(783.99), taxa)!)).toBe(79) // Sol5
  })

  it('silêncio e ruído não viram nota', () => {
    expect(detectar(new Float32Array(2048), taxa)).toBeNull()
    const ruido = new Float32Array(2048).map((_, i) => Math.sin(i * 12.9898) * 43758.5453 % 1 * 0.3)
    expect(detectar(ruido, taxa)).toBeNull()
  })

  it('converte frequência em altura MIDI', () => {
    expect(frequenciaParaMidi(440)).toBe(69)
    expect(frequenciaParaMidi(880)).toBe(81)
  })
})

describe('medições → notas', () => {
  it('Parabéns: acha as 12 notas, na ordem', () => {
    const notas = segmentarNotas(quadrosDe(PARABENS))
    expect(notas.map((n) => n.midi)).toEqual(PARABENS.map(([m]) => m))
  })

  it('guarda início e duração aproximados', () => {
    const [primeira, , terceira] = segmentarNotas(quadrosDe(PARABENS))
    expect(primeira.inicio).toBeCloseTo(0, 1)
    expect(primeira.duracao).toBeCloseTo(0.3, 1)
    expect(terceira.duracao).toBeCloseTo(0.5, 1)
  })

  it('cantando tudo um pouco acima do lá 440, ainda acerta as notas', () => {
    const notas = segmentarNotas(quadrosDe(PARABENS, { desvio: 0.4, tremor: 0.15 }))
    expect(notas.map((n) => n.midi)).toEqual(PARABENS.map(([m]) => m))
  })

  it('calcula o desvio de afinação', () => {
    expect(desvioDeAfinacao(quadrosDe(PARABENS, { desvio: -0.3 }))).toBeCloseTo(-0.3, 5)
  })

  it('pulos isolados (erro de oitava) não viram nota', () => {
    const quadros = quadrosDe([[60, 0.6]])
    quadros[10] = { ...quadros[10], midi: 72 }
    expect(segmentarNotas(quadros).map((n) => n.midi)).toEqual([60])
  })

  it('escorregadas curtas entre notas são descartadas', () => {
    const quadros = quadrosDe([[60, 0.5], [61, 0.04], [62, 0.5]], { silencio: 0 })
    expect(segmentarNotas(quadros).map((n) => n.midi)).toEqual([60, 62])
  })

  it('passagem rápida: 8 notas de 0,12 s coladas, todas reconhecidas', () => {
    const escala: [number, number][] = [60, 62, 64, 65, 67, 69, 71, 72].map((m) => [m, 0.12])
    const notas = segmentarNotas(quadrosDe(escala, { silencio: 0, tremor: 0.1 }))
    expect(notas.map((n) => n.midi)).toEqual([60, 62, 64, 65, 67, 69, 71, 72])
  })

  it('escorregada da voz entre duas notas não vira nota', () => {
    const quadros = quadrosDe([[60, 0.5]], { silencio: 0 })
    let t = quadros[quadros.length - 1].tempo + PASSO
    // desliza de Dó a Mi em 0,16 s
    for (let i = 1; i <= 8; i++) {
      quadros.push({ tempo: t, midi: 60 + (4 * i) / 9 })
      t += PASSO
    }
    for (let i = 0; i < 25; i++) {
      quadros.push({ tempo: t, midi: 64 })
      t += PASSO
    }
    expect(segmentarNotas(quadros).map((n) => n.midi)).toEqual([60, 64])
  })

  it('nota firme tem certeza alta; nota balançando e curta, baixa', () => {
    const firme = segmentarNotas(quadrosDe([[60, 0.6]], { tremor: 0.05 }))[0]
    expect(firme.certeza!).toBeGreaterThan(0.9)
    const quadros: Quadro[] = []
    for (let i = 0; i < 6; i++) quadros.push({ tempo: i * PASSO, midi: 62 + (i % 2 ? 0.45 : -0.45) })
    const incerta = segmentarNotas(quadros)[0]
    expect(incerta.certeza!).toBeLessThan(0.6)
  })

  it('sem voz, sem notas', () => {
    expect(segmentarNotas([])).toEqual([])
    expect(segmentarNotas([{ tempo: 0, midi: null }, { tempo: 0.02, midi: null }])).toEqual([])
  })
})

describe('tom provável', () => {
  const notasDe = (melodia: [number, number][]): NotaCantada[] => {
    let t = 0
    return melodia.map(([midi, duracao]) => {
      const nota = { midi, inicio: t, duracao }
      t += duracao
      return nota
    })
  }

  it('Parabéns em Dó: Dó maior aparece entre os mais prováveis, em primeiro', () => {
    const tons = estimarTons(notasDe(PARABENS))
    expect(tons[0].nome).toBe('C')
    expect(tons).toHaveLength(3)
  })

  it('escala de Lá menor com tônica marcada: Lá menor em primeiro', () => {
    const melodia: [number, number][] = [
      [57, 1], [59, 0.3], [60, 0.6], [62, 0.3], [64, 0.8], [65, 0.3], [64, 0.5], [60, 0.4], [59, 0.3], [57, 1.2], [64, 0.5], [57, 1],
    ]
    expect(estimarTons(notasDe(melodia))[0].nome).toBe('Am')
  })

  it('a nota final pesa: terminando em Sol, o mesmo começo vira Sol maior', () => {
    const terminaEmSol: [number, number][] = [...PARABENS.slice(0, 6), [55, 1.0]]
    expect(estimarTons(notasDe(terminaEmSol))[0].nome).toBe('G')
  })

  it('a mesma melodia transposta muda o tom', () => {
    const emFa = PARABENS.map(([m, d]): [number, number] => [m + 5, d])
    expect(estimarTons(notasDe(emFa))[0].nome).toBe('F')
  })

  it('sem notas, sem tom', () => {
    expect(estimarTons([])).toEqual([])
  })
})

describe('transposição', () => {
  it('Dó → Fá: o 4º grau vira Si♭, não Lá♯', () => {
    const fa = notaNoTom(65, 'C', 'F') // Fá em Dó maior = 4º grau
    expect(fa.nome).toBe('Bb')
    expect(fa.grau).toBe('4')
    expect(fa.midi).toBe(70)
  })

  it('no mesmo tom, só escreve e dá o grau', () => {
    expect(notaNoTom(55, 'C', 'C')).toEqual({ midi: 55, nome: 'G', grau: '5' })
    expect(notaNoTom(59, 'C', 'C')).toEqual({ midi: 59, nome: 'B', grau: '7' })
  })

  it('nota fora da escala ganha acidente no grau', () => {
    expect(notaNoTom(58, 'C', 'C').grau).toBe('♭7')
    expect(notaNoTom(58, 'C', 'D').nome).toBe('C')
  })

  it('nota de fora subindo meio tom: sustenido (Sol♯ → Lá, ♯5); descendo: bemol (Lá♭ → Sol, ♭6)', () => {
    expect(notaNoTom(68, 'C', 'C', 69)).toMatchObject({ nome: 'G#', grau: '♯5' })
    expect(notaNoTom(68, 'C', 'C', 67)).toMatchObject({ nome: 'Ab', grau: '♭6' })
    expect(notaNoTom(66, 'C', 'C', 67)).toMatchObject({ nome: 'F#', grau: '♯4' })
    expect(notaNoTom(66, 'C', 'C', 65)).toMatchObject({ nome: 'Gb', grau: '♭5' })
    // transpondo para Fá: o ♯5 vira Dó♯
    expect(notaNoTom(68, 'C', 'F', 69)).toMatchObject({ nome: 'C#', grau: '♯5' })
  })

  it('tom menor: o 3º grau aparece como ♭3', () => {
    expect(notaNoTom(60, 'A', 'A').grau).toBe('♭3')
  })

  it('vai pelo caminho mais curto entre os tons', () => {
    expect(deslocamentoEntreTons('C', 'F')).toBe(5)
    expect(deslocamentoEntreTons('C', 'G')).toBe(-5)
    expect(deslocamentoEntreTons('C', 'F#')).toBe(6)
    expect(deslocamentoEntreTons('A', 'A')).toBe(0)
  })
})
