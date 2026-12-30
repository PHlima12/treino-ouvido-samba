import type { NotaCantada } from './notasDoCanto'

/**
 * Estima o andamento (batidas por minuto) pelo começo das notas cantadas.
 *
 * Testa vários andamentos e fica com o que faz mais notas começarem perto
 * de uma batida. Notas longas pesam mais (costumam cair no tempo forte).
 * É uma estimativa: a pessoa pode ajustar na tela.
 */

export const ANDAMENTO_MINIMO = 60
export const ANDAMENTO_MAXIMO = 140

export function estimarAndamento(notas: NotaCantada[]): number {
  if (notas.length < 3) return 90

  const inicios = notas.map((n) => n.inicio)
  const pesos = notas.map((n) => Math.min(1, 0.4 + n.duracao))
  let melhor = { bpm: 90, pontuacao: -Infinity }

  for (let bpm = ANDAMENTO_MINIMO; bpm <= ANDAMENTO_MAXIMO; bpm++) {
    const batida = 60 / bpm
    // Testa 16 deslocamentos da grade de batidas e fica com o que encaixa melhor.
    for (let fase = 0; fase < 16; fase++) {
      const t0 = inicios[0] + (fase / 16) * batida
      let pontuacao = 0
      inicios.forEach((t, i) => {
        pontuacao += pesos[i] * Math.cos((2 * Math.PI * (t - t0)) / batida)
      })
      // Pequena preferência por andamentos médios, para não pular para o dobro/metade à toa.
      pontuacao -= Math.abs(bpm - 95) * 0.004 * notas.length
      if (pontuacao > melhor.pontuacao) melhor = { bpm, pontuacao }
    }
  }
  return melhor.bpm
}
