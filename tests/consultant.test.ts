import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { consultantDesign } from '../src/catalog/consultant/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks, publicDirectory } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Consultant / Coach composes its single-page and four-page layouts from reusable elements', () => {
  for (const multipage of [false, true]) {
    const project = consultantDesign(initialProject, multipage)
    expect(projectSchema.safeParse(project).success).toBe(true)
    expect(project.layout.pages).toHaveLength(multipage ? 4 : 1)
    const html = project.layout.pages.map(({ id }) => renderSite(project, { preview: true, pageId: id }))
    const entries = html.flatMap(readElementEntries)
    const kinds = new Set(entries.map(({ kind }) => kind))
    for (const kind of ['NAV1','HERO9','BG5','FORM1','TEXT3','CARD7','INFO5','TST9','IMG3','CARD4','UTL8','INFO9','FORM7','BTN7','FOOT1'] as const) {
      expect(kinds.has(kind), kind).toBe(true)
    }
    const ids = new Set(entries.map(({ id }) => id))
    for (const { id } of project.builder!.insertedElements) expect(ids.has(id), id).toBe(true)
    for (const page of html) {
      expect((page.match(/<h1\b/g) ?? []).length).toBe(1)
      expect((page.match(/<section class="builder-block" data-block-kind=/g) ?? []).length).toBeGreaterThanOrEqual(8)
      expect(page).toContain('id="consultant-footer"')
      expect(page).toContain('data-wave-drift="true"')
    }
    expect(html[0]).toContain('data-glass-scroll')
    const book = html.at(-1)!
    expect(book).toContain('data-choice-layout="service"')
    expect(book).toContain('data-choice-layout="slot"')
    expect(book).toContain('value="14:00" disabled')
    expect(book).not.toContain('data-endpoint')
  }
})

test('Consultant / Coach packages the customized guide, licensed fonts, and local artwork on each stack', async () => {
  for (const stack of exportStacks) {
    const project = consultantDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const root = 'cedar-path-coaching-consultant-coach/'
    const prefix = root + publicDirectory(stack)
    const react = stack.startsWith('react')
    const style = await zip.file(react ? root + 'src/styles/site.css' : prefix + 'styles/site.css')!.async('text')
    expect(style).toContain("@font-face{font-family:'Lora'")
    expect(style).toContain("@font-face{font-family:'Nunito Sans'")
    expect(zip.file(root + 'licenses/Lora.txt')).not.toBeNull()
    expect(zip.file(root + 'licenses/Nunito-Sans.txt')).not.toBeNull()
    expect(Object.keys(zip.files).filter((path) => path.startsWith(prefix + 'assets/builder/') && path.endsWith('.jpg'))).toHaveLength(2)
    const guide = await zip.file(prefix + 'downloads/consultant-download/clarity-first-field-guide.txt')!.async('text')
    expect(guide).toContain('Name the decision.')
    if (!react) {
      expect(zip.file(prefix + 'assets/consultant/lora.ttf')).not.toBeNull()
      expect(zip.file(prefix + 'assets/consultant/nunito-sans.ttf')).not.toBeNull()
    }
    const runtime = await zip.file(react ? root + 'src/portfolio.js' : prefix + 'scripts/builder.js')!.async('text')
    expect(runtime).toContain('initializeConsultingElements')
  }
})

test('attachments are packaged only when a visible export route renders their download link', async () => {
  const project = consultantDesign(initialProject, true)
  const path = 'downloads/consultant-download/clarity-first-field-guide.txt'
  const guide = project.builder!.content['consultant-download'].downloadFile!
  guide.text = 'Private draft guide.'
  const entries = project.builder!.elementEdits
  for (const scenarios of [
    { card: { hidden: true }, download: {} },
    { card: { removed: true }, download: {} },
    { card: { desktop: false }, download: { mobile: false, tablet: false } },
    { card: {}, download: { hidden: true } },
  ]) {
    entries['consultant-guide'] = scenarios.card
    entries['consultant-download'] = scenarios.download
    const zip = await JSZip.loadAsync((await createZip(project)).bytes)
    expect(Object.keys(zip.files).some((filename) => filename.endsWith(path))).toBe(false)
  }
  entries['consultant-guide'] = { tablet: false, desktop: false }
  entries['consultant-download'] = {}
  const visible = await JSZip.loadAsync((await createZip(project)).bytes)
  const file = Object.values(visible.files).find((entry) => entry.name.endsWith(path))
  expect(await file?.async('text')).toBe('Private draft guide.')
})
