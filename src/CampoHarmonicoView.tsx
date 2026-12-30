import { useState } from 'react'
import {
  campoHarmonico,
  nomeEmPortugues,
  paraExibir,
  TONICAS_MAIORES,
  TONICAS_MENORES,
  type Modo,
} from './teoria/campoHarmonico'
import { cadencia } from './teoria/cadencia'
import { motorDeSom } from './som/motorDeSom'
import AvisoDeSom from './som/AvisoDeSom'
import { useInstrumento } from './som/useEstadoDoSom'
import { alturasDoDesenho, desenharAcorde, desenhoEmTexto } from './acordes/desenhos'
import DiagramaDeAcorde from './acordes/DiagramaDeAcorde'

const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: 'maior', rotulo: 'Maior' },
  { valor: 'menor-natural', rotulo: 'Menor natural' },
  { valor: 'menor-harmonico', rotulo: 'Menor harmônico' },
]

export default function CampoHarmonicoView() {
  const [modo, setModo] = useState<Modo>('maior')
  const [tonica, setTonica] = useState('C')
  const [tetrade, setTetrade] = useState(false)
  const instrumento = useInstrumento()

  const tonicas = modo === 'maior' ? TONICAS_MAIORES : TONICAS_MENORES
  // Ao trocar de modo, algumas tônicas mudam de nome (Db maior ↔ C# menor).
  const tonicaValida = (tonicas as readonly string[]).includes(tonica) ? tonica : 'C'
  const campo = campoHarmonico(tonicaValida, modo)
  const acordesDaCadencia = cadencia(tonicaValida, modo)

  async function ouvirCadencia() {
    await motorDeSom.iniciar()
    motorDeSom.tocarSequencia(acordesDaCadencia.map((a) => a.notas))
  }

  async function ouvirAcorde(notas: string[]) {
    await motorDeSom.iniciar()
    motorDeSom.tocarAcorde(tetrade ? notas : notas.slice(0, 3))
  }

  return (
    <section className="cartao">
      <h2>Campo harmônico</h2>

      <div className="controles">
        <label>
          Tom
          <select value={tonicaValida} onChange={(e) => setTonica(e.target.value)}>
            {tonicas.map((t) => (
              <option key={t} value={t}>
                {paraExibir(modo === 'maior' ? t : `${t}m`)} — {nomeEmPortugues(t)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Escala
          <select value={modo} onChange={(e) => setModo(e.target.value as Modo)}>
            {MODOS.map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="alternar">
        <input type="checkbox" checked={tetrade} onChange={(e) => setTetrade(e.target.checked)} />
        Mostrar com sétima (tétrades)
      </label>

      <button type="button" className="botao-principal" onClick={ouvirCadencia}>
        ▶ Ouvir o tom ({acordesDaCadencia.map((a) => paraExibir(a.cifra)).join(' – ')})
      </button>
      <AvisoDeSom mostrarQuandoDesligado="Toque em um acorde ou no botão acima para ouvir." />

      <table className="campo">
        <thead>
          <tr>
            <th>Grau</th>
            <th>Acorde</th>
            <th>Função</th>
            <th><span className="so-leitor">Ouvir</span></th>
          </tr>
        </thead>
        <tbody>
          {campo.acordes.map((acorde) => (
            <tr key={acorde.posicao} className={`funcao-${acorde.funcao === 'tônica' ? 'tonica' : acorde.funcao}`}>
              <td className="grau">{paraExibir(tetrade ? acorde.grauTetrade : acorde.grauTriade)}</td>
              <td className="cifra">{paraExibir(tetrade ? acorde.cifraTetrade : acorde.cifraTriade)}</td>
              <td className="funcao">{acorde.funcao}</td>
              <td className="ouvir">
                <button
                  type="button"
                  className="botao-ouvir"
                  aria-label={`Ouvir ${tetrade ? acorde.cifraTetrade : acorde.cifraTriade}`}
                  onClick={() => ouvirAcorde(acorde.notas)}
                >
                  ▶
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="subtitulo-secao">Como tocar no {instrumento === 'violao' ? 'violão' : 'cavaquinho'}</h3>
      <ol className="trechos">
        {campo.acordes.map((acorde) => {
          const notas = tetrade ? acorde.notas : acorde.notas.slice(0, 3)
          const cifra = tetrade ? acorde.cifraTetrade : acorde.cifraTriade
          const desenho = desenharAcorde(notas, instrumento)
          return (
            <li key={acorde.posicao} className="trecho">
              <button
                type="button"
                className="acorde-do-trecho"
                aria-label={`Ouvir ${cifra}`}
                onClick={async () => {
                  if (!desenho) return
                  await motorDeSom.iniciar()
                  motorDeSom.pararTudo()
                  motorDeSom.tocarAlturas(alturasDoDesenho(desenho, instrumento))
                }}
              >
                <span className="cifra-grande">{paraExibir(cifra)}</span>
                <span className="grau-pequeno">{paraExibir(tetrade ? acorde.grauTetrade : acorde.grauTriade)}</span>
                {desenho && <DiagramaDeAcorde desenho={desenho} cifra={cifra} />}
                {desenho && <span className="desenho-texto">{desenhoEmTexto(desenho)}</span>}
              </button>
            </li>
          )
        })}
      </ol>
      <p className="explicacao pequena">Toque num desenho para ouvir essa posição. Mais posições e acordes na aba Acordes.</p>

      <p className="escala">
        Escala: {campo.escala.map((n) => nomeEmPortugues(n)).join(' · ')}
      </p>
    </section>
  )
}
