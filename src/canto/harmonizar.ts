import { Note } from 'tonal'
import type { NotaCantada } from './notasDoCanto'
import type { ModoDoTom } from './tom'

/**
 * Sugere acordes para uma melodia cantada.
 *
 * 1. Divide a melodia em trechos (um acorde por compasso, ou como a pessoa escolher).
 * 2. Em cada trecho, dá nota a cada acorde possível do tom: notas da melodia
 *    que fazem parte do acorde somam pontos (as longas e as do começo do
 *    trecho valem mais); notas de fora tiram um pouco (podem ser de passagem).
 * 3. Escolhe a sequência inteira de uma vez (programação dinâmica), dando
 *    bônus aos caminhos comuns do samba (V7→I, IIm→V7, VI7→IIm...) e a
 *    começar e terminar no I.
 *
 * Tudo é calculado em "distância da tônica", então funciona em qualquer tom
 * e os acordes podem ser escritos direto no tom escolhido para tocar.
 */

export type Qualidade =
  | ''
  | 'm'
  | '7'
  | 'm7'
  | 'm7(b5)'
  // usadas na harmonia "samba" (mais rica)
  | '7M'
  | '6'
  | 'm6'
  | 'm7(9)'
  | '7(9)'
  | '7(13)'
  | '7(b9)'
  | '°'

const INTERVALOS: Record<Qualidade, string[]> = {
  '': ['1P', '3M', '5P'],
  m: ['1P', '3m', '5P'],
  '7': ['1P', '3M', '5P', '7m'],
  m7: ['1P', '3m', '5P', '7m'],
  'm7(b5)': ['1P', '3m', '5d', '7m'],
  '7M': ['1P', '3M', '5P', '7M'],
  '6': ['1P', '3M', '5P', '6M'],
  m6: ['1P', '3m', '5P', '6M'],
  'm7(9)': ['1P', '3m', '5P', '7m', '9M'],
  '7(9)': ['1P', '3M', '5P', '7m', '9M'],
  '7(13)': ['1P', '3M', '7m', '13M'],
  '7(b9)': ['1P', '3M', '5P', '7m', '9m'],
  '°': ['1P', '3m', '5d', '7d'],
}

export interface AcordePossivel {
  grau: string
  /** Intervalo da tônica do tom até a fundamental do acorde. */
  intervalo: string
  qualidade: Qualidade
  /** Preferência de partida: acordes principais do tom valem mais; dominantes secundárias, menos. */
  preferencia: number
  /** Para qual grau este acorde costuma ir (dominantes). */
  resolveEm?: string
}

const a = (grau: string, intervalo: string, qualidade: Qualidade, preferencia: number, resolveEm?: string): AcordePossivel => ({
  grau,
  intervalo,
  qualidade,
  preferencia,
  resolveEm,
})

export const ACORDES_POSSIVEIS: Record<ModoDoTom, AcordePossivel[]> = {
  maior: [
    a('I', '1P', '', 0.3),
    a('IIm', '2M', 'm', 0.12),
    a('IIIm', '3M', 'm', 0.02),
    a('IV', '4P', '', 0.18),
    a('V7', '5P', '7', 0.22, 'I'),
    a('VIm', '6M', 'm', 0.12),
    // Dominantes secundárias: só ganham quando a melodia canta a nota delas.
    a('I7', '1P', '7', -0.2, 'IV'),
    a('II7', '2M', '7', -0.2, 'V7'),
    a('III7', '3M', '7', -0.2, 'VIm'),
    a('VI7', '6M', '7', -0.2, 'IIm'),
    a('IVm', '4P', 'm', -0.25, 'I'),
  ],
  menor: [
    a('Im', '1P', 'm', 0.3),
    a('IIm7(b5)', '2M', 'm7(b5)', 0.0, 'V7'),
    a('bIII', '3m', '', 0.05),
    a('IVm', '4P', 'm', 0.18),
    a('V7', '5P', '7', 0.22, 'Im'),
    a('bVI', '6m', '', 0.08),
    a('bVII7', '7m', '7', 0.02, 'bIII'),
    a('I7', '1P', '7', -0.2, 'IVm'),
  ],
}

/** Bônus para caminhos comuns, além das dominantes indo para onde resolvem. */
const CAMINHOS_COMUNS: Record<string, number> = {
  'IIm>V7': 0.2,
  'IV>V7': 0.1,
  'VIm>IIm': 0.15,
  'I>VIm': 0.05,
  'IV>I': 0.08,
  'IIm7(b5)>V7': 0.2,
  'IVm>V7': 0.12,
  'bVI>V7': 0.08,
}

const PESO_DOS_PAPEIS = { fundamental: 1, terca: 1, quinta: 0.8, setima: 0.7, fora: -0.6 }
const BONUS_DE_RESOLUCAO = 0.35
const BONUS_COMECO_NO_I = 0.2
const BONUS_FIM_NO_I = 0.45

export interface AcordeSugerido extends AcordePossivel {
  /** Cifra no tom pedido: "Am", "E7". */
  cifra: string
  notas: string[]
}

export interface Trecho {
  inicio: number
  fim: number
  notas: NotaCantada[]
  acorde: AcordeSugerido
  /** Outras opções boas para este trecho, da melhor para a pior. */
  alternativas: AcordeSugerido[]
}

export interface OpcoesDeHarmonizacao {
  bpm: number
  temposPorCompasso: number
  /** Quantos compassos cada acorde dura (0,5 = meio compasso). */
  compassosPorAcorde: number
}

/** Notas que não podem faltar no desenho de cada qualidade (a quinta e, às vezes, a fundamental podem sair). */
const ESSENCIAIS: Partial<Record<Qualidade, string[]>> = {
  '7M': ['1P', '3M', '7M'],
  '6': ['1P', '3M', '6M'],
  m6: ['1P', '3m', '6M'],
  'm7(9)': ['3m', '7m', '9M'],
  '7(9)': ['3M', '7m', '9M'],
  '7(13)': ['3M', '7m', '13M'],
  '7(b9)': ['3M', '7m', '9m'],
  '°': ['1P', '3m', '5d', '7d'],
}

/** Notas essenciais do acorde (para o desenho mostrar a nona do G7(9), por exemplo). Undefined = regra padrão. */
export function notasEssenciais(acorde: AcordeSugerido): string[] | undefined {
  const intervalos = ESSENCIAIS[acorde.qualidade]
  if (!intervalos) return undefined
  const todos = INTERVALOS[acorde.qualidade]
  return intervalos.map((i) => acorde.notas[todos.indexOf(i)])
}

/** Escreve um acorde possível num tom: ("C", VIm) → Am com as notas A, C, E. */
export function escreverAcorde(acorde: AcordePossivel, tonica: string): AcordeSugerido {
  const fundamental = Note.simplify(Note.transpose(tonica, acorde.intervalo))
  return {
    ...acorde,
    cifra: fundamental + acorde.qualidade,
    notas: INTERVALOS[acorde.qualidade].map((i) => Note.transpose(fundamental, i)),
  }
}

function papelDaNota(semitonsDoAcorde: number[], semitons: number): number {
  const i = semitonsDoAcorde.indexOf(semitons)
  if (i === 0) return PESO_DOS_PAPEIS.fundamental
  if (i === 1) return PESO_DOS_PAPEIS.terca
  if (i === 2) return PESO_DOS_PAPEIS.quinta
  if (i === 3) return PESO_DOS_PAPEIS.setima
  return PESO_DOS_PAPEIS.fora
}

/** Semitons (a partir da tônica) de cada nota de um acorde possível. */
function semitonsDoAcorde(acorde: AcordePossivel): number[] {
  // Usa Dó como tônica de referência: só importam as distâncias.
  return escreverAcorde(acorde, 'C').notas.map((n) => Note.chroma(n)!)
}

/** Quão bem cada acorde combina com as notas de um trecho (valores perto de -0,6 a 1,3). */
function encaixe(notas: NotaCantada[], inicio: number, fim: number, tonica: string, acordes: AcordePossivel[]): number[] {
  const tonicaChroma = Note.chroma(tonica)!
  const pesos: { semitons: number; peso: number }[] = []
  for (const nota of notas) {
    const dentro = Math.min(fim, nota.inicio + nota.duracao) - Math.max(inicio, nota.inicio)
    if (dentro <= 0) continue
    const noComeco = Math.abs(nota.inicio - inicio) < 0.12 || (nota.inicio < inicio && nota.inicio + nota.duracao > inicio)
    pesos.push({ semitons: (((nota.midi - tonicaChroma) % 12) + 12) % 12, peso: dentro * (noComeco ? 1.5 : 1) })
  }
  const total = pesos.reduce((s, p) => s + p.peso, 0)

  return acordes.map((acorde) => {
    if (total === 0) return acorde.preferencia * 0.5
    const semitons = semitonsDoAcorde(acorde)
    const soma = pesos.reduce((s, p) => s + p.peso * papelDaNota(semitons, p.semitons), 0)
    return soma / total + acorde.preferencia
  })
}

function bonusDeCaminho(de: AcordePossivel, para: AcordePossivel): number {
  if (de.resolveEm && de.resolveEm === para.grau) return BONUS_DE_RESOLUCAO
  return CAMINHOS_COMUNS[`${de.grau}>${para.grau}`] ?? 0
}

/** Escolhe a melhor sequência de acordes para os trechos (algoritmo de Viterbi). */
function melhorSequencia(encaixes: number[][], acordes: AcordePossivel[]): { indices: number[]; pontuacao: number } {
  const n = encaixes.length
  const k = acordes.length
  const tonicaIndice = 0 // o primeiro acorde possível é sempre o I (ou Im)
  const melhor: number[][] = []
  const deOnde: number[][] = []

  for (let t = 0; t < n; t++) {
    melhor.push(new Array(k).fill(-Infinity))
    deOnde.push(new Array(k).fill(0))
    for (let j = 0; j < k; j++) {
      let local = encaixes[t][j]
      if (t === 0 && j === tonicaIndice) local += BONUS_COMECO_NO_I
      if (t === n - 1 && j === tonicaIndice) local += BONUS_FIM_NO_I
      if (t === 0) {
        melhor[t][j] = local
        continue
      }
      for (let i = 0; i < k; i++) {
        const valor = melhor[t - 1][i] + bonusDeCaminho(acordes[i], acordes[j]) + local
        if (valor > melhor[t][j]) {
          melhor[t][j] = valor
          deOnde[t][j] = i
        }
      }
    }
  }

  let ultimo = 0
  for (let j = 1; j < k; j++) if (melhor[n - 1][j] > melhor[n - 1][ultimo]) ultimo = j
  const indices = [ultimo]
  for (let t = n - 1; t > 0; t--) indices.unshift(deOnde[t][indices[0]])
  return { indices, pontuacao: melhor[n - 1][ultimo] / n }
}

/**
 * Harmoniza a melodia. `tonicaCantada` é o tom da melodia; `tonicaDestino` é o
 * tom em que os acordes serão escritos (o mesmo, ou outro para transpor).
 */
export function harmonizar(
  notas: NotaCantada[],
  tonicaCantada: string,
  modo: ModoDoTom,
  tonicaDestino: string,
  opcoes: OpcoesDeHarmonizacao,
): Trecho[] {
  if (notas.length === 0) return []
  const acordes = ACORDES_POSSIVEIS[modo]
  const batida = 60 / opcoes.bpm
  const duracaoDoTrecho = batida * opcoes.temposPorCompasso * opcoes.compassosPorAcorde
  const primeiro = notas[0].inicio
  const ultimo = Math.max(...notas.map((n) => n.inicio + n.duracao))

  // A melodia pode começar antes do tempo forte (anacruse). Testa começar a
  // grade em cada tempo antes da primeira nota e fica com a que encaixa melhor.
  let escolhido: { trechos: { inicio: number; fim: number }[]; encaixes: number[][]; indices: number[] } | null = null
  let melhorPontuacao = -Infinity
  const deslocamentos = Math.max(1, Math.round(opcoes.temposPorCompasso * opcoes.compassosPorAcorde))
  for (let d = 0; d < deslocamentos; d++) {
    const inicioDaGrade = primeiro - d * batida
    const trechos: { inicio: number; fim: number }[] = []
    for (let t = inicioDaGrade; t < ultimo - 0.05; t += duracaoDoTrecho) trechos.push({ inicio: t, fim: t + duracaoDoTrecho })
    const encaixes = trechos.map((tr) => encaixe(notas, tr.inicio, tr.fim, tonicaCantada, acordes))
    const { indices, pontuacao } = melhorSequencia(encaixes, acordes)
    if (pontuacao > melhorPontuacao) {
      melhorPontuacao = pontuacao
      escolhido = { trechos, encaixes, indices }
    }
  }

  const { trechos, encaixes, indices } = escolhido!
  return trechos.map((trecho, t) => {
    const ordem = acordes
      .map((acorde, j) => ({ acorde, valor: encaixes[t][j], j }))
      .sort((x, y) => y.valor - x.valor)
      .filter((o) => o.j !== indices[t])
      .slice(0, 2)
    return {
      ...trecho,
      notas: notas.filter((n) => n.inicio < trecho.fim && n.inicio + n.duracao > trecho.inicio),
      acorde: escreverAcorde(acordes[indices[t]], tonicaDestino),
      alternativas: ordem.map((o) => escreverAcorde(o.acorde, tonicaDestino)),
    }
  })
}
