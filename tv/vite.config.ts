import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Served at tampamixtape.com/tv: the main site's Vercel build runs this build
// and ships the output inside its own dist folder (see frontend/package.json).
export default defineConfig({
  base: '/tv/',
  plugins: [react(), tailwindcss()],
  server: { port: 5175 },
  preview: { port: 5175 },
  build: { outDir: process.env.TV_OUT_DIR || 'dist', emptyOutDir: true },
})
