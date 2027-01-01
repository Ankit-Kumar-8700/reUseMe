import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { electronicsDesign } from '../src/catalog/electronics/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { initialProject, projectSchema } from '../src/project/project'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'

test('Electronics composes both layouts from editable elements with linked prices and specifications', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(electronicsDesign(initialProject, multi))
    const builder = project.builder!
    const product = builder.content['electronics-product-arc-one']
    product.priceCents = 62900
    product.productSpecs![0].value = '5,200 mAh'
    const pages = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id, preview: true }))
    expect(pages).toHaveLength(multi ? 8 : 1)
    expect(new Set(builder.insertedElements.map(({ id }) => id)).size).toBe(builder.insertedElements.length)
    expect(pages.flatMap(readElementEntries).map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV4','HERO3','GRID3','INFO3','INFO8','CAR2','CARD5','PRC2','IMG10','HOTSPOT','CARD2','INFO1','FOOT1','SIDE7',
    ]))
    expect(pages[0]).toContain('data-ambient="beams"')
    expect(pages[0]).toContain('data-countdown="2027-06-30T23:59:00.000Z"')
    expect(pages[0]).toContain('<strong class="builder-stage-price">$629.00</strong>')
    const table = renderSite(project, { pageId: multi ? 'electronics-compare-page' : 'home' })
    expect(table).toMatch(/<td data-compare-column="electronics-product-arc-one"[^>]*>5,200 mAh<\/td>/)
    expect(table).toMatch(/<td data-compare-column="electronics-product-arc-one"[^>]*>\$629\.00<\/td>/)
    expect(table).toMatch(/<th scope="rowgroup"[^>]*><span>Display and imaging<\/span><\/th>/)
    expect(table).toMatch(/data-compare-column="electronics-product-arc-one" data-comparison-highlight/)
    expect(table).toContain('<span class="builder-sr">Included</span>')
    expect(table).toContain('<span class="builder-sr">Not included</span>')
  }
}, 15000)

test('Electronics exports the countdown, catalog, artwork, and local font notices for each stack', async () => {
  for (const stack of exportStacks) {
    const project = electronicsDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const names = Object.keys(zip.files)
    expect(names.filter((name) => name.includes('/assets/builder/image-') && name.endsWith('.webp'))).toHaveLength(8)
    expect(names.some((name) => name.endsWith('/licenses/Outfit.txt'))).toBe(true)
    expect(names.some((name) => name.endsWith('/licenses/Inter.txt'))).toBe(true)
    const readme = names.find((name) => name.endsWith('/README.md'))!
    expect(await zip.file(readme)!.async('string')).toContain('Set the countdown end time in Studio using UTC')
  }
}, 25000)
