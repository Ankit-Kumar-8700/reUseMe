import { expect, it } from 'vitest'
import { flatten, part } from '../src/catalog/builder/blueprint'
import { projectDiagnostics } from '../src/exports/project-diagnostics'
import { renderSite, siteAssets, websiteSource } from '../src/exports/export'
import { importedContent, parseContentCsv } from '../src/project/content-csv'
import { flattenPages, sectionPages } from '../src/project/layout-conversion'
import { initialProject, projectSchema } from '../src/project/project'
import { elementSourceEdits, metadataSourceEdit } from '../src/project/source-metadata'
import { mergeSource } from '../src/project/source-merge'
import { moveCanvasElement, referencesTo } from '../src/catalog/builder/canvas'
import { convertPersonalLayout, personalLayer } from '../src/project/personal-layout'
import { portfolioDesign } from '../src/catalog/portfolio/template'
import { resumeDesign } from '../src/catalog/resume/template'
import { photographyDesign } from '../src/catalog/photography/template'
import { developerDesign } from '../src/catalog/developer/template'
import { creatorDesign } from '../src/catalog/creator/template'
import { checkFinalFiles } from '../src/exports/file-checks'
import { placePersonalElement } from '../src/project/personal-canvas'
import { readElementEntries } from '../src/catalog/elements/render'

it('merges independent edits and keeps overlapping edits for review', () => {
  const original = 'one\ntwo\nthree\n'
  expect(mergeSource(original, 'one\nnew\nthree\n', 'other\ntwo\nthree\n')).toBe('other\nnew\nthree\n')
  expect(mergeSource(original, 'one\nnew\nthree\n', 'one\nmanual\nthree\n')).toBeUndefined()
  const before = '<head><title>Site</title><meta name="description" content="Before"></head><main>Body</main>'
  expect(metadataSourceEdit(before, before.replace('Before', 'After'))).toEqual({ title: undefined, description: 'After' })
  expect(metadataSourceEdit(before, before.replace('Body', 'New body'))).toBeUndefined()
})

it('imports quoted CSV values as editable cards and validates invalid prices', () => {
  const raw = 'title,price,description\r\n"Tea, green",2.5,"First\nsecond"'
  expect(parseContentCsv(raw)[0].description).toBe('First\nsecond')
  const builder = importedContent(raw, 'products')
  expect(builder.insertedElements.map(({ kind }) => kind)).toEqual(['GRID5','CARD5'])
  expect(Object.values(builder.content)).toContainEqual(expect.objectContaining({ title: 'Tea, green', priceCents: 250 }))
  expect(() => importedContent('title,price\nA,free', 'products')).toThrow('numeric product price')
})

it('preserves linked sections when changing layout and prevents circular canvas moves', () => {
  const builder = flatten({ home: [
    part('SECTION', { title: 'Work' }, [part('HEAD2', { title: 'Case studies' }, [], 'case-studies')], 'work'),
    part('BTN1', { title: 'See work', url: '#case-studies' }, [], 'entry'),
  ] })
  const project = { ...initialProject, builder }
  expect(referencesTo(builder, 'work')).toEqual(['See work'])
  expect(moveCanvasElement(builder, 'work', 'home', { target: 'case-studies', position: 'inside' })).toBe(builder)
  const locked = { ...builder, elementEdits: { ...builder.elementEdits, work: { locked: true } } }
  expect(moveCanvasElement(locked, 'case-studies', 'home')).toBe(locked)
  const split = sectionPages(project, ['work'])
  expect(split.layout.pages).toHaveLength(2)
  expect(split.builder?.content.entry.destinationPage).toBe(split.layout.pages[1].id)
  const combined = projectSchema.parse(flattenPages(split))
  expect(combined.layout.pages).toHaveLength(1)
  expect(combined.builder?.content.entry.url).toBe('#case-studies')
  expect(combined.builder?.content.entry.destinationPage).toBeUndefined()
  expect(combined.builder?.insertedElements.find(({ id }) => id === 'case-studies')?.page).toBe('home')
})

it.each([
  ['portfolio', portfolioDesign], ['résumé', resumeDesign], ['photography', photographyDesign],
  ['developer', developerDesign], ['creator', creatorDesign],
] as const)('converts %s in both directions while retaining project edits', (_, design) => {
  const original = projectSchema.parse({ ...design(initialProject, true), name: 'My customized name' })
  const collapsed = projectSchema.parse(convertPersonalLayout(original))
  expect(collapsed.layout.pages).toHaveLength(1)
  expect(collapsed.name).toBe(original.name)
  const expanded = projectSchema.parse(convertPersonalLayout(collapsed))
  expect(expanded.layout).toEqual(original.layout)
  expect(personalLayer(expanded)?.model.insertedElements ?? []).toEqual(personalLayer(original)?.model.insertedElements ?? [])
  expect(projectSchema.parse(convertPersonalLayout(design(initialProject, false))).layout.pages.length).toBeGreaterThan(1)
})

it('moves a native element beside a sibling and rejects a drop inside its own subtree', () => {
  const project = photographyDesign(initialProject, false)
  const entries = readElementEntries(renderSite(project, { preview: true }))
  expect(placePersonalElement(project, entries, 'home', { id: 'photo-carousel' }, {
    target: 'photo-slide-coast', position: 'inside',
  })).toBe(project)
  const placed = projectSchema.parse(placePersonalElement(project, entries, 'home', { id: 'photo-intro' }, {
    target: 'photo-about', position: 'below',
  }))
  expect(placed.photography?.insertedElements.find(({ id }) => id === 'photo-intro')?.placement).toEqual({
    target: 'photo-about', position: 'below',
  })
  expect(renderSite(placed, { preview: true }).indexOf('id="photo-intro"')).toBeGreaterThan(
    renderSite(placed, { preview: true }).indexOf('id="photo-about"'))
  const portfolio = portfolioDesign(initialProject, false)
  const sections = readElementEntries(renderSite(portfolio, { preview: true }))
  const reordered = placePersonalElement(portfolio, sections, 'home', { id: 'section-about' }, { target: 'section-work', position: 'above' })
  const order = reordered.portfolio!.sections.map(({ key }) => key)
  expect(order.indexOf('about')).toBe(order.indexOf('work') - 1)
})

it('renames duplicate personal-page anchors during collapse and restores them on expansion', () => {
  const project = photographyDesign(initialProject, true)
  const model = project.photography!
  const edited = { ...project, photography: { ...model, elementEdits: {
    'photo-gallery': { anchor: 'featured' }, 'photo-about': { anchor: 'featured' },
  }, content: { ...model.content, 'photo-nav-studio': {
    ...model.content['photo-nav-studio'], destinationPage: 'photo-studio', url: '#featured',
  } } } }
  const collapsed = projectSchema.parse(convertPersonalLayout(edited))
  expect(collapsed.photography?.elementEdits?.['photo-about'].anchor).toBe('featured-2')
  expect(renderSite(collapsed)).toContain('href="#featured-2"')
  const expanded = projectSchema.parse(convertPersonalLayout(collapsed))
  expect(expanded.photography?.elementEdits?.['photo-about'].anchor).toBe('featured')
})

it('syncs simple element text and detects missing files in source overrides', async () => {
  const builder = flatten({ home: [part('HEAD1', { title: 'Original headline' }, [], 'intro')] })
  const files = await websiteSource({ ...initialProject, builder })
  const edited = files['index.html'].replace('Original headline', 'Changed &amp; retained')
  expect(elementSourceEdits(files['index.html'], edited)).toEqual([{ id: 'intro', key: 'title', value: 'Changed & retained' }])
  expect(elementSourceEdits(files['index.html'], edited.replace('<main', '<main class="manual"'))).toEqual([])
  expect(checkFinalFiles('html', { ...files, 'index.html': edited.replace('</main>', '<img src="assets/missing.png"></main>') },
    [], ['index.html'], files)).toEqual(expect.arrayContaining([
    expect.objectContaining({ path: 'index.html', severity: 'error', message: expect.stringContaining('missing.png') }),
    expect.objectContaining({ path: 'index.html', severity: 'warning', message: expect.stringContaining('alt') }),
  ]))
})

it('packages a favicon and publishes shared values and escaped site metadata', async () => {
  const favicon = { width: 1, height: 1, data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nxoAAAAASUVORK5CYII=' }
  const builder = flatten({ home: [
    part('HEAD1', { title: 'Original', siteBindings: { title: true } }, [], 'heading'),
    part('TEXT1', { text: 'Local copy' }, [], 'copy'),
  ] })
  const project = projectSchema.parse({ ...initialProject, builder, favicon, details: { headline: 'Shared value', about: 'Global copy' },
    name: '</script> example', siteUrl: 'https://example.com/' })
  expect(siteAssets(project).get(favicon.data)).toBe('assets/favicon.png')
  const home = (await websiteSource(project))['index.html']
  expect(home).toContain('<link rel="icon" href="assets/favicon.png">')
  expect(home).toContain('Shared value')
  expect(home).toContain('Local copy')
  expect(home).toContain('\\u003c/script> example')
  expect(home).not.toContain('Global copy')
})

it('reports duplicate anchors, external assets and contrast with their page locations', () => {
  const diagnostics = projectDiagnostics({
    ...initialProject, layout: { ...initialProject.layout, pages: initialProject.layout.pages.map((page) =>
      ({ ...page, design: { colors: { paper: '#ffffff', surface: '#ffffff', ink: '#eeeeee' } } })) },
    builder: flatten({ home: [
      part('HEAD1', { title: 'Title' }, [], 'title', { anchor: 'same-anchor' }),
      part('SECTION', { title: 'Section' }, [], 'section', { anchor: 'same-anchor' }),
      part('IMG1', { externalImageUrl: 'https://example.com/picture.webp' }, [], 'external-photo'),
    ] }),
  })
  expect(diagnostics).toEqual(expect.arrayContaining([
    expect.objectContaining({ page: 'home', anchor: 'same-anchor', message: expect.stringContaining('repeats the anchor') }),
    expect.objectContaining({ page: 'home', anchor: 'external-photo', message: expect.stringContaining('external host') }),
    expect.objectContaining({ page: 'home', message: expect.stringContaining('contrast') }),
  ]))
})

it.each(['flask', 'fastapi'] as const)('exports configured Python forms and page windows for %s', async (stack) => {
  const builder = flatten({ home: [
    part('FORM1', { localForm: true, fields: [{ id: 'example-password', type: 'text', password: true, label: 'Sample',
      limit: 80, placeholder: '', help: '', options: [], required: true }] }, [], 'local-form'),
    part('GRID5', { title: 'Entries', search: false, filters: false, serverPagination: true }, [part('CARD1'), part('CARD1'), part('CARD1')], 'rows', { pageSize: 2 }),
  ] })
  const files = await websiteSource({ ...initialProject, stack, builder })
  const config = JSON.parse(files['site_app/site.json'])
  expect(config.forms['local-form']['example-password']).toEqual({ kind: 'password', required: true, limit: 80 })
  expect(config.pagination['index.html'].rows).toEqual({ count: 3, size: 2, anchor: 'rows' })
  expect(files['templates/index.html']).toContain('{% if windows["rows"].start <= 2 < windows["rows"].end %}')
  const staticFiles = await websiteSource({ ...initialProject, stack: 'html', builder })
  expect(staticFiles['index.html']).not.toContain('type="password"')
})
