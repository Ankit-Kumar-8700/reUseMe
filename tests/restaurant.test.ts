import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { restaurantDesign } from '../src/catalog/restaurant/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Restaurant uses editable components, menu rows and local booking in both layouts', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(restaurantDesign(initialProject, multi))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'menu', 'about', 'visit'] : ['home'])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV2','HERO2','GRID4','INFO2','PRC6','PRCITEM','CAR2','GRID7','IMG8','TST2','FORM7','FOOT6','NAV7']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home).toContain('data-ambient="grain"')
    expect(home).toContain('data-hero-zoom="true"')
    expect(home).toContain('data-hero-scroll-cue')
    expect(home).toContain('data-venue-hours=')
    expect(home).toContain(multi ? 'href="#linden-overview"' : 'href="#linden-story"')
    expect(home).toContain(multi ? 'href="pages/menu.html#linden-menu"' : 'href="#linden-menu"')
    expect(home).toContain(multi ? 'href="pages/visit.html#linden-visit"' : 'href="#linden-visit"')
    const menu = renderSite(project, { pageId: multi ? 'linden-menu-page' : 'home' })
    expect(menu).toContain('data-menu-tabs')
    expect(menu).toContain('--slides-phone:1.2')
    const about = renderSite(project, { pageId: multi ? 'linden-about-page' : 'home' })
    expect(about).toMatch(/id="linden-guest-words"[^>]+data-auto="true"[^>]+data-interval="6"/)
    expect(about).toContain('data-lightbox-gallery="true"')
    expect(menu.match(/class="builder-menu-item"/g)).toHaveLength(11)
    expect(menu).toContain('data-element-animation="rise"')
    const firstDish = project.builder!.insertedElements.find(({ kind }) => kind === 'PRCITEM')!
    project.builder!.content[firstDish.id].price = '$9'
    project.builder!.content[firstDish.id].details = ['Example <dietary info>']
    const edited = renderSite(project, { pageId: multi ? 'linden-menu-page' : 'home' })
    expect(edited).toContain('Example &lt;dietary info&gt;')
    expect(edited).toContain('<span>$9</span>')
    const visitPage = multi ? 'linden-visit-page' : 'home'
    const visit = renderSite(project, { pageId: visitPage })
    expect(visit).toContain('data-office-day="0"')
    expect(visit).toContain('data-hours-time-zone="America/Los_Angeles"')
    expect(visit.match(/data-booking-stage/g)).toHaveLength(3)
    expect(visit).toContain('type="radio" name="time" value="7:00 pm" disabled')
    expect(visit).not.toContain('data-endpoint=')
    project.builder!.content['linden-reserve'].endpoint = 'https://example.com/reservations'
    expect(renderSite(project, { pageId: visitPage })).toContain('data-endpoint="https://example.com/reservations"')
    expect(renderSite(project, { pageId: visitPage, preview: true })).not.toContain('data-endpoint=')
    const rebuilt = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'restaurant', multi, true).project
    expect(projectSchema.safeParse(rebuilt).success).toBe(true)
    expect(renderSite(rebuilt)).toContain('data-builder-style="restaurant"')
    expect(renderSite(rebuilt)).toContain('data-venue-hours=')
    expect(Object.values(rebuilt.builder!.content).filter(({ hoursSource }) => hoursSource)).toHaveLength(2)
  }
})

test('Restaurant exports local photos, fonts, notices and accurate setup instructions for every stack', async () => {
  for (const stack of exportStacks) {
    const project = restaurantDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(8)
    for (const name of ['DM-Serif-Display', 'DM-Sans']) expect(files.some((file) => file.endsWith('/licenses/' + name + '.txt'))).toBe(true)
    const css = await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')
    expect(css).toContain("font-family:'DM Serif Display'")
    expect(css).toContain("font-family:'DM Sans'")
    const readme = await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Linden Table is fictional')
    expect(readme).toContain('configure an HTTPS endpoint')
  }
}, 30000)
