import { Soundfont } from 'smplr'
import { voicing } from './voicing'

/**
 * Toca acordes no navegador.
 *
 * - Usa amostras gravadas de violão de náilon (banco FluidR3, licença MIT),
 *   baixadas na primeira vez que você toca algo.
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

export type EstadoDoSom = 'desligado' | 'carregando' | 'violao' | 'sintetizado'

type Ouvinte = (estado: EstadoDoSom) => void

const TEMPO_LIMITE_CARREGAMENTO_MS = 10_000
const DEDILHADO_S = 0.035 // atraso entre cordas, como uma batida de violão

type Violao = ReturnType<typeof Soundfont>

class MotorDeSom {
  private ctx: AudioContext | null = null
  private violao: Violao | null = null
  private saida: GainNode | null = null
  private carregamento: Promise<void> | null = null
  private ouvintes = new Set<Ouvinte>()
  private osciladoresAtivos = new Set<OscillatorNode>()
  estado: EstadoDoSom = 'desligado'

  aoMudarEstado(ouvinte: Ouvinte): () => void {
    this.ouvintes.add(ouvinte)
    return () => this.ouvintes.delete(ouvinte)
  }

  private mudarEstado(estado: EstadoDoSom) {
    this.estado = estado
    this.ouvintes.forEach((o) => o(estado))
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

    if (!this.carregamento) {
      this.carregamento = this.carregarViolao()
    }
    return this.carregamento
  }

  private async carregarViolao(): Promise<void> {
    this.mudarEstado('carregando')
    const ctx = this.ctx!
    try {
      const violao = Soundfont(ctx, {
        instrument: 'acoustic_guitar_nylon',
        kit: 'FluidR3_GM',
        destination: this.saida!,
      })
      await Promise.race([
        violao.load,
        new Promise((_, rejeitar) =>
          setTimeout(() => rejeitar(new Error('tempo esgotado')), TEMPO_LIMITE_CARREGAMENTO_MS),
        ),
      ])
      this.violao = violao
      this.mudarEstado('violao')
    } catch (erro) {
      console.warn('Amostras de violão não carregaram; usando som sintetizado.', erro)
      this.violao = null
      this.mudarEstado('sintetizado')
    }
  }

  /** Toca um acorde (notas como ["C", "E", "G"]) e devolve quando ele termina, em segundos do relógio de áudio. */
  tocarAcorde(notas: string[], inicio?: number, duracao = 1.6): number {
    const ctx = this.ctx
    if (!ctx) throw new Error('Chame iniciar() antes de tocar.')
    const t0 = inicio ?? ctx.currentTime + 0.05

    voicing(notas).forEach((altura, i) => {
      const quando = t0 + i * DEDILHADO_S
      if (this.violao) {
        this.violao.start({ note: altura, time: quando, duration: duracao, velocity: i === 0 ? 85 : 70 })
      } else {
        this.cordaSintetizada(altura, quando, duracao)
      }
    })
    return t0 + duracao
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

  /** Para tudo o que está tocando ou agendado (ex.: ao pular para a próxima rodada). */
  pararTudo() {
    this.violao?.stop()
    for (const osc of this.osciladoresAtivos) {
      try {
        osc.stop()
      } catch {
        // já tinha parado
      }
    }
    this.osciladoresAtivos.clear()
  }

  /** Som de reserva: um "pluck" com brilho que vai fechando, parecido com corda de náilon. */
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
