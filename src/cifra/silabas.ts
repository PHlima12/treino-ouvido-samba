/**
 * Separação silábica do português, para encaixar a letra nas notas cantadas.
 *
 * Regras usadas (as da escola, simplificadas):
 * - Toda sílaba tem uma vogal (ou ditongo) no centro.
 * - Uma consoante entre vogais vai para a sílaba seguinte: ca-sa.
 * - "nh", "lh", "ch", "qu" e "gu" (antes de e/i) não se separam: ma-nhã, que-ri-da.
 * - "rr", "ss", "sc", "sç", "xc" se separam: car-ro, pás-sa-ro, nas-cer.
 * - Consoante + l ou r (bl, br, cl, cr, dr, fl, fr, gl, gr, pl, pr, tr, vr) ficam juntas: pro-ble-ma.
 * - Ditongos ficam juntos (sau-da-de, mãe, pai); hiatos se separam (sa-ú-de, di-a, ru-a).
 *
 * Na música, às vezes se canta diferente da regra (ex.: "sá-rio" em vez de
 * "sá-ri-o"); o encaixe nas notas e o ajuste manual dão conta disso.
 */

const VOGAIS = 'aeiouáéíóúâêôãõàü'
const SEMIVOGAIS = 'iuü' // i/u sem acento podem formar ditongo
const NASAIS = 'ãõ'
const ENCONTROS_INSEPARAVEIS = new Set(['bl', 'br', 'cl', 'cr', 'dl', 'dr', 'fl', 'fr', 'gl', 'gr', 'kl', 'kr', 'pl', 'pr', 'tl', 'tr', 'vl', 'vr'])
const DIGRAFOS_INSEPARAVEIS = new Set(['nh', 'lh', 'ch'])

const ehVogal = (c: string) => VOGAIS.includes(c.toLowerCase())

/** Duas vogais seguidas ficam na mesma sílaba (ditongo)? */
function formamDitongo(primeira: string, segunda: string): boolean {
  const a = primeira.toLowerCase()
  const b = segunda.toLowerCase()
  if (NASAIS.includes(a) && (b === 'o' || b === 'e')) return true // ão, õe, ãe
  // Vogal + i/u sem acento: pai, mau, céu, foi, viu, ouro.
  if (SEMIVOGAIS.includes(b) && !SEMIVOGAIS.includes(a)) return true
  if (a === 'u' && b === 'i') return true // fui, cuidado
  if (a === 'i' && b === 'u') return true // viu, partiu
  return false
}

/** Separa uma palavra (só letras) em sílabas. */
export function separarPalavra(palavra: string): string[] {
  const letras = [...palavra]
  const minusculas = letras.map((l) => l.toLowerCase())

  // "qu" e "gu" antes de e/i: o u não é vogal (que, guitarra). Em "qua"/"guá" o u é semivogal.
  const vogal = minusculas.map((c, i) => {
    if (!ehVogal(c)) return false
    if ((c === 'u' || c === 'ü') && i > 0 && (minusculas[i - 1] === 'q' || minusculas[i - 1] === 'g')) {
      return false
    }
    return true
  })

  // Núcleos: grupos de vogais que ficam juntos.
  const nucleos: [number, number][] = []
  for (let i = 0; i < letras.length; i++) {
    if (!vogal[i]) continue
    const ultimo = nucleos[nucleos.length - 1]
    if (ultimo && ultimo[1] === i - 1 && formamDitongo(minusculas[i - 1], minusculas[i]) && ultimo[1] - ultimo[0] < 2) {
      ultimo[1] = i
    } else {
      nucleos.push([i, i])
    }
  }
  if (nucleos.length <= 1) return [palavra]

  // Onde cortar entre um núcleo e o próximo.
  const cortes: number[] = []
  for (let n = 0; n < nucleos.length - 1; n++) {
    const inicio = nucleos[n][1] + 1 // primeira consoante depois do núcleo
    const fim = nucleos[n + 1][0] // primeira vogal do próximo núcleo
    const consoantes = minusculas.slice(inicio, fim).join('')
    let corte: number
    if (consoantes.length === 0) corte = fim // hiato: di-a
    else if (consoantes.length === 1) corte = inicio // ca-sa
    else {
      const duasUltimas = consoantes.slice(-2)
      const ultimasFicamJuntas =
        ENCONTROS_INSEPARAVEIS.has(duasUltimas) ||
        DIGRAFOS_INSEPARAVEIS.has(duasUltimas) ||
        duasUltimas === 'qu' ||
        duasUltimas === 'gu'
      corte = ultimasFicamJuntas ? fim - 2 : fim - 1
    }
    cortes.push(corte)
  }

  const silabas: string[] = []
  let anterior = 0
  for (const corte of cortes) {
    silabas.push(letras.slice(anterior, corte).join(''))
    anterior = corte
  }
  silabas.push(letras.slice(anterior).join(''))
  return silabas.filter((s) => s.length > 0)
}

export interface Silaba {
  texto: string
  /** Índice da linha da letra (0 = primeira). */
  linha: number
  /** Posição (em caracteres) onde a sílaba começa dentro da linha. */
  coluna: number
  /** É a primeira sílaba da palavra? */
  inicioDePalavra: boolean
  /** É a última sílaba da palavra? */
  fimDePalavra: boolean
}

/** Separa uma letra inteira, guardando linha e coluna de cada sílaba (para pôr o acorde em cima). */
export function separarLetra(letra: string): { linhas: string[]; silabas: Silaba[] } {
  const linhas = letra
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
  const silabas: Silaba[] = []
  linhas.forEach((textoDaLinha, linha) => {
    const palavras = textoDaLinha.matchAll(/[\p{L}]+(?:['’-][\p{L}]+)*/gu)
    for (const encontro of palavras) {
      const palavra = encontro[0]
      let coluna = encontro.index!
      // Palavras com hífen ou apóstrofo: separa cada parte.
      const partes = palavra.split(/(['’-])/)
      const pedacos: string[] = []
      for (const parte of partes) {
        if (/^['’-]$/.test(parte)) {
          if (pedacos.length) pedacos[pedacos.length - 1] += parte
          continue
        }
        pedacos.push(...separarPalavra(parte))
      }
      pedacos.forEach((texto, i) => {
        silabas.push({ texto, linha, coluna, inicioDePalavra: i === 0, fimDePalavra: i === pedacos.length - 1 })
        coluna += texto.length
      })
    }
  })
  return { linhas, silabas }
}
