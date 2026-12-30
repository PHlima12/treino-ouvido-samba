import { describe, expect, it } from 'vitest'
import { abertoDentroDeOutroApp, ajudaDoMicrofone, identificarAparelho } from './ajudaDoMicrofone'

const SAFARI_IPHONE = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  pontosDeToque: 5,
}
const CHROME_IPHONE = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  pontosDeToque: 5,
}
const INSTAGRAM_IPHONE = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0',
  pontosDeToque: 5,
}
const WEBVIEW_IPHONE = {
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  pontosDeToque: 5,
}
const IPAD = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  pontosDeToque: 5,
}
const CHROME_ANDROID = {
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  pontosDeToque: 5,
}
const WEBVIEW_ANDROID = {
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36',
  pontosDeToque: 5,
}

describe('aparelho', () => {
  it('reconhece iPhone, iPad e Android', () => {
    expect(identificarAparelho(SAFARI_IPHONE)).toBe('iphone')
    expect(identificarAparelho(IPAD)).toBe('iphone')
    expect(identificarAparelho(CHROME_ANDROID)).toBe('android')
    expect(identificarAparelho({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', pontosDeToque: 0 })).toBe('outro')
  })
})

describe('aberto dentro de outro app', () => {
  it('Safari e Chrome do iPhone são navegadores de verdade', () => {
    expect(abertoDentroDeOutroApp(SAFARI_IPHONE)).toBeNull()
    expect(abertoDentroDeOutroApp(CHROME_IPHONE)).toBeNull()
    expect(abertoDentroDeOutroApp(CHROME_ANDROID)).toBeNull()
  })

  it('reconhece Instagram pelo nome', () => {
    expect(abertoDentroDeOutroApp(INSTAGRAM_IPHONE)).toBe('Instagram')
  })

  it('navegador interno desconhecido também é detectado', () => {
    expect(abertoDentroDeOutroApp(WEBVIEW_IPHONE)).toBe('outro aplicativo')
    expect(abertoDentroDeOutroApp(WEBVIEW_ANDROID)).toBe('outro aplicativo')
  })
})

describe('ajuda', () => {
  it('iPhone com Safari bloqueado: passos do Safari ("aA" → Ajustes do Site)', () => {
    const ajuda = ajudaDoMicrofone('bloqueado', SAFARI_IPHONE)
    expect(ajuda.titulo).toContain('Safari')
    expect(ajuda.passos[0]).toContain('Ajustes do Site')
    expect(ajuda.passos.join(' ')).toContain('Ajustes do iPhone')
  })

  it('dentro do Instagram: manda abrir no Safari', () => {
    const ajuda = ajudaDoMicrofone('bloqueado', INSTAGRAM_IPHONE)
    expect(ajuda.titulo).toContain('Instagram')
    expect(ajuda.passos[0]).toContain('Abrir no Safari')
  })

  it('Android bloqueado: passos do Chrome', () => {
    expect(ajudaDoMicrofone('bloqueado', CHROME_ANDROID).passos.join(' ')).toContain('Apps → Chrome')
  })

  it('microfone ocupado por outro app', () => {
    expect(ajudaDoMicrofone('ocupado', SAFARI_IPHONE).titulo).toContain('outro app')
  })

  it('todo motivo tem título e pelo menos um passo', () => {
    for (const motivo of ['bloqueado', 'dentro-de-outro-app', 'ocupado', 'sem-microfone', 'sem-suporte', 'outro'] as const) {
      const ajuda = ajudaDoMicrofone(motivo, SAFARI_IPHONE)
      expect(ajuda.titulo.length).toBeGreaterThan(0)
      expect(ajuda.passos.length).toBeGreaterThan(0)
    }
  })
})
