import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { createZip, websiteSource } from '../src/exports/export'
import { initialProject } from '../src/project/project'

it.each(['flask', 'fastapi'] as const)('packages the %s blank site with page routes and local instructions', async (stack) => {
  const layout = { ...initialProject.layout, pages: [
    ...initialProject.layout.pages, { id: 'info', slug: 'info', title: 'Info', description: '', inNavigation: true },
  ] }
  const { bytes } = await createZip({ ...initialProject, stack, layout })
  const zip = await JSZip.loadAsync(bytes)
  const read = (path: string) => zip.file(`untitled-website/${path}`)!.async('string')
  expect(JSON.parse(await read('site_app/site.json')).pages).toEqual([
    { route: '/', template: 'index.html' }, { route: '/pages/info.html', template: 'pages/info.html' },
  ])
  expect(await read('templates/pages/info.html')).toContain('../static/styles/site.css')
  expect(await read('README.md')).toContain(stack === 'flask' ? 'python -m flask' : 'python -m uvicorn')
  expect(zip.file('untitled-website/site_app/forms.py')).toBeNull()
})

it('preserves authored braces as literal text in a generated Jinja page', async () => {
  const files = await websiteSource({ ...initialProject, stack: 'flask', name: 'Braces {{ sample }}' })
  expect(files['templates/index.html']).toContain('Braces &#123;&#123; sample &#125;&#125;')
})
