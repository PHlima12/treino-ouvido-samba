import { TONICAS_MAIORES } from '../teoria/campoHarmonico'
import {
  acordesDaProgressao,
  progressaoPorId,
  PROGRESSOES_POR_NIVEL,
  type AcordeDaProgressao,
  type NivelDeProgressao,
  type Progressao,
} from '../teoria/progressoes'
import type { Sorteio } from './treino'

export interface ConfiguracaoDeProgressao {
  nivel: NivelDeProgressao
  tomAleatorio: boolean
  tonicaFixa: string
}

export interface RodadaDeProgressao {
  tonica: string
  opcoes: Progressao[]
  alvo: Progressao
  acordes: AcordeDaProgressao[]
  tomNovo: boolean
}

export function novaRodadaDeProgressao(
  config: ConfiguracaoDeProgressao,
  anterior: RodadaDeProgressao | null,
  aleatorio: Sorteio = Math.random,
): RodadaDeProgressao {
  const tonica = config.tomAleatorio
    ? TONICAS_MAIORES[Math.floor(aleatorio() * TONICAS_MAIORES.length)]
    : (TONICAS_MAIORES as readonly string[]).includes(config.tonicaFixa)
      ? config.tonicaFixa
      : 'C'

  const opcoes = PROGRESSOES_POR_NIVEL[config.nivel].map(progressaoPorId)
  const mesmoTom = anterior !== null && anterior.tonica === tonica
  // Não repete a mesma progressão duas vezes seguidas.
  const candidatas = anterior ? opcoes.filter((p) => p.id !== anterior.alvo.id) : opcoes
  const lista = candidatas.length > 0 ? candidatas : opcoes
  const alvo = lista[Math.floor(aleatorio() * lista.length)]

  return { tonica, opcoes, alvo, acordes: acordesDaProgressao(alvo, tonica), tomNovo: !mesmoTom }
}
