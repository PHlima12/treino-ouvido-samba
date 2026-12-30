import { useMemo, useState, type ReactNode } from 'react'
import type { NotaCantada } from '../canto/notasDoCanto'
import { montarCifra, type LinhaDaCifra, type TrechoComAcorde } from './cifra'
import type { AjustesDaCifra } from '../musicas/musicas'
import { escreverLetra } from '../letra/letraAutomatica'
import BotaoComConfirmacao from '../comum/BotaoComConfirmacao'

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
  letra,
  aoMudarLetra,
  ajustes,
  aoMudarAjustes,
  gravacao,
}: {
  notas: NotaCantada[]
  trechos: TrechoComAcorde[]
  tom: string
  letra: string
  aoMudarLetra: (letra: string) => void
  ajustes: AjustesDaCifra
  aoMudarAjustes: (ajustes: AjustesDaCifra) => void
  /** Gravação da voz, para o app tentar escrever a letra sozinho. */
  gravacao: Blob | null
}) {
  const [automatica, setAutomatica] = useState<
    { tipo: 'parado' } | { tipo: 'baixando'; progresso: number } | { tipo: 'escrevendo' } | { tipo: 'erro'; mensagem: string }
  >({ tipo: 'parado' })

  async function escreverParaMim() {
    if (!gravacao) return
    setAutomatica({ tipo: 'baixando', progresso: 0 })
    try {
      const texto = await escreverLetra(gravacao, (s) => setAutomatica(s))
      if (texto.trim()) aoMudarLetra(texto)
      setAutomatica(
        texto.trim()
          ? { tipo: 'parado' }
          : { tipo: 'erro', mensagem: 'Não consegui entender a letra. Tente gravar mais perto do celular.' },
      )
    } catch (e) {
      setAutomatica({
        tipo: 'erro',
        mensagem: navigator.onLine
          ? `Não foi possível escrever a letra (${e instanceof Error ? e.message : 'erro'}).`
          : 'Na primeira vez é preciso internet para baixar o reconhecedor de voz.',
      })
    }
  }

  const [selecionado, setSelecionado] = useState<number | null>(null)
  const [copiado, setCopiado] = useState(false)
  const [falhaAoCopiar, setFalhaAoCopiar] = useState(false)

  // Se os acordes mudarem (outro tom, andamento, troca), os ajustes à mão deixam de valer.
  const chaveDosAcordes = trechos.map((t) => `${t.cifra}@${t.inicio.toFixed(2)}`).join('|')
  const valores = useMemo(
    () => (ajustes.chave === chaveDosAcordes ? ajustes.valores : {}),
    [ajustes, chaveDosAcordes],
  )

  const cifra = useMemo(() => montarCifra(letra, notas, trechos, tom, valores), [letra, notas, trechos, tom, valores])

  function mudarLetra(texto: string) {
    aoMudarLetra(texto)
    setSelecionado(null)
  }

  function mover(passo: number) {
    if (selecionado === null) return
    aoMudarAjustes({ chave: chaveDosAcordes, valores: { ...valores, [selecionado]: (valores[selecionado] ?? 0) + passo } })
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(cifra.texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      setCopiado(false)
      setFalhaAoCopiar(true)
    }
  }

  const acordeSelecionado = cifra.linhas.flatMap((l) => l.acordes).find((a) => a.indice === selecionado)

  return (
    <div className="cifra-com-letra">
      <h3 className="subtitulo-secao">Cifra com a letra</h3>
      <label className="rotulo-letra" htmlFor="letra">
        Cole ou digite a letra do que você cantou. Cada linha da letra vira uma linha da cifra.
      </label>
      {gravacao && (
        <div className="letra-automatica">
          <BotaoComConfirmacao
            className="botao-secundario largura-total"
            precisaConfirmar={letra.trim().length > 0}
            confirmar="Toque de novo para trocar a letra da caixa"
            aoConfirmar={escreverParaMim}
            disabled={automatica.tipo === 'baixando' || automatica.tipo === 'escrevendo'}
          >
            {automatica.tipo === 'baixando'
              ? `Baixando o reconhecedor de voz… ${Math.round(automatica.progresso * 100)}%`
              : automatica.tipo === 'escrevendo'
                ? 'Escrevendo a letra… (pode levar um minuto)'
                : '✨ Escrever a letra para mim (rascunho)'}
          </BotaoComConfirmacao>
          <p className="explicacao pequena">
            O app tenta reconhecer a letra cantada, aqui no celular. Na primeira vez baixa o reconhecedor (uns 80 MB,
            melhor no Wi-Fi). Canto confunde o reconhecedor: confira e corrija a letra.
          </p>
          {automatica.tipo === 'erro' && (
            <p className="erro" role="alert">
              {automatica.mensagem}
            </p>
          )}
        </div>
      )}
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
          {falhaAoCopiar && (
            <>
              <p className="explicacao pequena">Não deu para copiar sozinho. Selecione o texto abaixo e copie:</p>
              <textarea className="caixa-letra" readOnly rows={6} value={cifra.texto} onFocus={(e) => e.target.select()} />
            </>
          )}
        </>
      )}
    </div>
  )
}
