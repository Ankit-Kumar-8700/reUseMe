import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { corporateDesign } from '../src/catalog/corporate/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks, publicDirectory } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Corporate Business sections use the editable builder model in both layouts', () => {
  for (const multi of [false, true]) {
    const project = corporateDesign(initialProject, multi)
    expect(projectSchema.safeParse(project).success).toBe(true)
    const pages = project.layout.pages.map(({ id }) => renderSite(project, { preview: true, pageId: id }))
    const entries = pages.flatMap(readElementEntries)
    const kinds = new Set(entries.map(({ kind }) => kind))
    for (const kind of ['OVR9', 'NAV4', 'NAVGROUP', 'HERO1', 'BG2', 'CAR6', 'CARD2', 'GRID4', 'TEXT3',
      'INFO3', 'INFO5', 'STEP', 'CARD6', 'TST2', 'TST1', 'FOOT3', 'FOOT1', 'FORM1'] as const) expect(kinds.has(kind), kind).toBe(true)
    const ids = new Set(entries.map(({ id }) => id))
    for (const { id } of project.builder!.insertedElements) expect(ids.has(id), id).toBe(true)
    expect(project.layout.pages).toHaveLength(multi ? 7 : 1)
    expect(pages[0]).toContain('data-navbar-phone="sidebar"')
    expect(pages[0]).toContain('data-phone-catalog-columns')
    expect(pages[0]).toContain('@font-face{font-family:Manrope')
  }
})

test('Corporate Business packages the photos, local typography, license and interactions for each export stack', async () => {
  for (const stack of exportStacks) {
    const project = corporateDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const root = 'northline-advisory-corporate-business/'
    const prefix = root + publicDirectory(stack)
    expect(zip.file(root + 'licenses/Manrope.txt')).not.toBeNull()
    expect(Object.keys(zip.files).filter((path) => path.startsWith(prefix + 'assets/builder/') && path.endsWith('.jpg'))).toHaveLength(8)
    const react = stack.startsWith('react')
    const style = await zip.file(react ? root + 'src/styles/site.css' : prefix + 'styles/site.css')!.async('text')
    expect(style).toContain('@font-face{font-family:Manrope')
    if (!react) expect(zip.file(prefix + 'assets/corporate/manrope.ttf')).not.toBeNull()
    const runtime = await zip.file(react ? root + 'src/portfolio.js' : prefix + 'scripts/builder.js')!.async('text')
    expect(runtime).toContain('startBusinessElements')
    expect(runtime).toContain('data-builder-count')
  }
})

test('Corporate page defaults and user settings propagate independently of template assets', () => {
  const project = corporateDesign(initialProject, true)
  const builder = project.builder!
  builder.appearance = { ...builder.appearance, tone: 'mint', shadow: 'raised', radius: 'rounded', scale: 'large', buttons: 'outline', icons: 'solid' }
  const home = project.layout.pages[0]
  home.design = { ...home.design, theme: 'ink' }
  const cover = builder.insertedElements.find(({ kind, parent }) => kind === 'IMG5' && builder.content[parent ?? '']?.overlay)!
  builder.elementEdits[cover.id] = { fit: 'contain', ratio: '1/1' }
  builder.content[cover.id] = { ...builder.content[cover.id], lightbox: true }
  builder.content['business-clients'] = { ...builder.content['business-clients'], secondMarqueeRow: true }
  expect(projectSchema.safeParse(project).success).toBe(true)
  const markup = renderSite(project, { preview: true })
  expect(markup).toContain('--page-paper:#0b1526')
  expect(markup).toContain('data-builder-radius="rounded"')
  expect(markup).toContain('data-builder-type-scale="large"')
  expect(markup).toContain('data-builder-shadow="raised"')
  expect(markup).toContain('data-builder-buttons="outline"')
  expect(markup).toContain('data-marquee-fade="true"')
  expect(markup).toContain('builder-reverse-marquee')
  expect(markup).toContain('data-story-layout="alternating"')
  expect(markup).toContain('data-element-animation="slide-right"')
  expect(markup).toContain('data-element-animation="slide-left"')
  expect(markup).toContain('data-card-spotlight="true"')
  expect(markup).toContain('data-card-tilt="4"')
  expect(markup).toContain('--element-fit:contain')
  expect(markup).toContain('--element-ratio:1/1')
  expect(markup).toContain(cover.id + '-lightbox')
  for (const page of project.layout.pages.slice(1)) {
    const html = renderSite(project, { preview: true, pageId: page.id })
    expect(html).toContain('--page-paper:#f7f9f8')
    expect(html).toContain('data-ambient="dots"')
    expect(html).toContain('data-page-inner="true"')
    expect(html).toContain('id="business-navigation"')
    expect(html).toContain('id="business-footer"')
    expect((html.match(/<section class="builder-block" data-block-kind=/g) ?? []).length, page.title).toBeGreaterThanOrEqual(8)
  }
})
