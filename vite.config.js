import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { imagetools } from 'vite-imagetools'
import seo from './vite/seo.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), imagetools(), seo()],
  // Duas páginas: o site e o painel da casa (/admin/).
  build: { rolldownOptions: { input: { index: 'index.html', admin: 'admin/index.html' } } },
})
