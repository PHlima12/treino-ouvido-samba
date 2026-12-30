import { useSyncExternalStore } from 'react'
import {
  apagarProgresso,
  comGrau,
  comProgressao,
  lerProgresso,
  progressoVazio,
  salvarProgresso,
  type Armazenamento,
  type Progresso,
} from './progresso'

function armazenamento(): Armazenamento | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

let atual: Progresso = lerProgresso(armazenamento())
const ouvintes = new Set<() => void>()

function mudar(novo: Progresso) {
  atual = novo
  salvarProgresso(armazenamento(), novo)
  ouvintes.forEach((o) => o())
}

export const progresso = {
  registrarGrau: (escala: 'maior' | 'menor', grau: string, acertou: boolean) => mudar(comGrau(atual, escala, grau, acertou)),
  registrarProgressao: (id: string, acertou: boolean) => mudar(comProgressao(atual, id, acertou)),
  zerar: () => {
    apagarProgresso(armazenamento())
    mudar(progressoVazio())
  },
}

export function useProgresso(): Progresso {
  return useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar)
      return () => ouvintes.delete(avisar)
    },
    () => atual,
  )
}
