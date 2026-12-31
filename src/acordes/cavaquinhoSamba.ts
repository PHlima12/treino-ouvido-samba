import { Note } from 'tonal'

/**
 * Acordes de cavaquinho "do samba": formas fechadas (sem corda solta, ou quase),
 * as mesmas pegadas arrastadas pelo braço, como nas tabelas de sequência que
 * os professores usam.
 *
 * As pegadas vêm das tabelas de sequência que a pessoa mostrou (Ré, Mi e Si maior):
 *   Ré: D 4234 · B7 4244 · Em 5455 · A7 5657 | Am 7557 · D7 7577 · G 5435 · Gm 5335 | F#m 4224 ...
 *   Mi: E 2102 · C#7 3423 · F#m 4224 · B7 4244 | Bm 4434 · E7 2132 · A 2222 · Am 2212 | G#m 6446 ...
 *   Si: B 4444 · G#7 4546 · C#m 2122 · F#7 2324 | F#m 4224 · B7 4244 · E 2102 · Em 2002 | D#m 4344 ...
 * Cada pegada é guardada pela forma da mão e pela função de cada corda no
 * acorde; para outro acorde do mesmo tipo, a mão só desliza pelo braço.
 */

export type QualidadeDoCavaco = '' | 'm' | '7'

const CORDAS = [62, 67, 71, 74] // Ré-Sol-Si-Ré
const ULTIMA_CASA = 12

const EXEMPLOS: { fundamental: string; qualidade: QualidadeDoCavaco; casas: number[] }[] = [
  { fundamental: 'D', qualidade: '', casas: [4, 2, 3, 4] },
  { fundamental: 'G', qualidade: '', casas: [5, 4, 3, 5] },
  { fundamental: 'E', qualidade: 'm', casas: [5, 4, 5, 5] },
  { fundamental: 'A', qualidade: 'm', casas: [7, 5, 5, 7] },
  { fundamental: 'B', qualidade: '7', casas: [4, 2, 4, 4] },
  { fundamental: 'A', qualidade: '7', casas: [5, 6, 5, 7] },
  // Das tabelas de Mi e Si maior:
  { fundamental: 'A', qualidade: '', casas: [2, 2, 2, 2] }, // pestana (C 5555, B♭ 3333, B 4444)
  { fundamental: 'A', qualidade: 'm', casas: [2, 2, 1, 2] }, // (Bm 4434)
  { fundamental: 'E', qualidade: '7', casas: [2, 1, 3, 2] },
  { fundamental: 'C#', qualidade: '7', casas: [3, 4, 2, 3] },
]

/**
 * As tabelas só usam corda solta nestas formas abertas conhecidas: C 2012,
 * A7 2022, E 2102 e Em 2002. Fora delas, nada de corda solta (ex.: G#m 1101).
 */
const FORMAS_ABERTAS = new Set(['2,0,1,2', '2,0,2,2', '2,1,0,2', '2,0,0,2'])
const permitida = (casas: number[]) => Math.min(...casas) > 0 || FORMAS_ABERTAS.has(casas.join(','))

/**
 * Tabelas de referência mandadas pela pessoa (lidas casa a casa). Nesses tons,
 * a sequência é exatamente a da tabela; nos outros, as pegadas são arrastadas.
 */
const TABELAS: Record<number, string[]> = {
  2: ['4234', '4244', '5455', '5657', '7557', '7577', '5435', '5335', '4224', '4244', '5455', '5657'], // Ré
  4: ['2102', '3423', '4224', '4244', '4434', '2132', '2222', '2212', '6446', '3423', '4224', '4244'], // Mi
  11: ['4444', '4546', '2122', '2324', '4224', '4244', '2102', '2002', '4344', '4546', '2122', '2324'], // Si
}

/** As pegadas da sequência de um tom: a tabela de referência, se houver; senão, calculadas. */
export function pegadasDaSequenciaDoTom(tonica: string): number[][] {
  const tabela = TABELAS[Note.chroma(tonica)!]
  if (tabela) return tabela.map((t) => [...t].map(Number))
  return pegadasDaSequencia(sequenciaDoTom(tonica))
}

interface Pegada {
  /** Casas da pegada em relação à casa mais baixa. */
  forma: number[]
  /** Distância (em semitons) da nota de cada corda até a fundamental. */
  funcoes: number[]
}

const PEGADAS = new Map<QualidadeDoCavaco, Pegada[]>()
for (const { fundamental, qualidade, casas } of EXEMPLOS) {
  const raiz = Note.chroma(fundamental)!
  const menor = Math.min(...casas)
  const pegada = {
    forma: casas.map((c) => c - menor),
    funcoes: casas.map((c, i) => (((CORDAS[i] + c - raiz) % 12) + 12) % 12),
  }
  PEGADAS.set(qualidade, [...(PEGADAS.get(qualidade) ?? []), pegada])
}

/** Que tipo de acorde é, pelas notas (só os três que o cavaco de samba usa nas sequências). */
export function qualidadeDoCavaco(notas: string[]): QualidadeDoCavaco | null {
  const raiz = Note.chroma(notas[0])!
  const distancias = notas.map((n) => (((Note.chroma(n)! - raiz) % 12) + 12) % 12).sort((a, b) => a - b).join(',')
  if (distancias === '0,4,7') return ''
  if (distancias === '0,3,7') return 'm'
  if (distancias === '0,4,7,10') return '7'
  return null
}

const INTERVALOS: Record<QualidadeDoCavaco, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10] }
/** Notas que não podem faltar: tríade inteira; na sétima, terça e sétima (e pelo menos 3 notas diferentes). */
const ESSENCIAIS: Record<QualidadeDoCavaco, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [4, 10] }

/**
 * Outras pegadas no mesmo estilo das tabelas, para acordes que as pegadas do
 * padrão deixariam muito altos no braço (ex.: Bm 4434): fechadas (sem corda
 * solta), com a 4ª e a 1ª corda na mesma casa (a mesma nota, uma oitava acima),
 * mão em até 4 casas e acorde completo.
 */
function pegadasDoMesmoEstilo(fundamental: string, qualidade: QualidadeDoCavaco): number[][] {
  const raiz = Note.chroma(fundamental)!
  const doAcorde = new Set(INTERVALOS[qualidade].map((i) => (raiz + i) % 12))
  const essenciais = ESSENCIAIS[qualidade].map((i) => (raiz + i) % 12)
  const resultado: number[][] = []
  for (let a = 1; a <= 10; a++)
    for (let b = Math.max(1, a - 3); b <= Math.min(10, a + 3); b++)
      for (let c = Math.max(1, a - 3); c <= Math.min(10, a + 3); c++) {
        const casas = [a, b, c, a]
        if (Math.max(...casas) - Math.min(...casas) > 3) continue
        const notas = casas.map((x, i) => (CORDAS[i] + x) % 12)
        if (!notas.every((n) => doAcorde.has(n)) || !essenciais.every((e) => notas.includes(e))) continue
        if (new Set(notas).size < 3) continue
        resultado.push(casas)
      }
  return resultado
}

/** Pegadas do padrão e, se nenhuma delas ficar baixa no braço, também as do mesmo estilo. */
function candidatas(fundamental: string, qualidade: QualidadeDoCavaco): { casas: number[]; extra: boolean }[] {
  const doPadrao = colocacoes(fundamental, qualidade)
    .filter(permitida)
    .map((casas) => ({ casas, extra: false }))
  // Só recorre a outras pegadas quando nenhuma do padrão fica fechada (sem corda solta)
  // na região do samba (até a 7ª casa).
  if (doPadrao.some((p) => Math.max(...p.casas) <= 7 && Math.min(...p.casas) > 0)) return doPadrao
  const vistas = new Set(doPadrao.map((p) => p.casas.join(',')))
  const extras = pegadasDoMesmoEstilo(fundamental, qualidade)
    .filter((casas) => !vistas.has(casas.join(',')))
    .map((casas) => ({ casas, extra: true }))
  return [...doPadrao, ...extras]
}

/** Todos os lugares do braço onde as pegadas desse acorde cabem. */
export function colocacoes(fundamental: string, qualidade: QualidadeDoCavaco): number[][] {
  const raiz = Note.chroma(fundamental)!
  const resultado: number[][] = []
  for (const { forma, funcoes } of PEGADAS.get(qualidade) ?? []) {
    // Quanto deslizar a mão para a 1ª corda (a mais grave) ter a mesma função no acorde novo.
    const deslize = (((raiz + funcoes[0] - CORDAS[0] - forma[0]) % 12) + 12) % 12
    for (const t of [deslize, deslize + 12]) {
      const casas = forma.map((f) => f + t)
      if (Math.max(...casas) <= ULTIMA_CASA) resultado.push(casas)
    }
  }
  return resultado
}

/** Pegada que não é das tabelas custa um pouco mais. */
const CUSTO_EXTRA = 0.35

/**
 * Preferência pela região do samba (até a 7ª casa) e por formas fechadas.
 * Os pesos foram calibrados para reproduzir as tabelas de Ré, Mi e Si.
 */
function custo(casas: number[], extra = false): number {
  const maisAlta = Math.max(...casas)
  const soltas = casas.filter((c) => c === 0).length
  return (
    0.15 * maisAlta +
    0.6 * Math.max(0, maisAlta - 7) +
    0.1 * soltas +
    (soltas >= 2 ? 1 : 0) +
    (extra ? CUSTO_EXTRA : 0)
  )
}

/** A melhor pegada para um acorde sozinho (e as outras, da melhor para a pior). */
export function pegadasDoAcorde(fundamental: string, qualidade: QualidadeDoCavaco): number[][] {
  return candidatas(fundamental, qualidade)
    .sort((a, b) => custo(a.casas, a.extra) - custo(b.casas, b.extra))
    .map((p) => p.casas)
}

const media = (casas: number[]) => casas.reduce((s, c) => s + c, 0) / casas.length

/**
 * Pegadas para uma sequência inteira: a mão anda pouco de um acorde para o
 * outro, fica na região do samba, e um acorde que se repete usa sempre a
 * mesma posição (como nas tabelas de sequência).
 */
export function pegadasDaSequencia(acordes: { fundamental: string; qualidade: QualidadeDoCavaco }[], peso = 0.35): number[][] {
  const chave = (a: { fundamental: string; qualidade: string }) => `${Note.chroma(a.fundamental)}${a.qualidade}`
  const unicos = [...new Map(acordes.map((a) => [chave(a), a])).values()]
  // As 4 melhores de cada acorde bastam (e deixam a busca rápida).
  const opcoes = unicos.map((a) =>
    candidatas(a.fundamental, a.qualidade)
      .sort((x, y) => custo(x.casas, x.extra) - custo(y.casas, y.extra))
      .slice(0, 4),
  )
  if (opcoes.some((o) => o.length === 0)) return acordes.map((a) => pegadasDoAcorde(a.fundamental, a.qualidade)[0] ?? [])
  const indice = new Map(unicos.map((a, i) => [chave(a), i]))
  const ordem = acordes.map((a) => indice.get(chave(a))!)

  let melhor = { valor: Infinity, escolha: [] as number[] }
  const escolha: number[] = []
  const buscar = (i: number) => {
    if (i === unicos.length) {
      let valor = escolha.reduce((s, e, j) => s + custo(opcoes[j][e].casas, opcoes[j][e].extra), 0)
      for (let k = 1; k < ordem.length; k++) {
        valor +=
          peso *
          Math.abs(media(opcoes[ordem[k]][escolha[ordem[k]]].casas) - media(opcoes[ordem[k - 1]][escolha[ordem[k - 1]]].casas))
      }
      if (valor < melhor.valor) melhor = { valor, escolha: [...escolha] }
      return
    }
    for (let e = 0; e < opcoes[i].length; e++) {
      escolha.push(e)
      buscar(i + 1)
      escolha.pop()
    }
  }
  buscar(0)
  return ordem.map((u) => opcoes[u][melhor.escolha[u]].casas)
}

export interface AcordeDaSequencia {
  linha: number
  grau: string
  cifra: string
  fundamental: string
  qualidade: QualidadeDoCavaco
}

/**
 * A sequência de um tom maior, em 3 linhas, como nas tabelas de cavaco:
 *   1ª: I – VI7 – IIm – V7        (a volta)
 *   2ª: Vm – I7 – IV – IVm        (a caída para o IV e o IV menor)
 *   3ª: IIIm – VI7 – IIm – V7     (a caída pelo III)
 * Os nomes seguem a grafia do tom (em Si: G#7, C#m, D#m; em Fá: B♭).
 */
export function sequenciaDoTom(tonica: string): AcordeDaSequencia[] {
  const nota = (intervalo: string) => {
    const n = Note.transpose(tonica, intervalo)
    return /##|bb/.test(n) ? Note.simplify(n) : n
  }
  const passos: [number, string, string, QualidadeDoCavaco][] = [
    [1, 'I', '1P', ''], [1, 'VI7', '6M', '7'], [1, 'IIm', '2M', 'm'], [1, 'V7', '5P', '7'],
    [2, 'Vm', '5P', 'm'], [2, 'I7', '1P', '7'], [2, 'IV', '4P', ''], [2, 'IVm', '4P', 'm'],
    [3, 'IIIm', '3M', 'm'], [3, 'VI7', '6M', '7'], [3, 'IIm', '2M', 'm'], [3, 'V7', '5P', '7'],
  ]
  return passos.map(([linha, grau, intervalo, qualidade]) => {
    const fundamental = nota(intervalo)
    return { linha, grau, cifra: fundamental + qualidade, fundamental, qualidade }
  })
}

/** Notas do acorde (para tocar e para os outros instrumentos). */
export function notasDoAcorde(fundamental: string, qualidade: QualidadeDoCavaco): string[] {
  const intervalos = { '': ['1P', '3M', '5P'], m: ['1P', '3m', '5P'], '7': ['1P', '3M', '5P', '7m'] }[qualidade]
  return intervalos.map((i) => Note.transpose(fundamental, i))
}

/**
 * Dedo de cada corda (1 = indicador … 4 = mindinho), como nas tabelas: o dedo
 * mais baixo fica na casa mais perto da cabeça; empate, da corda grave para a aguda.
 * Devolve null se precisar de mais de 4 dedos ou se todas as cordas estão na
 * mesma casa (nos dois casos é pestana, e não numeramos).
 */
export function dedosDaPegada(casas: (number | null)[]): (number | null)[] | null {
  const apertadas = casas.flatMap((c, i) => (c !== null && c > 0 ? [{ c, i }] : []))
  if (apertadas.length > 4) return null
  // Todas na mesma casa (ex.: A 2222): é pestana, com o indicador deitado.
  // (Só se TODAS as cordas estiverem nessa casa: com uma corda solta no meio, como
  // no A7 2022, a pestana abafaria a corda solta, então são dedos separados.)
  if (apertadas.length === casas.length && apertadas.every((a) => a.c === apertadas[0].c)) return null
  apertadas.sort((a, b) => a.c - b.c || a.i - b.i)
  const dedos: (number | null)[] = casas.map(() => null)
  apertadas.forEach(({ i }, n) => (dedos[i] = n + 1))
  return dedos
}
