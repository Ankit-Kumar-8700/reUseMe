import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { developerDesign } from '../src/catalog/developer/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { renderSite, websiteSource, createZip } from '../src/exports/export'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'
import { applyDesign, initialProject, saveTemplate, updatePage } from '../src/project/project'

it('composes the Developer Portfolio out of editable catalog elements', () => {
  const project = developerDesign(initialProject, false)
  const html = renderSite(project, { preview: true })
  const entries = readElementEntries(html)
  for (const kind of ['NAV1', 'HERO1', 'TEXT5', 'GRID1', 'OVR6', 'GRID5', 'CARD12', 'INFO3', 'INFO4', 'CARD9', 'FORM1', 'FOOT2', 'BTN4']) {
    expect(entries.some((entry) => entry.kind === kind)).toBe(true)
  }
  expect(entries.find((entry) => entry.id === 'developer-terminal')?.parent).toBe('developer-hero')
  expect(entries.some((entry) => entry.binding === 'booking-field:developer-contact:email')).toBe(true)
  expect(html.includes('data-dev-copy="avery@example.com"')).toBe(true)
  expect(html.includes('data-endpoint=')).toBe(false)
  expect(html.includes('data-dev-scramble')).toBe(true)
  expect(html.includes('data-typing-mode="cycle"')).toBe(true)
  project.developer!.insertedElements.push({ id: 'another-hero', page: 'home', kind: 'HERO1' })
  project.developer!.content['another-hero'] = { title: 'Secondary hero', scramble: false }
  const withTwoHeroes = renderSite(project)
  expect(withTwoHeroes.match(/<h1[ >]/g)).toHaveLength(1)
  expect(withTwoHeroes).toContain('<h2>Secondary hero</h2>')
  project.developer!.elementEdits = { 'developer-hero': { removed: true } }
  expect(renderSite(project)).toContain('<h1>Secondary hero</h1>')
  expect(developerDesign(initialProject, false, true).developer?.insertedElements).toEqual([])
})

it('preserves Developer Portfolio customization and exports standalone files for each stack', async () => {
  const project = developerDesign(initialProject, true)
  project.developer!.content['developer-project-signal'].title = 'Custom observability project'
  project.developer!.content['developer-contact'].endpoint = 'https://developer.example.test/contact'
  const draft = saveTemplate(project, 'Developer draft', 'developer-draft')
  const { bytes } = await saveProjectFile(draft)
  const saved = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
  const restored = updatePage(applyDesign(initialProject, saved.templates[0].design), 'developer-project-signal-page',
    (page) => ({ ...page, slug: 'signal-case-study' }))
  expect(renderSite(restored)).toContain('pages/work.html#developer-projects')
  expect(renderSite(restored, { pageId: 'developer-work-page' })).toContain('Custom observability project')
  expect(renderSite(restored, { pageId: 'developer-work-page' })).toContain('signal-case-study.html#content')
  expect(renderSite(restored, { pageId: 'developer-notes-page' })).toContain('article-empty.html#content')
  const detail = renderSite(restored, { pageId: 'developer-project-signal-page' })
  expect(detail.match(/<h1[ >]/g)).toHaveLength(1)
  expect(detail).toContain('work.html#content')
  expect(renderSite(restored, { pageId: 'developer-contact-page' })).toContain('data-endpoint="https://developer.example.test/contact"')
  const zip = await JSZip.loadAsync((await createZip(restored)).bytes, { checkCRC32: true })
  const keys = Object.keys(zip.files)
  expect(keys.some((path) => path.endsWith('/assets/developer/signal.jpg'))).toBe(true)
  expect(keys.some((path) => path.endsWith('/assets/developer/jetbrains-mono.woff2'))).toBe(true)
  expect(keys.filter((path) => /\/pages\/(signal-case-study|project-(schema|workbench)|article-(empty|api|logs))\.html$/.test(path))).toHaveLength(6)
  const script = keys.find((path) => path.endsWith('/scripts/developer.js'))!
  const runtime = await zip.file(script)!.async('string')
  expect(() => new Function(runtime)).not.toThrow()
  for (const stack of ['react-js', 'react-ts', 'flask', 'fastapi'] as const) {
    const files = await websiteSource({ ...restored, stack })
    expect(files[stack.startsWith('react') ? 'src/portfolio.js' : 'static/scripts/developer.js']).toContain('startDeveloper')
  }
})
