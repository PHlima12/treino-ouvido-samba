import { useMemo, useRef, useState } from 'react'
import { Interval, Note } from 'tonal'
import { nomeEmPortugues, paraExibir } from './teoria/campoHarmonico'
import { FUNCAO_DO_INTERVALO, FUNDAMENTAIS, montarAcorde, TIPOS_DE_ACORDE, type AcordeDoDicionario, type Nivel } from './acordes/tipos'
import { AFINACOES, alturasDoDesenho, desenhoEmTexto, desenhosDoAcorde } from './acordes/desenhos'
import DiagramaDeAcorde from './acordes/DiagramaDeAcorde'
import Braco, { type MarcaNoBraco } from './acordes/Braco'
import { motorDeSom, type Instrumento } from './som/motorDeSom'
import { useInstrumento } from './som/useEstadoDoSom'
import AvisoDeSom from './som/AvisoDeSom'
import SequenciaDoTom from './acordes/SequenciaDoTom'

const NIVEIS: { nivel: Nivel; titulo: string }[] = [
  { nivel: 'fácil', titulo: 'Fáceis' },
  { nivel: 'médio', titulo: 'Médios' },
  { nivel: 'difícil', titulo: 'Difíceis' },
]

const CASAS_NO_BRACO = 12

/**
 * Em tom maior, alguns tons se escrevem com bemol (Ré♭ em vez de Dó♯, Lá♭ em vez de
 * Sol♯): são os mesmos sons, mas com sustenido o campo teria notas como Mi♯ e Fá𝄪.
 */
function tonicaDaSequencia(fundamental: string, modo: 'maior' | 'menor-natural') {
  if (modo === 'maior') return ({ 'C#': 'Db', 'G#': 'Ab' } as Record<string, string>)[fundamental] ?? fundamental
  return fundamental
}

const nomeCompleto = (a: AcordeDoDicionario) => `${nomeEmPortugues(a.fundamental)} ${a.tipo.nome}`

/** Todas as posições das notas do acorde no braço, marcadas pela função (1, 3, 5, 7...). */
function notasDoAcordeNoBraco(acorde: AcordeDoDicionario, instrumento: Instrumento, posicao: (number | null)[]): MarcaNoBraco[] {
  const cordas = AFINACOES[instrumento].cordas
  const funcaoPorChroma = new Map<number, string>()
  acorde.tipo.intervalos.forEach((intervalo, i) => {
    const chroma = Note.chroma(acorde.notas[i])!
    const simples = Interval.get(intervalo).name
    funcaoPorChroma.set(chroma, FUNCAO_DO_INTERVALO[simples] ?? simples)
  })
  const marcas: MarcaNoBraco[] = []
  cordas.forEach((solta, corda) => {
    for (let casa = 0; casa <= CASAS_NO_BRACO; casa++) {
      const funcao = funcaoPorChroma.get((solta + casa) % 12)
      if (!funcao) continue
      marcas.push({ corda, casa, rotulo: funcao, estilo: posicao[corda] === casa ? 'forte' : 'normal' })
    }
  })
  return marcas
}

export default function DicionarioView() {
  const instrumento = useInstrumento()
  const [fundamental, setFundamental] = useState('C')
  const [tipoId, setTipoId] = useState('maior')
  const [posicao, setPosicao] = useState(0)
  const [modoDaSequencia, setModoDaSequencia] = useState<'maior' | 'menor-natural'>('maior')
  const [sequenciaComSetima, setSequenciaComSetima] = useState(false)
  const topo = useRef<HTMLDivElement>(null)

  const acordes = useMemo(() => TIPOS_DE_ACORDE.map((tipo) => montarAcorde(fundamental, tipo)), [fundamental])
  const escolhido = acordes.find((a) => a.tipo.id === tipoId) ?? acordes[0]
  const desenhos = desenhosDoAcorde(escolhido.notas, instrumento, escolhido.essenciais)
  const indice = Math.min(posicao, Math.max(0, desenhos.length - 1))
  const desenho = desenhos[indice]

  function escolher(tipo: string) {
    setTipoId(tipo)
    setPosicao(0)
    topo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function ouvir(acorde: AcordeDoDicionario, qualPosicao = 0) {
    const d = desenhosDoAcorde(acorde.notas, instrumento, acorde.essenciais)[qualPosicao]
    if (!d) return
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    motorDeSom.tocarAlturas(alturasDoDesenho(d, instrumento))
  }

  return (
    <>
      <section className="cartao">
        <h2>Dicionário de acordes</h2>
        <p className="explicacao pequena">
          Escolha a nota. Os acordes vêm do mais fácil ao mais difícil, no{' '}
          {instrumento === 'violao' ? 'violão' : 'cavaquinho'} (troque no botão acima).
        </p>
        <div className="fundamentais" role="group" aria-label="Nota do acorde">
          {FUNDAMENTAIS.map((f) => (
            <button
              key={f}
              type="button"
              className={f === fundamental ? 'ativo' : ''}
              aria-pressed={f === fundamental}
              onClick={() => {
                setFundamental(f)
                setPosicao(0)
              }}
            >
              <span className="cifra-fundamental">{paraExibir(f)}</span>
              <span className="nome-fundamental">{nomeEmPortugues(f)}</span>
            </button>
          ))}
        </div>

      </section>

      <section className="cartao">
        <h2>
          Sequência do tom de {nomeEmPortugues(tonicaDaSequencia(fundamental, modoDaSequencia))}{' '}
          {modoDaSequencia === 'maior' ? 'maior' : 'menor'}
        </h2>
        <p className="explicacao pequena">
          Os acordes do campo harmônico, na ordem. Toque num desenho para ouvir.
          {tonicaDaSequencia(fundamental, modoDaSequencia) !== fundamental &&
            ` (Em tom maior, ${paraExibir(fundamental)} se escreve ${paraExibir(tonicaDaSequencia(fundamental, modoDaSequencia))}: é o mesmo som, com a grafia mais usada.)`}
        </p>
        <div className="controles">
          <label>
            Tom
            <select
              value={modoDaSequencia}
              onChange={(e) => setModoDaSequencia(e.target.value as 'maior' | 'menor-natural')}
            >
              <option value="maior">Maior</option>
              <option value="menor-natural">Menor</option>
            </select>
          </label>
          <label className="alternar alternar-em-grade">
            <input type="checkbox" checked={sequenciaComSetima} onChange={(e) => setSequenciaComSetima(e.target.checked)} />
            Com sétima
          </label>
        </div>
        <SequenciaDoTom
          tonica={tonicaDaSequencia(fundamental, modoDaSequencia)}
          modo={modoDaSequencia}
          tetrade={sequenciaComSetima}
        />
      </section>

      <section className="cartao">
        <h2>Acordes de {nomeEmPortugues(fundamental)}</h2>
        <div className="acorde-escolhido" ref={topo}>
          <div className="acorde-escolhido-topo">
            <div>
              <p className="cifra-escolhida">{paraExibir(escolhido.cifra)}</p>
              <p className="nome-escolhido">{nomeCompleto(escolhido)}</p>
              <p className="notas-escolhido">{escolhido.notas.map(nomeEmPortugues).join(' · ')}</p>
            </div>
            {desenho && <DiagramaDeAcorde desenho={desenho} cifra={escolhido.cifra} />}
          </div>

          {desenho ? (
            <>
              <div className="posicoes">
                <button
                  type="button"
                  className="botao-redondo"
                  aria-label="Posição anterior"
                  disabled={indice === 0}
                  onClick={() => setPosicao(indice - 1)}
                >
                  ◀
                </button>
                <span>
                  Posição {indice + 1} de {desenhos.length} · <code>{desenhoEmTexto(desenho)}</code>
                </span>
                <button
                  type="button"
                  className="botao-redondo"
                  aria-label="Próxima posição"
                  disabled={indice >= desenhos.length - 1}
                  onClick={() => setPosicao(indice + 1)}
                >
                  ▶
                </button>
              </div>
              <button type="button" className="botao-principal" onClick={() => ouvir(escolhido, indice)}>
                ▶ Ouvir {paraExibir(escolhido.cifra)}
              </button>
              <AvisoDeSom />
              <p className="explicacao pequena titulo-braco">
                Todas as notas de {paraExibir(escolhido.cifra)} no braço (1 = fundamental, 3 = terça, 5 = quinta, 7 =
                sétima…). Em verde, a posição escolhida.
              </p>
              <Braco
                instrumento={instrumento}
                casas={CASAS_NO_BRACO}
                foco={desenho.casaInicial}
                descricao={`Notas de ${escolhido.cifra} no braço`}
                marcas={notasDoAcordeNoBraco(escolhido, instrumento, desenho.casas)}
              />
            </>
          ) : (
            <p className="explicacao">Não achei uma posição confortável para este acorde neste instrumento.</p>
          )}
        </div>
      </section>

      {NIVEIS.map(({ nivel, titulo }) => (
        <section key={nivel} className="cartao">
          <h2>{titulo}</h2>
          <ol className="trechos">
            {acordes
              .filter((a) => a.tipo.nivel === nivel)
              .map((acorde) => {
                const d = desenhosDoAcorde(acorde.notas, instrumento, acorde.essenciais)[0]
                return (
                  <li key={acorde.tipo.id} className={`trecho ${acorde.tipo.id === escolhido.tipo.id ? 'escolhido' : ''}`}>
                    <button type="button" className="acorde-do-trecho" onClick={() => escolher(acorde.tipo.id)}>
                      <span className="cifra-grande">{paraExibir(acorde.cifra)}</span>
                      <span className="grau-pequeno">{acorde.tipo.nome}</span>
                      {d && <DiagramaDeAcorde desenho={d} cifra={acorde.cifra} />}
                      {d && <span className="desenho-texto">{desenhoEmTexto(d)}</span>}
                    </button>
                    <button type="button" className="botao-troca" onClick={() => ouvir(acorde)} aria-label={`Ouvir ${acorde.cifra}`}>
                      ▶ ouvir
                    </button>
                  </li>
                )
              })}
          </ol>
        </section>
      ))}
    </>
  )
}
