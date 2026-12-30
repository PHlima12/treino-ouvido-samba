import { useSyncExternalStore } from 'react'
import { motorDeSom } from './motorDeSom'

const assinar = (avisar: () => void) => motorDeSom.aoMudar(avisar)

export function useEstadoDoSom() {
  return useSyncExternalStore(assinar, () => motorDeSom.estado)
}

export function useInstrumento() {
  return useSyncExternalStore(assinar, () => motorDeSom.instrumento)
}
