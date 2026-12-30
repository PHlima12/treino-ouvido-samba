import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// "base" relativo: o site funciona tanto em
// https://<usuario>.github.io/treino-ouvido-samba/ quanto localmente.
export default defineConfig({
  plugins: [react()],
  base: './',
})
