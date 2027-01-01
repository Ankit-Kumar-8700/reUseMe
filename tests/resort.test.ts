import JSZip from 'jszip'
import { expect, test } from 'vitest'
import { appendCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { resortDesign } from '../src/catalog/resort/template'
import { createZip, renderSite } from '../src/exports/export'
import { exportStacks } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test('Hotel and Resort composes editable elements and connected single and multipage routes', () => {
  for (const multi of [false, true]) {
    const project = projectSchema.parse(resortDesign(initialProject, multi))
    expect(project.layout.pages.map(({ slug }) => slug)).toEqual(multi ? ['home', 'rooms', 'experiences', 'location'] : ['home'])
    const kinds = project.builder!.insertedElements.map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['NAV1','HERO6','BROWSE10','HEAD3','CARD4','CAR1','GRID1','GRID8','GRID6','TST10','UTL7','FOOT3']))
    expect(kinds.every((kind) => insertableKinds.includes(kind))).toBe(true)
    const home = renderSite(project)
    expect(home).toContain('data-scenic-progress')
    expect(home.match(/data-photo-parallax/g)).toHaveLength(3)
    expect(home).toContain('data-stay-sheet-enabled="true"')
    expect(home).toContain('data-stay-style="capsule"')
    expect(home).toContain('Demo only.')
    expect(home).not.toContain('data-stay-provider=')
    expect(home).toContain('data-booking-footer')
    expect(home).toContain(multi ? 'href="pages/rooms.html#cove-rooms"' : 'href="#cove-rooms"')
    project.builder!.content['cove-scenes'].tabletSlides = 2
    expect(renderSite(project)).toMatch(/id="cove-scenes"[^>]+data-fade="true"[^>]+--slides-tablet:2/)
    project.builder!.elementEdits['cove-welcome'] = { layout: { arrangement: 'stack' } }
    expect(renderSite(project)).toMatch(/<section class="builder-split-heading"[^>]+id="cove-welcome"[^>]+data-arrangement="stack"/)
    const experiences = renderSite(project, { pageId: multi ? 'cove-experiences-page' : 'home' })
    expect(experiences).toMatch(/id="cove-experience-pool"[^>]*>\s*<figure/)
    const rooms = renderSite(project, { pageId: multi ? 'cove-rooms-page' : 'home' })
    expect(rooms).toContain('One king bed')
    expect(rooms).toContain('Rate available on request')
    if (multi) expect(rooms).toContain('href="../index.html#cove-booking"')
    project.builder!.content['cove-booking'].url = 'https://example.com/reserve'
    expect(renderSite(project)).toContain('data-stay-provider="https://example.com/reserve"')
    expect(renderSite(project, { preview: true })).not.toContain('data-stay-provider=')
    project.builder!.content['cove-booking'].url = 'http://example.com/reserve'
    expect(renderSite(project)).not.toContain('data-stay-provider=')
    const rebuilt = appendCombination({ ...initialProject, builder: emptyBuilder }, 'home', 'resort', multi, true).project
    expect(projectSchema.safeParse(rebuilt).success).toBe(true)
    expect(renderSite(rebuilt)).toContain('data-builder-style="resort"')
  }
})

test('Hotel and Resort packages local photography, both fonts and the booking integration guide', async () => {
  for (const stack of exportStacks) {
    const project = resortDesign({ ...initialProject, stack }, true)
    const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
    const files = Object.keys(zip.files).filter((file) => !zip.files[file].dir)
    expect(files.filter((file) => /\/assets\/builder\/image-\d+\.jpg$/.test(file))).toHaveLength(5)
    for (const font of ['Marcellus', 'Mulish']) expect(files.some((file) => file.endsWith('/licenses/' + font + '.txt'))).toBe(true)
    const css = await zip.file(files.find((file) => file.endsWith('/styles/site.css'))!)!.async('string')
    expect(css).toContain("font-family:'Marcellus'")
    expect(css).toContain("font-family:'Mulish'")
    const readme = await zip.file(files.find((file) => file.endsWith('/README.md'))!)!.async('string')
    expect(readme).toContain('Driftwood Cove Resort is fictional')
    expect(readme).toContain('Configure the provider to accept check-in, check-out and guests')
  }
}, 30000)
