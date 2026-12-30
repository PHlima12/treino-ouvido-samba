import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// "base" relativo: o site funciona em qualquer endereço (Netlify, GitHub Pages ou local).
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  plugins: [
    react(),
    // App instalável e que funciona sem internet:
    // - guarda no celular os arquivos do app na primeira visita;
    // - guarda os sons de violão/cavaquinho na primeira vez que tocam;
    // - atualiza sozinho quando há versão nova (na próxima abertura com internet).
    VitePWA({
      registerType: 'autoUpdate',
      // O registro é feito em main.tsx, para não dar erro onde o modo offline é bloqueado.
      injectRegister: false,
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Treino de Ouvido · Samba',
        short_name: 'Treino Samba',
        description: 'Aprenda a tirar música de ouvido pelo campo harmônico, no violão e no cavaquinho.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6f1e7',
        theme_color: '#1f3a2e',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // O reconhecedor de letra (grande) não entra na instalação: é guardado quando for usado.
        globIgnores: ['**/transcrever.worker-*.js', '**/ort-wasm-*'],
        runtimeCaching: [
          {
            // Reconhecedor de letra e o motor que o executa: guardados na primeira vez que forem usados.
            urlPattern: ({ url }) => /transcrever\.worker-|ort-wasm-/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'reconhecedor-de-letra', expiration: { maxEntries: 10 } },
          },
          {
            // Amostras de som (banco FluidR3, na pasta sons/): uma vez baixadas, não mudam.
            urlPattern: ({ url }) => url.pathname.includes('/sons/') || url.hostname === 'gleitz.github.io',
            handler: 'CacheFirst',
            options: {
              cacheName: 'sons-dos-instrumentos',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
