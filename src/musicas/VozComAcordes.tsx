import { useEffect, useMemo, useRef, useState } from 'react'
import { paraExibir } from '../teoria/campoHarmonico'
import { motorDeSom } from '../som/motorDeSom'

export interface TrechoTocavel {
  inicio: number
  fim: number
  cifra: string
  notas: string[]
}

/**
 * Toca a gravação da voz com o acorde da hora aparecendo grande (e o próximo),
 * como um karaokê de cifra. Opcionalmente, o instrumento toca os acordes junto.
 */
export default function VozComAcordes({ audio, trechos }: { audio: Blob; trechos: TrechoTocavel[] }) {
  const elemento = useRef<HTMLAudioElement>(null)
  const [tocando, setTocando] = useState(false)
  const [tempo, setTempo] = useState(0)
  const [comInstrumento, setComInstrumento] = useState(true)
  const endereco = useMemo(() => URL.createObjectURL(audio), [audio])
  useEffect(() => () => URL.revokeObjectURL(endereco), [endereco])

  // Acompanha o tempo da gravação enquanto toca.
  useEffect(() => {
    if (!tocando) return
    let quadro = 0
    const atualizar = () => {
      setTempo(elemento.current?.currentTime ?? 0)
      quadro = requestAnimationFrame(atualizar)
    }
    quadro = requestAnimationFrame(atualizar)
    return () => cancelAnimationFrame(quadro)
  }, [tocando])

  // Ao sair da tela, para tudo.
  useEffect(
    () => () => {
      elemento.current?.pause()
      motorDeSom.pararTudo()
    },
    [],
  )

  // Mudanças de acorde (sem repetir o mesmo).
  const mudancas = useMemo(
    () => trechos.filter((t, i) => i === 0 || t.cifra !== trechos[i - 1].cifra),
    [trechos],
  )
  let atual = -1
  mudancas.forEach((m, i) => {
    if (m.inicio <= tempo + 0.05) atual = i
  })

  async function tocar() {
    const el = elemento.current
    if (!el) return
    if (tocando) {
      el.pause()
      motorDeSom.pararTudo()
      setTocando(false)
      return
    }
    if (el.ended || el.currentTime >= el.duration - 0.1) el.currentTime = 0
    const desde = el.currentTime
    if (comInstrumento) {
      await motorDeSom.iniciar()
      motorDeSom.pararTudo()
      motorDeSom.tocarMelodia(
        [],
        trechos
          .filter((t) => t.fim > desde)
          .map((t) => ({ notas: t.notas, inicio: Math.max(0, t.inicio - desde), duracao: t.fim - Math.max(t.inicio, desde) })),
      )
    }
    await el.play()
    setTocando(true)
  }

  function voltarAoComeco() {
    const el = elemento.current
    if (!el) return
    el.pause()
    el.currentTime = 0
    motorDeSom.pararTudo()
    setTocando(false)
    setTempo(0)
  }

  return (
    <div className="voz-com-acordes">
      <audio
        ref={elemento}
        src={endereco}
        preload="auto"
        onEnded={() => {
          setTocando(false)
          motorDeSom.pararTudo()
        }}
      />
      <div className="karaoke" aria-live="off">
        <div>
          <span className="rotulo-karaoke">Agora</span>
          <span className="acorde-agora">{atual >= 0 ? paraExibir(mudancas[atual].cifra) : '–'}</span>
        </div>
        <div>
          <span className="rotulo-karaoke">Próximo</span>
          <span className="acorde-proximo">{mudancas[atual + 1] ? paraExibir(mudancas[atual + 1].cifra) : '–'}</span>
        </div>
      </div>
      <div className="controles-voz">
        <button type="button" className="botao-principal" onClick={tocar}>
          {tocando ? '⏸ Pausar' : '🔊 Ouvir minha voz com os acordes'}
        </button>
        <button type="button" className="botao-redondo" aria-label="Voltar ao começo" onClick={voltarAoComeco}>
          ⏮
        </button>
      </div>
      <label className="alternar">
        <input
          type="checkbox"
          checked={comInstrumento}
          onChange={(e) => setComInstrumento(e.target.checked)}
          disabled={tocando}
        />
        Instrumento tocando os acordes junto
      </label>
    </div>
  )
}
