import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { fashionDesign } from '../src/catalog/fashion/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { storeProducts } from '../src/catalog/builder/store-model'
import { builderPalette } from '../src/catalog/builder/model'
import { initialProject, projectSchema } from '../src/project/project'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'

test('the boutique composes both layouts with editable catalog elements and linked hotspot prices', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(fashionDesign(initialProject, multi))
    const pages = project.layout.pages.map(({ id }) => renderSite(project, { pageId: id, preview: true }))
    const ids = project.builder!.insertedElements.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(pages).toHaveLength(multi ? 8 : 1)
    for (const html of pages) {
      expect(html.match(/class="builder-block"/g)?.length).toBeGreaterThanOrEqual(7)
      expect(html).toContain('data-ambient="grain"')
    }
    expect(pages.flatMap(readElementEntries).map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV2','HERO5','GRID8','CAR3','IMG10','HOTSPOT','GRID9','GRID4','GRID6','FORM6','FOOT4','CARD5','CAR4','SIDE7','CHECKOUT',
    ]))
    for (const marker of ['builder-newsletter-capsule', 'builder-oversized-brand', 'data-footer-fill="true"',
      'data-panel-reveal="true"', 'data-card-glass="true"', 'data-center-easing="ease-out"', 'data-fashion-curtain=']) {
      expect(pages[0]).toContain(marker)
    }
    expect(storeProducts(project.builder!).size).toBe(4)
    project.builder!.content['fashion-product-linen'].priceCents = 11900
    project.builder!.content['fashion-product-linen'].title = 'Updated Linen Blazer'
    const look = renderSite(project, { pageId: multi ? 'fashion-lookbook-page' : 'home' })
    expect(look).toContain('aria-label="Updated Linen Blazer"')
    expect(look).toContain('$119.00')
    if (multi) expect(renderSite(project, { pageId: 'fashion-item-linen' })).toMatch(/<title>Updated Linen Blazer/)
    if (!multi) {
      project.builder!.content['fashion-newsletter'].newsletterCapsule = false
      project.builder!.content['fashion-collections'].panelReveal = false
      project.builder!.content['fashion-shop-look'].curtainColor = '#745241'
      project.builder!.content['fashion-footer'].footerFill = false
      project.builder!.content['fashion-product-linen'].cardPhotoLift = 8
      project.builder!.content['fashion-product-linen'].cardZoomPercent = 105
      project.builder!.elementEdits['fashion-new'] = { easing: 'linear' }
      const customized = renderSite(projectSchema.parse(project))
      expect(customized).not.toContain('<div class="builder-newsletter-capsule">')
      expect(customized).toContain('data-panel-reveal="false"')
      expect(customized).toContain('data-curtain-color="#745241"')
      expect(customized).toContain('data-footer-fill="false"')
      expect(customized).toContain('data-center-easing="linear"')
      expect(customized).toContain('--card-photo-lift:8px;--card-photo-zoom:1.05')
    }
  }
}, 15000)

test('Fashion Boutique uses the catalog palettes and includes standalone media and notices for all stacks', async () => {
  expect(builderPalette({ builderTheme: 'fashion', theme: 'ink' })).toMatchObject({
    paper: '#151312', ink: '#f3ece6', primary: '#e0b8a4', accent: '#b9c2a8',
  })
  expect(builderPalette({ builderTheme: 'fashion', theme: 'mint' })).toMatchObject({
    paper: '#ffffff', ink: '#111111', primary: '#7a1f3d', accent: '#b08d57',
  })
  for (const stack of exportStacks) {
    const archive = await JSZip.loadAsync((await createZip(fashionDesign({ ...initialProject, stack }, true))).bytes, { checkCRC32: true })
    const files = Object.keys(archive.files)
    expect(files.some((name) => name.endsWith('/assets/fashion/campaign.webm'))).toBe(true)
    expect(files.some((name) => /\/assets\/builder\/image-\d+\.webp$/.test(name))).toBe(true)
    expect(files.some((name) => name.endsWith('/licenses/Figtree.txt'))).toBe(true)
    expect(files.some((name) => name.endsWith('/licenses/Playfair-Display.txt'))).toBe(true)
    if (stack === 'react-ts') {
      const campaign = files.find((name) => name.endsWith('/block-fashion-campaign.tsx'))!
      expect(await archive.file(campaign)!.async('string')).toMatch(/<video[^>]*\bmuted playsInline loop/)
    }
    expect(await archive.file(files.find((name) => name.endsWith('/README.md'))!)!.async('string')).toContain('silent video assembled')
  }
}, 25000)
