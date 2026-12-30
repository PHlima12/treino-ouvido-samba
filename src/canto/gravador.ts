import { criarDetector, type Quadro } from './altura'
import { abertoDentroDeOutroApp, ajudaDoMicrofone, type AjudaDoMicrofone, type MotivoDoErro } from './ajudaDoMicrofone'

/**
 * Grava a voz pelo microfone e mede a altura ~50 vezes por segundo.
 *
 * O áudio não é guardado nem enviado: cada pedacinho é analisado na hora,
 * no próprio celular, e só a altura (a nota) é guardada.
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

export class Gravador {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private relogio: ReturnType<typeof setInterval> | null = null
  private quadros: Quadro[] = []

  /** Começa a gravar. Chame dentro de um toque na tela. `aoMedir` recebe cada medição (para mostrar a nota ao vivo). */
  async comecar(aoMedir: (quadro: Quadro) => void, aoEsgotarTempo: () => void): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new ErroDeMicrofone(abertoDentroDeOutroApp(navegadorAtual()) ? 'dentro-de-outro-app' : 'sem-suporte')
    }

    // No iPhone, o modo "reprodução" (usado para tocar no silencioso) bloqueia o microfone.
    const sessao = sessaoDeAudio()
    if (sessao) sessao.type = 'play-and-record'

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
      const nome = (erro as DOMException)?.name
      if (nome === 'NotAllowedError' || nome === 'SecurityError') throw new ErroDeMicrofone('bloqueado')
      if (nome === 'NotFoundError') throw new ErroDeMicrofone('sem-microfone')
      if (nome === 'NotReadableError' || nome === 'AbortError') throw new ErroDeMicrofone('ocupado')
      if (nome === 'NotSupportedError') throw new ErroDeMicrofone(abertoDentroDeOutroApp(navegadorAtual()) ? 'dentro-de-outro-app' : 'sem-suporte')
      throw new ErroDeMicrofone('outro')
    }

    this.ctx = new AudioContext()
    void this.ctx.resume()
    const origem = this.ctx.createMediaStreamSource(this.stream)
    const analisador = this.ctx.createAnalyser()
    analisador.fftSize = TAMANHO_DA_JANELA
    origem.connect(analisador)

    const detectar = criarDetector(TAMANHO_DA_JANELA)
    const amostras = new Float32Array(TAMANHO_DA_JANELA)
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
      aoMedir(quadro)
    }, INTERVALO_MS)
  }

  /** Para de gravar, desliga o microfone e devolve as medições. */
  parar(): Quadro[] {
    if (this.relogio) clearInterval(this.relogio)
    this.relogio = null
    this.stream?.getTracks().forEach((faixa) => faixa.stop())
    this.stream = null
    void this.ctx?.close()
    this.ctx = null
    const sessao = sessaoDeAudio()
    if (sessao) sessao.type = 'playback'
    return this.quadros
  }
}
