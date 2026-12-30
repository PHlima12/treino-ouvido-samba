import { useEffect, useState, type ReactNode } from 'react'

/**
 * Botão para ações que não têm volta (apagar, trocar a letra...): o primeiro
 * toque pede confirmação no próprio botão, o segundo executa. Assim não
 * depende das janelas do navegador (que algumas telas bloqueiam).
 */
export default function BotaoComConfirmacao({
  children,
  confirmar,
  aoConfirmar,
  precisaConfirmar = true,
  className,
  rotuloAcessivel,
  disabled,
}: {
  children: ReactNode
  /** Texto mostrado depois do primeiro toque, ex.: "Toque de novo para apagar". */
  confirmar: string
  aoConfirmar: () => void
  /** Se for falso, executa no primeiro toque. */
  precisaConfirmar?: boolean
  className?: string
  rotuloAcessivel?: string
  disabled?: boolean
}) {
  const [pedindo, setPedindo] = useState(false)

  // Depois de alguns segundos sem o segundo toque, volta ao normal.
  useEffect(() => {
    if (!pedindo) return
    const relogio = setTimeout(() => setPedindo(false), 4000)
    return () => clearTimeout(relogio)
  }, [pedindo])

  return (
    <button
      type="button"
      className={`${className ?? ''} ${pedindo ? 'confirmando' : ''}`}
      aria-label={pedindo ? confirmar : rotuloAcessivel}
      disabled={disabled}
      onClick={() => {
        if (!precisaConfirmar || pedindo) {
          setPedindo(false)
          aoConfirmar()
        } else {
          setPedindo(true)
        }
      }}
    >
      {pedindo ? confirmar : children}
    </button>
  )
}
