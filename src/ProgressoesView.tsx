import { useState } from 'react'
import { nomeEmPortugues, paraExibir, TONICAS_MAIORES } from './teoria/campoHarmonico'
import { cadencia } from './teoria/cadencia'
import { acordesDaProgressao, PROGRESSOES_POR_NIVEL, type NivelDeProgressao, type Progressao } from './teoria/progressoes'
import { motorDeSom } from './som/motorDeSom'
import { useEstadoDoSom } from './som/useEstadoDoSom'
import { novaRodadaDeProgressao, type ConfiguracaoDeProgressao, type RodadaDeProgressao } from './treino/rodadaDeProgressao'
import { registrarResposta, type Placar } from './treino/treino'

const PAUSA_ENTRE_CADENCIA_E_PROGRESSAO_S = 0.8

const DESCRICAO_DO_NIVEL: Record<NivelDeProgressao, string> = {
  1: `${PROGRESSOES_POR_NIVEL[1].length} progressões bem diferentes`,
  2: `${PROGRESSOES_POR_NIVEL[2].length} progressões`,
  3: `todas as ${PROGRESSOES_POR_NIVEL[3].length} progressões`,
}

const graus = (p: Progressao) => p.passos.map((passo) => passo.grau).join(' – ')

export default function ProgressoesView() {
  const estadoDoSom = useEstadoDoSom()
  const [config, setConfig] = useState<ConfiguracaoDeProgressao>({ nivel: 1, tomAleatorio: true, tonicaFixa: 'C' })
  const [rodada, setRodada] = useState<RodadaDeProgressao | null>(null)
  const [resposta, setResposta] = useState<Progressao | null>(null)
  const [placar, setPlacar] = useState<Placar>({ acertos: 0, total: 0 })

  function mudarConfig(mudanca: Partial<ConfiguracaoDeProgressao>) {
    setConfig((atual) => ({ ...atual, ...mudanca }))
    motorDeSom.pararTudo()
    setRodada(null)
    setResposta(null)
    setPlacar({ acertos: 0, total: 0 })
  }

  async function tocarAcordes(notas: string[][], comCadenciaDe: string | null) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    if (comCadenciaDe) {
      // A progressão começa depois que a cadência termina, com uma pausa.
      const fim = motorDeSom.tocarSequencia(cadencia(comCadenciaDe, 'maior').map((a) => a.notas))
      motorDeSom.tocarSequencia(notas, 1.1, fim + PAUSA_ENTRE_CADENCIA_E_PROGRESSAO_S)
    } else {
      motorDeSom.tocarSequencia(notas)
    }
  }

  async function proxima() {
    const r = novaRodadaDeProgressao(config, rodada)
    setRodada(r)
    setResposta(null)
    await tocarAcordes(r.acordes.map((a) => a.notas), r.tomNovo ? r.tonica : null)
  }

  function responder(opcao: Progressao) {
    if (!rodada || resposta) return
    setResposta(opcao)
    setPlacar((p) => registrarResposta(p, opcao.id === rodada.alvo.id))
  }

  const acertou = rodada && resposta ? resposta.id === rodada.alvo.id : null
  const acordesDaResposta = rodada && resposta ? acordesDaProgressao(resposta, rodada.tonica) : []

  return (
    <>
      <section className="cartao">
        <h2>Progressões do samba</h2>

        {!rodada ? (
          <>
            <p className="explicacao">
              O app toca a cadência do tom e depois uma progressão de 3 ou 4 acordes. Você escolhe qual progressão
              ouviu — os caminhos que mais aparecem numa roda.
            </p>
            <p className="explicacao">
              <strong>Nível {config.nivel}:</strong> {DESCRICAO_DO_NIVEL[config.nivel]}, em tom maior
              {config.tomAleatorio ? ', sorteando o tom a cada rodada' : ''}.
            </p>
            <button type="button" className="botao-principal" onClick={proxima}>
              ▶ Começar
            </button>
          </>
        ) : (
          <>
            <div className="topo-rodada">
              <span className="tom-atual">
                Tom: <strong>{nomeEmPortugues(rodada.tonica)} maior</strong> ({paraExibir(rodada.tonica)})
              </span>
              <span className="placar" aria-label={`${placar.acertos} acertos de ${placar.total}`}>
                ✅ {placar.acertos}/{placar.total}
              </span>
            </div>

            <div className="repetir">
              <button
                type="button"
                className="botao-secundario"
                onClick={() => tocarAcordes(rodada.acordes.map((a) => a.notas), null)}
              >
                🔁 Progressão
              </button>
              <button
                type="button"
                className="botao-secundario"
                onClick={() => tocarAcordes(rodada.acordes.map((a) => a.notas), rodada.tonica)}
              >
                🎵 Tom + progressão
              </button>
            </div>

            <p className="pergunta">Qual progressão é essa?</p>
            <div className="respostas-progressao">
              {rodada.opcoes.map((opcao) => {
                const ehAlvo = opcao.id === rodada.alvo.id
                const ehEscolhida = resposta?.id === opcao.id
                const classe = resposta ? (ehAlvo ? 'certa' : ehEscolhida ? 'errada' : 'apagada') : ''
                return (
                  <button
                    key={opcao.id}
                    type="button"
                    className={`botao-progressao ${classe}`}
                    onClick={() => responder(opcao)}
                    disabled={resposta !== null}
                  >
                    <span className="nome-progressao">{opcao.nome}</span>
                    <span className="graus-progressao">{graus(opcao)}</span>
                  </button>
                )
              })}
            </div>

            {resposta && (
              <div className={`resultado ${acertou ? 'acerto' : 'erro'}`} aria-live="polite">
                <p className="resultado-titulo">{acertou ? '✅ Acertou!' : '❌ Quase!'}</p>
                <p>
                  Era <strong>{rodada.alvo.nome}</strong>: {rodada.acordes.map((a) => paraExibir(a.cifra)).join(' – ')}.
                </p>
                <p className="dica">💡 {rodada.alvo.dica}</p>
                <div className="comparar">
                  {!acertou && (
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={() => tocarAcordes(acordesDaResposta.map((a) => a.notas), null)}
                    >
                      ▶ Sua resposta: {acordesDaResposta.map((a) => paraExibir(a.cifra)).join(' – ')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="botao-secundario"
                    onClick={() => tocarAcordes(rodada.acordes.map((a) => a.notas), null)}
                  >
                    ▶ Certo: {rodada.acordes.map((a) => paraExibir(a.cifra)).join(' – ')}
                  </button>
                </div>
                <button type="button" className="botao-principal" onClick={proxima}>
                  Próximo ▶
                </button>
              </div>
            )}
          </>
        )}

        {estadoDoSom === 'carregando' && <p className="aviso-som">Carregando o som de violão…</p>}
        {estadoDoSom === 'sintetizado' && (
          <p className="aviso-som">Som sintetizado (o som de violão não carregou — confira a internet).</p>
        )}
      </section>

      <details className="cartao ajustes">
        <summary>Ajustes do treino</summary>
        <div className="controles">
          <label>
            Nível
            <select
              value={config.nivel}
              onChange={(e) => mudarConfig({ nivel: Number(e.target.value) as NivelDeProgressao })}
            >
              {([1, 2, 3] as const).map((n) => (
                <option key={n} value={n}>
                  {n} — {DESCRICAO_DO_NIVEL[n]}
                </option>
              ))}
            </select>
          </label>
          {!config.tomAleatorio && (
            <label>
              Tom fixo
              <select value={config.tonicaFixa} onChange={(e) => mudarConfig({ tonicaFixa: e.target.value })}>
                {TONICAS_MAIORES.map((t) => (
                  <option key={t} value={t}>
                    {paraExibir(t)} — {nomeEmPortugues(t)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <label className="alternar">
          <input
            type="checkbox"
            checked={config.tomAleatorio}
            onChange={(e) => mudarConfig({ tomAleatorio: e.target.checked })}
          />
          Sortear o tom a cada rodada
        </label>
      </details>
    </>
  )
}

