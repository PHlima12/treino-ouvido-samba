/**
 * Mensagens de ajuda quando o microfone não liga, com os passos certos
 * para o aparelho e o navegador de quem está usando.
 */

export type Aparelho = 'iphone' | 'android' | 'outro'

export type MotivoDoErro = 'bloqueado' | 'dentro-de-outro-app' | 'ocupado' | 'sem-microfone' | 'sem-suporte' | 'outro'

export interface AjudaDoMicrofone {
  titulo: string
  passos: string[]
}

export interface Navegador {
  userAgent: string
  /** iPad novo se apresenta como Mac, mas tem tela de toque. */
  pontosDeToque: number
}

export function identificarAparelho({ userAgent, pontosDeToque }: Navegador): Aparelho {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'iphone'
  if (/Macintosh/.test(userAgent) && pontosDeToque > 1) return 'iphone' // iPad com iPadOS
  if (/Android/.test(userAgent)) return 'android'
  return 'outro'
}

const APPS_CONHECIDOS: [RegExp, string][] = [
  [/Instagram/, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/WhatsApp/, 'WhatsApp'],
  [/GSA\//, 'app do Google'],
  [/Line\//, 'Line'],
  [/Twitter/, 'X (Twitter)'],
  [/TikTok|musical_ly|BytedanceWebview/, 'TikTok'],
  [/Telegram/, 'Telegram'],
  [/LinkedInApp/, 'LinkedIn'],
]

/**
 * O site foi aberto dentro de outro aplicativo (navegador interno)?
 * Devolve o nome do app quando dá para saber, "outro aplicativo" quando é
 * um navegador interno desconhecido, ou null quando é um navegador de verdade.
 */
export function abertoDentroDeOutroApp(navegador: Navegador): string | null {
  const { userAgent } = navegador
  for (const [padrao, nome] of APPS_CONHECIDOS) if (padrao.test(userAgent)) return nome
  if (identificarAparelho(navegador) === 'iphone') {
    // No iPhone, Safari, Chrome, Firefox e Edge se identificam; navegadores internos de apps não têm "Safari/".
    const navegadorConhecido = /Safari\/|CriOS|FxiOS|EdgiOS/.test(userAgent)
    if (!navegadorConhecido) return 'outro aplicativo'
  }
  if (identificarAparelho(navegador) === 'android' && /; wv\)/.test(userAgent)) return 'outro aplicativo'
  return null
}

export function ajudaDoMicrofone(motivo: MotivoDoErro, navegador: Navegador): AjudaDoMicrofone {
  const aparelho = identificarAparelho(navegador)
  const app = abertoDentroDeOutroApp(navegador)

  if (motivo === 'dentro-de-outro-app' || (app && (motivo === 'bloqueado' || motivo === 'sem-suporte'))) {
    const nomeDoNavegador = aparelho === 'iphone' ? 'Safari' : aparelho === 'android' ? 'Chrome' : 'navegador'
    return {
      titulo: `O app foi aberto dentro do ${app ?? 'outro aplicativo'}, que não libera o microfone.`,
      passos: [
        `Abra este mesmo endereço no ${nomeDoNavegador}: toque no menu (··· ou o ícone de compartilhar) e escolha "Abrir no ${nomeDoNavegador}".`,
        'Ou copie o endereço e cole no ' + nomeDoNavegador + '.',
        'Lá, toque em Gravar e em "Permitir".',
      ],
    }
  }

  if (motivo === 'bloqueado') {
    if (aparelho === 'iphone') {
      return {
        titulo: 'O Safari bloqueou o microfone para este site.',
        passos: [
          'Toque em "aA" (ou no ícone à esquerda do endereço) → "Ajustes do Site" → Microfone → "Permitir".',
          'Se não aparecer: abra os Ajustes do iPhone → Apps → Safari (em iPhones mais antigos, Ajustes → Safari) → Microfone → "Perguntar" ou "Permitir".',
          'Volte aqui, recarregue a página, toque em Gravar e em "Permitir".',
        ],
      }
    }
    if (aparelho === 'android') {
      return {
        titulo: 'O navegador bloqueou o microfone para este site.',
        passos: [
          'Toque no ícone à esquerda do endereço (cadeado ou ajustes) → Permissões → Microfone → "Permitir".',
          'Se não aparecer: Configurações do Android → Apps → Chrome → Permissões → Microfone → "Permitir".',
          'Volte aqui, recarregue a página, toque em Gravar e em "Permitir".',
        ],
      }
    }
    return {
      titulo: 'O navegador bloqueou o microfone para este site.',
      passos: [
        'Clique no ícone à esquerda do endereço e permita o microfone para este site.',
        'Recarregue a página e toque em Gravar de novo.',
      ],
    }
  }

  if (motivo === 'ocupado') {
    return {
      titulo: 'O microfone está sendo usado por outro app.',
      passos: [
        'Encerre ligações, gravadores de voz ou outras abas que estejam usando o microfone.',
        'Toque em Gravar de novo.',
      ],
    }
  }

  if (motivo === 'sem-microfone') {
    return { titulo: 'Nenhum microfone encontrado neste aparelho.', passos: ['Conecte um microfone (ou fone com microfone) e tente de novo.'] }
  }

  if (motivo === 'sem-suporte') {
    return {
      titulo: 'Este navegador não deixa usar o microfone aqui.',
      passos: [
        aparelho === 'iphone' ? 'Abra o app no Safari.' : 'Abra o app no Chrome ou outro navegador atualizado.',
        'Confira se o endereço começa com https://.',
      ],
    }
  }

  return { titulo: 'Não foi possível ligar o microfone.', passos: ['Recarregue a página e tente de novo.'] }
}
