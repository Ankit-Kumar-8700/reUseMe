import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { fineDiningDesign } from '../src/catalog/fine-dining/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Fine Dining composes editable sections and links in both layouts', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(fineDiningDesign(initialProject, multi))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'menu', 'the-room', 'reservations'] : ['home'])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV5','HERO5','TEXT1','PRC6','PRCITEM','IMG3','TEXT2','CAR5','CARD4','FORM5','FOOT2','RULE','BTN7']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home).toContain('<h1 class="builder-heading"')
    expect(home).toContain('Vesper House</h1>')
    expect(home).toContain('data-element-animation="draw-line"')
    expect(home).toContain('data-campaign-source="assets/fine-dining/candlelight.webm"')
    expect(home).toContain('data-menu-footer')
    expect(home).toContain('data-footer-icons')
    expect(home).toContain('data-footer-divider-glow')
    expect(home.match(/href="tel:\+12125550142"/g)).toHaveLength(2)
    project.builder!.sitePhone = '+1 212-555-0110'
    expect(renderSite(project).match(/href="tel:\+12125550110"/g)).toHaveLength(2)
    expect(home).toContain(multi ? 'href="pages/reservations.html#vesper-reserve"' : 'href="#vesper-reserve"')
    const menu = renderSite(project, { pageId: multi ? 'vesper-menu-page' : 'home' })
    expect(menu.match(/data-numbered-course/g)).toHaveLength(4)
    expect(menu).toContain('Dry orchard cider')
    expect(menu).toContain('Menu and pairing prices available upon inquiry.')
    expect(menu).not.toContain('$12')
    expect(menu).toContain('--element-delay:100ms')
    const menuPageId = multi ? 'vesper-menu-page' : 'home'
    project.builder!.content['vesper-menu'].staggerInterval = 310
    expect(renderSite(project, { pageId: menuPageId })).toContain('--element-delay:310ms')
    project.builder!.content['vesper-menu'].stagger = false
    expect(renderSite(project, { pageId: menuPageId })).not.toContain('--element-delay:310ms')
    project.builder!.content['vesper-course-1'].price = '$18'
    expect(renderSite(project, { pageId: menuPageId })).toContain('<span>$18</span>')
    const roomPageId = multi ? 'vesper-room-page' : 'home'
    expect(renderSite(project, { pageId: roomPageId })).toMatch(/id="vesper-room"[^>]+data-zoom="true"/)
    const pageId = multi ? 'vesper-reserve-page' : 'home'
    expect(renderSite(project, { pageId })).toContain('data-future-booking')
    project.builder!.content['vesper-reserve'].endpoint = 'https://example.com/reservation'
    expect(renderSite(project, { pageId })).toContain('data-endpoint="https://example.com/reservation"')
    expect(renderSite(project, { pageId, preview: true })).not.toContain('data-endpoint=')
    const built = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'fine-dining', multi, true).project
    expect(projectSchema.safeParse(built).success).toBe(true)
    expect(renderSite(built)).toContain('data-builder-style="fine-dining"')
  }
})

test('Fine Dining packages offline media, type and instructions across all export stacks', async () => {
  for (const stack of exportStacks) {
    const project = fineDiningDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files).filter((file) => !zip.files[file].dir)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(4)
    expect(files.some((file) => file.endsWith('/assets/fine-dining/candlelight.webm'))).toBe(true)
    expect(files.some((file) => file.endsWith('/licenses/Raleway.txt'))).toBe(true)
    expect(files.some((file) => file.endsWith('/licenses/Cormorant-Garamond.txt'))).toBe(true)
    const css = await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')
    expect(css).toContain("font-family:'Raleway'")
    expect(css).toContain("font-family:'Cormorant Garamond'")
    const readme = await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Vesper House is fictional')
  }
}, 30000)
