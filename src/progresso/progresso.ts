/**
 * Progresso do treino, guardado no próprio celular (localStorage).
 *
 * Guarda, para cada grau (separando tom maior e menor) e para cada
 * progressão, quantas vezes apareceu e quantas você acertou. Não há conta
 * nem servidor: se limpar os dados do navegador, o progresso some.
 */

export interface Contagem {
  acertos: number
  total: number
}

export interface Progresso {
  versao: 1
  /** Chave: "maior:V7", "menor:bVI"... */
  graus: Record<string, Contagem>
  /** Chave: id da progressão ("volta", "sobe-pro-iv"...). */
  progressoes: Record<string, Contagem>
}

export interface Armazenamento {
  getItem(chave: string): string | null
  setItem(chave: string, valor: string): void
  removeItem(chave: string): void
}

const CHAVE = 'treino-ouvido-samba:progresso'

export const progressoVazio = (): Progresso => ({ versao: 1, graus: {}, progressoes: {} })

function somar(contagens: Record<string, Contagem>, chave: string, acertou: boolean): Record<string, Contagem> {
  const atual = contagens[chave] ?? { acertos: 0, total: 0 }
  return { ...contagens, [chave]: { acertos: atual.acertos + (acertou ? 1 : 0), total: atual.total + 1 } }
}

export function comGrau(progresso: Progresso, escala: 'maior' | 'menor', grau: string, acertou: boolean): Progresso {
  return { ...progresso, graus: somar(progresso.graus, `${escala}:${grau}`, acertou) }
}

export function comProgressao(progresso: Progresso, id: string, acertou: boolean): Progresso {
  return { ...progresso, progressoes: somar(progresso.progressoes, id, acertou) }
}

/** Porcentagem de acerto (0 a 100), ou null se ainda não apareceu. */
export function aproveitamento(contagem: Contagem | undefined): number | null {
  if (!contagem || contagem.total === 0) return null
  return Math.round((100 * contagem.acertos) / contagem.total)
}

/** O item com pior aproveitamento entre os que já apareceram pelo menos `minimo` vezes. */
export function maisDificil(contagens: Record<string, Contagem>, minimo = 5): string | null {
  let pior: { chave: string; taxa: number } | null = null
  for (const [chave, contagem] of Object.entries(contagens)) {
    if (contagem.total < minimo) continue
    const taxa = contagem.acertos / contagem.total
    if (!pior || taxa < pior.taxa) pior = { chave, taxa }
  }
  return pior && pior.taxa < 1 ? pior.chave : null
}

export function lerProgresso(armazenamento: Armazenamento | null): Progresso {
  try {
    const texto = armazenamento?.getItem(CHAVE)
    if (!texto) return progressoVazio()
    const dados = JSON.parse(texto) as Partial<Progresso>
    if (dados.versao !== 1 || typeof dados.graus !== 'object' || typeof dados.progressoes !== 'object') return progressoVazio()
    return { versao: 1, graus: dados.graus ?? {}, progressoes: dados.progressoes ?? {} }
  } catch {
    // dados corrompidos: começa de novo em vez de travar o app
    return progressoVazio()
  }
}

export function salvarProgresso(armazenamento: Armazenamento | null, progresso: Progresso) {
  try {
    armazenamento?.setItem(CHAVE, JSON.stringify(progresso))
  } catch {
    // armazenamento cheio ou bloqueado: o progresso vale só até fechar a página
  }
}

export function apagarProgresso(armazenamento: Armazenamento | null) {
  try {
    armazenamento?.removeItem(CHAVE)
  } catch {
    // nada a fazer
  }
}
