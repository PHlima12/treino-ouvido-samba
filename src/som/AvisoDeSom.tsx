import { useEstadoDoSom, useInstrumento } from './useEstadoDoSom'

const NOME = { violao: 'violão', cavaquinho: 'cavaquinho' } as const

/** Linha pequena que diz qual som está tocando (ou se está carregando). */
export default function AvisoDeSom({ mostrarQuandoDesligado }: { mostrarQuandoDesligado?: string }) {
  const estado = useEstadoDoSom()
  const instrumento = useInstrumento()

  const textos = {
    desligado: mostrarQuandoDesligado ?? null,
    carregando: `Carregando o som de ${NOME[instrumento]}…`,
    amostras:
      instrumento === 'violao'
        ? 'Som: violão de náilon.'
        : 'Som: cavaquinho (aproximado com corda de aço na região do cavaco).',
    sintetizado: `Som sintetizado (o som de ${NOME[instrumento]} não carregou — confira a internet).`,
  }

  const texto = textos[estado]
  if (!texto) return null
  return (
    <p className="aviso-som" aria-live="polite">
      {texto}
    </p>
  )
}
