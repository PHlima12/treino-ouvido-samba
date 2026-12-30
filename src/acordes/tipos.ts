import { Note } from 'tonal'

/**
 * Tipos de acorde do dicionário, do mais fácil ao mais difícil, com a cifra
 * no padrão brasileiro e as notas que não podem faltar no desenho.
 */

export type Nivel = 'fácil' | 'médio' | 'difícil'

export interface TipoDeAcorde {
  id: string
  /** O que vem depois da nota na cifra: "m7", "7M", "7(9)"... */
  sufixo: string
  /** Nome por extenso, completando "Dó ___": "com sétima maior". */
  nome: string
  intervalos: string[]
  /** Intervalos que não podem faltar no desenho (os outros podem sair, como a quinta). */
  essenciais: string[]
  nivel: Nivel
}

const t = (id: string, sufixo: string, nome: string, intervalos: string[], essenciais: string[], nivel: Nivel): TipoDeAcorde => ({
  id,
  sufixo,
  nome,
  intervalos,
  essenciais,
  nivel,
})

export const TIPOS_DE_ACORDE: TipoDeAcorde[] = [
  t('maior', '', 'maior', ['1P', '3M', '5P'], ['1P', '3M', '5P'], 'fácil'),
  t('menor', 'm', 'menor', ['1P', '3m', '5P'], ['1P', '3m', '5P'], 'fácil'),
  // Na sétima, a fundamental pode faltar (no cavaco de samba, B7 = 4244 e D7 = 7577 não têm a fundamental).
  t('7', '7', 'com sétima', ['1P', '3M', '5P', '7m'], ['3M', '7m'], 'fácil'),
  t('m7', 'm7', 'menor com sétima', ['1P', '3m', '5P', '7m'], ['1P', '3m', '7m'], 'médio'),
  t('7M', '7M', 'com sétima maior', ['1P', '3M', '5P', '7M'], ['1P', '3M', '7M'], 'médio'),
  t('6', '6', 'com sexta', ['1P', '3M', '5P', '6M'], ['1P', '3M', '6M'], 'médio'),
  t('m6', 'm6', 'menor com sexta', ['1P', '3m', '5P', '6M'], ['1P', '3m', '6M'], 'médio'),
  t('sus4', 'sus4', 'com quarta suspensa', ['1P', '4P', '5P'], ['1P', '4P', '5P'], 'médio'),
  t('dim', '°', 'diminuto', ['1P', '3m', '5d', '7d'], ['1P', '3m', '5d', '7d'], 'difícil'),
  t('m7b5', 'm7(b5)', 'meio-diminuto', ['1P', '3m', '5d', '7m'], ['1P', '3m', '5d', '7m'], 'difícil'),
  t('7(9)', '7(9)', 'com sétima e nona', ['1P', '3M', '5P', '7m', '9M'], ['3M', '7m', '9M'], 'difícil'),
  t('m7(9)', 'm7(9)', 'menor com sétima e nona', ['1P', '3m', '5P', '7m', '9M'], ['3m', '7m', '9M'], 'difícil'),
  t('7M(9)', '7M(9)', 'com sétima maior e nona', ['1P', '3M', '5P', '7M', '9M'], ['3M', '7M', '9M'], 'difícil'),
  t('7(13)', '7(13)', 'com sétima e décima terceira', ['1P', '3M', '7m', '13M'], ['3M', '7m', '13M'], 'difícil'),
  t('7(b9)', '7(b9)', 'com sétima e nona menor', ['1P', '3M', '5P', '7m', '9m'], ['3M', '7m', '9m'], 'difícil'),
  t('aum', '(#5)', 'aumentado', ['1P', '3M', '5A'], ['1P', '3M', '5A'], 'difícil'),
  t('7(#5)', '7(#5)', 'com sétima e quinta aumentada', ['1P', '3M', '5A', '7m'], ['1P', '3M', '5A', '7m'], 'difícil'),
  t('6(9)', '6(9)', 'com sexta e nona', ['1P', '3M', '5P', '6M', '9M'], ['3M', '6M', '9M'], 'difícil'),
]

/** Fundamentais do dicionário, com a grafia mais comum nas cifras. */
export const FUNDAMENTAIS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']

/** Função de cada nota no acorde, para marcar no braço: "1", "3", "b3", "7M", "9"... */
export const FUNCAO_DO_INTERVALO: Record<string, string> = {
  '1P': '1',
  '3M': '3',
  '3m': 'b3',
  '4P': '4',
  '5P': '5',
  '5d': 'b5',
  '5A': '#5',
  '6M': '6',
  '7m': '7',
  '7M': '7M',
  '7d': '°7',
  '9M': '9',
  '9m': 'b9',
  '13M': '13',
}

export interface AcordeDoDicionario {
  tipo: TipoDeAcorde
  fundamental: string
  cifra: string
  notas: string[]
  /** Notas que não podem faltar no desenho. */
  essenciais: string[]
}

/** Escreve uma nota sem dobrados (Fx vira G) quando o acorde pediria isso. */
function nota(fundamental: string, intervalo: string): string {
  const resultado = Note.transpose(fundamental, intervalo)
  return /##|bb/.test(resultado) ? Note.simplify(resultado) : Note.pitchClass(resultado)
}

export function montarAcorde(fundamental: string, tipo: TipoDeAcorde): AcordeDoDicionario {
  return {
    tipo,
    fundamental,
    cifra: fundamental + tipo.sufixo,
    notas: tipo.intervalos.map((i) => nota(fundamental, i)),
    essenciais: tipo.essenciais.map((i) => nota(fundamental, i)),
  }
}
