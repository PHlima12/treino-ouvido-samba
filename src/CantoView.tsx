import { useEffect, useRef, useState } from 'react'
import { Note } from 'tonal'
import { nomeEmPortugues, paraExibir, TONICAS_MAIORES, TONICAS_MENORES } from './teoria/campoHarmonico'
import { motorDeSom } from './som/motorDeSom'
import AvisoDeSom from './som/AvisoDeSom'
import { ErroDeMicrofone, Gravador } from './canto/gravador'
import { segmentarNotas, type NotaCantada } from './canto/notasDoCanto'
import { estimarTons, type TomProvavel } from './canto/tom'
import { notaNoTom } from './canto/transpor'

type Fase = 'inicio' | 'gravando' | 'resultado'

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
    setFase('resultado')
  }

  function escolherTomCantado(tom: TomProvavel) {
    setTomCantado(tom)
    setTonicaDestino(tom.tonica)
  }

  const notasNoTom = tomCantado ? notas.map((n) => ({ ...n, ...notaNoTom(n.midi, tomCantado.tonica, tonicaDestino) })) : []

  async function ouvirMelodia() {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    const inicio = notasNoTom[0]?.inicio ?? 0
    motorDeSom.tocarMelodia(notasNoTom.map((n) => ({ midi: n.midi, inicio: n.inicio - inicio, duracao: n.duracao })))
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

              <button type="button" className="botao-principal" onClick={ouvirMelodia}>
                ▶ Ouvir a melodia
              </button>
              <AvisoDeSom />
              <p className="explicacao pequena">
                Confira de ouvido: se alguma nota estiver errada, cante de novo segurando um pouco mais cada nota. A
                sugestão de acordes vem na próxima etapa.
              </p>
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
