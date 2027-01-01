import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { agencyDesign } from '../src/catalog/agency/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks, publicDirectory } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('positioned image accordion rows share the named group and initial open state', () => {
  const project = agencyDesign(initialProject, true)
  const builder = project.builder!
  const first = builder.insertedElements.find(({ kind }) => kind === 'INFO13ITEM')!
  builder.insertedElements.push(
    { id: 'extra-service', page: first.page, kind: 'INFO13ITEM', placement: { target: first.id, position: 'below' } },
    { id: 'preceding-service', page: first.page, kind: 'INFO13ITEM', placement: { target: 'extra-service', position: 'above' } },
  )
  builder.content[first.id] = { ...builder.content[first.id], accordionOpen: false }
  builder.content['extra-service'] = { title: 'New service', accordionOpen: true }
  const html = renderSite(project, { pageId: first.page })
  expect(html).toMatch(/id="extra-service"[^>]* name="agency-services" open="">/)
  expect(html).toMatch(/id="preceding-service"[^>]* name="agency-services">/)
  expect(html.match(/name="agency-services" open/g)).toHaveLength(1)
})

test('Creative Agency layouts are composed entirely of editable elements', () => {
  for (const multipage of [false, true]) {
    const project = agencyDesign(initialProject, multipage)
    expect(projectSchema.safeParse(project).success).toBe(true)
    expect(project.layout.pages).toHaveLength(multipage ? 6 : 1)
    const html = project.layout.pages.map(({ id }) => renderSite(project, { preview: true, pageId: id }))
    const entries = html.flatMap(readElementEntries)
    const kinds = new Set(entries.map(({ kind }) => kind))
    for (const kind of ['NAV5','HERO4','BTN8','CAR6','GRID1','CARD3','INFO13','INFO13ITEM','GRID9','GRID10','TST4','FORM5','FOOT3','FOOT1'] as const) {
      expect(kinds.has(kind), kind).toBe(true)
    }
    const ids = new Set(entries.map(({ id }) => id))
    for (const { id } of project.builder!.insertedElements) expect(ids.has(id), id).toBe(true)
    for (const page of html) {
      expect((page.match(/<h1\b/g) ?? []).length).toBe(1)
      expect((page.match(/<section class="builder-block" data-block-kind=/g) ?? []).length).toBeGreaterThanOrEqual(8)
      expect(page).toContain('id="agency-footer"')
    }
    expect(html[0]).toContain('data-editorial-letters')
    expect(html[0]).toContain('builder-reverse-marquee')
    expect(html[0]).toContain('data-navbar-desktop="sidebar"')
  }
})

test('Creative Agency exports independently with local artwork, typography, and interactions', async () => {
  for (const stack of exportStacks) {
    const project = agencyDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const root = 'margin-studio-creative-agency/'
    const prefix = root + publicDirectory(stack)
    const react = stack.startsWith('react')
    const style = await zip.file(react ? root + 'src/styles/site.css' : prefix + 'styles/site.css')!.async('text')
    expect(style).toContain("@font-face{font-family:'Space Grotesk'")
    expect(style).toContain("@font-face{font-family:'DM Sans'")
    expect(zip.file(root + 'licenses/Space-Grotesk.txt')).not.toBeNull()
    expect(zip.file(root + 'licenses/DM-Sans.txt')).not.toBeNull()
    expect(Object.keys(zip.files).filter((path) => path.startsWith(prefix + 'assets/builder/') && path.endsWith('.jpg'))).toHaveLength(4)
    if (!react) {
      expect(zip.file(prefix + 'assets/agency/space-grotesk.ttf')).not.toBeNull()
      expect(zip.file(prefix + 'assets/agency/dm-sans.ttf')).not.toBeNull()
    }
    const runtime = await zip.file(react ? root + 'src/portfolio.js' : prefix + 'scripts/builder.js')!.async('text')
    expect(runtime).toContain('initializeEditorialElements')
  }
})

test('Agency editorial defaults and field feedback survive export, including empty collections', () => {
  const project = agencyDesign(initialProject, true)
  const builder = project.builder!
  const home = renderSite(project, { preview: false })
  const casePage = renderSite(project, { pageId: 'agency-case-counter', preview: false })
  expect(home).toContain('data-page-transition="wipe"')
  expect(home).toContain('data-ambient="grain"')
  expect(home).toContain('data-menu-footer')
  expect(home).toContain('data-card-reveal')
  expect(casePage).toMatch(/<a[^>]*aria-current="true"[^>]*>Work/)
  expect(renderSite(project, { pageId: 'agency-studio-page', preview: false })).toContain('data-word-quote')

  builder.content['agency-enquiry'].fields![0].validationMessage = 'Tell us your name before continuing.'
  builder.content['agency-enquiry'].sendingMessage = 'Submitting enquiry'
  const contact = renderSite(project, { pageId: 'agency-contact-page', preview: false })
  expect(contact).toContain('data-sending="Submitting enquiry"')
  expect(contact).toContain('data-error-message="Tell us your name before continuing."')

  builder.content['agency-enquiry'].fields = []
  builder.content['agency-enquiry'].endpoint = 'https://example.com/enquire'
  builder.content['agency-marquee'].labels = ['  ']
  builder.content['agency-marquee'].emptyMessage = 'Services will appear here.'
  for (const node of builder.insertedElements.filter(({ parent }) => parent === 'agency-work')) {
    builder.elementEdits[node.id] = { removed: true }
  }
  const emptyHome = renderSite(project, { preview: false })
  expect(emptyHome).toContain('Services will appear here.')
  expect(emptyHome).toContain('No items to show yet.')
  expect(emptyHome).not.toContain('<div class="pf-marquee">')
  const emptyContact = renderSite(project, { pageId: 'agency-contact-page', preview: false })
  expect(emptyContact).toContain('This form is currently unavailable.')
  expect(emptyContact).not.toContain('type="submit"')
  expect(emptyContact).not.toContain('https://example.com/enquire')
})
