import { useState } from 'react'
import { nomeEmPortugues, paraExibir } from './teoria/campoHarmonico'
import { cadencia } from './teoria/cadencia'
import { motorDeSom } from './som/motorDeSom'
import { useEstadoDoSom } from './som/useEstadoDoSom'
import {
  DESCRICAO_DO_NIVEL,
  novaRodada,
  registrarResposta,
  tonicasDa,
  type Configuracao,
  type EscalaDoTreino,
  type Nivel,
  type OpcaoDeResposta,
  type Placar,
  type Rodada,
} from './treino/treino'

const PAUSA_ENTRE_CADENCIA_E_ACORDE_S = 0.6

function nomeDoTomPorExtenso(tonica: string, escala: EscalaDoTreino) {
  return `${nomeEmPortugues(tonica)} ${escala}`
}

export default function TreinoView() {
  const estadoDoSom = useEstadoDoSom()
  const [config, setConfig] = useState<Configuracao>({
    escala: 'maior',
    nivel: 1,
    tomAleatorio: true,
    tonicaFixa: 'C',
  })
  const [rodada, setRodada] = useState<Rodada | null>(null)
  const [resposta, setResposta] = useState<OpcaoDeResposta | null>(null)
  const [placar, setPlacar] = useState<Placar>({ acertos: 0, total: 0 })

  function mudarConfig(mudanca: Partial<Configuracao>) {
    setConfig((atual) => ({ ...atual, ...mudanca }))
    // Configuração nova: recomeça do zero, com a cadência do tom.
    motorDeSom.pararTudo()
    setRodada(null)
    setResposta(null)
    setPlacar({ acertos: 0, total: 0 })
  }

  async function tocar(r: Rodada, comCadencia: boolean) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    if (comCadencia) {
      const acordes = cadencia(r.tonica, r.escala === 'maior' ? 'maior' : 'menor-natural')
      const fim = motorDeSom.tocarSequencia(acordes.map((a) => a.notas))
      motorDeSom.tocarAcorde(r.alvo.notas, fim + PAUSA_ENTRE_CADENCIA_E_ACORDE_S)
    } else {
      motorDeSom.tocarAcorde(r.alvo.notas)
    }
  }

  async function proxima() {
    const r = novaRodada(config, rodada)
    setRodada(r)
    setResposta(null)
    await tocar(r, r.tomNovo)
  }

  function responder(opcao: OpcaoDeResposta) {
    if (!rodada || resposta) return
    setResposta(opcao)
    setPlacar((p) => registrarResposta(p, opcao.posicao === rodada.alvo.posicao))
  }

  async function ouvir(notas: string[]) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    motorDeSom.tocarAcorde(notas)
  }

  const acertou = rodada && resposta ? resposta.posicao === rodada.alvo.posicao : null

  return (
    <>
      <section className="cartao">
        <h2>Treino de ouvido</h2>

        {!rodada ? (
          <>
            <p className="explicacao">
              O app toca a cadência do tom (I – IV – V7 – I) para o seu ouvido achar a casa, e depois um acorde.
              Você responde qual grau ele é.
            </p>
            <p className="explicacao">
              <strong>Nível {config.nivel}:</strong> {DESCRICAO_DO_NIVEL[config.escala][config.nivel]}, em tom{' '}
              {config.escala}{config.tomAleatorio ? ', sorteando o tom a cada rodada' : ''}.
            </p>
            <button type="button" className="botao-principal" onClick={proxima}>
              ▶ Começar
            </button>
          </>
        ) : (
          <>
            <div className="topo-rodada">
              <span className="tom-atual">
                Tom: <strong>{nomeDoTomPorExtenso(rodada.tonica, rodada.escala)}</strong> ({paraExibir(rodada.nomeDoTom)})
              </span>
              <span className="placar" aria-label={`${placar.acertos} acertos de ${placar.total}`}>
                ✅ {placar.acertos}/{placar.total}
              </span>
            </div>

            <div className="repetir">
              <button type="button" className="botao-secundario" onClick={() => tocar(rodada, false)}>
                🔁 Acorde
              </button>
              <button type="button" className="botao-secundario" onClick={() => tocar(rodada, true)}>
                🎵 Tom + acorde
              </button>
            </div>

            <p className="pergunta">Que grau é esse?</p>
            <div className="respostas">
              {rodada.opcoes.map((opcao) => {
                const ehAlvo = opcao.posicao === rodada.alvo.posicao
                const ehEscolhida = resposta?.posicao === opcao.posicao
                const classe = resposta ? (ehAlvo ? 'certa' : ehEscolhida ? 'errada' : 'apagada') : ''
                return (
                  <button
                    key={opcao.posicao}
                    type="button"
                    className={`botao-grau ${classe}`}
                    onClick={() => responder(opcao)}
                    disabled={resposta !== null}
                  >
                    {paraExibir(opcao.grau)}
                  </button>
                )
              })}
            </div>

            {resposta && (
              <div className={`resultado ${acertou ? 'acerto' : 'erro'}`} aria-live="polite">
                <p className="resultado-titulo">{acertou ? '✅ Acertou!' : '❌ Quase!'}</p>
                <p>
                  Era o <strong>{paraExibir(rodada.alvo.grau)}</strong> — {paraExibir(rodada.alvo.cifra)} em{' '}
                  {nomeDoTomPorExtenso(rodada.tonica, rodada.escala)}.
                </p>
                {!acertou && (
                  <div className="comparar">
                    <button type="button" className="botao-secundario" onClick={() => ouvir(resposta.notas)}>
                      ▶ Sua resposta: {paraExibir(resposta.grau)} ({paraExibir(resposta.cifra)})
                    </button>
                    <button type="button" className="botao-secundario" onClick={() => ouvir(rodada.alvo.notas)}>
                      ▶ Certo: {paraExibir(rodada.alvo.grau)} ({paraExibir(rodada.alvo.cifra)})
                    </button>
                  </div>
                )}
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
            <select value={config.nivel} onChange={(e) => mudarConfig({ nivel: Number(e.target.value) as Nivel })}>
              {([1, 2, 3] as const).map((n) => (
                <option key={n} value={n}>
                  {n} — {DESCRICAO_DO_NIVEL[config.escala][n]}
                </option>
              ))}
            </select>
          </label>

          <label>
            Escala
            <select
              value={config.escala}
              onChange={(e) => mudarConfig({ escala: e.target.value as EscalaDoTreino })}
            >
              <option value="maior">Tom maior</option>
              <option value="menor">Tom menor</option>
            </select>
          </label>
        </div>

        <label className="alternar">
          <input
            type="checkbox"
            checked={config.tomAleatorio}
            onChange={(e) => mudarConfig({ tomAleatorio: e.target.checked })}
          />
          Sortear o tom a cada rodada
        </label>

        {!config.tomAleatorio && (
          <div className="controles">
            <label>
              Tom fixo
              <select value={config.tonicaFixa} onChange={(e) => mudarConfig({ tonicaFixa: e.target.value })}>
                {tonicasDa(config.escala).map((t) => (
                  <option key={t} value={t}>
                    {paraExibir(config.escala === 'maior' ? t : `${t}m`)} — {nomeEmPortugues(t)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </details>
    </>
  )
}
