/// <reference lib="webworker" />
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers'
// O motor que roda o modelo vai junto com o app (em vez de vir de outro site).
import motorWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import motorMjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'

/**
 * Reconhece a letra cantada, dentro do celular (Whisper, versão aberta).
 * Roda num "trabalhador" separado para a tela não travar.
 * O modelo é baixado uma vez do Hugging Face e fica guardado no navegador.
 */

const MODELO = 'onnx-community/whisper-base'

env.allowLocalModels = false
env.useBrowserCache = true
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = { wasm: motorWasm, mjs: motorMjs }
  env.backends.onnx.wasm.numThreads = 1
}

let reconhecedor: Promise<AutomaticSpeechRecognitionPipeline> | null = null

export type MensagemDoTrabalhador =
  | { tipo: 'baixando'; progresso: number }
  | { tipo: 'escrevendo' }
  | { tipo: 'pronto'; pedacos: { texto: string; inicio: number; fim: number }[] }
  | { tipo: 'erro'; mensagem: string }

const enviar = (m: MensagemDoTrabalhador) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m)

self.onmessage = async (evento: MessageEvent<{ audio: Float32Array }>) => {
  try {
    if (!reconhecedor) {
      const baixado = new Map<string, { carregado: number; total: number }>()
      reconhecedor = pipeline('automatic-speech-recognition', MODELO, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (p.status === 'progress' && p.file && p.total) {
            baixado.set(p.file, { carregado: p.loaded ?? 0, total: p.total })
            const total = [...baixado.values()].reduce((s, a) => s + a.total, 0)
            const carregado = [...baixado.values()].reduce((s, a) => s + a.carregado, 0)
            enviar({ tipo: 'baixando', progresso: total ? carregado / total : 0 })
          }
        },
      }) as Promise<AutomaticSpeechRecognitionPipeline>
    }
    const transcrever = await reconhecedor
    enviar({ tipo: 'escrevendo' })
    const resultado = await transcrever(evento.data.audio, {
      language: 'portuguese',
      task: 'transcribe',
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
    })
    const saida = Array.isArray(resultado) ? resultado[0] : resultado
    const pedacos = (saida.chunks ?? [{ text: saida.text, timestamp: [0, 0] }]).map(
      (c: { text: string; timestamp: [number, number | null] }) => ({
        texto: c.text,
        inicio: c.timestamp[0] ?? 0,
        fim: c.timestamp[1] ?? c.timestamp[0] ?? 0,
      }),
    )
    enviar({ tipo: 'pronto', pedacos })
  } catch (erro) {
    reconhecedor = null
    enviar({ tipo: 'erro', mensagem: erro instanceof Error ? erro.message : String(erro) })
  }
}
