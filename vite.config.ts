import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // En Windows los cambios de archivos no llegan al contenedor sin sondeo.
    watch: process.env.VITE_POLLING ? { usePolling: true } : undefined,
  },
})
