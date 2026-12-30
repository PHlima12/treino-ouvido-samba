import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { NotaCantada } from '../canto/notasDoCanto'
import type { TomProvavel } from '../canto/tom'
import type { AcordeSugerido } from '../canto/harmonizar'
import { nomeEmPortugues } from '../teoria/campoHarmonico'

/**
 * Minhas músicas: guardadas no próprio celular (IndexedDB), sem servidor.
 *
 * Os dados da música (notas, tom, acordes, letra...) ficam separados da
 * gravação da voz, para a lista abrir rápido mesmo com muitas gravações.
 */

export interface AjustesDaCifra {
  chave: string
  valores: Record<number, number>
}

export interface MusicaSalva {
  id: string
  nome: string
  criadaEm: number
  atualizadaEm: number
  notas: NotaCantada[]
  tonsProvaveis: TomProvavel[]
  tomCantado: TomProvavel
  /** Tom escolhido para tocar. */
  tonicaDestino: string
  bpm: number
  temposPorCompasso: number
  compassosPorAcorde: number
  /** Acordes trocados à mão, por posição do trecho. */
  trocas: Record<number, AcordeSugerido>
  letra: string
  ajustesDaCifra: AjustesDaCifra
  /** "simples" ou "samba" (harmonia mais rica). Músicas antigas não têm: valem como "simples". */
  estiloDaHarmonia?: 'simples' | 'samba'
  temGravacao: boolean
}

interface Esquema extends DBSchema {
  musicas: { key: string; value: MusicaSalva; indexes: { atualizadaEm: number } }
  gravacoes: { key: string; value: { id: string; audio: Blob } }
}

const NOME_DO_BANCO = 'treino-ouvido-samba'

let conexao: Promise<IDBPDatabase<Esquema>> | null = null

/** Horário de salvamento sempre crescente (dois salvamentos no mesmo milissegundo ficam em ordem). */
let ultimoHorario = 0
function horarioDeAgora() {
  ultimoHorario = Math.max(Date.now(), ultimoHorario + 1)
  return ultimoHorario
}

function banco() {
  if (!conexao) {
    conexao = openDB<Esquema>(NOME_DO_BANCO, 1, {
      upgrade(db) {
        const musicas = db.createObjectStore('musicas', { keyPath: 'id' })
        musicas.createIndex('atualizadaEm', 'atualizadaEm')
        db.createObjectStore('gravacoes', { keyPath: 'id' })
      },
    })
  }
  return conexao
}

/** Só para os testes: fecha a conexão para começar de novo. */
export async function fecharBanco() {
  if (conexao) (await conexao).close()
  conexao = null
}

export function novoId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Nome sugerido: "Música em Dó maior (30/12)". */
export function nomeSugerido(tom: TomProvavel | null, data = new Date()): string {
  const dia = `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}`
  return tom ? `Música em ${nomeEmPortugues(tom.tonica)} ${tom.modo} (${dia})` : `Música (${dia})`
}

/** Lista as músicas, da mais recente para a mais antiga. */
export async function listarMusicas(): Promise<MusicaSalva[]> {
  const db = await banco()
  return (await db.getAllFromIndex('musicas', 'atualizadaEm')).reverse()
}

export async function obterMusica(id: string): Promise<MusicaSalva | undefined> {
  return (await banco()).get('musicas', id)
}

/**
 * Salva (ou atualiza) a música. `audio`: a gravação da voz; `undefined` mantém a
 * que já estava guardada, `null` apaga.
 */
export async function salvarMusica(musica: MusicaSalva, audio?: Blob | null): Promise<MusicaSalva> {
  const db = await banco()
  const tx = db.transaction(['musicas', 'gravacoes'], 'readwrite')
  const anterior = await tx.objectStore('musicas').get(musica.id)
  let temGravacao = anterior?.temGravacao ?? false
  if (audio) {
    await tx.objectStore('gravacoes').put({ id: musica.id, audio })
    temGravacao = true
  } else if (audio === null) {
    await tx.objectStore('gravacoes').delete(musica.id)
    temGravacao = false
  }
  const salva: MusicaSalva = {
    ...musica,
    criadaEm: anterior?.criadaEm ?? musica.criadaEm,
    atualizadaEm: Math.max(horarioDeAgora(), (anterior?.atualizadaEm ?? 0) + 1),
    temGravacao,
  }
  await tx.objectStore('musicas').put(salva)
  await tx.done
  return salva
}

export async function obterGravacao(id: string): Promise<Blob | null> {
  return (await (await banco()).get('gravacoes', id))?.audio ?? null
}

export async function apagarMusica(id: string): Promise<void> {
  const db = await banco()
  const tx = db.transaction(['musicas', 'gravacoes'], 'readwrite')
  await tx.objectStore('musicas').delete(id)
  await tx.objectStore('gravacoes').delete(id)
  await tx.done
}

/**
 * Pede ao navegador para não apagar os dados sozinho (o Safari apaga dados de
 * sites que ficam dias sem uso, a menos que o app esteja na tela de início).
 * Devolve true se o navegador garantiu.
 */
export async function pedirArmazenamentoPermanente(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
