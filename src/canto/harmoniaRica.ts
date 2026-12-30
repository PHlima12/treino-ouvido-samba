import { Interval } from 'tonal'
import type { NotaCantada } from './notasDoCanto'
import { escreverAcorde, type AcordeSugerido, type Qualidade } from './harmonizar'

/**
 * Harmonia "samba": enriquece a harmonia básica como um músico de roda faria,
 * olhando as notas que a melodia canta em cada trecho.
 *
 * - I e IV: 7M quando a melodia canta a 7ª maior; 6 quando a melodia insiste
 *   na fundamental (7M com a fundamental na voz soa "esbarrando").
 * - Acordes menores (IIm, IIIm, VIm): m7, ou m7(9) se a melodia canta a nona.
 * - Dominantes (V7 e secundárias): (9), (13) ou (b9) quando a melodia canta essas notas.
 * - Tom menor: Im7 ou Im6, IVm6 ou IVm7, ♭VI7M, ♭III7M.
 * - Diminuto de passagem: quando a harmonia anda um tom inteiro (C → Dm, Em → Dm),
 *   a segunda metade do trecho vira o diminuto que fica no meio (C♯°, E♭°),
 *   se a melodia daquele pedaço combinar com ele.
 */

export type EstiloDaHarmonia = 'simples' | 'samba'

export interface EventoDeAcorde {
  acorde: AcordeSugerido
  inicio: number
  fim: number
  /** Índice do trecho de onde veio (para trocas à mão). */
  trecho: number
  /** É um acorde de passagem (diminuto) colocado na segunda metade do trecho? */
  passagem: boolean
}

export interface TrechoParaEnriquecer {
  inicio: number
  fim: number
  notas: NotaCantada[]
  acorde: AcordeSugerido
}

const semitons = (intervalo: string) => ((Interval.semitones(intervalo) ?? 0) % 12 + 12) % 12

/** Quanto tempo a melodia passa em cada distância (em semitons) da fundamental do acorde, dentro do intervalo de tempo. */
function tempoPorDistancia(notas: NotaCantada[], inicio: number, fim: number, chromaDaTonica: number, acorde: AcordeSugerido) {
  const fundamental = (chromaDaTonica + semitons(acorde.intervalo)) % 12
  const tempos = new Array(12).fill(0)
  for (const nota of notas) {
    const dentro = Math.min(fim, nota.inicio + nota.duracao) - Math.max(inicio, nota.inicio)
    if (dentro > 0) tempos[(((nota.midi - fundamental) % 12) + 12) % 12] += dentro
  }
  return tempos
}

const DOMINANTES = new Set(['V7', 'I7', 'II7', 'III7', 'VI7', 'bVII7'])

/** Escolhe a versão "samba" de um acorde, pelas notas que a melodia canta sobre ele. */
export function acordeRico(
  acorde: AcordeSugerido,
  tempos: number[],
  tonicaDestino: string,
): AcordeSugerido {
  const total = tempos.reduce((s, t) => s + t, 0)
  const canta = (distancia: number) => total > 0 && tempos[distancia] / total >= 0.12
  const comQualidade = (qualidade: Qualidade, grau: string) => escreverAcorde({ ...acorde, qualidade, grau }, tonicaDestino)
  const base = acorde.grau.replace(/(m7\(b5\)|m7|m|7)$/, '')

  // Maiores do campo (I, IV, ♭VI, ♭III): 7M ou 6.
  if (acorde.qualidade === '' && ['I', 'IV', 'bVI', 'bIII'].includes(acorde.grau)) {
    if (canta(11)) return comQualidade('7M', `${base}7M`)
    if (canta(0) && !['bVI', 'bIII'].includes(acorde.grau)) return comQualidade('6', `${base}6`)
    return comQualidade('7M', `${base}7M`)
  }
  // Menores.
  if (acorde.qualidade === 'm') {
    const ehTonicaOuIV = ['Im', 'IVm'].includes(acorde.grau)
    if (ehTonicaOuIV && canta(9)) return comQualidade('m6', `${base}m6`)
    if (canta(2)) return comQualidade('m7(9)', `${base}m7(9)`)
    if (ehTonicaOuIV && !canta(10)) return comQualidade('m6', `${base}m6`)
    return comQualidade('m7', `${base}m7`)
  }
  // Dominantes.
  if (acorde.qualidade === '7' && DOMINANTES.has(acorde.grau)) {
    if (canta(1)) return comQualidade('7(b9)', `${base}7(b9)`)
    if (canta(9)) return comQualidade('7(13)', `${base}7(13)`)
    if (canta(2)) return comQualidade('7(9)', `${base}7(9)`)
  }
  return acorde
}

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
const SEMITONS_DA_ESCALA_MAIOR = [0, 2, 4, 5, 7, 9, 11]

/** Grau em romano a partir do intervalo: "1A" → "#I", "3m" → "bIII". */
function grauDoIntervalo(intervalo: string): string {
  const { num } = Interval.get(intervalo)
  const posicao = (((num ?? 1) - 1) % 7 + 7) % 7
  const diferenca = semitons(intervalo) - SEMITONS_DA_ESCALA_MAIOR[posicao]
  const acidente = diferenca === 1 ? '#' : diferenca === -1 || diferenca === 11 ? 'b' : ''
  return acidente + ROMANOS[posicao]
}

/** Distância (em semitons, -6 a +6) da fundamental de um acorde até a do outro. */
function passoEntre(de: AcordeSugerido, para: AcordeSugerido) {
  const d = (semitons(para.intervalo) - semitons(de.intervalo) + 12) % 12
  return d > 6 ? d - 12 : d
}

/** Tempo mínimo de um trecho para caber um diminuto de passagem na segunda metade. */
const DURACAO_MINIMA_PARA_PASSAGEM = 0.9

/**
 * Transforma os trechos (já com as trocas à mão aplicadas) na sequência de
 * acordes que vai soar, na cifra e no karaokê.
 */
export function eventosDeAcorde(
  trechos: TrechoParaEnriquecer[],
  estilo: EstiloDaHarmonia,
  chromaDaTonicaCantada: number,
  tonicaDestino: string,
): EventoDeAcorde[] {
  if (estilo === 'simples') {
    return trechos.map((t, i) => ({ acorde: t.acorde, inicio: t.inicio, fim: t.fim, trecho: i, passagem: false }))
  }

  const eventos: EventoDeAcorde[] = []
  trechos.forEach((trecho, i) => {
    const tempos = tempoPorDistancia(trecho.notas, trecho.inicio, trecho.fim, chromaDaTonicaCantada, trecho.acorde)
    const rico = acordeRico(trecho.acorde, tempos, tonicaDestino)
    const proximo = trechos[i + 1]

    // Diminuto de passagem: a harmonia anda um tom inteiro e o trecho é longo o bastante.
    const passo = proximo ? passoEntre(trecho.acorde, proximo.acorde) : 0
    const meio = (trecho.inicio + trecho.fim) / 2
    if (proximo && Math.abs(passo) === 2 && trecho.fim - trecho.inicio >= DURACAO_MINIMA_PARA_PASSAGEM && proximo.acorde.cifra !== trecho.acorde.cifra) {
      // O diminuto fica no meio do caminho: meio tom acima (subindo) ou abaixo (descendo) do acorde atual.
      const intervaloDoDiminuto = Interval.add(trecho.acorde.intervalo, passo > 0 ? '1A' : '-1A') ?? ''
      const grauDoDiminuto = `${grauDoIntervalo(intervaloDoDiminuto)}°`
      const diminuto = escreverAcorde(
        { grau: grauDoDiminuto, intervalo: intervaloDoDiminuto, qualidade: '°', preferencia: 0 },
        tonicaDestino,
      )
      // Só se a melodia daquele pedaço não brigar com o diminuto.
      const temposNoMeio = tempoPorDistancia(trecho.notas, meio, trecho.fim, chromaDaTonicaCantada, diminuto)
      const totalNoMeio = temposNoMeio.reduce((s, t) => s + t, 0)
      const foraDoDiminuto = [0, 3, 6, 9].reduce((s, d) => s - temposNoMeio[d], totalNoMeio)
      if (intervaloDoDiminuto && (totalNoMeio === 0 || foraDoDiminuto / totalNoMeio <= 0.25)) {
        eventos.push({ acorde: rico, inicio: trecho.inicio, fim: meio, trecho: i, passagem: false })
        eventos.push({ acorde: diminuto, inicio: meio, fim: trecho.fim, trecho: i, passagem: true })
        return
      }
    }
    eventos.push({ acorde: rico, inicio: trecho.inicio, fim: trecho.fim, trecho: i, passagem: false })
  })
  return eventos
}
