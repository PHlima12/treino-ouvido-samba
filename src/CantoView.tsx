import { useEffect, useMemo, useRef, useState } from 'react'
import { Note } from 'tonal'
import { nomeEmPortugues, paraExibir, TONICAS_MAIORES, TONICAS_MENORES } from './teoria/campoHarmonico'
import { motorDeSom } from './som/motorDeSom'
import AvisoDeSom from './som/AvisoDeSom'
import { ErroDeMicrofone, Gravador } from './canto/gravador'
import { segmentarNotas, type NotaCantada } from './canto/notasDoCanto'
import { estimarTons, type TomProvavel } from './canto/tom'
import { notaNoTom } from './canto/transpor'
import { estimarAndamento, ANDAMENTO_MAXIMO, ANDAMENTO_MINIMO } from './canto/andamento'
import { harmonizar, type AcordeSugerido } from './canto/harmonizar'
import { desenharAcorde, desenhoEmTexto } from './acordes/desenhos'
import DiagramaDeAcorde from './acordes/DiagramaDeAcorde'
import { useInstrumento } from './som/useEstadoDoSom'

type Fase = 'inicio' | 'gravando' | 'resultado'

const COMPASSOS = [
  { tempos: 2, rotulo: '2/4 (samba)' },
  { tempos: 3, rotulo: '3/4 (valsa)' },
  { tempos: 4, rotulo: '4/4' },
]

const FREQUENCIA_DOS_ACORDES = [
  { valor: 0.5, rotulo: 'meio compasso' },
  { valor: 1, rotulo: '1 compasso' },
  { valor: 2, rotulo: '2 compassos' },
]

function nomeDoTom(tonica: string, modo: 'maior' | 'menor') {
  return `${nomeEmPortugues(tonica)} ${modo}`
}

/** Nome da nota mais próxima de uma altura MIDI, para mostrar ao vivo: "Sol". */
function notaAoVivo(midi: number) {
  return nomeEmPortugues(Note.pitchClass(Note.fromMidi(Math.round(midi))))
}

export default function CantoView() {
  const gravador = useRef<Gravador | null>(null)
  const [fase, setFase] = useState<Fase>('inicio')
  const [erro, setErro] = useState<string | null>(null)
  const [aoVivo, setAoVivo] = useState<string | null>(null)
  const [segundos, setSegundos] = useState(0)
  const [notas, setNotas] = useState<NotaCantada[]>([])
  const [tons, setTons] = useState<TomProvavel[]>([])
  const [tomCantado, setTomCantado] = useState<TomProvavel | null>(null)
  const [tonicaDestino, setTonicaDestino] = useState<string>('C')
  const [bpm, setBpm] = useState(90)
  const [temposPorCompasso, setTemposPorCompasso] = useState(2)
  const [compassosPorAcorde, setCompassosPorAcorde] = useState(1)
  // Acordes que a pessoa trocou à mão, por posição do trecho.
  const [trocas, setTrocas] = useState<Record<number, AcordeSugerido>>({})
  const instrumento = useInstrumento()

  // Se sair da aba no meio da gravação, desliga o microfone.
  useEffect(() => () => void gravador.current?.parar(), [])

  async function gravar() {
    setErro(null)
    motorDeSom.pararTudo()
    const novo = new Gravador()
    gravador.current = novo
    try {
      await novo.comecar(
        (quadro) => {
          setSegundos(Math.floor(quadro.tempo))
          setAoVivo(quadro.midi === null ? null : notaAoVivo(quadro.midi))
        },
        () => parar(),
      )
      setSegundos(0)
      setAoVivo(null)
      setFase('gravando')
    } catch (e) {
      setErro(e instanceof ErroDeMicrofone ? e.message : 'Não foi possível ligar o microfone.')
    }
  }

  function parar() {
    const quadros = gravador.current?.parar() ?? []
    gravador.current = null
    const encontradas = segmentarNotas(quadros)
    const provaveis = estimarTons(encontradas)
    setNotas(encontradas)
    setTons(provaveis)
    setTomCantado(provaveis[0] ?? null)
    setTonicaDestino(provaveis[0]?.tonica ?? 'C')
    setBpm(estimarAndamento(encontradas))
    setTrocas({})
    setFase('resultado')
  }

  function escolherTomCantado(tom: TomProvavel) {
    setTomCantado(tom)
    setTonicaDestino(tom.tonica)
    setTrocas({})
  }

  /** Muda um ajuste da harmonia: os acordes trocados à mão deixam de valer. */
  function ajustar<T>(mudar: (valor: T) => void) {
    return (valor: T) => {
      mudar(valor)
      setTrocas({})
    }
  }

  const notasNoTom = tomCantado ? notas.map((n) => ({ ...n, ...notaNoTom(n.midi, tomCantado.tonica, tonicaDestino) })) : []

  const trechos = useMemo(
    () =>
      tomCantado
        ? harmonizar(notas, tomCantado.tonica, tomCantado.modo, tonicaDestino, { bpm, temposPorCompasso, compassosPorAcorde })
        : [],
    [notas, tomCantado, tonicaDestino, bpm, temposPorCompasso, compassosPorAcorde],
  )
  const acordeDoTrecho = (i: number) => trocas[i] ?? trechos[i].acorde

  async function ouvirMelodia(comAcordes: boolean) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    const inicio = Math.min(notasNoTom[0]?.inicio ?? 0, comAcordes ? (trechos[0]?.inicio ?? 0) : Infinity)
    motorDeSom.tocarMelodia(
      notasNoTom.map((n) => ({ midi: n.midi, inicio: n.inicio - inicio, duracao: n.duracao })),
      comAcordes
        ? trechos.map((t, i) => ({ notas: acordeDoTrecho(i).notas, inicio: t.inicio - inicio, duracao: t.fim - t.inicio }))
        : [],
    )
  }

  async function ouvirAcorde(acorde: AcordeSugerido) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    motorDeSom.tocarAcorde(acorde.notas)
  }

  return (
    <section className="cartao">
      <h2>Cante e descubra</h2>

      {fase === 'inicio' && (
        <>
          <p className="explicacao">
            Cante a música (com letra ou só com "lá-lá-lá") e o app descobre as notas e o tom. Depois você escolhe em
            que tom quer tocar.
          </p>
          <ul className="dicas">
            <li>Cante num lugar silencioso, sem instrumento tocando junto.</li>
            <li>Vá até o fim da frase: a nota final ajuda a achar o tom.</li>
            <li>A sua voz é analisada no próprio celular e não é gravada nem enviada.</li>
          </ul>
          <button type="button" className="botao-principal" onClick={gravar}>
            🎤 Gravar
          </button>
        </>
      )}

      {fase === 'gravando' && (
        <div className="gravando">
          <p className="ponto-gravando" aria-live="off">
            ● Gravando · {Math.floor(segundos / 60)}:{String(segundos % 60).padStart(2, '0')}
          </p>
          <p className="nota-ao-vivo" aria-live="polite">
            {aoVivo ?? '…'}
          </p>
          <button type="button" className="botao-principal" onClick={parar}>
            ⏹ Parar
          </button>
        </div>
      )}

      {fase === 'resultado' && (
        <>
          {notas.length === 0 || !tomCantado ? (
            <p className="explicacao">
              Não deu para reconhecer notas. Tente cantar mais perto do celular, num lugar mais silencioso, segurando um
              pouco cada nota.
            </p>
          ) : (
            <>
              <p className="pergunta">Em que tom você cantou?</p>
              <p className="explicacao pequena">Os mais prováveis, do mais para o menos provável:</p>
              <div className="tons-provaveis">
                {tons.map((tom) => (
                  <button
                    key={tom.nome}
                    type="button"
                    className={`botao-secundario ${tomCantado.nome === tom.nome ? 'selecionado' : ''}`}
                    aria-pressed={tomCantado.nome === tom.nome}
                    onClick={() => escolherTomCantado(tom)}
                  >
                    {paraExibir(tom.nome)}
                    <span className="sub">{nomeDoTom(tom.tonica, tom.modo)}</span>
                  </button>
                ))}
              </div>

              <div className="controles uma-coluna">
                <label>
                  Tocar em
                  <select value={tonicaDestino} onChange={(e) => setTonicaDestino(e.target.value)}>
                    {(tomCantado.modo === 'maior' ? TONICAS_MAIORES : TONICAS_MENORES).map((t) => (
                      <option key={t} value={t}>
                        {paraExibir(tomCantado.modo === 'maior' ? t : `${t}m`)} — {nomeDoTom(t, tomCantado.modo)}
                        {t === tomCantado.tonica ? ' (como você cantou)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <p className="pergunta">
                Melodia em {nomeDoTom(tonicaDestino, tomCantado.modo)} · {notasNoTom.length} notas
              </p>
              <ol className="melodia">
                {notasNoTom.map((nota, i) => (
                  <li key={i}>
                    <span className="nome-nota">{nomeEmPortugues(nota.nome)}</span>
                    <span className="grau-nota">{nota.grau}</span>
                  </li>
                ))}
              </ol>
              <p className="explicacao pequena">O número embaixo de cada nota é o grau dela no tom (1 = tônica).</p>

              <button type="button" className="botao-secundario largura-total" onClick={() => ouvirMelodia(false)}>
                ▶ Ouvir só a melodia
              </button>

              <h3 className="subtitulo-secao">Acordes sugeridos</h3>
              <p className="explicacao pequena">
                Um rascunho para conferir de ouvido: a mesma melodia aceita vários acordes. Toque num acorde para ouvir,
                ou troque por uma das opções embaixo dele.
              </p>

              <div className="ajustes-harmonia">
                <div className="andamento">
                  <span>Andamento</span>
                  <button
                    type="button"
                    className="botao-redondo"
                    aria-label="Mais lento"
                    onClick={() => ajustar(setBpm)(Math.max(ANDAMENTO_MINIMO, bpm - 4))}
                  >
                    −
                  </button>
                  <strong>{bpm} bpm</strong>
                  <button
                    type="button"
                    className="botao-redondo"
                    aria-label="Mais rápido"
                    onClick={() => ajustar(setBpm)(Math.min(ANDAMENTO_MAXIMO, bpm + 4))}
                  >
                    +
                  </button>
                </div>
                <div className="controles">
                  <label>
                    Compasso
                    <select value={temposPorCompasso} onChange={(e) => ajustar(setTemposPorCompasso)(Number(e.target.value))}>
                      {COMPASSOS.map((c) => (
                        <option key={c.tempos} value={c.tempos}>
                          {c.rotulo}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Um acorde a cada
                    <select value={compassosPorAcorde} onChange={(e) => ajustar(setCompassosPorAcorde)(Number(e.target.value))}>
                      {FREQUENCIA_DOS_ACORDES.map((f) => (
                        <option key={f.valor} value={f.valor}>
                          {f.rotulo}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <p className="sequencia-de-acordes">
                {trechos.map((_, i) => paraExibir(acordeDoTrecho(i).cifra)).join(' | ')}
              </p>

              <button type="button" className="botao-principal" onClick={() => ouvirMelodia(true)}>
                ▶ Ouvir melodia + acordes
              </button>
              <AvisoDeSom />

              <ol className="trechos">
                {trechos.map((trecho, i) => {
                  const acorde = acordeDoTrecho(i)
                  const desenho = desenharAcorde(acorde.notas, instrumento)
                  const opcoes = [trecho.acorde, ...trecho.alternativas].filter((a) => a.cifra !== acorde.cifra).slice(0, 2)
                  return (
                    <li key={i} className="trecho">
                      <button type="button" className="acorde-do-trecho" onClick={() => ouvirAcorde(acorde)}>
                        <span className="cifra-grande">{paraExibir(acorde.cifra)}</span>
                        <span className="grau-pequeno">{paraExibir(acorde.grau)}</span>
                        {desenho && <DiagramaDeAcorde desenho={desenho} cifra={acorde.cifra} />}
                        {desenho && <span className="desenho-texto">{desenhoEmTexto(desenho)}</span>}
                      </button>
                      <p className="notas-do-trecho">
                        {trecho.notas.length
                          ? trecho.notas.map((n) => nomeEmPortugues(notaNoTom(n.midi, tomCantado.tonica, tonicaDestino).nome)).join(' ')
                          : '(pausa)'}
                      </p>
                      <div className="trocar">
                        {opcoes.map((opcao) => (
                          <button
                            key={opcao.cifra}
                            type="button"
                            className="botao-troca"
                            onClick={() => setTrocas((t) => ({ ...t, [i]: opcao }))}
                          >
                            {paraExibir(opcao.cifra)}
                          </button>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </>
          )}

          <button type="button" className="botao-secundario largura-total" onClick={gravar}>
            🎤 Gravar de novo
          </button>
        </>
      )}

      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </section>
  )
}
