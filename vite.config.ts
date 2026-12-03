import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base fixa: o site vive em https://1barizon.github.io/planejador-periodo/
export default defineConfig({
  plugins: [react()],
  base: '/planejador-periodo/',
})
