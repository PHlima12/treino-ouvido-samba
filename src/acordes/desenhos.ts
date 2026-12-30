import { Note } from 'tonal'
import type { Instrumento } from '../som/motorDeSom'

/**
 * Acha o desenho de um acorde no braço do instrumento.
 *
 * Em vez de uma tabela decorada, procura em todas as posições do braço e
 * escolhe a mais fácil de tocar: mais perto da cabeça do braço, com menos
 * dedos, abertura pequena entre as casas e cordas soltas quando possível.
 * Assim funciona para qualquer acorde em qualquer tom.
 */

export interface Afinacao {
  /** Altura MIDI de cada corda solta, da mais grave para a mais aguda. */
  cordas: number[]
  nomes: string[]
  /** Pode deixar cordas graves sem tocar (violão sim, cavaquinho não). */
  podeAbafarGraves: number
  /** A nota mais grave tocada tem que ser a fundamental. */
  baixoNaFundamental: boolean
}

export const AFINACOES: Record<Instrumento, Afinacao> = {
  // Ré-Sol-Si-Ré, a afinação mais comum do cavaquinho.
  cavaquinho: { cordas: [62, 67, 71, 74], nomes: ['D', 'G', 'B', 'D'], podeAbafarGraves: 0, baixoNaFundamental: false },
  violao: { cordas: [40, 45, 50, 55, 59, 64], nomes: ['E', 'A', 'D', 'G', 'B', 'E'], podeAbafarGraves: 2, baixoNaFundamental: true },
}

export interface Desenho {
  /** Casa de cada corda (grave → aguda): 0 = solta, null = não tocar. */
  casas: (number | null)[]
  /** Casa mais baixa apertada (para escrever "5ª casa" no diagrama). */
  casaInicial: number
}

const ULTIMA_CASA = 12
const ABERTURA_MAXIMA = 3 // entre a casa mais baixa e a mais alta apertadas

function dedosNecessarios(casas: (number | null)[]): number {
  const apertadas = casas.filter((c): c is number => c !== null && c > 0)
  if (apertadas.length === 0) return 0
  const menor = Math.min(...apertadas)
  const cordasNaMenor = casas.flatMap((c, i) => (c === menor ? [i] : []))
  if (cordasNaMenor.length < 2) return apertadas.length
  // Pestana: um dedo deitado aperta a casa mais baixa em várias cordas. Só
  // dá se nenhuma corda no meio dela estiver solta ou abafada (a pestana
  // apertaria essa corda também).
  const primeira = cordasNaMenor[0]
  const ultima = cordasNaMenor[cordasNaMenor.length - 1]
  for (let i = primeira; i <= ultima; i++) {
    const c = casas[i]
    if (c === null || c === 0) return apertadas.length
  }
  return apertadas.length - (cordasNaMenor.length - 1)
}

function custo(casas: (number | null)[]): number {
  const apertadas = casas.filter((c): c is number => c !== null && c > 0)
  const soltas = casas.filter((c) => c === 0).length
  const abafadas = casas.filter((c) => c === null).length
  const posicao = apertadas.length ? Math.min(...apertadas) : 0
  const abertura = apertadas.length ? Math.max(...apertadas) - Math.min(...apertadas) : 0
  // Cordas soltas ajudam nos acordes "de primeira posição" (até a 3ª casa).
  // Misturadas com casas mais altas, viram uma abertura de mão desconfortável.
  const maisAlta = apertadas.length ? Math.max(...apertadas) : 0
  const efeitoDasSoltas = maisAlta <= 3 ? -0.3 : 0.4
  return posicao * 1 + dedosNecessarios(casas) * 0.4 + abertura * 0.3 + abafadas * 0.5 + soltas * efeitoDasSoltas
}

/** Notas que não podem faltar: tríade inteira; na tétrade, fundamental, terça e sétima (a quinta é opcional, menos na m7(b5)). */
function notasObrigatorias(chromas: number[]): number[] {
  if (chromas.length <= 3) return chromas
  const quintaDiminuta = (chromas[2] - chromas[0] + 12) % 12 === 6
  return quintaDiminuta ? chromas : [chromas[0], chromas[1], chromas[3]]
}

const memoria = new Map<string, Desenho | null>()

export function desenharAcorde(notas: string[], instrumento: Instrumento): Desenho | null {
  const chave = `${instrumento}:${notas.join(',')}`
  if (memoria.has(chave)) return memoria.get(chave)!

  const afinacao = AFINACOES[instrumento]
  const chromas = notas.map((n) => Note.chroma(n)!)
  const permitidas = new Set(chromas)
  const obrigatorias = notasObrigatorias(chromas)
  const fundamental = chromas[0]

  let melhor: { casas: (number | null)[]; custo: number } | null = null
  const casas: (number | null)[] = []

  // Busca corda por corda, da grave para a aguda, cortando caminhos impossíveis cedo.
  const buscar = (corda: number) => {
    if (corda === afinacao.cordas.length) {
      const tocadas = casas.flatMap((c, i) => (c === null ? [] : [(afinacao.cordas[i] + c) % 12]))
      if (!obrigatorias.every((o) => tocadas.includes(o))) return
      if (dedosNecessarios(casas) > 4) return
      const valor = custo(casas)
      if (!melhor || valor < melhor.custo) melhor = { casas: [...casas], custo: valor }
      return
    }

    const nenhumaTocadaAinda = casas.every((c) => c === null)
    const opcoes: (number | null)[] = []
    if (nenhumaTocadaAinda && corda < afinacao.podeAbafarGraves) opcoes.push(null)
    for (let casa = 0; casa <= ULTIMA_CASA; casa++) opcoes.push(casa)

    for (const casa of opcoes) {
      if (casa !== null) {
        const chroma = (afinacao.cordas[corda] + casa) % 12
        if (!permitidas.has(chroma)) continue
        if (afinacao.baixoNaFundamental && nenhumaTocadaAinda && chroma !== fundamental) continue
        if (casa > 0) {
          const apertadas = casas.filter((c): c is number => c !== null && c > 0)
          if (apertadas.length && Math.max(casa, ...apertadas) - Math.min(casa, ...apertadas) > ABERTURA_MAXIMA) continue
        }
      }
      casas.push(casa)
      buscar(corda + 1)
      casas.pop()
    }
  }
  buscar(0)

  const resultado: Desenho | null = melhor
    ? {
        casas: (melhor as { casas: (number | null)[] }).casas,
        casaInicial: Math.min(...(melhor as { casas: (number | null)[] }).casas.filter((c): c is number => c !== null && c > 0).concat([99])),
      }
    : null
  if (resultado && resultado.casaInicial === 99) resultado.casaInicial = 0
  memoria.set(chave, resultado)
  return resultado
}

/** Escreve o desenho no formato de cifra de violão/cavaco: "x32010". */
export function desenhoEmTexto(desenho: Desenho): string {
  const separador = desenho.casas.some((c) => c !== null && c > 9) ? '-' : ''
  return desenho.casas.map((c) => (c === null ? 'x' : String(c))).join(separador)
}
