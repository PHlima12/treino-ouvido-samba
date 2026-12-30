import { Soundfont } from 'smplr'
import { voicing, voicingCavaquinho } from './voicing'

/**
 * Toca acordes no navegador, com som de violão ou de cavaquinho.
 *
 * - Usa amostras gravadas do banco FluidR3 (licença MIT), que vão junto com o
 *   app (pasta public/sons) e são carregadas na primeira vez que o instrumento toca.
 * - Violão: violão de náilon, com baixo e as outras notas por cima.
 * - Cavaquinho: o banco não tem cavaquinho gravado. Aproximamos com violão
 *   de corda de aço (o cavaco também é de aço), tocado só na região do
 *   cavaco (a partir do Ré4), 4 notas juntas e sem baixo, com batida rápida.
 * - Se as amostras não carregarem (sem internet, por exemplo), usa um som
 *   sintetizado parecido com corda dedilhada, para o treino não parar.
 *
 * Regras do celular:
 * - O navegador só libera o áudio depois de um toque na tela. Por isso
 *   `iniciar()` precisa ser chamado dentro de um clique.
 * - No iPhone, o modo silencioso corta o som de páginas web. Pedimos ao
 *   Safari para tratar o áudio como "reprodução de mídia", que toca mesmo
 *   com o botão de silencioso ligado (iOS 16.4 ou mais novo).
 */

export type Instrumento = 'violao' | 'cavaquinho'

export type EstadoDoSom = 'desligado' | 'carregando' | 'amostras' | 'sintetizado'

interface ConfiguracaoDoInstrumento {
  amostra: string
  disposicao: (notas: string[]) => number[]
  /** Atraso entre as cordas numa batida, em segundos. */
  dedilhado: number
  /** O cavaco soa mais curto que o violão. */
  fatorDeDuracao: number
}

export const INSTRUMENTOS: Record<Instrumento, ConfiguracaoDoInstrumento> = {
  violao: { amostra: 'acoustic_guitar_nylon', disposicao: voicing, dedilhado: 0.035, fatorDeDuracao: 1 },
  cavaquinho: { amostra: 'acoustic_guitar_steel', disposicao: voicingCavaquinho, dedilhado: 0.018, fatorDeDuracao: 0.75 },
}

const TEMPO_LIMITE_CARREGAMENTO_MS = 10_000
const CHAVE_DO_INSTRUMENTO = 'treino-ouvido-samba:instrumento'

type Amostras = ReturnType<typeof Soundfont>
type Ouvinte = () => void

function instrumentoSalvo(): Instrumento {
  try {
    const salvo = localStorage.getItem(CHAVE_DO_INSTRUMENTO)
    if (salvo === 'violao' || salvo === 'cavaquinho') return salvo
  } catch {
    // navegador sem armazenamento (modo privado antigo): usa o padrão
  }
  return 'violao'
}

class MotorDeSom {
  private ctx: AudioContext | null = null
  private saida: GainNode | null = null
  private amostras = new Map<Instrumento, Amostras | null>()
  private carregamentos = new Map<Instrumento, Promise<void>>()
  private ouvintes = new Set<Ouvinte>()
  private osciladoresAtivos = new Set<OscillatorNode>()

  instrumento: Instrumento = instrumentoSalvo()
  estado: EstadoDoSom = 'desligado'

  aoMudar(ouvinte: Ouvinte): () => void {
    this.ouvintes.add(ouvinte)
    return () => this.ouvintes.delete(ouvinte)
  }

  private avisar() {
    this.ouvintes.forEach((o) => o())
  }

  private atualizarEstado() {
    const amostras = this.amostras.get(this.instrumento)
    if (!this.ctx) this.estado = 'desligado'
    else if (amostras === undefined) this.estado = 'carregando'
    else this.estado = amostras ? 'amostras' : 'sintetizado'
    this.avisar()
  }

  trocarInstrumento(instrumento: Instrumento) {
    if (instrumento === this.instrumento) return
    this.pararTudo()
    this.instrumento = instrumento
    try {
      localStorage.setItem(CHAVE_DO_INSTRUMENTO, instrumento)
    } catch {
      // sem armazenamento: a escolha vale só até fechar a página
    }
    // Se o áudio já foi liberado, já começa a baixar o som do novo instrumento.
    if (this.ctx) void this.carregar(instrumento)
    this.atualizarEstado()
  }

  /** Chame dentro de um toque/clique. Pode ser chamado várias vezes. */
  iniciar(): Promise<void> {
    if (!this.ctx) {
      const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (sessao) sessao.type = 'playback'

      this.ctx = new AudioContext()
      this.saida = this.ctx.createGain()
      this.saida.gain.value = 0.9
      this.saida.connect(this.ctx.destination)
    }
    // resume() tem que acontecer ainda dentro do toque, antes de qualquer espera.
    void this.ctx.resume()
    return this.carregar(this.instrumento)
  }

  private carregar(instrumento: Instrumento): Promise<void> {
    let carregamento = this.carregamentos.get(instrumento)
    if (!carregamento) {
      carregamento = this.baixarAmostras(instrumento)
      this.carregamentos.set(instrumento, carregamento)
      this.atualizarEstado()
    }
    return carregamento
  }

  private async baixarAmostras(instrumento: Instrumento): Promise<void> {
    try {
      // Os sons vão junto com o app (pasta sons/), sem depender de outro site.
      const instrumentUrl = new URL(`sons/${INSTRUMENTOS[instrumento].amostra}-mp3.js`, document.baseURI).href
      const amostras = Soundfont(this.ctx!, { instrumentUrl, destination: this.saida! })
      await Promise.race([
        amostras.load,
        new Promise((_, rejeitar) =>
          setTimeout(() => rejeitar(new Error('tempo esgotado')), TEMPO_LIMITE_CARREGAMENTO_MS),
        ),
      ])
      this.amostras.set(instrumento, amostras)
    } catch (erro) {
      console.warn(`Som de ${instrumento} não carregou; usando som sintetizado.`, erro)
      this.amostras.set(instrumento, null)
    }
    this.atualizarEstado()
  }

  /** Toca um acorde (notas como ["C", "E", "G"]) e devolve quando ele termina, em segundos do relógio de áudio. */
  tocarAcorde(notas: string[], inicio?: number, duracao = 1.6): number {
    const ctx = this.ctx
    if (!ctx) throw new Error('Chame iniciar() antes de tocar.')
    const t0 = inicio ?? ctx.currentTime + 0.05
    const config = INSTRUMENTOS[this.instrumento]
    const amostras = this.amostras.get(this.instrumento)
    const duracaoReal = duracao * config.fatorDeDuracao

    config.disposicao(notas).forEach((altura, i) => {
      const quando = t0 + i * config.dedilhado
      if (amostras) {
        amostras.start({ note: altura, time: quando, duration: duracaoReal, velocity: i === 0 ? 85 : 72 })
      } else {
        this.cordaSintetizada(altura, quando, duracaoReal)
      }
    })
    return t0 + duracao
  }

  /** Toca exatamente estas alturas (ex.: a posição desenhada de um acorde), da grave para a aguda. */
  tocarAlturas(alturas: number[], duracao = 1.8) {
    const ctx = this.ctx
    if (!ctx) throw new Error('Chame iniciar() antes de tocar.')
    const t0 = ctx.currentTime + 0.05
    const config = INSTRUMENTOS[this.instrumento]
    const amostras = this.amostras.get(this.instrumento)
    ;[...alturas].sort((a, b) => a - b).forEach((altura, i) => {
      const quando = t0 + i * config.dedilhado
      if (amostras) amostras.start({ note: altura, time: quando, duration: duracao, velocity: i === 0 ? 85 : 72 })
      else this.cordaSintetizada(altura, quando, duracao)
    })
  }

  /** Toca vários acordes em sequência e devolve quando a sequência termina. */
  tocarSequencia(acordes: string[][], duracaoDeCada = 1.1, inicio?: number): number {
    const ctx = this.ctx
    if (!ctx) throw new Error('Chame iniciar() antes de tocar.')
    let t = inicio ?? ctx.currentTime + 0.05
    for (const notas of acordes) {
      this.tocarAcorde(notas, t, duracaoDeCada + 0.4)
      t += duracaoDeCada
    }
    return t
  }

  /**
   * Toca uma melodia (notas soltas, sem formar acorde) e, se vierem, acordes
   * junto, cada um no seu momento. Os tempos são em segundos a partir do começo.
   */
  tocarMelodia(
    notas: { midi: number; inicio: number; duracao: number }[],
    acordes: { notas: string[]; inicio: number; duracao: number }[] = [],
  ): number {
    const ctx = this.ctx
    if (!ctx) throw new Error('Chame iniciar() antes de tocar.')
    const t0 = ctx.currentTime + 0.1
    for (const acorde of acordes) this.tocarAcorde(acorde.notas, t0 + Math.max(0, acorde.inicio), acorde.duracao)
    const amostras = this.amostras.get(this.instrumento)
    let fim = t0
    for (const nota of notas) {
      const quando = t0 + nota.inicio
      const duracao = Math.max(0.15, nota.duracao)
      if (amostras) amostras.start({ note: nota.midi, time: quando, duration: duracao, velocity: 80 })
      else this.cordaSintetizada(nota.midi, quando, duracao + 0.2)
      fim = Math.max(fim, quando + duracao)
    }
    return fim
  }

  /** Para tudo o que está tocando ou agendado (ex.: ao pular para a próxima rodada). */
  pararTudo() {
    for (const amostras of this.amostras.values()) amostras?.stop()
    for (const osc of this.osciladoresAtivos) {
      try {
        osc.stop()
      } catch {
        // já tinha parado
      }
    }
    this.osciladoresAtivos.clear()
  }

  /** Som de reserva: um "pluck" com brilho que vai fechando, parecido com corda dedilhada. */
  private cordaSintetizada(midi: number, quando: number, duracao: number) {
    const ctx = this.ctx!
    const frequencia = 440 * Math.pow(2, (midi - 69) / 12)

    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = frequencia

    const harmonico = ctx.createOscillator()
    harmonico.type = 'sawtooth'
    harmonico.frequency.value = frequencia
    const volumeHarmonico = ctx.createGain()
    volumeHarmonico.gain.value = 0.25

    const filtro = ctx.createBiquadFilter()
    filtro.type = 'lowpass'
    filtro.frequency.setValueAtTime(Math.min(frequencia * 8, 6000), quando)
    filtro.frequency.exponentialRampToValueAtTime(Math.max(frequencia * 1.5, 300), quando + 0.6)

    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0.0001, quando)
    envelope.gain.exponentialRampToValueAtTime(0.18, quando + 0.006)
    envelope.gain.exponentialRampToValueAtTime(0.0001, quando + duracao)

    osc.connect(filtro)
    harmonico.connect(volumeHarmonico).connect(filtro)
    filtro.connect(envelope).connect(this.saida!)

    for (const o of [osc, harmonico]) {
      this.osciladoresAtivos.add(o)
      o.onended = () => this.osciladoresAtivos.delete(o)
    }

    osc.start(quando)
    harmonico.start(quando)
    osc.stop(quando + duracao + 0.05)
    harmonico.stop(quando + duracao + 0.05)
  }
}

export const motorDeSom = new MotorDeSom()
