import { expect, test } from 'vitest'
import JSZip from 'jszip'
import { firmDesign } from '../src/catalog/firm/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks, publicDirectory } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'
import { linkedArticlePage } from '../src/catalog/builder/article-page'

test('the firm layouts are editable compositions with working article destinations', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(firmDesign(initialProject, multi))
    const html = project.layout.pages.map(({ id }) => renderSite(project, { preview: true, pageId: id }))
    const entries = html.flatMap((page) => readElementEntries(page))
    expect(html).toHaveLength(multi ? 12 : 1)
    expect(entries.map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV2','HERO4','GRID1','GRID4','INFO3','CARD6','INFO16','CARD9','INFO1','FORM2','FOOT6',
    ]))
    expect(entries.filter(({ kind }) => kind === 'CARD9')).toHaveLength(3)
    expect(entries.filter(({ binding }) => binding?.startsWith('booking-field:firm-consultation:'))).toHaveLength(6)
    expect(html.join('')).toContain('data-portrait-color="true"')
    expect(html.join('')).toContain('datetime="2026-09-22"')
    expect(html.join('')).not.toContain('data-endpoint')
    expect(html.join('')).toContain(multi ? 'data-page="firm-article-first-consultation"' : 'aria-haspopup="dialog"')
  }
})

test('firm ZIPs package the branded assets and consultation on every stack', async () => {
  for (const stack of exportStacks) {
    const project = firmDesign({ ...initialProject, stack }, true)
    project.builder!.content['firm-consultation'].endpoint = 'https://consultation.example.test/submit'
    project.builder!.content['firm-consultation'].confidentialityNote = 'Share general details only.'
    const archive = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const root = Object.keys(archive.files)[0].split('/')[0] + '/'
    const prefix = root + publicDirectory(stack)
    const react = stack.startsWith('react')
    expect(archive.file(root + 'licenses/Libre-Baskerville.txt')).not.toBeNull()
    expect(archive.file(root + 'licenses/Libre-Franklin.txt')).not.toBeNull()
    if (!react) expect(archive.file(prefix + 'assets/firm/libre-baskerville.ttf')).not.toBeNull()
    const css = await archive.file(react ? root + 'src/styles/site.css' : prefix + 'styles/site.css')!.async('text')
    expect(css).toContain("@font-face{font-family:'Libre Franklin'")
    const readme = await archive.file(root + 'README.md')!.async('text')
    expect(readme).toContain('consultation form')
    const source = (await Promise.all(Object.values(archive.files).filter(({ name }) => /\.(html|jsx|tsx)$/.test(name))
      .map((file) => file.async('text')))).join('\n')
    expect(source).toContain('Share general details only.')
    expect(source).toContain('consultation.example.test/submit')
    expect(source).toContain('What to expect at a consultation')
  }
})

test('positioned questions share accordion numbering and single-open settings', () => {
  const project = firmDesign(initialProject, true)
  const builder = project.builder!
  const first = builder.insertedElements.find(({ parent }) => parent === 'firm-approach')!
  const page = first.page
  builder.insertedElements.push(
    { id: 'inserted-question', kind: 'FAQ', page, placement: { target: first.id, position: 'below' } },
    { id: 'preceding-question', kind: 'FAQ', page, placement: { target: 'inserted-question', position: 'above' } },
  )
  builder.content['inserted-question'] = { title: 'New question', accordionOpen: true }
  builder.content['preceding-question'] = { title: 'Before the new question' }
  const html = renderSite(project, { pageId: page })
  expect(html).toMatch(/id="preceding-question" name="firm-approach-items">\s*<summary><span[^>]+>02<\/span>/)
  expect(html).toMatch(/id="inserted-question" name="firm-approach-items">\s*<summary><span[^>]+>03<\/span>/)
  expect(html.match(/name="firm-approach-items" open=""/g)).toHaveLength(1)
})

test('edited article details reach the page and SEO, including compatible saved projects', () => {
  const project = firmDesign(initialProject, true)
  const builder = project.builder!
  const page = project.layout.pages.find(({ id }) => id === 'firm-article-organize-business-records')!
  const article = linkedArticlePage(builder, page)!
  const value = builder.content[article.cardId]
  Object.assign(value, { title: 'Better first meetings', text: 'A new excerpt.', author: 'Avery', publishedOn: '2031-06-21' })
  for (const mode of [true, undefined]) {
    page.articlePage = mode
    const html = renderSite(project, { pageId: page.id })
    expect(html).toContain('<title>Better first meetings |')
    expect(html).toContain('name="description" content="A new excerpt."')
    expect(html).toContain('datetime="2031-06-21"')
    expect(html).toMatch(/<h1[^>]+>Better first meetings<\/h1>/)
  }
  builder.content[article.headingId!] = { title: 'Independent heading', pageHeading: true, useArticleCard: false }
  expect(renderSite(project, { pageId: page.id })).toMatch(/<h1[^>]+>Independent heading<\/h1>/)
})

