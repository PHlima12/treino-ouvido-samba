/**
 * Transforma os pedaços de texto que o reconhecedor devolve (cada um com o
 * tempo de começo e fim) em linhas de letra: quebra nas pausas da voz e não
 * deixa linhas compridas demais, como numa cifra.
 */

export interface PedacoReconhecido {
  texto: string
  inicio: number
  fim: number
}

const PAUSA_QUE_QUEBRA_LINHA_S = 0.6
const PALAVRAS_POR_LINHA = 9

/** Limpa o texto do reconhecedor: tira marcações como "[Música]" e "(risos)" e espaços sobrando. */
export function limparTexto(texto: string): string {
  return texto
    .replace(/\[[^\]]*\]|\([^)]*\)|♪/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function montarLetra(pedacos: PedacoReconhecido[]): string {
  const linhas: string[] = []
  let atual: string[] = []
  let fimAnterior = -Infinity

  const fecharLinha = () => {
    if (atual.length) linhas.push(atual.join(' '))
    atual = []
  }

  for (const pedaco of pedacos) {
    const texto = limparTexto(pedaco.texto)
    if (!texto) continue
    if (pedaco.inicio - fimAnterior >= PAUSA_QUE_QUEBRA_LINHA_S) fecharLinha()
    for (const palavra of texto.split(' ')) {
      if (atual.length >= PALAVRAS_POR_LINHA) fecharLinha()
      atual.push(palavra)
    }
    fimAnterior = pedaco.fim
  }
  fecharLinha()

  // Primeira letra de cada linha maiúscula, como nas cifras.
  return linhas.map((l) => l.charAt(0).toLocaleUpperCase('pt-BR') + l.slice(1)).join('\n')
}
