import { expect, test } from 'vitest'
import JSZip from 'jszip'
import { constructionDesign } from '../src/catalog/construction/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks, publicDirectory } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Construction layouts use the reusable editable catalog elements', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(constructionDesign(initialProject, multi))
    const pages = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id, preview: true }))
    expect(pages).toHaveLength(multi ? 4 : 1)
    const entries = pages.flatMap(readElementEntries)
    expect(entries.map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV1', 'HERO2', 'CARD2', 'CARD1', 'IMG7', 'GRID5', 'INFO5', 'INFO3', 'TST1', 'UTL7', 'FORM4', 'FOOT6', 'NAV7',
    ]))
    expect(entries.filter(({ binding }) => binding?.startsWith('booking-field:construction-quote:'))).toHaveLength(6)
    expect(project.builder!.content['construction-compare'].compareMedia?.image).toBeDefined()
    expect(pages.join('')).not.toContain('data-endpoint')
    expect(pages.join('')).not.toContain('https://www.openstreetmap.org/export/embed.html')
    project.builder!.sitePhone = '+1 (206) 555-0184'
    project.builder!.content['construction-footer'].useSitePhone = false
    project.builder!.content['construction-footer'].phone = '+1 (206) 555-0196'
    const updated = renderSite(project)
    expect(updated.match(/tel:\+12065550184/g)).toHaveLength(2)
    expect(updated.match(/tel:\+12065550196/g)).toHaveLength(1)
  }
})

test('Construction ZIPs include photo pairs, form setup, and local fonts for every stack', async () => {
  for (const stack of exportStacks) {
    const project = constructionDesign({ ...initialProject, stack }, true)
    project.builder!.content['construction-quote'].endpoint = 'https://quote.example.test/submit'
    project.builder!.content['construction-compare'].compareStart = 64
    const archive = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const root = Object.keys(archive.files)[0].split('/')[0] + '/'
    const prefix = root + publicDirectory(stack)
    const react = stack.startsWith('react')
    const readme = await archive.file(root + 'README.md')!.async('text')
    expect(readme).toContain('multipart POST')
    expect(archive.file(root + 'licenses/Barlow-Condensed.txt')).not.toBeNull()
    expect(Object.keys(archive.files).filter((path) => path.startsWith(prefix + 'assets/builder/') && path.endsWith('.jpg'))).toHaveLength(13)
    const css = await archive.file(react ? root + 'src/styles/site.css' : prefix + 'styles/site.css')!.async('text')
    expect(css).toContain("@font-face{font-family:'Barlow Condensed'")
    if (!react) expect(archive.file(prefix + 'assets/construction/barlow-regular.ttf')).not.toBeNull()
    const pages = (await Promise.all(Object.values(archive.files).filter(({ name }) => /\.(html|jsx|tsx)$/.test(name))
      .map((file) => file.async('text')))).join('\n')
    expect(pages).toContain('quote.example.test/submit')
    expect(pages).toContain('project_photo')
    if (react) expect(pages).toMatch(/\bnoValidate\b/)
    expect(pages).toContain('https://www.openstreetmap.org/export/embed.html')
    expect(pages).toMatch(/--compare-position[^6]*64%/)
  }
})
