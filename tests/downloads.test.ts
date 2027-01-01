import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { downloadDesign } from '../src/catalog/downloads/template'
import { storeProducts } from '../src/catalog/builder/store-model'
import { readElementEntries } from '../src/catalog/elements/render'
import { builderPalette } from '../src/catalog/builder/model'
import { initialProject, projectSchema } from '../src/project/project'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'

test('Digital Downloads uses reusable elements in each layout and keeps product edits linked', () => {
  for (const multipage of [false, true]) {
    const project = projectSchema.parse(downloadDesign(initialProject, multipage))
    const builder = project.builder!
    const rendered = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id, preview: true }))
    const entries = rendered.flatMap(readElementEntries)
    expect(entries.map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV6', 'HERO7', 'BROWSE1', 'GRID3', 'GRID5', 'CARD12', 'OVR1', 'CAR4', 'PRC2', 'INFO5', 'INFO10', 'FOOT1', 'SIDE7', 'CHECKOUT', 'UTL8',
    ]))
    expect(project.layout.pages).toHaveLength(multipage ? 9 : 1)
    expect(storeProducts(builder).size).toBe(6)
    for (const markup of rendered) {
      expect(markup.match(/class="builder-block"/g)?.length).toBeGreaterThanOrEqual(7)
      expect(markup).toContain('data-ambient="beams"')
      expect(markup).toContain('Search packs in navigation')
      expect(markup).toContain('Account demo')
    }
    expect(entries.some(({ kind }) => kind === 'BG9')).toBe(false)
    project.layout.pages[0].design!.ambient = 'none'
    expect(renderSite(project)).toContain('data-ambient="none"')
    expect(rendered[0]).toContain('data-comparison-highlight')
    builder.content['downloads-pack-orbit'].title = 'Updated workspace bundle'
    builder.content['downloads-pack-orbit'].priceCents = 2899
    const updated = renderSite(project, { pageId: multipage ? 'downloads-item-orbit' : 'home' })
    expect(updated).toContain('Updated workspace bundle')
    expect(updated).toContain('$28.99')
    if (multipage) expect(updated).toMatch(/<title>Updated workspace bundle/)
  }
}, 15000)

test('downloads ship the catalog alternate tones and search survives a deleted preview', () => {
  expect(builderPalette({ builderTheme: 'downloads', theme: 'mint' })).toMatchObject({
    paper: '#faf9ff', ink: '#17132b', primary: '#6d28d9', accent: '#0e7490',
  })
  expect(builderPalette({ builderTheme: 'downloads', theme: 'ink' })).toMatchObject({
    paper: '#06130f', ink: '#e8fff6', primary: '#34d399', accent: '#f472b6',
  })
  const project = downloadDesign(initialProject, false)
  project.builder!.elementEdits['downloads-preview-signal'] = { removed: true }
  const html = renderSite(project, { preview: true })
  expect(html).not.toContain('data-catalog-open="downloads-preview-signal-glow"')
  expect(html).toMatch(/<a href="#downloads-pack-signal"[^>]*>Signal Icons<\/a>/)
})

test('each Digital Downloads ZIP contains previews, license notices and the public sample only', async () => {
  for (const stack of exportStacks) {
    const project = downloadDesign({ ...initialProject, stack }, true)
    const archive = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const paths = Object.keys(archive.files)
    expect(paths.some((path) => /\/assets\/builder\/image-\d+\.webp$/.test(path))).toBe(true)
    expect(paths.some((path) => path.endsWith('/licenses/Sora.txt'))).toBe(true)
    expect(paths.some((path) => path.endsWith('/licenses/Inter.txt'))).toBe(true)
    expect(paths.filter((path) => /\/field-notes-sample\.txt$/.test(path)).length).toBeGreaterThan(0)
    expect(paths.some((path) => /\.(fig|zip)$/.test(path))).toBe(false)
    if (stack === 'react-ts') {
      const table = paths.find((path) => path.endsWith('/block-downloads-licenses.tsx'))!
      expect(await archive.file(table)!.async('string')).toContain('colSpan={4}')
    }
    const readme = await archive.file(paths.find((path) => path.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Keep paid files outside the public asset directory')
  }
}, 25000)
