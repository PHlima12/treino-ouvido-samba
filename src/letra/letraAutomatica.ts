import type { MensagemDoTrabalhador } from './transcrever.worker'
import { montarLetra } from './montarLetra'

const TAXA_DO_WHISPER = 16000

/** Converte a gravação (MP4/WebM) no formato que o reconhecedor usa: mono, 16 mil amostras por segundo. */
export async function prepararAudio(gravacao: Blob): Promise<Float32Array> {
  const bytes = await gravacao.arrayBuffer()
  const contexto = new AudioContext()
  try {
    const decodificado = await contexto.decodeAudioData(bytes)
    const offline = new OfflineAudioContext(1, Math.ceil(decodificado.duration * TAXA_DO_WHISPER), TAXA_DO_WHISPER)
    const fonte = offline.createBufferSource()
    fonte.buffer = decodificado
    fonte.connect(offline.destination)
    fonte.start()
    const convertido = await offline.startRendering()
    return convertido.getChannelData(0)
  } finally {
    void contexto.close()
  }
}

let trabalhador: Worker | null = null

/**
 * Escreve a letra cantada na gravação. `aoAvancar` recebe o progresso do download
 * do reconhecedor (só na primeira vez) e o aviso de quando começa a escrever.
 */
export async function escreverLetra(
  gravacao: Blob,
  aoAvancar: (situacao: { tipo: 'baixando'; progresso: number } | { tipo: 'escrevendo' }) => void,
): Promise<string> {
  const audio = await prepararAudio(gravacao)
  trabalhador ??= new Worker(new URL('./transcrever.worker.ts', import.meta.url), { type: 'module' })
  const t = trabalhador
  return new Promise((resolver, rejeitar) => {
    t.onmessage = (e: MessageEvent<MensagemDoTrabalhador>) => {
      const m = e.data
      if (m.tipo === 'baixando' || m.tipo === 'escrevendo') aoAvancar(m)
      else if (m.tipo === 'pronto') resolver(montarLetra(m.pedacos))
      else rejeitar(new Error(m.mensagem))
    }
    t.onerror = (e) => rejeitar(new Error(e.message || 'O reconhecedor parou com erro.'))
    t.postMessage({ audio }, [audio.buffer])
  })
}
