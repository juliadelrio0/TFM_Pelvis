import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // react(): permite usar JSX y recargar componentes al guardar.
  // tailwindcss(): genera el CSS de las clases de Tailwind que usamos.
  plugins: [react(), tailwindcss()],
})
