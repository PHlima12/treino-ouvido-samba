import { describe, expect, it } from 'vitest'
import { acordesDoTreino, GRAUS_POR_NIVEL, novaRodada, registrarResposta, type Configuracao } from './treino'

/** Sorteio previsível para os testes: devolve os valores da lista em ordem, repetindo. */
function sequencia(...valores: number[]) {
  let i = 0
  return () => valores[i++ % valores.length]
}

const base: Configuracao = { escala: 'maior', nivel: 1, tomAleatorio: false, tonicaFixa: 'C' }

describe('acordes do treino', () => {
  it('Dó maior: tríades e o V como V7', () => {
    expect(acordesDoTreino('C', 'maior').map((o) => o.cifra)).toEqual(['C', 'Dm', 'Em', 'F', 'G7', 'Am', 'B°'])
    expect(acordesDoTreino('C', 'maior').map((o) => o.grau)).toEqual(['I', 'IIm', 'IIIm', 'IV', 'V7', 'VIm', 'VII°'])
  })

  it('Lá menor: base natural com V7 do harmônico', () => {
    expect(acordesDoTreino('A', 'menor').map((o) => o.cifra)).toEqual(['Am', 'B°', 'C', 'Dm', 'E7', 'F', 'G'])
    expect(acordesDoTreino('A', 'menor').map((o) => o.grau)).toEqual(['Im', 'II°', 'bIII', 'IVm', 'V7', 'bVI', 'bVII'])
  })

  it('V7 tem 4 notas, os outros 3', () => {
    expect(acordesDoTreino('G', 'maior').map((o) => o.notas.length)).toEqual([3, 3, 3, 3, 4, 3, 3])
  })
})

describe('nova rodada', () => {
  it('nível 1 oferece só I, IV e V7', () => {
    const rodada = novaRodada(base, null, sequencia(0))
    expect(rodada.opcoes.map((o) => o.grau)).toEqual(['I', 'IV', 'V7'])
  })

  it('nível 2 inclui IIm e VIm', () => {
    const rodada = novaRodada({ ...base, nivel: 2 }, null, sequencia(0))
    expect(rodada.opcoes.map((o) => o.grau)).toEqual(['I', 'IIm', 'IV', 'V7', 'VIm'])
  })

  it('nível 3 oferece os 7 graus', () => {
    expect(novaRodada({ ...base, nivel: 3 }, null, sequencia(0)).opcoes).toHaveLength(7)
  })

  it('o acorde-alvo é sempre uma das opções do nível', () => {
    for (const escala of ['maior', 'menor'] as const) {
      for (const nivel of [1, 2, 3] as const) {
        for (let i = 0; i < 50; i++) {
          const r = novaRodada({ ...base, escala, nivel, tomAleatorio: true }, null)
          expect(GRAUS_POR_NIVEL[escala][nivel]).toContain(r.alvo.posicao)
          expect(r.opcoes).toContainEqual(r.alvo)
        }
      }
    }
  })

  it('tom fixo fica no tom escolhido', () => {
    const r = novaRodada({ ...base, tonicaFixa: 'Bb' }, null, sequencia(0.5))
    expect(r.tonica).toBe('Bb')
    expect(r.nomeDoTom).toBe('Bb')
  })

  it('tom fixo inválido para a escala cai no primeiro da lista', () => {
    // "Db" existe em maior, mas no menor a lista usa "C#"
    const r = novaRodada({ ...base, escala: 'menor', tonicaFixa: 'Db' }, null, sequencia(0))
    expect(r.tonica).toBe('C')
    expect(r.nomeDoTom).toBe('Cm')
  })

  it('tom aleatório sorteia entre os 12 tons', () => {
    const r = novaRodada({ ...base, tomAleatorio: true }, null, sequencia(5 / 12, 0))
    expect(r.tonica).toBe('F')
  })

  it('primeira rodada é sempre tom novo (toca a cadência)', () => {
    expect(novaRodada(base, null).tomNovo).toBe(true)
  })

  it('no mesmo tom não repete o grau da rodada anterior e não toca a cadência de novo', () => {
    let anterior = novaRodada(base, null, sequencia(0))
    for (let i = 0; i < 30; i++) {
      const proxima = novaRodada(base, anterior)
      expect(proxima.tomNovo).toBe(false)
      expect(proxima.alvo.posicao).not.toBe(anterior.alvo.posicao)
      anterior = proxima
    }
  })

  it('quando o tom muda, marca tom novo', () => {
    const anterior = novaRodada(base, null, sequencia(0))
    const proxima = novaRodada({ ...base, tonicaFixa: 'G' }, anterior, sequencia(0))
    expect(proxima.tomNovo).toBe(true)
  })
})

describe('placar', () => {
  it('conta acertos e total', () => {
    let placar = { acertos: 0, total: 0 }
    placar = registrarResposta(placar, true)
    placar = registrarResposta(placar, false)
    placar = registrarResposta(placar, true)
    expect(placar).toEqual({ acertos: 2, total: 3 })
  })
})
