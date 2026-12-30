import { criarDetector, volume, type Quadro } from './altura'
import { abertoDentroDeOutroApp, ajudaDoMicrofone, type AjudaDoMicrofone, type MotivoDoErro } from './ajudaDoMicrofone'

/**
 * Grava a voz pelo microfone e mede a altura ~50 vezes por segundo.
 *
 * Cada pedacinho é analisado na hora, no próprio celular. Se a pessoa quiser,
 * a gravação da voz também fica guardada (só no celular, nunca é enviada),
 * para ouvir de volta com os acordes em "Minhas músicas".
 */

const TAMANHO_DA_JANELA = 2048
const INTERVALO_MS = 20
const DURACAO_MAXIMA_S = 5 * 60

type SessaoDeAudio = { type: string }

function sessaoDeAudio(): SessaoDeAudio | undefined {
  return (navigator as Navigator & { audioSession?: SessaoDeAudio }).audioSession
}

export class ErroDeMicrofone extends Error {
  readonly ajuda: AjudaDoMicrofone

  constructor(motivo: MotivoDoErro) {
    const ajuda = ajudaDoMicrofone(motivo, { userAgent: navigator.userAgent, pontosDeToque: navigator.maxTouchPoints ?? 0 })
    super(ajuda.titulo)
    this.ajuda = ajuda
  }
}

function navegadorAtual() {
  return { userAgent: navigator.userAgent, pontosDeToque: navigator.maxTouchPoints ?? 0 }
}

/** Formatos de áudio que cada navegador grava: o iPhone grava MP4; Chrome e Firefox, WebM. */
const FORMATOS = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus']

function formatoSuportado(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined
  return FORMATOS.find((f) => MediaRecorder.isTypeSupported?.(f))
}

export interface ResultadoDaGravacao {
  quadros: Quadro[]
  /** A gravação da voz (null se o navegador não sabe gravar). */
  audio: Blob | null
}

export class Gravador {
  private ctx: AudioContext | null = null
  private gravadorDeAudio: MediaRecorder | null = null
  private pedacosDeAudio: Blob[] = []
  private stream: MediaStream | null = null
  private relogio: ReturnType<typeof setInterval> | null = null
  private quadros: Quadro[] = []

  /** Começa a gravar. Chame dentro de um toque na tela. `aoMedir` recebe cada medição (para mostrar a nota ao vivo). */
  async comecar(aoMedir: (quadro: Quadro, volume: number) => void, aoEsgotarTempo: () => void): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new ErroDeMicrofone(abertoDentroDeOutroApp(navegadorAtual()) ? 'dentro-de-outro-app' : 'sem-suporte')
    }

    // No iPhone, o modo "reprodução" (usado para tocar no silencioso) bloqueia o microfone.
    const sessao = sessaoDeAudio()
    if (sessao) sessao.type = 'play-and-record'

    // O processador de áudio tem que nascer e ser liberado AINDA DENTRO DO TOQUE, antes
    // de esperar a permissão do microfone: no iPhone, criado depois ele fica pausado
    // e o app só "ouve" silêncio (nenhuma nota aparece).
    this.ctx = new AudioContext()
    void this.ctx.resume()

    try {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          // Sem os "tratamentos" de chamada de voz: eles distorcem notas longas.
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        })
      } catch (erro) {
        // Alguns aparelhos recusam essas opções: tenta de novo com o padrão.
        const nome = (erro as DOMException)?.name
        if (nome !== 'OverconstrainedError' && nome !== 'TypeError') throw erro
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      }
    } catch (erro) {
      if (sessao) sessao.type = 'playback'
      void this.ctx?.close()
      this.ctx = null
      const nome = (erro as DOMException)?.name
      if (nome === 'NotAllowedError' || nome === 'SecurityError') throw new ErroDeMicrofone('bloqueado')
      if (nome === 'NotFoundError') throw new ErroDeMicrofone('sem-microfone')
      if (nome === 'NotReadableError' || nome === 'AbortError') throw new ErroDeMicrofone('ocupado')
      if (nome === 'NotSupportedError') throw new ErroDeMicrofone(abertoDentroDeOutroApp(navegadorAtual()) ? 'dentro-de-outro-app' : 'sem-suporte')
      throw new ErroDeMicrofone('outro')
    }

    // Garante que está rodando (o iPhone pode ter pausado durante o pedido de permissão).
    if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => undefined)
    const origem = this.ctx.createMediaStreamSource(this.stream)
    const analisador = this.ctx.createAnalyser()
    analisador.fftSize = TAMANHO_DA_JANELA
    origem.connect(analisador)

    const detectar = criarDetector(TAMANHO_DA_JANELA)
    const amostras = new Float32Array(TAMANHO_DA_JANELA)

    // Grava também o áudio, se o navegador souber (para ouvir a voz de volta depois).
    this.pedacosDeAudio = []
    try {
      if (typeof MediaRecorder !== 'undefined') {
        const formato = formatoSuportado()
        this.gravadorDeAudio = new MediaRecorder(this.stream, formato ? { mimeType: formato } : undefined)
        this.gravadorDeAudio.ondataavailable = (e) => {
          if (e.data.size > 0) this.pedacosDeAudio.push(e.data)
        }
        this.gravadorDeAudio.start(1000)
      }
    } catch {
      this.gravadorDeAudio = null // sem gravação de áudio; as notas continuam funcionando
    }
    const inicio = performance.now()
    this.quadros = []

    this.relogio = setInterval(() => {
      const tempo = (performance.now() - inicio) / 1000
      if (tempo > DURACAO_MAXIMA_S) {
        aoEsgotarTempo()
        return
      }
      analisador.getFloatTimeDomainData(amostras)
      const quadro: Quadro = { tempo, midi: detectar(amostras, this.ctx!.sampleRate) }
      this.quadros.push(quadro)
      aoMedir(quadro, volume(amostras))
    }, INTERVALO_MS)
  }

  /** Para de gravar, desliga o microfone e devolve as medições e a gravação da voz. */
  async parar(): Promise<ResultadoDaGravacao> {
    if (this.relogio) clearInterval(this.relogio)
    this.relogio = null

    let audio: Blob | null = null
    const gravador = this.gravadorDeAudio
    this.gravadorDeAudio = null
    if (gravador && gravador.state !== 'inactive') {
      audio = await new Promise<Blob | null>((resolver) => {
        gravador.onstop = () =>
          resolver(this.pedacosDeAudio.length ? new Blob(this.pedacosDeAudio, { type: gravador.mimeType || 'audio/mp4' }) : null)
        gravador.onerror = () => resolver(null)
        try {
          gravador.stop()
        } catch {
          resolver(null)
        }
      })
    }

    this.stream?.getTracks().forEach((faixa) => faixa.stop())
    this.stream = null
    void this.ctx?.close()
    this.ctx = null
    const sessao = sessaoDeAudio()
    if (sessao) sessao.type = 'playback'
    return { quadros: this.quadros, audio }
  }
}

/**
 * Analisa uma gravação já pronta (um arquivo de áudio do celular, por exemplo do
 * app Gravador) do mesmo jeito que a gravação pelo microfone: uma medição a cada
 * 20 ms. Útil onde o microfone não está disponível.
 */
export async function analisarArquivo(arquivo: Blob): Promise<ResultadoDaGravacao> {
  const contexto = new AudioContext()
  let audio: AudioBuffer
  try {
    audio = await contexto.decodeAudioData(await arquivo.arrayBuffer())
  } catch {
    throw new Error('Não consegui abrir esse arquivo de áudio. Tente um arquivo MP3, M4A ou WAV.')
  } finally {
    void contexto.close()
  }

  // Junta os canais num só (mono).
  const amostras = new Float32Array(audio.length)
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const canal = audio.getChannelData(c)
    for (let i = 0; i < canal.length; i++) amostras[i] += canal[i] / audio.numberOfChannels
  }

  const detectar = criarDetector(TAMANHO_DA_JANELA)
  const passo = Math.round((audio.sampleRate * INTERVALO_MS) / 1000)
  const janela = new Float32Array(TAMANHO_DA_JANELA)
  const quadros: Quadro[] = []
  for (let inicio = 0; inicio + TAMANHO_DA_JANELA <= amostras.length; inicio += passo) {
    janela.set(amostras.subarray(inicio, inicio + TAMANHO_DA_JANELA))
    quadros.push({ tempo: inicio / audio.sampleRate, midi: detectar(janela, audio.sampleRate) })
    // De tempos em tempos, devolve a vez para a tela não travar em arquivos longos.
    if (quadros.length % 500 === 0) await new Promise((r) => setTimeout(r, 0))
  }
  return { quadros, audio: arquivo }
}
