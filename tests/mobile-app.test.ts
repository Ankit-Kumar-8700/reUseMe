import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { mobileAppDesign } from '../src/catalog/mobile-app/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Mobile App layouts use reusable elements and require configured HTTPS download links', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(mobileAppDesign(initialProject, multi))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'features', 'support'] : ['home'])
    const builder = project.builder!
    const kinds = builder.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV3','HERO1','IMG4','IMG9','CARD2','CAR3','INFO13','INFO5','PRC1','TST7','INFO1','FOOT10']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home.match(/Link not set/g)).toHaveLength(4)
    expect(home).toContain('data-element-animation="pop"')
    builder.iosStoreUrl = 'https://example.com/app'
    builder.androidStoreUrl = 'http://example.com/app'
    expect(renderSite(project).match(/href="https:\/\/example\.com\/app"/g)).toHaveLength(2)
    expect(renderSite(project)).not.toContain('href="http://example.com/app"')
    const explicit = builder.insertedElements.find(({ id }) => builder.content[id]?.appStore === 'ios')!
    builder.content[explicit.id].url = 'https://example.com/another-listing'
    expect(renderSite(project).match(/href="https:\/\/example\.com\/another-listing"/g)).toHaveLength(1)
    const assembled = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'mobile-app', multi, true).project
    expect(projectSchema.safeParse(assembled).success).toBe(true)
    expect(renderSite(assembled)).toContain('data-device-frame="phone"')
  }
})

test('Mobile App packages locally rendered screens and licensed Lexend in every export stack', async () => {
  for (const stack of exportStacks) {
    const zip = await JSZip.loadAsync((await createZip(mobileAppDesign({ ...initialProject, stack }, true))).bytes, { checkCRC32: true })
    const paths = Object.keys(zip.files)
    const readme = paths.find((name) => name.endsWith('/README.md'))!
    expect(await zip.file(readme)!.async('string')).toContain('Add your HTTPS App Store and Google Play listing URLs')
    expect(paths.some((name) => name.endsWith('/licenses/Lexend.txt'))).toBe(true)
    const css = paths.find((name) => name.endsWith('/styles/site.css'))!
    expect(await zip.file(css)!.async('string')).toContain('Lexend')
    if (stack === 'html' || stack === 'flask' || stack === 'fastapi') expect(paths.some((name) => name.endsWith('/assets/mobile-app/lexend.ttf'))).toBe(true)
  }
}, 30000)

test('An empty screen gallery retains its title and message without adding a tab stop', () => {
  const project = mobileAppDesign(initialProject, false)
  const builder = project.builder!
  builder.content['app-screens'].emptyMessage = 'No screens have been added.'
  for (const { id } of builder.insertedElements.filter(({ parent }) => parent === 'app-screens')) builder.elementEdits[id] = { hidden: true }
  for (const preview of [false, true]) {
    const html = renderSite(project, { preview })
    const gallery = html.slice(html.indexOf('id="app-screens"')).split('</section>')[0]
    expect(gallery).toContain('data-carousel-empty')
    expect(gallery).toContain('No screens have been added.')
    expect(gallery).toMatch(/class="builder-slides"(?![^>]*tabindex)/)
  }
})
