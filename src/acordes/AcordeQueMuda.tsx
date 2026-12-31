import { useState } from 'react'
import { paraExibir } from '../teoria/campoHarmonico'
import { motorDeSom, type Instrumento } from '../som/motorDeSom'
import { useInstrumento } from '../som/useEstadoDoSom'
import { alturasDoDesenho, desenhoEmTexto, desenhosDoAcorde, MAXIMO_DE_POSICOES, type Desenho } from './desenhos'
import DiagramaDeAcorde from './DiagramaDeAcorde'

/** Todas as posições do acorde: a padrão primeiro, depois as outras pelo braço. */
function posicoesDoAcorde(notas: string[], instrumento: Instrumento, padrao: Desenho | null, essenciais?: string[]) {
  const outras = desenhosDoAcorde(notas, instrumento, essenciais, MAXIMO_DE_POSICOES)
  if (!padrao) return outras
  const chave = (d: Desenho) => d.casas.join(',')
  return [padrao, ...outras.filter((d) => chave(d) !== chave(padrao))]
}

/**
 * Cartão de acorde que troca de posição a cada toque: o primeiro toque toca a
 * posição padrão; cada toque seguinte mostra e toca o mesmo acorde em outro
 * lugar do braço, até voltar à padrão.
 */
export default function AcordeQueMuda({
  cifra,
  subtitulo,
  notas,
  padrao,
  essenciais,
}: {
  cifra: string
  subtitulo?: string
  notas: string[]
  /** A posição que aparece primeiro (ex.: a da tabela de sequência). Sem ela, a mais fácil. */
  padrao?: Desenho | null
  essenciais?: string[]
}) {
  const instrumento = useInstrumento()
  const posicoes = posicoesDoAcorde(notas, instrumento, padrao ?? null, essenciais)
  const [indice, setIndice] = useState(0)
  const [jaTocou, setJaTocou] = useState(false)
  const atual = posicoes[Math.min(indice, posicoes.length - 1)]

  async function tocar() {
    if (posicoes.length === 0) return
    // 1º toque: toca a posição que está na tela. Depois: passa para a próxima e toca.
    const proximo = jaTocou ? (indice + 1) % posicoes.length : indice
    setIndice(proximo)
    setJaTocou(true)
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    motorDeSom.tocarAlturas(alturasDoDesenho(posicoes[proximo], instrumento))
  }

  return (
    <button
      type="button"
      className="acorde-do-trecho acorde-que-muda"
      onClick={tocar}
      aria-label={`${cifra}, posição ${Math.min(indice, posicoes.length - 1) + 1} de ${posicoes.length}. Toque para ouvir e ver outra posição.`}
    >
      <span className="cifra-grande">{paraExibir(cifra)}</span>
      {subtitulo && <span className="grau-pequeno">{subtitulo}</span>}
      {atual && <DiagramaDeAcorde desenho={atual} cifra={cifra} />}
      {atual && <span className="desenho-texto">{desenhoEmTexto(atual)}</span>}
      {posicoes.length > 1 && (
        <span className={`contador-de-posicoes ${indice > 0 ? 'fora-do-padrao' : ''}`}>
          {indice === 0 ? 'padrão' : 'posição'} {Math.min(indice, posicoes.length - 1) + 1}/{posicoes.length}
        </span>
      )}
    </button>
  )
}
