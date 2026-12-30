import { describe, expect, it } from 'vitest'
import {
  aproveitamento,
  apagarProgresso,
  comGrau,
  comProgressao,
  lerProgresso,
  maisDificil,
  progressoVazio,
  salvarProgresso,
  type Armazenamento,
} from './progresso'

function memoria(): Armazenamento & { dados: Map<string, string> } {
  const dados = new Map<string, string>()
  return {
    dados,
    getItem: (c) => dados.get(c) ?? null,
    setItem: (c, v) => void dados.set(c, v),
    removeItem: (c) => void dados.delete(c),
  }
}

describe('progresso', () => {
  it('conta acertos e total por grau, separando maior e menor', () => {
    let p = progressoVazio()
    p = comGrau(p, 'maior', 'V7', true)
    p = comGrau(p, 'maior', 'V7', false)
    p = comGrau(p, 'menor', 'V7', true)
    expect(p.graus['maior:V7']).toEqual({ acertos: 1, total: 2 })
    expect(p.graus['menor:V7']).toEqual({ acertos: 1, total: 1 })
  })

  it('conta por progressão', () => {
    let p = comProgressao(progressoVazio(), 'volta', true)
    p = comProgressao(p, 'volta', true)
    expect(p.progressoes.volta).toEqual({ acertos: 2, total: 2 })
  })

  it('não altera o progresso anterior (cópia nova)', () => {
    const antes = progressoVazio()
    comGrau(antes, 'maior', 'I', true)
    expect(antes.graus).toEqual({})
  })

  it('aproveitamento em porcentagem', () => {
    expect(aproveitamento({ acertos: 2, total: 3 })).toBe(67)
    expect(aproveitamento(undefined)).toBeNull()
    expect(aproveitamento({ acertos: 0, total: 0 })).toBeNull()
  })

  it('aponta o mais difícil só depois de aparecer algumas vezes', () => {
    const contagens = { I: { acertos: 9, total: 10 }, IV: { acertos: 3, total: 10 }, V7: { acertos: 0, total: 2 } }
    expect(maisDificil(contagens)).toBe('IV')
    expect(maisDificil({ I: { acertos: 5, total: 5 } })).toBeNull()
  })

  it('salva e lê de volta', () => {
    const arm = memoria()
    const p = comGrau(progressoVazio(), 'maior', 'IV', true)
    salvarProgresso(arm, p)
    expect(lerProgresso(arm)).toEqual(p)
  })

  it('dados corrompidos ou de outra versão: começa do zero sem travar', () => {
    const arm = memoria()
    arm.setItem('treino-ouvido-samba:progresso', '{isso não é json')
    expect(lerProgresso(arm)).toEqual(progressoVazio())
    arm.setItem('treino-ouvido-samba:progresso', JSON.stringify({ versao: 99 }))
    expect(lerProgresso(arm)).toEqual(progressoVazio())
  })

  it('sem armazenamento disponível, funciona sem salvar', () => {
    expect(lerProgresso(null)).toEqual(progressoVazio())
    expect(() => salvarProgresso(null, progressoVazio())).not.toThrow()
  })

  it('apagar zera', () => {
    const arm = memoria()
    salvarProgresso(arm, comGrau(progressoVazio(), 'maior', 'I', true))
    apagarProgresso(arm)
    expect(lerProgresso(arm)).toEqual(progressoVazio())
  })
})
