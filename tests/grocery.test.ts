import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { groceryDesign } from '../src/catalog/grocery/template'
import { builderPalette } from '../src/catalog/builder/model'
import { storeCatalog, storeProducts } from '../src/catalog/builder/store-model'
import { readElementEntries } from '../src/catalog/elements/render'
import { initialProject, projectSchema } from '../src/project/project'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'

test('Grocery composes all catalog elements in both layouts and exports valid pack prices', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(groceryDesign(initialProject, multi))
    const pages = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id, preview: true }))
    expect(pages).toHaveLength(multi ? 12 : 1)
    if (multi) {
      expect(project.layout.pages.find(({ slug }) => slug === 'item-berries')).toMatchObject({ useProductSeo: true, inNavigation: false })
      project.builder!.content['grocery-product-berries'].text = 'A fresh mix of market berries.'
      const productPage = renderSite(project, { pageId: 'grocery-item-berries' })
      expect(productPage).toContain('data-store-gallery-frame')
      expect(productPage).toContain('Close-up detail of market berries')
      expect(productPage).toMatch(/<title>Market berries/)
      expect(/<div class="builder-text"[^>]*>\s*<p>A fresh mix of market berries\.<\/p>/.test(productPage)).toBe(true)
    }
    const kinds = pages.flatMap(readElementEntries).map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining([
      'NAV6','NAV7','OVR1','HERO8','CARD1','CARD5','CAR1','CAR4','PRC3','PRC1','CARD4','FORM6','FOOT7','SIDE7','CHECKOUT',
    ]))
    expect(project.builder!.insertedElements.filter(({ id }) => id.startsWith('grocery-aisle-'))).toHaveLength(8)
    const products = storeProducts(project.builder!)
    expect([...products.values()].filter((item) => item.compareMedia?.image)).toHaveLength(8)
    expect([...products.values()].every((item) => item.glassSurface)).toBe(true)
    const catalog = storeCatalog(products, () => '')
    expect(catalog.find((item) => 'base' in item && item.base === 'grocery-product-berries' && item.name.endsWith('500 g'))?.price).toBe(950)
    expect(pages[0]).toContain('data-ambient="shapes"')
    expect(pages[0]).toContain('data-delivery-demo')
    expect(pages[0]).toContain('data-collage')
    project.builder!.content['grocery-delivery'].endpoint = 'https://example.com/check'
    expect(renderSite(project)).not.toContain('https://example.com/check')
  }
}, 15000)

test('Grocery packages local artwork, font notices and demo documentation for all stacks', async () => {
  expect(builderPalette({ builderTheme: 'grocery', theme: 'ink' }).paper).toBe('#14201a')
  expect(builderPalette({ builderTheme: 'grocery', theme: 'mint' }).primary).toBe('#b45309')
  for (const stack of exportStacks) {
    const zip = await JSZip.loadAsync((await createZip(groceryDesign({ ...initialProject, stack }, true))).bytes, { checkCRC32: true })
    const names = Object.keys(zip.files)
    expect(names.filter((name) => name.includes('/assets/builder/image-') && name.endsWith('.webp'))).toHaveLength(17)
    expect(names.some((name) => name.endsWith('/licenses/Quicksand.txt'))).toBe(true)
    expect(names.some((name) => name.endsWith('/licenses/Nunito.txt'))).toBe(true)
    const readme = names.find((name) => name.endsWith('/README.md'))!
    expect(await zip.file(readme)!.async('string')).toContain('editable sample postcode prefixes')
  }
}, 30000)
