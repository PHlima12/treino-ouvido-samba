import { useMemo, useState, type ReactNode } from 'react'
import type { NotaCantada } from '../canto/notasDoCanto'
import { montarCifra, type LinhaDaCifra, type TrechoComAcorde } from './cifra'

const CHAVE_DA_LETRA = 'treino-ouvido-samba:ultima-letra'

function letraSalva(): string {
  try {
    return localStorage.getItem(CHAVE_DA_LETRA) ?? ''
  } catch {
    return ''
  }
}

function LinhaDeAcordes({
  linha,
  selecionado,
  aoSelecionar,
}: {
  linha: LinhaDaCifra
  selecionado: number | null
  aoSelecionar: (indice: number) => void
}) {
  if (linha.acordes.length === 0) return null
  const partes: ReactNode[] = []
  let cursor = 0
  for (const acorde of linha.acordes) {
    if (acorde.coluna > cursor) partes.push(' '.repeat(acorde.coluna - cursor))
    partes.push(
      <button
        key={acorde.indice}
        type="button"
        className={`acorde-na-cifra ${selecionado === acorde.indice ? 'selecionado' : ''}`}
        onClick={() => aoSelecionar(acorde.indice)}
        aria-label={`Acorde ${acorde.cifra}. Toque para mover.`}
      >
        {acorde.cifra}
      </button>,
    )
    cursor = acorde.coluna + acorde.cifra.length
  }
  return <div className="linha-acordes">{partes}</div>
}

/** Cola a letra, e o app monta a cifra (letra com os acordes em cima), no tom escolhido. */
export default function CifraComLetra({
  notas,
  trechos,
  tom,
}: {
  notas: NotaCantada[]
  trechos: TrechoComAcorde[]
  tom: string
}) {
  const [letra, setLetra] = useState(letraSalva)
  const [ajustes, setAjustes] = useState<{ chave: string; valores: Record<number, number> }>({ chave: '', valores: {} })
  const [selecionado, setSelecionado] = useState<number | null>(null)
  const [copiado, setCopiado] = useState(false)

  // Se os acordes mudarem (outro tom, andamento, troca), os ajustes à mão deixam de valer.
  const chaveDosAcordes = trechos.map((t) => `${t.cifra}@${t.inicio.toFixed(2)}`).join('|')
  const valores = useMemo(
    () => (ajustes.chave === chaveDosAcordes ? ajustes.valores : {}),
    [ajustes, chaveDosAcordes],
  )

  const cifra = useMemo(() => montarCifra(letra, notas, trechos, tom, valores), [letra, notas, trechos, tom, valores])

  function mudarLetra(texto: string) {
    setLetra(texto)
    setSelecionado(null)
    try {
      localStorage.setItem(CHAVE_DA_LETRA, texto)
    } catch {
      // sem armazenamento: a letra vale só até fechar a página
    }
  }

  function mover(passo: number) {
    if (selecionado === null) return
    setAjustes({ chave: chaveDosAcordes, valores: { ...valores, [selecionado]: (valores[selecionado] ?? 0) + passo } })
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(cifra.texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      window.prompt('Copie a cifra:', cifra.texto)
    }
  }

  const acordeSelecionado = cifra.linhas.flatMap((l) => l.acordes).find((a) => a.indice === selecionado)

  return (
    <div className="cifra-com-letra">
      <h3 className="subtitulo-secao">Cifra com a letra</h3>
      <label className="rotulo-letra" htmlFor="letra">
        Cole ou digite a letra do que você cantou. Cada linha da letra vira uma linha da cifra.
      </label>
      <textarea
        id="letra"
        className="caixa-letra"
        rows={5}
        value={letra}
        onChange={(e) => mudarLetra(e.target.value)}
        placeholder={'Cole a letra aqui…'}
        spellCheck={false}
      />

      {cifra.totalDeSilabas > 0 && (
        <>
          <div className="cifra" aria-label="Cifra">
            <p className="tom-da-cifra">
              Tom: <strong>{cifra.tom}</strong>
            </p>
            {cifra.linhas.map((linha, i) => (
              <div key={i} className="linha-cifra">
                <LinhaDeAcordes
                  linha={linha}
                  selecionado={selecionado}
                  aoSelecionar={(indice) => setSelecionado(indice === selecionado ? null : indice)}
                />
                <div className="linha-letra">{linha.letra || ' '}</div>
              </div>
            ))}
          </div>

          {acordeSelecionado ? (
            <div className="mover-acorde">
              <button type="button" className="botao-redondo" aria-label="Mover para a sílaba anterior" onClick={() => mover(-1)}>
                ◀
              </button>
              <span>
                Mover <strong>{acordeSelecionado.cifra}</strong> de sílaba
              </span>
              <button type="button" className="botao-redondo" aria-label="Mover para a próxima sílaba" onClick={() => mover(1)}>
                ▶
              </button>
            </div>
          ) : (
            <p className="explicacao pequena">
              O app encaixa uma sílaba em cada nota cantada. Se um acorde ficou na sílaba errada, toque nele e mova.
              {notas.length > 0 && cifra.totalDeSilabas !== notas.length
                ? ` (A letra tem ${cifra.totalDeSilabas} sílabas e o app ouviu ${notas.length} notas: confira o encaixe.)`
                : ''}
            </p>
          )}

          <button type="button" className="botao-secundario largura-total" onClick={copiar}>
            {copiado ? '✅ Cifra copiada' : '📋 Copiar cifra'}
          </button>
        </>
      )}
    </div>
  )
}
