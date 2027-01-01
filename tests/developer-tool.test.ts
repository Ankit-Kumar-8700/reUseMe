import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { developerToolDesign } from '../src/catalog/developer-tool/template'
import { insertableKinds } from '../src/catalog/elements/model'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Developer Tool and Docs is built from library elements in both layouts', () => {
  for (const multipage of [false, true]) {
    const project = projectSchema.parse(developerToolDesign(initialProject, multipage))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multipage ? ['home', 'docs', 'changelog'] : ['home'])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV1','BROWSE7','HERO3','CODE','INFO2','CARD2','INFO16','SIDE9','SIDE5','PAGE2','INFO4','FOOT1']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home).toContain('npm install --save-dev ./kiteframe.tgz'.replace('--save-dev', '<span class="docs-token-keyword">--save-dev</span>'))
    expect(home).toContain('data-docs-palette')
    expect(home).toContain('data-button-variant="gradient"')
    expect(home).not.toContain('Introduce this item.')
    expect(home).not.toContain('Add content for this tab.')
    if (multipage) {
      expect(home).toContain('href="pages/docs.html#kite-docs"')
      expect(renderSite(project, { pageId: 'kite-docs-page' })).toContain('href="../index.html#top"')
      expect(renderSite(project, { pageId: 'kite-changelog-page' })).toContain('data-docs-release="fixed"')
    }
    project.builder!.content['kite-hero-command'].docsCode = 'echo "<i>hello</i>"'
    const edited = renderSite(project)
    expect(edited).toContain('&lt;i&gt;hello&lt;/i&gt;')
    expect(edited).not.toContain('<i>hello</i>')
    const fromBlank = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'developer-tool', multipage, true).project
    expect(projectSchema.safeParse(fromBlank).success).toBe(true)
    expect(renderSite(fromBlank)).toContain('data-docs-palette')
  }
})

test('Developer Tool packages its documentation and offline typography in each supported stack', async () => {
  for (const stack of exportStacks) {
    const project = developerToolDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files)
    for (const name of ['Geist','GeistMono']) expect(files.some((file) => file.endsWith('/licenses/' + name + '.txt'))).toBe(true)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(4)
    expect(await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')).toContain('Geist Mono')
    expect(await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')).toContain('Kiteframe is a fictional CLI')
    if (stack === 'html' || stack === 'flask' || stack === 'fastapi') {
      expect(files.some((file) => file.endsWith('/assets/developer-tool/geist.ttf'))).toBe(true)
    }
  }
}, 30000)
