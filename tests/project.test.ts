import JSZip from 'jszip'
import { afterEach, expect, it } from 'vitest'
import { initialProject, projectSchema, saveTemplate, useProject } from '../src/project/project'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'
import { createZip, renderSite, websiteSource } from '../src/exports/export'

afterEach(() => useProject.setState({ project: initialProject, past: [], future: [] }))

it('starts with one blank page and undoes project edits', () => {
  const store = useProject.getState()
  expect(store.project.layout.pages.map(({ title }) => title)).toEqual(['Home'])
  store.edit((project) => ({ ...project, name: 'My site' }))
  expect(useProject.getState().project.name).toBe('My site')
  store.undo()
  expect(useProject.getState().project).toBe(initialProject)
  store.redo()
  expect(useProject.getState().project.name).toBe('My site')
})

it('round-trips a blank site and its reusable page settings', async () => {
  const current = saveTemplate({ ...initialProject, name: 'Sample website' }, 'My starting layout', 'template-example')
  const { bytes, filename } = await saveProjectFile(current)
  expect(filename).toBe('untitled-website.siteproject')
  const restored = await openProjectFile(new Blob([Uint8Array.from(bytes)]))
  expect(restored).toEqual(current)
  expect(restored.templates[0].design.name).toBe('Sample website')
})

it('rejects the previous project format and element data', async () => {
  const zip = new JSZip()
  zip.file('project.json', JSON.stringify({ format: 'reuseme/siteproject/1', project: { version: 8 }, images: [] }))
  const bytes = await zip.generateAsync({ type: 'arraybuffer', compression: 'STORE' })
  await expect(openProjectFile(new Blob([bytes]))).rejects.toThrow('before the catalog reset')
  expect(projectSchema.safeParse({ ...initialProject, layout: {
    ...initialProject.layout, pages: [{ ...initialProject.layout.pages[0], sections: [] }],
  } }).success).toBe(false)
})

it('escapes page data and exports nested navigation and metadata', async () => {
  const project = { ...initialProject, siteUrl: 'https://example.test/', layout: {
    ...initialProject.layout,
    pages: [...initialProject.layout.pages, { id: 'info', slug: 'info', title: '<Info>', description: 'Information', inNavigation: true }],
  } }
  const preview = renderSite(project, { preview: true })
  expect(preview).toContain('&lt;Info&gt;')
  expect(preview).toContain('data-page="info"')
  const files = await websiteSource(project)
  expect(files['index.html']).toContain('href="pages/info.html"')
  expect(files['pages/info.html']).toContain('href="../index.html"')
  expect(files['sitemap.xml']).toContain('https://example.test/pages/info.html')
  const archive = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
  expect(archive.file('untitled-website/pages/info.html')).toBeTruthy()
  expect(archive.file('untitled-website/scripts/interactions.js')).toBeNull()
})
