import { useSyncExternalStore } from 'react'
import { motorDeSom } from './motorDeSom'

export function useEstadoDoSom() {
  return useSyncExternalStore(
    (avisar) => motorDeSom.aoMudarEstado(avisar),
    () => motorDeSom.estado,
  )
}
