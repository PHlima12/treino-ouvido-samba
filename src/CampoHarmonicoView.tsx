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
import SequenciaDoTom from './acordes/SequenciaDoTom'
import SequenciaDeSamba from './acordes/SequenciaDeSamba'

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
      <SequenciaDoTom tonica={tonicaValida} modo={modo} tetrade={tetrade} />
      <p className="explicacao pequena">Toque num desenho para ouvir essa posição. Mais posições e acordes na aba Acordes.</p>

      {modo === 'maior' && (
        <>
          <h3 className="subtitulo-secao">Sequência de {nomeEmPortugues(tonicaValida)} maior</h3>
          <p className="explicacao pequena">
            As 3 linhas da sequência do tom, como nas tabelas de samba. O número na bolinha é o dedo.
          </p>
          <SequenciaDeSamba tonica={tonicaValida} />
        </>
      )}

      <p className="escala">
        Escala: {campo.escala.map((n) => nomeEmPortugues(n)).join(' · ')}
      </p>
    </section>
  )
}
