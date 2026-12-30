import { campoHarmonico, TONICAS_MAIORES, TONICAS_MENORES } from '../teoria/campoHarmonico'

/**
 * Regras do treino de ouvido (sem tela e sem som, para poder testar).
 *
 * Uma rodada: um tom + um acorde-alvo desse tom. Você ouve a cadência do tom,
 * ouve o acorde e responde o grau.
 */

export type EscalaDoTreino = 'maior' | 'menor'
export type Nivel = 1 | 2 | 3

/** Posições (1 a 7) liberadas em cada nível. */
export const GRAUS_POR_NIVEL: Record<EscalaDoTreino, Record<Nivel, number[]>> = {
  // 1: I IV V7 · 2: + IIm VIm (a "volta" I–VIm–IIm–V7) · 3: todos
  maior: { 1: [1, 4, 5], 2: [1, 2, 4, 5, 6], 3: [1, 2, 3, 4, 5, 6, 7] },
  // 1: Im IVm V7 · 2: + ♭VI ♭VII · 3: todos
  menor: { 1: [1, 4, 5], 2: [1, 4, 5, 6, 7], 3: [1, 2, 3, 4, 5, 6, 7] },
}

export const DESCRICAO_DO_NIVEL: Record<EscalaDoTreino, Record<Nivel, string>> = {
  maior: { 1: 'I, IV e V7', 2: 'I, IIm, IV, V7 e VIm', 3: 'todos os graus' },
  menor: { 1: 'Im, IVm e V7', 2: 'Im, IVm, V7, ♭VI e ♭VII', 3: 'todos os graus' },
}

export interface OpcaoDeResposta {
  posicao: number
  /** Como aparece no botão: "V7", "IIm", "♭VI"... */
  grau: string
  cifra: string
  notas: string[]
}

/**
 * Os 7 acordes do tom como tocam no treino: tríades, com o V sempre como V7
 * (é assim que ele aparece no samba). No tom menor, a base é a escala menor
 * natural e o V7 vem do menor harmônico.
 */
export function acordesDoTreino(tonica: string, escala: EscalaDoTreino): OpcaoDeResposta[] {
  const base = campoHarmonico(tonica, escala === 'maior' ? 'maior' : 'menor-natural').acordes
  const dominante = campoHarmonico(tonica, escala === 'maior' ? 'maior' : 'menor-harmonico').acordes[4]

  return base.map((acorde) => {
    if (acorde.posicao === 5) {
      return { posicao: 5, grau: dominante.grauTetrade, cifra: dominante.cifraTetrade, notas: dominante.notas }
    }
    return {
      posicao: acorde.posicao,
      grau: acorde.grauTriade,
      cifra: acorde.cifraTriade,
      notas: acorde.notas.slice(0, 3),
    }
  })
}

export interface Configuracao {
  escala: EscalaDoTreino
  nivel: Nivel
  /** Sortear um tom novo a cada rodada, ou ficar num tom só. */
  tomAleatorio: boolean
  /** Tom usado quando `tomAleatorio` é falso. */
  tonicaFixa: string
}

export interface Rodada {
  tonica: string
  escala: EscalaDoTreino
  /** Nome do tom em cifra: "F" ou "Am". */
  nomeDoTom: string
  opcoes: OpcaoDeResposta[]
  alvo: OpcaoDeResposta
  /** O tom mudou em relação à rodada anterior? Se sim, a cadência precisa tocar. */
  tomNovo: boolean
}

export type Sorteio = () => number

function sortear<T>(lista: readonly T[], aleatorio: Sorteio): T {
  return lista[Math.floor(aleatorio() * lista.length)]
}

export function tonicasDa(escala: EscalaDoTreino): readonly string[] {
  return escala === 'maior' ? TONICAS_MAIORES : TONICAS_MENORES
}

export function novaRodada(config: Configuracao, anterior: Rodada | null, aleatorio: Sorteio = Math.random): Rodada {
  const tonicas = tonicasDa(config.escala)
  const tonica = config.tomAleatorio
    ? sortear(tonicas, aleatorio)
    : tonicas.includes(config.tonicaFixa)
      ? config.tonicaFixa
      : tonicas[0]

  const todos = acordesDoTreino(tonica, config.escala)
  const permitidas = GRAUS_POR_NIVEL[config.escala][config.nivel]
  const opcoes = todos.filter((o) => permitidas.includes(o.posicao))

  const mesmoTom = anterior !== null && anterior.tonica === tonica && anterior.escala === config.escala
  // Evita repetir o mesmo grau duas vezes seguidas no mesmo tom (fica fácil demais "adivinhar").
  const candidatas = mesmoTom ? opcoes.filter((o) => o.posicao !== anterior.alvo.posicao) : opcoes
  const alvo = sortear(candidatas.length > 0 ? candidatas : opcoes, aleatorio)

  return {
    tonica,
    escala: config.escala,
    nomeDoTom: config.escala === 'maior' ? tonica : `${tonica}m`,
    opcoes,
    alvo,
    tomNovo: !mesmoTom,
  }
}

export interface Placar {
  acertos: number
  total: number
}

export function registrarResposta(placar: Placar, acertou: boolean): Placar {
  return { acertos: placar.acertos + (acertou ? 1 : 0), total: placar.total + 1 }
}
