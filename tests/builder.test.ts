import { expect, test } from 'vitest'
import JSZip from 'jszip'
import { parse } from 'parse5'
import { appendCombination, duplicateBuilderPage, saveBuilderCombination } from '../src/catalog/builder/combinations'
import { builderSchema, emptyBuilder, starterValue } from '../src/catalog/builder/model'
import { insertableKinds, type InsertedElement } from '../src/catalog/elements/model'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, renderSite } from '../src/exports/export'
import { publicDirectory } from '../src/exports/export-stacks'
import { pageFile } from '../src/project/layout'
import { initialProject, projectSchema, saveTemplate, type Project } from '../src/project/project'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'

test('positioned process steps follow visible order and keep explicit number overrides', () => {
  const insertedElements: InsertedElement[] = [
    { id: 'sequence', page: 'home', kind: 'INFO5' },
    { id: 'original-first', page: 'home', kind: 'STEP', parent: 'sequence' },
    { id: 'original-last', page: 'home', kind: 'STEP', parent: 'sequence' },
    { id: 'before-first', page: 'home', kind: 'STEP', placement: { target: 'original-first', position: 'above' } },
    { id: 'after-first', page: 'home', kind: 'STEP', placement: { target: 'original-first', position: 'below' } },
    { id: 'beside-first', page: 'home', kind: 'STEP', placement: { target: 'original-first', position: 'right' } },
    { id: 'inside-track', page: 'home', kind: 'STEP', placement: { target: 'sequence', position: 'inside' } },
  ]
  const builder = { ...emptyBuilder, insertedElements,
    elementEdits: { 'beside-first': { hidden: true } },
    content: { 'original-last': { figure: 14 } },
  }
  const html = renderSite({ ...initialProject, builder })
  for (const [id, number] of [
    ['before-first', '01'], ['original-first', '02'], ['after-first', '03'],
    ['original-last', '14'], ['inside-track', '05'],
  ]) {
    expect(html).toMatch(new RegExp(`id="${id}"[^>]*>\\s*<span[^>]*>${number}</span>`))
  }
  expect(html).not.toContain('id="beside-first"')
})

test('every available element renders a selectable editable node on a blank page', () => {
  const insertedElements = insertableKinds.map((kind) => ({ id: 'test-' + kind.toLowerCase(), kind, page: 'home' }))
  const builder = { ...emptyBuilder, insertedElements }
  expect(builderSchema.safeParse(builder).success).toBe(true)
  const entries = readElementEntries(renderSite({ ...initialProject, builder }, { preview: true }))
  expect(entries.map(({ id }) => id)).toEqual(expect.arrayContaining(insertedElements.map(({ id }) => id)))
})

test('blank compositions preserve shared navigation, nested placement and link targets in every ZIP stack', async () => {
  const contact = { id: 'contact', title: 'Contact', slug: 'contact', inNavigation: true, description: '' }
  const insertedElements: InsertedElement[] = [
    { id: 'nav-bar', page: 'home', kind: 'NAV3' },
    { id: 'nav-cta', page: 'home', kind: 'BTN1', placement: { target: 'nav-bar', position: 'inside' } },
    { id: 'hero', page: 'home', kind: 'HERO1' },
    { id: 'heading', page: 'home', parent: 'hero', kind: 'HEAD1' },
    { id: 'feature', page: 'home', kind: 'CARD2', placement: { target: 'heading', position: 'right' } },
    { id: 'form', page: 'contact', kind: 'FORM1' },
  ]
  const builder = {
    insertedElements,
    elementEdits: { 'nav-bar': { navbar: { phone: 'sidebar' as const } }, heading: { animation: 'rise' as const, trigger: 'load' as const } },
    content: { 'nav-bar': starterValue('NAV3'), 'nav-cta': { title: 'Write to us', destinationPage: 'contact', url: '#form' },
      heading: { title: 'Built from scratch', pageHeading: true }, feature: { title: 'Composable layouts' } },
  }
  const project: Project = { ...initialProject, builder, layout: { ...initialProject.layout, pages: [...initialProject.layout.pages, contact] } }
  for (const stack of ['html', 'react-js', 'react-ts', 'flask', 'fastapi'] as const) {
    const zip = await JSZip.loadAsync((await createZip({ ...project, stack })).bytes, { checkCRC32: true })
    const name = 'untitled-website/'
    const src = (await Promise.all(Object.values(zip.files).filter((file) => !file.dir && /\.(html|jsx|tsx)$/.test(file.name))
      .map((file) => file.async('text')))).join('\n')
    expect(src).toContain('Built from scratch')
    expect(src).toContain('Write to us')
    expect(src).toMatch(/data-element-animation=(?:\{)?"rise"/)
    expect(src).toContain('element-placement-row')
    expect(zip.file(name + 'README.md')).not.toBeNull()
    expect(zip.file(name + (stack.startsWith('react') ? 'src/portfolio.js' : publicDirectory(stack) + 'scripts/builder.js'))).not.toBeNull()
  }
  expect(renderSite(project, { pageId: 'contact', preview: true })).toContain('Write to us')
  expect(renderSite(project, { pageId: 'home', preview: true })).toContain('data-page="contact" data-anchor="form"')
  const duplicate = duplicateBuilderPage(builder, 'home', 'duplicate')
  expect(duplicate.insertedElements.filter(({ page }) => page === 'duplicate')).toHaveLength(3)
  const heading = duplicate.insertedElements.find(({ page, kind }) => page === 'duplicate' && kind === 'HEAD1')
  expect(duplicate.insertedElements.find(({ page, kind }) => page === 'duplicate' && kind === 'CARD2')?.placement?.target).toBe(heading?.id)
})

test('all website combinations preserve current work and generate connected single-page and multipage layouts', () => {
  const original = appendCombination(initialProject, 'home', 'faq', false).project
  for (const id of ['portfolio','resume','photography','developer','creator','corporate',
    'online-store','digital-downloads','fashion-boutique','electronics-gadgets','grocery-organic',
    'saas-landing','product-launch','mobile-app','developer-tool','waitlist','restaurant','bakery']) {
    for (const multi of [false, true]) {
      const { project, first } = appendCombination(original, 'home', id, multi)
      expect(first, id).toBeTruthy()
      expect(projectSchema.safeParse(project).error?.issues, id).toBeUndefined()
      expect(project.builder!.insertedElements.length, id).toBeGreaterThan(original.builder!.insertedElements.length)
      expect(project.layout.pages.length > 1).toBe(multi)
      const documents = new Map(project.layout.pages.map((page) => {
        const rendered = renderSite(project, { pageId: page.id })
        return ['/' + pageFile(project.layout, page), parse(rendered)]
      }))
      const ids = new Map<string, Set<string>>()
      const links: { file: string; href: string }[] = []
      for (const [file, doc] of documents) {
        const attributes = new Set<string>()
        ids.set(file, attributes)
        const pending = [...doc.childNodes]
        while (pending.length) {
          const node = pending.pop()!
          if ('childNodes' in node) pending.push(...node.childNodes)
          if (!('attrs' in node)) continue
          const anchor = node.attrs.find(({ name }) => name === 'id')?.value
          if (anchor) {
            expect(attributes.has(anchor), id + ' ' + file + '#' + anchor).toBe(false)
            attributes.add(anchor)
          }
          const href = node.tagName === 'a' && !node.attrs.some(({ name }) => name === 'download') &&
            node.attrs.find(({ name }) => name === 'href')?.value
          if (href) links.push({ file, href })
        }
      }
      for (const { file, href } of links) {
        const url = new URL(href, 'https://example.test' + file)
        if (url.origin !== 'https://example.test') continue
        expect(ids.get(url.pathname)?.has(url.hash.slice(1)), id + ' ' + file + ' → ' + href).toBe(true)
      }
    }
  }
}, 30000)

test('commerce layouts applied to Blank preserve editable elements, page design and content depth', () => {
  for (const id of ['online-store', 'digital-downloads', 'fashion-boutique', 'electronics-gadgets', 'grocery-organic']) {
    for (const multi of [false, true]) {
      const { project, first } = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', id, multi, true)
      expect(first, id).toBeTruthy()
      expect(projectSchema.safeParse(project).error?.issues, id).toBeUndefined()
      const builder = project.builder!
      expect(builder.insertedElements.every(({ kind }) => insertableKinds.includes(kind)), id).toBe(true)
      expect(project.layout.pages[0].design?.builderTheme).toBe(builder.appearance?.palette)
      for (const page of project.layout.pages) {
        const body = builder.insertedElements.filter((node) => node.page === page.id && !node.parent &&
          !builder.content[node.id]?.shared && !builder.content[node.id]?.productModal)
        expect(body[0]?.kind, page.slug).toMatch(/^HERO/)
        expect(body.length, page.slug).toBeGreaterThanOrEqual(8)
        expect(body.at(-1)?.kind, page.slug).toBe('SECTION')
      }
    }
  }
}, 15000)

test('blank site projects and reusable site templates retain their builder state on file round trips', async () => {
  const { project: initial, first } = appendCombination(initialProject, 'home', 'tabs', false)
  const builder = saveBuilderCombination(initial.builder!, first!, 'Custom tabs')
  const { project } = appendCombination({ ...initial, builder }, 'home', builder.combinations![0].id, false, false,
    { target: first!, position: 'below' })
  expect(project.builder!.insertedElements).toHaveLength(6)
  expect(project.builder!.insertedElements[3].placement?.target).toBe(first)
  const saved = saveTemplate(project, 'Tabs starter', 'my-template')
  const archive = await saveProjectFile(saved)
  const reopened = await openProjectFile(new Blob([Uint8Array.from(archive.bytes)]))
  expect(reopened.builder).toEqual(project.builder)
  expect(reopened.templates[0].design.builder).toEqual(project.builder)
})
