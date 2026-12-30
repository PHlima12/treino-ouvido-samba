import { Interval, Note } from 'tonal'

/**
 * Motor do campo harmônico.
 *
 * A ideia é a mesma que se aprende no violão: pega-se a escala do tom e,
 * a partir de cada nota, empilham-se terças (nota, pula uma, pega a próxima...).
 * Os intervalos que resultam dessa pilha dizem se o acorde é maior, menor,
 * com sétima, diminuto etc. Nada é decorado: tudo é calculado da escala.
 *
 * A grafia das notas (Si♭ em vez de Lá♯, por exemplo) vem da Tonal.js,
 * que transpõe respeitando o nome correto de cada nota.
 */

export type Modo = 'maior' | 'menor-natural' | 'menor-harmonico'

export type Funcao = 'tônica' | 'subdominante' | 'dominante'

export interface AcordeDoCampo {
  /** Posição na escala, de 1 a 7. */
  posicao: number
  /** Grau em romano com a qualidade da tríade, como se fala na roda: "IIm", "V", "VII°". */
  grauTriade: string
  /** Grau em romano com a qualidade da tétrade: "IIm7", "V7", "VIIm7(b5)". */
  grauTetrade: string
  /** Nota fundamental do acorde, ex.: "Bb". */
  fundamental: string
  /** Cifra da tríade, ex.: "Bb", "Gm", "E°". */
  cifraTriade: string
  /** Cifra da tétrade, ex.: "Bb7M", "Gm7", "Em7(b5)". */
  cifraTetrade: string
  /** Notas da tétrade, da fundamental para cima: [fundamental, 3ª, 5ª, 7ª]. */
  notas: string[]
  /** Papel do acorde dentro do tom. */
  funcao: Funcao
}

export interface CampoHarmonico {
  tonica: string
  modo: Modo
  /** Nome do tom em cifra: "F" para Fá maior, "Am" para Lá menor. */
  nome: string
  escala: string[]
  acordes: AcordeDoCampo[]
}

/** Tons usados no app, com a grafia mais comum na prática (menos acidentes). */
export const TONICAS_MAIORES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const
export const TONICAS_MENORES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'] as const

/** Intervalos de cada escala a partir da tônica. */
const INTERVALOS_DA_ESCALA: Record<Modo, string[]> = {
  maior: ['1P', '2M', '3M', '4P', '5P', '6M', '7M'],
  'menor-natural': ['1P', '2M', '3m', '4P', '5P', '6m', '7m'],
  // Igual à natural, mas com a 7ª maior: é ela que transforma o V em V7,
  // o acorde que "puxa" de volta para a tônica. No samba em tom menor,
  // o V7 quase sempre vem daqui.
  'menor-harmonico': ['1P', '2M', '3m', '4P', '5P', '6m', '7M'],
}

/** Escala maior de referência, para saber quando um grau leva ♭ (ex.: ♭III no tom menor). */
const INTERVALOS_MAIOR = INTERVALOS_DA_ESCALA.maior

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

/**
 * Qualidade do acorde pela pilha de intervalos (3ª, 5ª, 7ª).
 * `triade` e `tetrade` são os sufixos usados na cifra brasileira.
 */
interface Qualidade {
  triade: string
  tetrade: string
}

const QUALIDADES: Record<string, Qualidade> = {
  '3M 5P 7M': { triade: '', tetrade: '7M' },
  '3M 5P 7m': { triade: '', tetrade: '7' },
  '3m 5P 7m': { triade: 'm', tetrade: 'm7' },
  '3m 5P 7M': { triade: 'm', tetrade: 'm(7M)' },
  '3m 5d 7m': { triade: '°', tetrade: 'm7(b5)' },
  '3m 5d 7d': { triade: '°', tetrade: '°7' },
  '3M 5A 7M': { triade: '(#5)', tetrade: '7M(#5)' },
}

const FUNCOES: Funcao[] = [
  'tônica', // I
  'subdominante', // II
  'tônica', // III
  'subdominante', // IV
  'dominante', // V
  'tônica', // VI
  'dominante', // VII
]

function qualidadeDe(intervalos: string[]): Qualidade {
  const chave = intervalos.join(' ')
  const qualidade = QUALIDADES[chave]
  if (!qualidade) {
    throw new Error(`Acorde com intervalos desconhecidos: ${chave}`)
  }
  return qualidade
}

/** "♭" quando o grau está meio tom abaixo do grau da escala maior (ex.: ♭VI no tom menor). */
function acidenteDoGrau(posicao: number, intervaloNaEscala: string): string {
  const referencia = INTERVALOS_MAIOR[posicao]
  const diferenca = Interval.semitones(intervaloNaEscala)! - Interval.semitones(referencia)!
  if (diferenca === -1) return 'b'
  if (diferenca === 1) return '#'
  return ''
}

export function montarEscala(tonica: string, modo: Modo): string[] {
  return INTERVALOS_DA_ESCALA[modo].map((intervalo) => Note.transpose(tonica, intervalo))
}

export function campoHarmonico(tonica: string, modo: Modo): CampoHarmonico {
  if (!Note.get(tonica).name) {
    throw new Error(`Tônica inválida: ${tonica}`)
  }

  const intervalosDaEscala = INTERVALOS_DA_ESCALA[modo]
  const escala = montarEscala(tonica, modo)

  const acordes = escala.map((fundamental, i): AcordeDoCampo => {
    // Empilhar terças: nota, pula uma, pega a próxima (i, i+2, i+4, i+6).
    const notas = [0, 2, 4, 6].map((salto) => escala[(i + salto) % 7])
    const intervalos = notas.slice(1).map((nota) => Interval.distance(fundamental, nota))
    const qualidade = qualidadeDe(intervalos)
    const romano = acidenteDoGrau(i, intervalosDaEscala[i]) + ROMANOS[i]

    return {
      posicao: i + 1,
      grauTriade: romano + qualidade.triade,
      grauTetrade: romano + qualidade.tetrade,
      fundamental,
      cifraTriade: fundamental + qualidade.triade,
      cifraTetrade: fundamental + qualidade.tetrade,
      notas,
      funcao: FUNCOES[i],
    }
  })

  return {
    tonica,
    modo,
    nome: modo === 'maior' ? tonica : `${tonica}m`,
    escala,
    acordes,
  }
}

/** Troca "b" e "#" por "♭" e "♯" para exibir na tela. Não mexe no "b5" dos sufixos. */
export function paraExibir(cifra: string): string {
  return cifra
    .replace(/^([A-G])(##|bb|#|b)/, (_, letra: string, acidente: string) => {
      const simbolos: Record<string, string> = { '#': '♯', b: '♭', '##': '𝄪', bb: '𝄫' }
      return letra + simbolos[acidente]
    })
    .replace(/^(b|#)(?=[IV])/, (acidente: string) => (acidente === 'b' ? '♭' : '♯'))
}

const NOMES_EM_PORTUGUES: Record<string, string> = {
  C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si',
}

/** "Bb" → "Si♭", "F#" → "Fá♯". */
export function nomeEmPortugues(nota: string): string {
  const { letter, acc } = Note.get(nota)
  return NOMES_EM_PORTUGUES[letter] + paraExibir('C' + acc).slice(1)
}
