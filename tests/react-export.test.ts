import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { createZip, websiteSource } from '../src/exports/export'
import { initialProject } from '../src/project/project'

it('exports a blank React/Vite project with matching dependency locks', async () => {
  const files = await websiteSource({ ...initialProject, stack: 'react-js' })
  expect(files['src/pages/index.jsx']).toContain('Home')
  expect(files['src/components/SiteLayout.jsx']).toBeTruthy()
  const manifest = JSON.parse(files['package.json'])
  const lock = JSON.parse(files['package-lock.json'])
  expect(lock.packages[''].dependencies).toEqual(manifest.dependencies)
})

it('exports TypeScript pages and public assets with relative links', async () => {
  const image = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lXcAAAAASUVORK5CYII='
  const layout = { ...initialProject.layout, pages: [
    ...initialProject.layout.pages, { id: 'notes', slug: 'notes', title: 'Notes', description: '', inNavigation: true },
  ] }
  const { bytes } = await createZip({ ...initialProject, stack: 'react-ts', layout,
    logo: { data: `data:image/png;base64,${image}`, width: 1, height: 1 },
  })
  const zip = await JSZip.loadAsync(bytes)
  const read = (path: string) => zip.file(`untitled-website/${path}`)!.async('string')
  expect(await read('src/pages/notes.tsx')).toContain('../assets/logo.png')
  expect(await read('pages/notes.html')).toContain('../src/main.tsx')
  expect(await zip.file('untitled-website/public/assets/logo.png')!.async('base64')).toBe(image)
})
