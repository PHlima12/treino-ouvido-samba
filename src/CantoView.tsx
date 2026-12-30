import { useEffect, useMemo, useRef, useState } from 'react'
import { Note } from 'tonal'
import { nomeEmPortugues, paraExibir, TONICAS_MAIORES, TONICAS_MENORES } from './teoria/campoHarmonico'
import { motorDeSom } from './som/motorDeSom'
import AvisoDeSom from './som/AvisoDeSom'
import { analisarArquivo, ErroDeMicrofone, Gravador } from './canto/gravador'
import type { AjudaDoMicrofone } from './canto/ajudaDoMicrofone'
import { CERTEZA_MINIMA, segmentarNotas, type NotaCantada } from './canto/notasDoCanto'
import type { Quadro } from './canto/altura'
import { estimarTons, type TomProvavel } from './canto/tom'
import { notaNoTom } from './canto/transpor'
import { estimarAndamento, ANDAMENTO_MAXIMO, ANDAMENTO_MINIMO } from './canto/andamento'
import { harmonizar, notasEssenciais, type AcordeSugerido } from './canto/harmonizar'
import { eventosDeAcorde, type EstiloDaHarmonia } from './canto/harmoniaRica'
import { alturasDoDesenho, desenharAcorde, desenhoEmTexto } from './acordes/desenhos'
import DiagramaDeAcorde from './acordes/DiagramaDeAcorde'
import Braco from './acordes/Braco'
import { melodiaNoBraco } from './acordes/posicoes'
import CifraComLetra from './cifra/CifraComLetra'
import { useInstrumento } from './som/useEstadoDoSom'
import MinhasMusicas from './musicas/MinhasMusicas'
import VozComAcordes from './musicas/VozComAcordes'
import {
  nomeSugerido,
  novoId,
  obterGravacao,
  pedirArmazenamentoPermanente,
  salvarMusica,
  type AjustesDaCifra,
  type MusicaSalva,
} from './musicas/musicas'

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

/** Graus que fazem parte da escala (os outros são notas "de fora", as mais difíceis). */
const GRAUS_DA_ESCALA = {
  maior: new Set(['1', '2', '3', '4', '5', '6', '7']),
  // menor natural, mais a 7ª maior do menor harmônico (a sensível, muito comum)
  menor: new Set(['1', '2', '♭3', '4', '5', '♭6', '♭7', '7']),
}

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
  const [erro, setErro] = useState<AjudaDoMicrofone | null>(null)
  const [aoVivo, setAoVivo] = useState<string | null>(null)
  const [segundos, setSegundos] = useState(0)
  const [nivel, setNivel] = useState(0)
  const [ouviuAlgo, setOuviuAlgo] = useState(false)
  const [notas, setNotas] = useState<NotaCantada[]>([])
  const [tons, setTons] = useState<TomProvavel[]>([])
  const [tomCantado, setTomCantado] = useState<TomProvavel | null>(null)
  const [tonicaDestino, setTonicaDestino] = useState<string>('C')
  const [bpm, setBpm] = useState(90)
  const [temposPorCompasso, setTemposPorCompasso] = useState(2)
  const [compassosPorAcorde, setCompassosPorAcorde] = useState(1)
  const [estiloDaHarmonia, setEstiloDaHarmonia] = useState<EstiloDaHarmonia>('samba')
  // Acordes que a pessoa trocou à mão, por posição do trecho.
  const [trocas, setTrocas] = useState<Record<number, AcordeSugerido>>({})
  const instrumento = useInstrumento()
  // Nota da melodia selecionada para ver no braço.
  const [notaSelecionada, setNotaSelecionada] = useState(0)
  // Letra e ajustes da cifra fazem parte da música (vão junto ao salvar).
  const [letra, setLetra] = useState('')
  const [ajustesDaCifra, setAjustesDaCifra] = useState<AjustesDaCifra>({ chave: '', valores: {} })
  // Gravação da voz (da última gravação ou da música aberta).
  const [gravacao, setGravacao] = useState<Blob | null>(null)
  const [guardarVoz, setGuardarVoz] = useState(true)
  // Música salva aberta (null = gravação nova, ainda não salva).
  const [musicaAberta, setMusicaAberta] = useState<{ id: string; criadaEm: number } | null>(null)
  const [nomeDaMusica, setNomeDaMusica] = useState('')
  const [situacaoDoSalvamento, setSituacaoDoSalvamento] = useState<'nada' | 'salvando' | 'salvo' | 'erro'>('nada')
  const [permanente, setPermanente] = useState<boolean | null>(null)

  // Se sair da aba no meio da gravação, desliga o microfone.
  useEffect(() => () => void gravador.current?.parar().catch(() => undefined), [])

  async function gravar() {
    setErro(null)
    motorDeSom.pararTudo()
    const novo = new Gravador()
    gravador.current = novo
    try {
      await novo.comecar(
        (quadro, volume) => {
          setSegundos(Math.floor(quadro.tempo))
          setAoVivo(quadro.midi === null ? null : notaAoVivo(quadro.midi))
          // Nível para o medidor (0 a 1) e o maior volume ouvido até agora.
          setNivel(Math.min(1, volume * 8))
          if (volume > 0.005) setOuviuAlgo(true)
        },
        () => parar(),
      )
      setSegundos(0)
      setAoVivo(null)
      setNivel(0)
      setOuviuAlgo(false)
      setFase('gravando')
    } catch (e) {
      setErro(
        e instanceof ErroDeMicrofone
          ? e.ajuda
          : { titulo: 'Não foi possível ligar o microfone.', passos: ['Recarregue a página e tente de novo.'] },
      )
    }
  }

  async function parar() {
    const atual = gravador.current
    gravador.current = null
    const { quadros, audio } = atual ? await atual.parar() : { quadros: [], audio: null }
    terminarAnalise(quadros, audio)
  }

  const [analisandoArquivo, setAnalisandoArquivo] = useState(false)

  async function usarArquivo(arquivo: File | undefined) {
    if (!arquivo) return
    setErro(null)
    motorDeSom.pararTudo()
    setAnalisandoArquivo(true)
    try {
      const { quadros, audio } = await analisarArquivo(arquivo)
      terminarAnalise(quadros, audio)
    } catch (e) {
      setErro({
        titulo: e instanceof Error ? e.message : 'Não consegui abrir esse arquivo de áudio.',
        passos: ['No iPhone, grave no app Gravador, toque em ··· → Salvar em Arquivos, e escolha esse arquivo aqui.'],
      })
    } finally {
      setAnalisandoArquivo(false)
    }
  }

  function terminarAnalise(quadros: Quadro[], audio: Blob | null) {
    const encontradas = segmentarNotas(quadros)
    const provaveis = estimarTons(encontradas)
    setNotas(encontradas)
    setTons(provaveis)
    setTomCantado(provaveis[0] ?? null)
    setTonicaDestino(provaveis[0]?.tonica ?? 'C')
    setBpm(estimarAndamento(encontradas))
    setTrocas({})
    setNotaSelecionada(0)
    setGravacao(audio)
    setAjustesDaCifra({ chave: '', valores: {} })
    // Gravação nova: vira uma música nova (a letra continua, para regravar a mesma música).
    setMusicaAberta(null)
    setNomeDaMusica(nomeSugerido(provaveis[0] ?? null))
    setSituacaoDoSalvamento('nada')
    setFase('resultado')
  }

  async function abrirMusica(musica: MusicaSalva) {
    motorDeSom.pararTudo()
    ignorarProximaMudanca.current = true
    setNotas(musica.notas)
    setTons(musica.tonsProvaveis)
    setTomCantado(musica.tomCantado)
    setTonicaDestino(musica.tonicaDestino)
    setBpm(musica.bpm)
    setTemposPorCompasso(musica.temposPorCompasso)
    setCompassosPorAcorde(musica.compassosPorAcorde)
    setTrocas(musica.trocas)
    setLetra(musica.letra)
    setAjustesDaCifra(musica.ajustesDaCifra)
    setEstiloDaHarmonia(musica.estiloDaHarmonia ?? 'simples')
    setNotaSelecionada(0)
    setMusicaAberta({ id: musica.id, criadaEm: musica.criadaEm })
    setNomeDaMusica(musica.nome)
    setSituacaoDoSalvamento('salvo')
    setGravacao(musica.temGravacao ? await obterGravacao(musica.id) : null)
    setGuardarVoz(musica.temGravacao)
    setFase('resultado')
  }

  async function salvar() {
    if (!tomCantado) return
    setSituacaoDoSalvamento('salvando')
    const id = musicaAberta?.id ?? novoId()
    try {
      await salvarMusica(
        {
          id,
          nome: nomeDaMusica.trim() || nomeSugerido(tomCantado),
          criadaEm: musicaAberta?.criadaEm ?? Date.now(),
          atualizadaEm: Date.now(),
          notas,
          tonsProvaveis: tons,
          tomCantado,
          tonicaDestino,
          bpm,
          temposPorCompasso,
          compassosPorAcorde,
          trocas,
          letra,
          ajustesDaCifra,
          estiloDaHarmonia,
          temGravacao: false,
        },
        // undefined = mantém a gravação já guardada; null = apaga
        guardarVoz ? (gravacao ?? undefined) : null,
      )
      setMusicaAberta((m) => m ?? { id, criadaEm: Date.now() })
      setSituacaoDoSalvamento('salvo')
      setPermanente(await pedirArmazenamentoPermanente())
    } catch {
      setSituacaoDoSalvamento('erro')
    }
  }

  // Qualquer mudança depois de salvar volta a pedir para salvar.
  // (Ao abrir uma música, os ajustes mudam todos de uma vez: isso não conta como alteração.)
  const ignorarProximaMudanca = useRef(true)
  useEffect(() => {
    if (ignorarProximaMudanca.current) {
      ignorarProximaMudanca.current = false
      return
    }
    setSituacaoDoSalvamento((s) => (s === 'salvo' ? 'nada' : s))
  }, [tonicaDestino, bpm, temposPorCompasso, compassosPorAcorde, trocas, letra, ajustesDaCifra, tomCantado, estiloDaHarmonia])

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

  const notasNoTom = useMemo(
    () =>
      tomCantado
        ? notas.map((n, i) => ({ ...n, ...notaNoTom(n.midi, tomCantado.tonica, tonicaDestino, notas[i + 1]?.midi) }))
        : [],
    [notas, tomCantado, tonicaDestino],
  )

  const noBraco = useMemo(() => melodiaNoBraco(notasNoTom.map((n) => n.midi), instrumento), [notasNoTom, instrumento])
  const selecionada = Math.min(notaSelecionada, Math.max(0, notasNoTom.length - 1))

  async function ouvirNota(i: number) {
    setNotaSelecionada(i)
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    const nota = notasNoTom[i]
    if (nota) motorDeSom.tocarMelodia([{ midi: nota.midi + 12 * noBraco.oitavas, inicio: 0, duracao: 0.8 }])
  }

  const trechos = useMemo(
    () =>
      tomCantado
        ? harmonizar(notas, tomCantado.tonica, tomCantado.modo, tonicaDestino, { bpm, temposPorCompasso, compassosPorAcorde })
        : [],
    [notas, tomCantado, tonicaDestino, bpm, temposPorCompasso, compassosPorAcorde],
  )
  const acordeDoTrecho = (i: number) => trocas[i] ?? trechos[i].acorde
  // A sequência que soa (e vai para a cifra e o karaokê): com as trocas à mão e,
  // no estilo "samba", com os acordes mais ricos e os diminutos de passagem.
  const eventos = useMemo(
    () =>
      tomCantado
        ? eventosDeAcorde(
            trechos.map((t, i) => ({ ...t, acorde: trocas[i] ?? t.acorde })),
            estiloDaHarmonia,
            Note.chroma(tomCantado.tonica)!,
            tonicaDestino,
          )
        : [],
    [trechos, trocas, estiloDaHarmonia, tomCantado, tonicaDestino],
  )
  const trechosDaCifra = useMemo(
    () => eventos.map((e) => ({ inicio: e.inicio, fim: e.fim, cifra: e.acorde.cifra })),
    [eventos],
  )

  async function ouvirMelodia(comAcordes: boolean) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    const inicio = Math.min(notasNoTom[0]?.inicio ?? 0, comAcordes ? (trechos[0]?.inicio ?? 0) : Infinity)
    motorDeSom.tocarMelodia(
      notasNoTom.map((n) => ({ midi: n.midi, inicio: n.inicio - inicio, duracao: n.duracao })),
      comAcordes ? eventos.map((e) => ({ notas: e.acorde.notas, inicio: e.inicio - inicio, duracao: e.fim - e.inicio })) : [],
    )
  }

  const desenhoDe = (acorde: AcordeSugerido) => desenharAcorde(acorde.notas, instrumento, notasEssenciais(acorde))

  /** Toca exatamente a posição desenhada (ou o acorde, se não houver desenho). */
  async function ouvirAcorde(acorde: AcordeSugerido) {
    await motorDeSom.iniciar()
    motorDeSom.pararTudo()
    const desenho = desenhoDe(acorde)
    if (desenho) motorDeSom.tocarAlturas(alturasDoDesenho(desenho, instrumento))
    else motorDeSom.tocarAcorde(acorde.notas)
  }

  return (
    <section className="cartao">
      <h2>Cante e descubra</h2>

      {fase === 'inicio' && (
        <>
          <p className="explicacao">
            Cante a música (com a letra mesmo) e o app descobre as notas e o tom. Depois você escolhe em
            que tom quer tocar.
          </p>
          <ul className="dicas">
            <li>Pode cantar com a letra. Cante devagar e segure um pouco cada nota.</li>
            <li>Cante num lugar silencioso, sem instrumento tocando junto.</li>
            <li>Vá até o fim da frase: a nota final ajuda a achar o tom.</li>
            <li>A sua voz fica só no seu celular. Você escolhe se quer guardar a gravação.</li>
          </ul>
          <button type="button" className="botao-principal" onClick={gravar} disabled={analisandoArquivo}>
            🎤 Gravar
          </button>
          <label className={`botao-secundario largura-total escolher-arquivo ${analisandoArquivo ? 'ocupado' : ''}`}>
            {analisandoArquivo ? 'Analisando a gravação…' : '📁 Usar uma gravação do celular'}
            <input
              type="file"
              accept="audio/*,.m4a,.mp3,.wav,.aac,.ogg,.opus,.webm"
              disabled={analisandoArquivo}
              onChange={(e) => {
                void usarArquivo(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          <p className="explicacao pequena">
            Sem microfone aqui? Grave no app Gravador do celular (ou use um áudio do WhatsApp) e escolha o arquivo.
          </p>
          <MinhasMusicas aoAbrir={abrirMusica} />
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
          <div className="medidor" aria-hidden="true">
            <span style={{ width: `${Math.round(nivel * 100)}%` }} />
          </div>
          {segundos >= 3 && !ouviuAlgo && (
            <p className="erro" role="alert">
              Não estou ouvindo nada. Confira se o microfone foi permitido e se nenhum outro app está usando, ou use
              “Usar uma gravação do celular”.
            </p>
          )}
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
                {notasNoTom.map((nota, i) => {
                  const posicao = noBraco.posicoes[i]
                  const incerta = (nota.certeza ?? 1) < CERTEZA_MINIMA
                  const foraDoTom = !GRAUS_DA_ESCALA[tomCantado.modo].has(nota.grau)
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        className={`nota-da-melodia ${i === selecionada ? 'selecionada' : ''} ${incerta ? 'incerta' : ''} ${foraDoTom ? 'fora-do-tom' : ''}`}
                        aria-label={`${nomeEmPortugues(nota.nome)}, grau ${nota.grau}${posicao ? `, ${posicao.numeroDaCorda}ª corda, ${posicao.casa === 0 ? 'solta' : `casa ${posicao.casa}`}` : ''}`}
                        onClick={() => ouvirNota(i)}
                      >
                        <span className="nome-nota">
                          {nomeEmPortugues(nota.nome)}
                          {incerta ? '?' : ''}
                        </span>
                        <span className="grau-nota">{nota.grau}</span>
                        {posicao && (
                          <span className="corda-casa">
                            {posicao.numeroDaCorda}ª·{posicao.casa === 0 ? 'solta' : posicao.casa}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ol>

              {(notasNoTom.some((n) => (n.certeza ?? 1) < CERTEZA_MINIMA) ||
                notasNoTom.some((n) => !GRAUS_DA_ESCALA[tomCantado.modo].has(n.grau))) && (
                <p className="legenda-notas">
                  {notasNoTom.some((n) => !GRAUS_DA_ESCALA[tomCantado.modo].has(n.grau)) && (
                    <span>
                      <span className="amostra fora-do-tom" /> nota fora da escala (costuma pedir um acorde especial)
                    </span>
                  )}
                  {notasNoTom.some((n) => (n.certeza ?? 1) < CERTEZA_MINIMA) && (
                    <span>
                      <strong>?</strong> nota incerta (curta ou balançando): confira de ouvido
                    </span>
                  )}
                </p>
              )}

              <div className="no-braco">
                <div className="no-braco-topo">
                  <button
                    type="button"
                    className="botao-redondo"
                    aria-label="Nota anterior"
                    disabled={selecionada === 0}
                    onClick={() => ouvirNota(selecionada - 1)}
                  >
                    ◀
                  </button>
                  <p className="nota-no-braco" aria-live="polite">
                    {notasNoTom[selecionada] && noBraco.posicoes[selecionada] && (
                      <>
                        <strong>{nomeEmPortugues(notasNoTom[selecionada].nome)}</strong> ·{' '}
                        {noBraco.posicoes[selecionada].numeroDaCorda}ª corda,{' '}
                        {noBraco.posicoes[selecionada].casa === 0 ? 'solta' : `casa ${noBraco.posicoes[selecionada].casa}`}
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    className="botao-redondo"
                    aria-label="Próxima nota"
                    disabled={selecionada >= notasNoTom.length - 1}
                    onClick={() => ouvirNota(selecionada + 1)}
                  >
                    ▶
                  </button>
                </div>
                <Braco
                  instrumento={instrumento}
                  foco={noBraco.posicoes[selecionada]?.casa ?? 0}
                  descricao={
                    noBraco.posicoes[selecionada]
                      ? `${noBraco.posicoes[selecionada].numeroDaCorda}ª corda, ${noBraco.posicoes[selecionada].casa === 0 ? 'solta' : `casa ${noBraco.posicoes[selecionada].casa}`}`
                      : 'braço'
                  }
                  marcas={[
                    // as próximas notas (sem repetir a mesma posição), numeradas
                    ...noBraco.posicoes
                      .slice(selecionada + 1, selecionada + 4)
                      .map((p, i) => ({ ...p, rotulo: String(i + 1), estilo: 'normal' as const }))
                      .filter((p, i, lista) => {
                        const atual = noBraco.posicoes[selecionada]
                        const mesma = (q: { corda: number; casa: number }) => q.corda === p.corda && q.casa === p.casa
                        return !(atual && mesma(atual)) && lista.findIndex(mesma) === i
                      }),
                    ...(noBraco.posicoes[selecionada]
                      ? [{ ...noBraco.posicoes[selecionada], rotulo: '●', estilo: 'destaque' as const }]
                      : []),
                  ]}
                />
                {noBraco.oitavas !== 0 && (
                  <p className="explicacao pequena">
                    No {instrumento === 'cavaquinho' ? 'cavaquinho' : 'violão'} a melodia fica{' '}
                    {noBraco.oitavas > 0 ? 'uma oitava acima' : 'uma oitava abaixo'} da sua voz, para caber no braço.
                  </p>
                )}
              </div>
              <p className="explicacao pequena">
                Embaixo de cada nota: o grau dela no tom (1 = tônica) e onde tocar (corda·casa; 1ª corda = a mais aguda).
                Toque numa nota para ouvir e ver no braço.
              </p>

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
                <div className="controles uma-coluna">
                  <label>
                    Harmonia
                    <select value={estiloDaHarmonia} onChange={(e) => setEstiloDaHarmonia(e.target.value as EstiloDaHarmonia)}>
                      <option value="samba">Samba (7M, 9, 13, diminutos de passagem)</option>
                      <option value="simples">Simples (acordes básicos)</option>
                    </select>
                  </label>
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
                {trechos
                  .map((_, i) =>
                    eventos
                      .filter((e) => e.trecho === i)
                      .map((e) => paraExibir(e.acorde.cifra))
                      .join(' '),
                  )
                  .join(' | ')}
              </p>

              <button type="button" className="botao-principal" onClick={() => ouvirMelodia(true)}>
                ▶ Ouvir melodia + acordes
              </button>
              <AvisoDeSom />

              <ol className="trechos">
                {trechos.map((trecho, i) => {
                  const base = acordeDoTrecho(i)
                  const doTrecho = eventos.filter((e) => e.trecho === i)
                  const acorde = doTrecho[0]?.acorde ?? base
                  const passagem = doTrecho.find((e) => e.passagem)?.acorde
                  const desenho = desenhoDe(acorde)
                  const desenhoDaPassagem = passagem ? desenhoDe(passagem) : null
                  const opcoes = [trecho.acorde, ...trecho.alternativas].filter((a) => a.cifra !== base.cifra).slice(0, 2)
                  return (
                    <li key={i} className="trecho">
                      <button type="button" className="acorde-do-trecho" onClick={() => ouvirAcorde(acorde)}>
                        <span className="cifra-grande">{paraExibir(acorde.cifra)}</span>
                        <span className="grau-pequeno">{paraExibir(acorde.grau)}</span>
                        {desenho && <DiagramaDeAcorde desenho={desenho} cifra={acorde.cifra} />}
                        {desenho && <span className="desenho-texto">{desenhoEmTexto(desenho)}</span>}
                      </button>
                      {passagem && (
                        <button type="button" className="acorde-do-trecho passagem" onClick={() => ouvirAcorde(passagem)}>
                          <span className="rotulo-passagem">depois, passagem:</span>
                          <span className="cifra-grande">{paraExibir(passagem.cifra)}</span>
                          {desenhoDaPassagem && <DiagramaDeAcorde desenho={desenhoDaPassagem} cifra={passagem.cifra} />}
                          {desenhoDaPassagem && <span className="desenho-texto">{desenhoEmTexto(desenhoDaPassagem)}</span>}
                        </button>
                      )}
                      <p className="notas-do-trecho">
                        {trecho.notas.length
                          ? trecho.notas
                              .map((n) => {
                                const proxima = notas[notas.indexOf(n) + 1]?.midi
                                return nomeEmPortugues(notaNoTom(n.midi, tomCantado.tonica, tonicaDestino, proxima).nome)
                              })
                              .join(' ')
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

              <CifraComLetra
                notas={notas}
                trechos={trechosDaCifra}
                tom={tomCantado.modo === 'maior' ? tonicaDestino : `${tonicaDestino}m`}
                letra={letra}
                aoMudarLetra={setLetra}
                ajustes={ajustesDaCifra}
                aoMudarAjustes={setAjustesDaCifra}
                gravacao={gravacao}
              />

              {gravacao && (
                <>
                  <h3 className="subtitulo-secao">Sua voz com os acordes</h3>
                  <VozComAcordes
                    audio={gravacao}
                    trechos={eventos.map((e) => ({ inicio: e.inicio, fim: e.fim, cifra: e.acorde.cifra, notas: e.acorde.notas }))}
                  />
                </>
              )}

              <div className="salvar-musica">
                <h3 className="subtitulo-secao">💾 {musicaAberta ? 'Música salva' : 'Salvar música'}</h3>
                <label className="rotulo-letra" htmlFor="nome-da-musica">
                  Nome
                </label>
                <input
                  id="nome-da-musica"
                  className="campo-nome"
                  value={nomeDaMusica}
                  onChange={(e) => {
                    setNomeDaMusica(e.target.value)
                    setSituacaoDoSalvamento((s) => (s === 'salvo' ? 'nada' : s))
                  }}
                  maxLength={80}
                />
                {gravacao && (
                  <label className="alternar">
                    <input
                      type="checkbox"
                      checked={guardarVoz}
                      onChange={(e) => {
                        setGuardarVoz(e.target.checked)
                        setSituacaoDoSalvamento((s) => (s === 'salvo' ? 'nada' : s))
                      }}
                    />
                    Guardar também a gravação da minha voz
                  </label>
                )}
                <button
                  type="button"
                  className="botao-principal"
                  onClick={salvar}
                  disabled={situacaoDoSalvamento === 'salvando' || situacaoDoSalvamento === 'salvo'}
                >
                  {situacaoDoSalvamento === 'salvando'
                    ? 'Salvando…'
                    : situacaoDoSalvamento === 'salvo'
                      ? '✅ Salva neste celular'
                      : musicaAberta
                        ? '💾 Salvar alterações'
                        : '💾 Salvar música'}
                </button>
                {situacaoDoSalvamento === 'erro' && (
                  <p className="erro" role="alert">
                    Não foi possível salvar. Pode faltar espaço no celular: tente sem guardar a gravação da voz.
                  </p>
                )}
                {situacaoDoSalvamento === 'salvo' && permanente === false && (
                  <p className="explicacao pequena">
                    No iPhone, adicione o app à tela de início (Compartilhar → Adicionar à Tela de Início). Sem isso, o
                    Safari pode apagar as músicas salvas se o app ficar uns dias sem ser aberto.
                  </p>
                )}
              </div>
            </>
          )}

          <button type="button" className="botao-secundario largura-total" onClick={gravar}>
            🎤 Gravar de novo
          </button>
          <button
            type="button"
            className="botao-secundario largura-total"
            onClick={() => {
              motorDeSom.pararTudo()
              setFase('inicio')
            }}
          >
            📂 Minhas músicas
          </button>
        </>
      )}

      {erro && (
        <div className="erro" role="alert">
          <p className="erro-titulo">🎤 {erro.titulo}</p>
          <ol>
            {erro.passos.map((passo) => (
              <li key={passo}>{passo}</li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
