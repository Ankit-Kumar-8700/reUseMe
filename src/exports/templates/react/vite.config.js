import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { existsSync, readdirSync } from 'node:fs'

const root = new URL('./', import.meta.url)
const pages = new URL('./pages/', root)
const input = [fileURLToPath(new URL('index.html', root))]
if (existsSync(pages)) {
  input.push(...readdirSync(pages).filter((name) => name.endsWith('.html'))
    .map((name) => fileURLToPath(new URL(name, pages))))
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  base: './',
  build: isSsrBuild ? {} : { rollupOptions: { input } },
}))
