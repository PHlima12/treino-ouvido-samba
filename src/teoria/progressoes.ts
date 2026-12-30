import { Note } from 'tonal'

/**
 * Progressões típicas de roda de samba, em tom maior.
 *
 * Cada acorde é descrito pela distância da sua fundamental até a tônica do
 * tom (intervalo) e pela qualidade. Assim a mesma progressão vale para
 * qualquer tom: em Dó, "VI7" é A7; em Fá, é D7.
 *
 * Várias delas usam dominantes secundárias (acordes com sétima que não
 * são do campo harmônico, como o I7, o II7, o III7 e o VI7): cada uma é o
 * V7 do acorde que vem depois, e "puxa" para ele.
 */

export type QualidadeDoAcorde = '' | 'm' | '7' | 'm7'

const INTERVALOS_DA_QUALIDADE: Record<QualidadeDoAcorde, string[]> = {
  '': ['1P', '3M', '5P'],
  m: ['1P', '3m', '5P'],
  '7': ['1P', '3M', '5P', '7m'],
  m7: ['1P', '3m', '5P', '7m'],
}

interface PassoDescrito {
  grau: string
  /** Intervalo da tônica do tom até a fundamental do acorde. */
  intervalo: string
  qualidade: QualidadeDoAcorde
}

export interface Progressao {
  id: string
  nome: string
  /** O que ouvir para reconhecer. */
  dica: string
  passos: PassoDescrito[]
}

export interface AcordeDaProgressao {
  grau: string
  cifra: string
  notas: string[]
}

const p = (grau: string, intervalo: string, qualidade: QualidadeDoAcorde): PassoDescrito => ({
  grau,
  intervalo,
  qualidade,
})

export const PROGRESSOES: Progressao[] = [
  {
    id: 'volta',
    nome: 'A volta',
    dica: 'Desce para o menor (VIm), passa pelo IIm e o V7 puxa de volta para o começo.',
    passos: [p('I', '1P', ''), p('VIm', '6M', 'm'), p('IIm', '2M', 'm'), p('V7', '5P', '7')],
  },
  {
    id: 'sobe-pro-iv',
    nome: 'Sobe pro IV',
    dica: 'O próprio I ganha sétima (I7) e fica "inquieto", pedindo para ir ao IV.',
    passos: [p('I', '1P', ''), p('I7', '1P', '7'), p('IV', '4P', ''), p('I', '1P', '')],
  },
  {
    id: 'relativo',
    nome: 'Ida ao relativo menor',
    dica: 'O III7 soa tenso e cai num acorde menor que parece uma "casa triste": o VIm.',
    passos: [p('I', '1P', ''), p('III7', '3M', '7'), p('VIm', '6M', 'm')],
  },
  {
    id: 'ii7-v7',
    nome: 'II7 – V7',
    dica: 'O II aparece maior com sétima (II7) em vez de menor, e empurra forte para o V7.',
    passos: [p('I', '1P', ''), p('II7', '2M', '7'), p('V7', '5P', '7'), p('I', '1P', '')],
  },
  {
    id: 'vi7-iim',
    nome: 'VI7 pro IIm',
    dica: 'Parece a volta, mas o VI vem maior com sétima (VI7) e puxa para o IIm.',
    passos: [p('I', '1P', ''), p('VI7', '6M', '7'), p('IIm', '2M', 'm'), p('V7', '5P', '7')],
  },
  {
    id: 'iv-menor',
    nome: 'IV menor',
    dica: 'O IV vira menor (IVm) antes de voltar: aquele momento melancólico de samba-canção.',
    passos: [p('I', '1P', ''), p('IV', '4P', ''), p('IVm', '4P', 'm'), p('I', '1P', '')],
  },
]

export type NivelDeProgressao = 1 | 2 | 3

export const PROGRESSOES_POR_NIVEL: Record<NivelDeProgressao, string[]> = {
  1: ['volta', 'sobe-pro-iv', 'relativo'],
  2: ['volta', 'sobe-pro-iv', 'relativo', 'ii7-v7', 'vi7-iim'],
  3: PROGRESSOES.map((pr) => pr.id),
}

export function progressaoPorId(id: string): Progressao {
  const encontrada = PROGRESSOES.find((pr) => pr.id === id)
  if (!encontrada) throw new Error(`Progressão desconhecida: ${id}`)
  return encontrada
}

/** Monta os acordes da progressão num tom maior: "C" + volta → C, Am, Dm, G7. */
export function acordesDaProgressao(progressao: Progressao, tonica: string): AcordeDaProgressao[] {
  return progressao.passos.map(({ grau, intervalo, qualidade }) => {
    const fundamental = Note.simplify(Note.transpose(tonica, intervalo))
    const notas = INTERVALOS_DA_QUALIDADE[qualidade].map((i) => Note.transpose(fundamental, i))
    return { grau, cifra: fundamental + qualidade, notas }
  })
}
