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
