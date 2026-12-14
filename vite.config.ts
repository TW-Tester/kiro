import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/micro-blog',
  server: {
    allowedHosts: true,
    host: true,
    port: 5173,
  },
  build: {
    chunkSizeWarningLimit: 1200,
    sourcemap: true
  }
})