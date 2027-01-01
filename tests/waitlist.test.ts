import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { waitlistDesign } from '../src/catalog/waitlist/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Waitlist uses editable library elements and connects routes in both layouts', () => {
  for (const multipage of [false, true]) {
    const project = projectSchema.parse(waitlistDesign(initialProject, multipage))
    expect(project.layout.pages.map(({ title, slug }) => [title, slug])).toEqual(multipage
      ? [['Join', 'home'], ['Roadmap', 'roadmap'], ['FAQ', 'faq']] : [['Join', 'home']])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV2','HERO10','BG1','INFO8','FORM6','CARD12','TEXT3','INFO18','STEP','INFO1','FOOT2']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    const roadmap = multipage ? renderSite(project, { pageId: 'lumen-roadmap-page' }) : home
    expect(home).toContain(multipage ? 'href="pages/roadmap.html#lumen-roadmap"' : 'href="#lumen-roadmap"')
    expect(home).toContain(multipage ? 'href="pages/faq.html#lumen-faq"' : 'href="#lumen-faq"')
    expect(roadmap.match(/data-roadmap-phase/g)).toHaveLength(4)
    if (multipage) expect(roadmap).toContain('href="../index.html#lumen-join"')
    expect(home.match(/data-waitlist-teaser/g)).toHaveLength(3)
    expect(home).toContain('data-countdown="' + project.builder!.content['lumen-countdown'].countdownEnd + '"')
    expect(home).not.toContain('data-endpoint=')
    const form = project.builder!.content['lumen-join']
    form.endpoint = 'https://example.com/signup'
    form.confettiTiming = { delay: 90, repeat: 2 }
    expect(renderSite(project, { preview: true })).not.toContain('data-endpoint=')
    const published = renderSite(project)
    expect(published).toContain('data-endpoint="https://example.com/signup"')
    expect(published).toContain('--confetti-repeat:2')
    expect(published).toContain('--confetti-delay:90ms')
    const fromBlank = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'waitlist', multipage, true).project
    expect(projectSchema.safeParse(fromBlank).success).toBe(true)
    expect(renderSite(fromBlank)).toContain('data-waitlist-aurora="true"')
  }
})

test('Waitlist exports its artwork, offline fonts, and setup instructions in every supported stack', async () => {
  for (const stack of exportStacks) {
    const project = waitlistDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(3)
    for (const name of ['Syne', 'Inter']) expect(files.some((file) => file.endsWith('/licenses/' + name + '.txt'))).toBe(true)
    const css = await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')
    expect(css).toContain("font-family:'Syne'")
    const readme = await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Configure an HTTPS signup endpoint')
    if (['html', 'flask', 'fastapi'].includes(stack)) expect(files.some((file) => file.endsWith('/assets/waitlist/syne.ttf'))).toBe(true)
  }
}, 30000)
