import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { foodTruckDesign } from '../src/catalog/food-truck/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Food Truck uses editable catalog elements and connects the menu, stops and order list in both layouts', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(foodTruckDesign(initialProject, multi))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'menu', 'find-us', 'order'] : ['home'])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV1','HERO1','CAR6','BROWSE2','CARD5','PRC1','INFO19','GRID2','BTN9','FOOT4','NAV7','SIDE7']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home).toContain('data-element-animation="spin"')
    expect(home).toContain('data-element-animation="bounce"')
    expect(home).toContain('data-media-tilt')
    expect(home).toContain('data-photo-halo')
    expect(home.match(/data-badge-corner=/g)).toHaveLength(3)
    expect(home).toContain('data-marquee-fade="true"')
    expect(home).toContain(multi ? 'href="pages/menu.html#riot-menu"' : 'href="#riot-menu"')
    const menu = renderSite(project, { pageId: multi ? 'riot-menu-page' : 'home' })
    expect(menu.match(/data-builder-add=/g)).toHaveLength(4)
    expect(menu).toContain('data-store-add-motion="tada"')
    expect(menu).toContain('data-spice-level="3"')
    expect(menu).toContain('data-plan-featured')
    expect(menu).toContain('data-plan-raised')
    expect(menu).toContain('data-tier-glow')
    expect(menu).toContain('data-store-image-swap')
    expect(menu).toContain('data-store-old-price="1400"')
    expect(menu).toContain('data-store-wishlist=')
    expect(menu).toContain('Extra lime')
    const stops = renderSite(project, { pageId: multi ? 'riot-find-page' : 'home' })
    expect(stops).toContain('data-week-schedule')
    expect(stops).toContain('data-schedule-zone="America/Los_Angeles"')
    expect(stops).toContain('<time datetime="11:30">')
    expect(stops).toContain('data-session-color="" style="--session-color:#ee4266"')
    const orderPageId = multi ? 'riot-order-page' : 'home'
    const order = renderSite(project, { pageId: orderPageId })
    expect(order).toMatch(/<span aria-disabled="true"[^>]+id="riot-delivery"/)
    expect(order).not.toContain('data-store-checkout')
    expect(order).toContain('data-builder-cart')
    project.builder!.content['riot-delivery'].url = 'https://example.com/food'
    Object.assign(project.builder!.content['riot-delivery'], { transitionMs: 510, liquidEasing: 'linear', liquidColor: '#181818' })
    project.builder!.content['riot-whatsapp'].url = 'https://wa.me/12025550140'
    expect(renderSite(project, { pageId: orderPageId })).toContain('href="https://wa.me/12025550140"')
    expect(renderSite(project, { pageId: orderPageId })).toContain('data-liquid-fill')
    const customized = renderSite(projectSchema.parse(project), { pageId: orderPageId })
    expect(customized).toContain('--liquid-duration:510ms;--liquid-easing:linear;--liquid-color:#181818;--liquid-text:#ffffff')
    const blank = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'food-truck', multi, true).project
    expect(projectSchema.safeParse(blank).success).toBe(true)
    expect(renderSite(blank)).toContain('data-builder-style="food-truck"')
  }
})

test('Food Truck ZIPs include the cut-out, photos, typography and ordering setup guide on every stack', async () => {
  for (const stack of exportStacks) {
    const project = foodTruckDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files).filter((file) => !zip.files[file].dir)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(5)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.webp$/.test(file))).toHaveLength(1)
    for (const font of ['Bungee', 'Rubik']) expect(files.some((file) => file.endsWith('/licenses/' + font + '.txt'))).toBe(true)
    const css = await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')
    expect(css).toContain("font-family:'Bungee'")
    expect(css).toContain("font-family:'Rubik'")
    const readme = await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Set your delivery service and WhatsApp HTTPS links')
  }
}, 30000)
