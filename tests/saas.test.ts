import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { saasDesign } from '../src/catalog/saas/template'
import { insertableKinds } from '../src/catalog/elements/model'
import { initialProject, projectSchema } from '../src/project/project'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'

test('SaaS layouts and Blank combinations use the same editable components', () => {
  const blank = { ...initialProject, builder: emptyBuilder }
  for (const multi of [false, true]) {
    const design = projectSchema.parse(saasDesign(blank, multi))
    expect(design.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'features', 'pricing', 'contact'] : ['home'])
    const parts = design.builder!.insertedElements
    const kinds = parts.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining([
      'NAV3', 'HERO3', 'HEAD4', 'CAR6', 'GRID3', 'INFO14', 'INFO20', 'GRID4', 'TEXT3', 'INFO3', 'PRC3', 'PRC1', 'TST3', 'INFO9', 'FOOT3', 'FOOT1',
    ]))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    expect(parts.filter(({ parent }) => parent === 'saas-features')).toHaveLength(6)
    expect(parts.filter(({ parent, kind }) => parent === 'saas-workflows' && kind === 'TAB')).toHaveLength(3)
    const { project, first } = appendCombination(blank, 'home', 'saas-landing', multi, true)
    expect(first).toBeTruthy()
    expect(projectSchema.safeParse(project).success).toBe(true)
    expect(project.layout.pages).toHaveLength(design.layout.pages.length)
    expect(project.builder?.appearance).toEqual(design.builder?.appearance)
    expect(renderSite(project).includes('data-ambient="mesh"')).toBe(true)
    expect(renderSite(project).includes('Free workspace demo')).toBe(true)
    const priced = renderSite(design, { pageId: multi ? 'saas-pricing-page' : 'home' })
    expect(priced.includes('data-alternate-price="$16 / month, yearly"')).toBe(true)
    expect(priced.includes('data-plan-featured')).toBe(true)
    expect(priced.match(/name="saas-faq-items"/g)).toHaveLength(5)
    expect(/id="saas-faq"[^>]*data-accordion-motion="true"/.test(priced)).toBe(true)
    design.builder!.content['saas-faq'] = { ...design.builder!.content['saas-faq'], accordionSingle: false, accordionMotion: false }
    const independent = renderSite(design, { pageId: multi ? 'saas-pricing-page' : 'home' })
    expect(independent.includes('name="saas-faq-items"')).toBe(false)
    expect(/id="saas-faq"[^>]*data-accordion-motion="false"/.test(independent)).toBe(true)
  }
}, 15000)

test('every SaaS ZIP carries local artwork, type licenses, and demo setup guidance', async () => {
  for (const stack of exportStacks) {
    const archive = await JSZip.loadAsync((await createZip(saasDesign({ ...initialProject, stack }, true))).bytes, { checkCRC32: true })
    const entries = Object.keys(archive.files)
    expect(entries.filter((name) => /\/assets\/builder\/image-\d+\.webp$/.test(name))).toHaveLength(4)
    for (const font of ['Inter-Tight', 'Inter']) expect(entries.some((path) => path.endsWith('/licenses/' + font + '.txt'))).toBe(true)
    const readme = await archive.file(entries.find((name) => name.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('They do not create accounts')
    expect(readme).toContain('configure your own HTTPS endpoint')
  }
}, 25000)
