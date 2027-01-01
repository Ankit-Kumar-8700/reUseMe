import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { builderPalette, emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { launchDesign } from '../src/catalog/launch/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Product Launch uses editable library elements and links the offer price in both layouts', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(launchDesign(initialProject, multi))
    expect(project.layout.pages[0].title).toBe('Overview')
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'specifications', 'buy'] : ['home'])
    const builder = project.builder!
    expect(builder.insertedElements.map(({ kind }) => kind)).toEqual(expect.arrayContaining([
      'NAV1','NAV7','HERO2','GRID10','GRID3','BROWSE8','IMG10','HOTSPOT','TST5','INFO6','TST1','INFO1','PRC5','FOOT2',
    ]))
    expect(builder.insertedElements.every(({ kind }) => insertableKinds.includes(kind))).toBe(true)
    builder.content['launch-buy'].price = '$179'
    expect(renderSite(project).includes('From $179')).toBe(true)
    expect(renderSite(project, { pageId: multi ? 'launch-buy-page' : 'home' }).includes('class="builder-offer-price">$179')).toBe(true)
    const appended = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'product-launch', multi, true).project
    expect(projectSchema.safeParse(appended).success).toBe(true)
    const offer = appended.builder!.insertedElements.find(({ kind }) => kind === 'PRC5')!
    expect(Object.values(appended.builder!.content).filter(({ offerRef }) => offerRef === offer.id)).toHaveLength(2)
    expect(renderSite(appended).includes('data-ambient="beams"')).toBe(true)
  }
  expect(builderPalette({ builderTheme: 'launch', theme: 'ink' }).primary).toBe('#0066cc')
  expect(builderPalette({ builderTheme: 'launch', theme: 'mint' }).primary).toBe('#ff5c77')
}, 15000)

test('Product Launch exports the local film, captions, artwork, and licensed type for every stack', async () => {
  for (const stack of exportStacks) {
    const zip = await JSZip.loadAsync((await createZip(launchDesign({ ...initialProject, stack }, true))).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files)
    expect(files.some((name) => name.endsWith('/assets/launch/launch-film.webm'))).toBe(true)
    expect(files.some((name) => name.endsWith('/licenses/Urbanist.txt'))).toBe(true)
    expect(files.filter((name) => /\/assets\/builder\/image-\d+\.webp$/.test(name))).toHaveLength(1)
    const caption = files.find((name) => name.endsWith('.vtt'))!
    expect(await zip.file(caption)!.async('string')).toContain('The camera pulls back')
  }
}, 30000)
