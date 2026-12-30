import type { NotaCantada } from '../canto/notasDoCanto'
import { encaixarSilabas } from './encaixe'
import { separarLetra } from './silabas'

/**
 * Monta a cifra: o tom no topo e cada linha da letra com os acordes em cima
 * da sílaba onde eles mudam, como nos sites de cifra.
 */

export interface TrechoComAcorde {
  inicio: number
  fim: number
  cifra: string
}

export interface AcordeNaCifra {
  cifra: string
  /** Qual mudança de acorde é esta (0 = primeira), para poder mover à mão. */
  indice: number
  /** Sílaba (na lista de sílabas da letra) onde o acorde ficou. */
  silaba: number
  /** Coluna (em caracteres) onde o acorde é escrito na linha de acordes. */
  coluna: number
}

export interface LinhaDaCifra {
  letra: string
  acordes: AcordeNaCifra[]
  /** A linha de acordes já com os espaços, para copiar como texto. */
  linhaDeAcordes: string
}

export interface Cifra {
  tom: string
  linhas: LinhaDaCifra[]
  /** Tudo em texto simples, pronto para copiar e colar. */
  texto: string
  /** Quantas mudanças de acorde existem (para limitar o ajuste manual). */
  totalDeAcordes: number
  totalDeSilabas: number
}

/** Um pouco antes da nota ainda conta: quem canta costuma "atrasar" a sílaba em relação ao acorde. */
const TOLERANCIA_S = 0.15

export function montarCifra(
  letra: string,
  notas: NotaCantada[],
  trechos: TrechoComAcorde[],
  tom: string,
  /** Ajustes manuais: quantas sílabas mover cada acorde (+1 = uma para a direita). */
  ajustes: Record<number, number> = {},
): Cifra {
  const { linhas, silabas } = separarLetra(letra)

  // Só os pontos onde o acorde muda (como numa cifra: não repete o mesmo acorde).
  const mudancas: { cifra: string; inicio: number }[] = []
  for (const trecho of trechos) {
    if (mudancas.length === 0 || mudancas[mudancas.length - 1].cifra !== trecho.cifra) {
      mudancas.push({ cifra: trecho.cifra, inicio: trecho.inicio })
    }
  }

  const acordesPorLinha: AcordeNaCifra[][] = linhas.map(() => [])
  if (silabas.length > 0 && notas.length > 0) {
    const notaDaSilaba = encaixarSilabas(silabas, notas)
    const tempoDaSilaba = notaDaSilaba.map((n) => notas[n].inicio)
    mudancas.forEach((mudanca, indice) => {
      let silaba = tempoDaSilaba.findIndex((t) => t >= mudanca.inicio - TOLERANCIA_S)
      if (silaba < 0) silaba = silabas.length - 1
      silaba = Math.max(0, Math.min(silabas.length - 1, silaba + (ajustes[indice] ?? 0)))
      const { linha, coluna } = silabas[silaba]
      acordesPorLinha[linha].push({ cifra: mudanca.cifra, indice, silaba, coluna })
    })
  }

  const linhasDaCifra: LinhaDaCifra[] = linhas.map((textoDaLinha, i) => {
    // Acordes na mesma sílaba ou muito perto: empurra para a direita para não sobrepor.
    const acordes = [...acordesPorLinha[i]].sort((a, b) => a.coluna - b.coluna || a.indice - b.indice)
    let linhaDeAcordes = ''
    for (const acorde of acordes) {
      const coluna = Math.max(acorde.coluna, linhaDeAcordes.length === 0 ? 0 : linhaDeAcordes.length + 1)
      acorde.coluna = coluna
      linhaDeAcordes = linhaDeAcordes.padEnd(coluna, ' ') + acorde.cifra
    }
    return { letra: textoDaLinha, acordes, linhaDeAcordes }
  })

  const texto = [
    `Tom: ${tom}`,
    '',
    ...linhasDaCifra.flatMap((l) => (l.linhaDeAcordes ? [l.linhaDeAcordes, l.letra] : [l.letra])),
  ].join('\n')

  return { tom, linhas: linhasDaCifra, texto, totalDeAcordes: mudancas.length, totalDeSilabas: silabas.length }
}
