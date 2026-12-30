import { campoHarmonico, type Modo } from './campoHarmonico'

export interface AcordeTocavel {
  grau: string
  cifra: string
  notas: string[]
}

/**
 * Cadência que apresenta o tom antes de cada exercício: I – IV – V7 – I.
 *
 * É a "assinatura" do tom: depois de ouvir, o ouvido sabe onde é a casa.
 * No tom menor (natural ou harmônico) o V vem sempre do menor harmônico,
 * para ser V7, que é como soa no samba.
 */
export function cadencia(tonica: string, modo: Modo): AcordeTocavel[] {
  const campo = campoHarmonico(tonica, modo === 'maior' ? 'maior' : 'menor-natural')
  const dominante = campoHarmonico(tonica, modo === 'maior' ? 'maior' : 'menor-harmonico').acordes[4]

  const triade = (i: number): AcordeTocavel => {
    const acorde = campo.acordes[i]
    return { grau: acorde.grauTriade, cifra: acorde.cifraTriade, notas: acorde.notas.slice(0, 3) }
  }

  return [
    triade(0),
    triade(3),
    { grau: dominante.grauTetrade, cifra: dominante.cifraTetrade, notas: dominante.notas },
    triade(0),
  ]
}
