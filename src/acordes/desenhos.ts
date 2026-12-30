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
  /** Pode deixar a corda mais aguda sem tocar (comum em acordes com nona no violão). */
  podeAbafarAguda: boolean
  /** A nota mais grave tocada tem que ser a fundamental. */
  baixoNaFundamental: boolean
}

export const AFINACOES: Record<Instrumento, Afinacao> = {
  // Ré-Sol-Si-Ré, a afinação mais comum do cavaquinho.
  cavaquinho: { cordas: [62, 67, 71, 74], nomes: ['D', 'G', 'B', 'D'], podeAbafarGraves: 0, podeAbafarAguda: false, baixoNaFundamental: false },
  violao: { cordas: [40, 45, 50, 55, 59, 64], nomes: ['E', 'A', 'D', 'G', 'B', 'E'], podeAbafarGraves: 2, podeAbafarAguda: true, baixoNaFundamental: true },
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

/** Notas que não podem faltar (padrão): tríade inteira; na tétrade, fundamental, terça e sétima (a quinta é opcional, menos na m7(b5)). */
function notasObrigatoriasPadrao(chromas: number[]): number[] {
  if (chromas.length <= 3) return chromas
  const quintaDiminuta = (chromas[2] - chromas[0] + 12) % 12 === 6
  return quintaDiminuta ? chromas : [chromas[0], chromas[1], chromas[3]]
}

const memoria = new Map<string, Desenho[]>()

const casaInicialDe = (casas: (number | null)[]) => {
  const apertadas = casas.filter((c): c is number => c !== null && c > 0)
  return apertadas.length ? Math.min(...apertadas) : 0
}

/**
 * Procura os desenhos de um acorde no braço, do mais fácil para o mais difícil,
 * em regiões diferentes do braço (para mostrar "outras posições").
 *
 * `essenciais`: notas que não podem faltar (as outras, como a quinta, podem sair).
 * Se não vier, usa a regra padrão: tríade inteira; tétrade sem a quinta.
 */
export function desenhosDoAcorde(notas: string[], instrumento: Instrumento, essenciais?: string[], quantos = 3): Desenho[] {
  const chave = `${instrumento}:${notas.join(',')}:${(essenciais ?? []).join(',')}`
  const guardado = memoria.get(chave)
  if (guardado) return guardado.slice(0, quantos)

  const afinacao = AFINACOES[instrumento]
  const chromas = notas.map((n) => Note.chroma(n)!)
  const permitidas = new Set(chromas)
  const obrigatorias = essenciais ? essenciais.map((n) => Note.chroma(n)!) : notasObrigatoriasPadrao(chromas)
  const fundamental = chromas[0]

  const encontrados: { casas: (number | null)[]; custo: number }[] = []
  const casas: (number | null)[] = []
  let limiteComCordaSolta = 3

  // Busca corda por corda, da grave para a aguda, cortando caminhos impossíveis cedo.
  const buscar = (corda: number) => {
    if (corda === afinacao.cordas.length) {
      const tocadas = casas.flatMap((c, i) => (c === null ? [] : [(afinacao.cordas[i] + c) % 12]))
      if (!obrigatorias.every((o) => tocadas.includes(o))) return
      if (dedosNecessarios(casas) > 4) return
      // Corda solta misturada com casas altas é desconfortável: só vale como baixo
      // (ex.: o Lá solto em x-0-11-9-10-9). Primeiro procura com casas até a 3ª;
      // se não achar nada, aceita até a 4ª.
      const maisAlta = Math.max(0, ...casas.filter((c): c is number => c !== null))
      const primeiraTocada = casas.findIndex((c) => c !== null)
      if (maisAlta > limiteComCordaSolta && casas.some((c, i) => c === 0 && i !== primeiraTocada)) return
      // Sem a fundamental soa diferente: só aceita se ela pode faltar, e custa um pouco.
      const semFundamental = !tocadas.includes(fundamental)
      encontrados.push({ casas: [...casas], custo: custo(casas) + (semFundamental ? 0.6 : 0) })
      return
    }

    const nenhumaTocadaAinda = casas.every((c) => c === null)
    const ultimaCorda = corda === afinacao.cordas.length - 1
    const tocadasAteAqui = casas.filter((c) => c !== null).length
    const opcoes: (number | null)[] = []
    if (nenhumaTocadaAinda && corda < afinacao.podeAbafarGraves) opcoes.push(null)
    // A corda mais aguda pode ficar sem tocar se pelo menos 4 cordas soarem.
    // (Só em acordes de 4 notas ou mais: nas tríades sempre há a pestana inteira.)
    else if (ultimaCorda && afinacao.podeAbafarAguda && chromas.length >= 4 && tocadasAteAqui >= 4) opcoes.push(null)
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
  if (encontrados.length === 0) {
    limiteComCordaSolta = 4
    buscar(0)
  }

  // O melhor de cada região do braço (posições a pelo menos 3 casas de distância).
  encontrados.sort((a, b) => a.custo - b.custo)
  const escolhidos: Desenho[] = []
  for (const candidato of encontrados) {
    const inicio = casaInicialDe(candidato.casas)
    if (escolhidos.some((e) => Math.abs(e.casaInicial - inicio) < 3)) continue
    escolhidos.push({ casas: candidato.casas, casaInicial: inicio })
    if (escolhidos.length >= 4) break
  }
  memoria.set(chave, escolhidos)
  return escolhidos.slice(0, quantos)
}

/** O desenho mais fácil do acorde (ou null se não houver). */
export function desenharAcorde(notas: string[], instrumento: Instrumento, essenciais?: string[]): Desenho | null {
  return desenhosDoAcorde(notas, instrumento, essenciais, 1)[0] ?? null
}

/** Alturas MIDI que soam num desenho (para tocar exatamente aquela posição). */
export function alturasDoDesenho(desenho: Desenho, instrumento: Instrumento): number[] {
  const cordas = AFINACOES[instrumento].cordas
  return desenho.casas.flatMap((c, i) => (c === null ? [] : [cordas[i] + c]))
}

/** Escreve o desenho no formato de cifra de violão/cavaco: "x32010". */
export function desenhoEmTexto(desenho: Desenho): string {
  const separador = desenho.casas.some((c) => c !== null && c > 9) ? '-' : ''
  return desenho.casas.map((c) => (c === null ? 'x' : String(c))).join(separador)
}
