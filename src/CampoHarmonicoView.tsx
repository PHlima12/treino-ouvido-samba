import { useState } from 'react'
import {
  campoHarmonico,
  nomeEmPortugues,
  paraExibir,
  TONICAS_MAIORES,
  TONICAS_MENORES,
  type Modo,
} from './teoria/campoHarmonico'

const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: 'maior', rotulo: 'Maior' },
  { valor: 'menor-natural', rotulo: 'Menor natural' },
  { valor: 'menor-harmonico', rotulo: 'Menor harmônico' },
]

export default function CampoHarmonicoView() {
  const [modo, setModo] = useState<Modo>('maior')
  const [tonica, setTonica] = useState('C')
  const [tetrade, setTetrade] = useState(false)

  const tonicas = modo === 'maior' ? TONICAS_MAIORES : TONICAS_MENORES
  // Ao trocar de modo, algumas tônicas mudam de nome (Db maior ↔ C# menor).
  const tonicaValida = (tonicas as readonly string[]).includes(tonica) ? tonica : 'C'
  const campo = campoHarmonico(tonicaValida, modo)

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

      <table className="campo">
        <thead>
          <tr>
            <th>Grau</th>
            <th>Acorde</th>
            <th>Função</th>
          </tr>
        </thead>
        <tbody>
          {campo.acordes.map((acorde) => (
            <tr key={acorde.posicao} className={`funcao-${acorde.funcao === 'tônica' ? 'tonica' : acorde.funcao}`}>
              <td className="grau">{paraExibir(tetrade ? acorde.grauTetrade : acorde.grauTriade)}</td>
              <td className="cifra">{paraExibir(tetrade ? acorde.cifraTetrade : acorde.cifraTriade)}</td>
              <td className="funcao">{acorde.funcao}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="escala">
        Escala: {campo.escala.map((n) => nomeEmPortugues(n)).join(' · ')}
      </p>
    </section>
  )
}
