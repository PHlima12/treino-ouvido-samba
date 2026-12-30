import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import {
  apagarMusica,
  fecharBanco,
  listarMusicas,
  nomeSugerido,
  novoId,
  obterGravacao,
  obterMusica,
  salvarMusica,
  type MusicaSalva,
} from './musicas'

const tom = { tonica: 'C', modo: 'maior' as const, nome: 'C', pontuacao: 0.9 }

function musica(nome: string, extra: Partial<MusicaSalva> = {}): MusicaSalva {
  return {
    id: novoId(),
    nome,
    criadaEm: Date.now(),
    atualizadaEm: 0,
    notas: [{ midi: 60, inicio: 0, duracao: 0.5 }],
    tonsProvaveis: [tom],
    tomCantado: tom,
    tonicaDestino: 'F',
    bpm: 96,
    temposPorCompasso: 2,
    compassosPorAcorde: 1,
    trocas: {},
    letra: 'Vem pro samba',
    ajustesDaCifra: { chave: '', valores: {} },
    temGravacao: false,
    ...extra,
  }
}

afterEach(async () => {
  for (const m of await listarMusicas()) await apagarMusica(m.id)
  await fecharBanco()
})

describe('minhas músicas', () => {
  it('salva e abre de volta com tudo (tom, andamento, letra...)', async () => {
    const m = musica('Samba da roda')
    await salvarMusica(m)
    const aberta = await obterMusica(m.id)
    expect(aberta).toMatchObject({ nome: 'Samba da roda', tonicaDestino: 'F', bpm: 96, letra: 'Vem pro samba' })
    expect(aberta!.notas).toEqual(m.notas)
  })

  it('lista da mais recente para a mais antiga', async () => {
    await salvarMusica(musica('Primeira'))
    await salvarMusica(musica('Segunda'))
    expect((await listarMusicas()).map((m) => m.nome)).toEqual(['Segunda', 'Primeira'])
  })

  it('atualizar mantém a data de criação e sobe na lista', async () => {
    const a = await salvarMusica(musica('A'))
    await salvarMusica(musica('B'))
    const atualizada = await salvarMusica({ ...a, nome: 'A (nova letra)' })
    expect(atualizada.criadaEm).toBe(a.criadaEm)
    expect((await listarMusicas()).map((m) => m.nome)).toEqual(['A (nova letra)', 'B'])
  })

  it('guarda a gravação da voz separada e mantém ao atualizar sem áudio', async () => {
    const m = musica('Com voz')
    const voz = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/mp4' })
    const salva = await salvarMusica(m, voz)
    expect(salva.temGravacao).toBe(true)
    await salvarMusica({ ...salva, nome: 'Com voz 2' }) // sem mexer no áudio
    const gravacao = await obterGravacao(m.id)
    expect(gravacao?.size).toBe(4)
    expect((await obterMusica(m.id))!.temGravacao).toBe(true)
  })

  it('apagar remove a música e a gravação', async () => {
    const m = musica('Apagar')
    await salvarMusica(m, new Blob([new Uint8Array([9])]))
    await apagarMusica(m.id)
    expect(await obterMusica(m.id)).toBeUndefined()
    expect(await obterGravacao(m.id)).toBeNull()
  })

  it('nome sugerido com o tom e a data', () => {
    expect(nomeSugerido(tom, new Date(2026, 11, 30))).toBe('Música em Dó maior (30/12)')
    expect(nomeSugerido(null, new Date(2026, 0, 5))).toBe('Música (05/01)')
  })

  it('ids diferentes', () => {
    expect(novoId()).not.toBe(novoId())
  })
})
