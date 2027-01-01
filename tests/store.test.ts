import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { storeDesign } from '../src/catalog/store/template'
import { storeCatalog, storeProducts, storeVariant } from '../src/catalog/builder/store-model'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'
import { readElementEntries } from '../src/catalog/elements/render'

test('both Online Store layouts use editable catalog elements and canonical products', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(storeDesign(initialProject, multi))
    const builder = project.builder!
    const html = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id, preview: true }))
    const entries = html.flatMap(readElementEntries)
    expect(entries.map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV6','HERO6','IMG2','CAR2','CARD5','GRID7','GRID1','CARD2','TST10','FOOT5','CAR4','SIDE7','BROWSE1','BROWSE3','BROWSE4','BROWSE8','BROWSE9','CHECKOUT',
    ]))
    expect(project.layout.pages).toHaveLength(multi ? 10 : 1)
    const products = storeProducts(builder)
    expect([...products.keys()]).toHaveLength(6)
    expect(storeCatalog(products, () => '/photo.jpg')).toHaveLength(15)
    expect(storeCatalog(products, () => '/photo.jpg')).toContainEqual({
      id: storeVariant('store-product-lamp', 'Cobalt'), base: 'store-product-lamp', name: 'Pivot desk lamp · Cobalt', price: 6900, choices: ['Cobalt'],
    })
    builder.content['store-product-lamp'] = { ...builder.content['store-product-lamp'], title: 'New lamp name', priceCents: 3400 }
    const updated = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id })).join('\n')
    expect(updated).toContain('New lamp name')
    expect(updated).toContain('$34.00')
    expect(updated).not.toContain('$69.00')
  }
}, 15000)

test('product edits reach detail metadata and photos while detached overrides survive', () => {
  const project = storeDesign(initialProject, true)
  const builder = project.builder!
  const page = project.layout.pages.find(({ id }) => id === 'store-detail-lamp')!
  const gallery = builder.insertedElements.find((entry) => entry.page === page.id && entry.kind === 'CAR4')!
  const firstPhoto = builder.insertedElements.find(({ parent }) => parent === gallery.id)!
  const { media } = builder.content['store-product-bottle']
  builder.content['store-product-lamp'] = {
    ...builder.content['store-product-lamp'], title: 'New lamp name', text: 'New lamp description', media: { ...media!, alt: 'Edited product image' },
  }
  builder.insertedElements.push({ id: 'extra-store-photo', page: page.id, kind: 'IMG5', placement: { target: firstPhoto.id, position: 'below' } })
  builder.content['extra-store-photo'] = { media: { ...media!, alt: 'Extra product image' } }
  const result = renderSite(project, { pageId: page.id })
  expect(result).toContain('<title>New lamp name |')
  expect(result).toContain('name="description" content="New lamp description"')
  expect(result).toMatch(/aria-current="page">New lamp name<\/span>/)
  expect(result).toContain('alt="Edited product image"')
  expect(result).toContain('alt="Extra product image"')
  expect(result.match(/data-store-gallery-frame=/g)).toHaveLength(3)
  page.useProductSeo = false
  page.title = 'Handwritten title'
  page.description = 'Handwritten description'
  builder.content[firstPhoto.id] = { ...builder.content[firstPhoto.id], useProductImage: false, media: { ...media!, alt: 'Independent gallery image' } }
  const detached = renderSite(project, { pageId: page.id })
  expect(detached).toContain('<title>Handwritten title |')
  expect(detached).toContain('name="description" content="Handwritten description"')
  expect(detached).toContain('alt="Independent gallery image"')
})

test('all store exports carry their demo flow, licensed type, and local imagery', async () => {
  for (const stack of exportStacks) {
    const project = storeDesign({ ...initialProject, stack }, true)
    const archive = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const paths = Object.keys(archive.files)
    expect(paths.some((path) => path.endsWith('/licenses/Plus-Jakarta-Sans.txt'))).toBe(true)
    expect(paths.some((path) => /\/assets\/builder\/image-\d+\.png$/.test(path))).toBe(true)
    const readme = paths.find((path) => path.endsWith('/README.md'))!
    expect(await archive.file(readme)!.async('text')).toContain('Checkout is a demo')
    const code = await Promise.all(paths.filter((path) => /\.(html|jsx|tsx)$/.test(path) && archive.file(path))
      .map((path) => archive.file(path)!.async('text')))
    expect(code.join('\n')).toContain('data-store-checkout')
    expect(code.join('\n')).toContain('data-store-gallery')
  }
}, 25000)
