import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { bakeryDesign } from '../src/catalog/bakery/template'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Bakery joins reusable elements, category filters, and request forms in both layouts', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(bakeryDesign(initialProject, multi))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'shop', 'custom-cakes', 'visit'] : ['home'])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV2','HERO8','CAR2','UTL5','GRID5','BROWSE2','CARD5','FORM4','GRID2','INFO5','TST1','FOOT6']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home).toContain('data-element-animation="wobble"')
    expect(home).toContain('Sample bake')
    expect(home).toContain(multi ? 'href="pages/shop.html#crumb-pickup"' : 'href="#crumb-pickup"')
    expect(home).toContain('--slides-desktop:3;--slides-tablet:2;--slides-phone:1.2')
    expect(home.match(/data-review-glass="true"/g)).toHaveLength(3)
    expect(home.match(/data-review-raised="true"/g)).toHaveLength(1)
    const shop = renderSite(project, { pageId: multi ? 'crumb-shop-page' : 'home' })
    expect(shop.match(/data-store-product=/g)).toHaveLength(6)
    expect(shop).toContain('data-store-browse="BROWSE2" data-browse-target="crumb-shop"')
    expect(shop).toContain('data-element-animation="pop"')
    expect(shop).toContain('data-request-field="items" data-request-item="Country sourdough"')
    expect(shop).not.toContain('data-builder-add=')
    expect(shop).not.toContain('data-builder-catalog=')
    const cakesPage = multi ? 'crumb-cakes-page' : 'home'
    const cakes = renderSite(project, { pageId: cakesPage })
    expect(cakes).toContain('data-form-step-effect="rise"')
    expect(cakes).toContain('data-hours-time-zone="America/Los_Angeles"')
    expect(cakes.match(/data-hover-caption/g)).toHaveLength(3)
    expect(cakes.match(/<fieldset data-quote-step/g)).toHaveLength(4)
    expect(cakes).not.toContain('data-endpoint=')
    project.builder!.content['crumb-cakes'].endpoint = 'https://example.com/cakes'
    expect(renderSite(project, { pageId: cakesPage })).toContain('data-endpoint="https://example.com/cakes"')
    expect(renderSite(project, { pageId: cakesPage, preview: true })).not.toContain('data-endpoint=')
    const rebuilt = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'bakery', multi, true).project
    expect(projectSchema.safeParse(rebuilt).success).toBe(true)
    expect(renderSite(rebuilt)).toContain('data-builder-style="bakery"')
    const freshCard = project.builder!.content['crumb-fresh-loaf']
    project.builder!.content['crumb-product-loaf'].title = 'Bakery test product'
    expect(renderSite(project)).toMatch(/id="crumb-fresh-loaf"[\s\S]*?<h3>Bakery test product<\/h3>/)
    freshCard.localProductTitle = true
    freshCard.title = 'Seasonal feature'
    expect(renderSite(project)).toMatch(/id="crumb-fresh-loaf"[\s\S]*?<h3>Seasonal feature<\/h3>/)
  }
})

test('Bakery bundles its photos, licensed type and setup instructions in every export stack', async () => {
  for (const stack of exportStacks) {
    const project = bakeryDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(8)
    for (const name of ['Pacifico', 'Nunito']) expect(files.some((file) => file.endsWith('/licenses/' + name + '.txt'))).toBe(true)
    const css = await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')
    expect(css).toContain("font-family:'Pacifico'")
    expect(css).toContain("font-family:'Nunito'")
    const readme = await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Honey & Crumb is fictional')
    expect(readme).not.toContain('The cart keeps product IDs')
  }
}, 30000)
