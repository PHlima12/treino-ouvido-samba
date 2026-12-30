import { motorDeSom, type Instrumento } from './motorDeSom'
import { useInstrumento } from './useEstadoDoSom'

const OPCOES: { id: Instrumento; rotulo: string }[] = [
  { id: 'violao', rotulo: '🎸 Violão' },
  { id: 'cavaquinho', rotulo: '🪕 Cavaquinho' },
]

export default function SeletorDeInstrumento() {
  const instrumento = useInstrumento()
  return (
    <div className="seletor-instrumento" role="group" aria-label="Instrumento">
      {OPCOES.map((opcao) => (
        <button
          key={opcao.id}
          type="button"
          className={instrumento === opcao.id ? 'ativo' : ''}
          aria-pressed={instrumento === opcao.id}
          onClick={() => motorDeSom.trocarInstrumento(opcao.id)}
        >
          {opcao.rotulo}
        </button>
      ))}
    </div>
  )
}
