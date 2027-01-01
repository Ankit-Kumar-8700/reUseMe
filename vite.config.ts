import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { rollupOptions: {
    input: { landing: 'index.html', studio: 'studio/index.html' },
    output: {
      manualChunks(id, { getModuleInfo }) {
        const asset = /\/src\/catalog\/([^/]+)\/assets\/(.+)\?inline$/.exec(id)
        if (!asset) return
        const [, catalog, filename] = asset
        return (getModuleInfo(id)?.code?.length ?? 0) >= 130_000
          ? 'catalog-' + catalog + '-' + filename.replace(/[^a-z0-9-]/gi, '-')
          : 'catalog-' + catalog + '-media'
      },
    },
  } },
  test: { css: { include: [/\.css\?raw/, /site\.css/] } },
})
