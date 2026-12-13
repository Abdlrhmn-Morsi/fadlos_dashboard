import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  worker: { format: 'es', rollupOptions: { output: { entryFileNames: 'push-worker.js' } } },
  plugins: [
    react(),
    tailwindcss(),
  ],
})
