import { Note } from 'tonal'

/**
 * Transforma as notas de um acorde (["C", "E", "G"]) em alturas MIDI,
 * numa disposição parecida com a do violão:
 *
 * - o baixo (fundamental) fica nas cordas graves, entre Mi2 e Ré♯3;
 * - as outras notas vêm por cima, em ordem, a partir de Mi3,
 *   terminando com a fundamental repetida no agudo.
 *
 * Ex.: Dó maior → Dó3 (baixo), Mi3, Sol3, Dó4.
 */

const MIDI_MI2 = 40 // corda Mi grave solta
const MIDI_MI3 = 52 // a partir daqui começam as notas de cima

export function voicing(notas: string[]): number[] {
  if (notas.length === 0) return []

  const chroma = (nota: string) => {
    const c = Note.chroma(nota)
    if (c === undefined || Number.isNaN(c)) throw new Error(`Nota inválida: ${nota}`)
    return c
  }

  const [fundamental, ...resto] = notas
  const baixo = MIDI_MI2 + ((chroma(fundamental) - 4 + 12) % 12)

  const resultado = [baixo]
  let anterior = MIDI_MI3 - 1
  for (const nota of [...resto, fundamental]) {
    let altura = anterior + 1
    while (altura % 12 !== chroma(nota)) altura++
    resultado.push(altura)
    anterior = altura
  }
  return resultado
}

const MIDI_RE4 = 62 // corda Ré mais grave do cavaquinho (afinação Ré-Sol-Si-Ré)
const CORDAS_DO_CAVAQUINHO = 4

/**
 * Disposição de cavaquinho: 4 notas juntinhas no agudo, sem baixo.
 *
 * Começa na nota do acorde mais grave a partir de Ré4 e vai subindo pelas
 * notas do acorde, em ordem, até completar as 4 cordas (repetindo notas
 * quando o acorde só tem 3, como num acorde de cavaco de verdade).
 *
 * Ex.: Dó maior → Mi4, Sol4, Dó5, Mi5.  G7 → Ré4, Fá4, Sol4, Si4.
 */
export function voicingCavaquinho(notas: string[]): number[] {
  if (notas.length === 0) return []

  const classes = notas.map((nota) => {
    const c = Note.chroma(nota)
    if (c === undefined || Number.isNaN(c)) throw new Error(`Nota inválida: ${nota}`)
    return c
  })

  const resultado: number[] = []
  let altura = MIDI_RE4
  while (resultado.length < CORDAS_DO_CAVAQUINHO) {
    if (classes.includes(altura % 12)) resultado.push(altura)
    altura++
  }
  return resultado
}
