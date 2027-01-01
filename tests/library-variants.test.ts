import { describe, expect, test } from 'vitest'
import catalog from '../reUseMe Design Catalog.md?raw'
import { flatten, part } from '../src/catalog/builder/blueprint'
import { appendCombination, copyBuilderNodes, saveBuilderCombination } from '../src/catalog/builder/combinations'
import { emptyBuilder } from '../src/catalog/builder/model'
import { insertableKinds, type InsertableKind } from '../src/catalog/elements/model'
import { renderSite, websiteSource } from '../src/exports/export'
import { exportStacks, isPythonStack } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

const library = catalog.split('## Element library')[1].split('## Animation library')[0]
const kinds = [...library.matchAll(/^- \*\*([A-Z]+\d+) /gm)].map((match) => match[1])

describe('shared catalog variants', () => {
  test('every named element is insertable and produces marked content in Blank', () => {
    expect(kinds).toHaveLength(212)
    expect(insertableKinds).toEqual(expect.arrayContaining(kinds))
    const project = projectSchema.parse({ ...initialProject,
      builder: flatten({ home: kinds.map((kind) => part(kind as InsertableKind, undefined, [], 'element-' + kind.toLowerCase())) }) })
    const html = renderSite(project, { preview: true })
    for (const kind of kinds) expect(html, kind).toContain(`data-component="${kind}"`)
  })

  test('copies a reusable group with its collection controls and responsive motion settings', () => {
    const source = flatten({ home: [
      part('GROUP', {}, [
        part('GRID5', {}, [part('CARD4', { title: 'Example', priceCents: 600 }, [], 'card')], 'collection'),
        part('BROWSE5', { variantTarget: 'collection' }, [], 'price-filter'),
        part('HEAD2', { title: 'Find an item' }, [], 'copy-heading', {
          animation: 'curtain', animationDevices: { phone: false }, color: '#774455',
          responsive: { linked: false, desktop: { padding: 36, width: 82 }, phone: { width: 100 } },
        }),
      ], 'group'),
    ] })
    const { builder } = copyBuilderNodes(source, emptyBuilder, source.insertedElements, new Map([['home', 'home']]))
    const collection = builder.insertedElements.find(({ kind }) => kind === 'GRID5')!
    const filter = builder.insertedElements.find(({ kind }) => kind === 'BROWSE5')!
    const heading = builder.insertedElements.find(({ kind }) => kind === 'HEAD2')!
    expect(collection.id).not.toBe('collection')
    expect(builder.content[filter.id].variantTarget).toBe(collection.id)
    const settings = source.elementEdits['copy-heading']
    expect(builder.elementEdits[heading.id]).toMatchObject(settings)
    expect(renderSite(projectSchema.parse({ ...initialProject, builder }), { preview: true })).toContain(`data-catalog-target="${collection.id}"`)
    const saved = saveBuilderCombination(source, 'group', 'Styled collection')
    const existing = appendCombination(initialProject, 'home', 'corporate', false, true).project
    const library = { ...existing, builder: { ...existing.builder!, combinations: saved.combinations } }
    const reused = appendCombination(library, 'home', saved.combinations![0].id, false).project
    const inserted = reused.builder?.insertedElements.find(({ id }) => reused.builder?.content[id]?.title === 'Find an item')
    expect(inserted).toBeDefined()
    expect(reused.builder?.elementEdits[inserted!.id]).toMatchObject(settings)
    const preview = renderSite(projectSchema.parse(reused), { preview: true })
    expect(preview).toContain('--desktop-padding:36px')
    expect(preview).toContain('--phone-width:100%')
    const { project: composed } = appendCombination(projectSchema.parse({ ...initialProject, builder }), 'home', 'timeline', false)
    const timeline = composed.builder?.insertedElements.find(({ id }) => composed.builder?.content[id]?.timelineLayout === 'alternating')
    expect(timeline?.kind).toBe('SECTION')
    expect(composed.builder?.insertedElements.filter(({ parent, kind }) => parent === timeline?.id && kind === 'INFO4')).toHaveLength(3)
  })

  test.each(exportStacks)('ships library scripts and motion settings across %s', async (stack) => {
    const builder = flatten({ home: [
      part('LOAD4', { figure: 37 }, [], 'loader'), part('PRC4', { priceCents: 3200 }, [], 'usage'),
      part('HEAD2', {}, [], 'heading', { animation: 'flip-y', animationOffset: 40, animationDevices: { phone: false } }),
      part('OVR2', { overlayExit: 'slide-away' }, [], 'sheet'),
      part('AUDIO', { audioTranscript: 'An editable transcript' }, [], 'episode'),
      part('FORM1', { accountMock: 'sign-up' }, [], 'account-example'),
      part('NAV2', { monogram: 'RS', mastheadShrinkAt: 80 }, [], 'masthead'),
      part('SECTION', { timelineLayout: 'alternating', timelineGap: 42 }, [part('INFO4'), part('INFO4')], 'timeline'),
      part('BTN1', { title: 'Explore' }, [], 'call-to-action', { hover: { effect: 'arrow-nudge', nudgeDistance: 9 } }),
      part('BTN4', { title: 'More' }, [], 'more', { hover: { effect: 'icon-morph', morphIcon: 'plus' } }),
      part('HEAD1', { title: 'Read with the scroll' }, [], 'scroll-copy', { animation: 'scroll-fill', animationScrollRange: 600 }),
      part('GRID5', {}, [part('CARD4', { coordinates: { lat: 35, lng: -120 } }, [], 'mapped-card')], 'locations'),
      part('UTL7', { variantTarget: 'locations', mapRoute: true }, [], 'route-map'),
      part('BROWSE10', { variantTarget: 'locations', stayPeriod: 'month' }, [], 'travel-month'),
      part('IMG1', { imageLoading: 'viewport', media: { alt: 'Image fallback', position: 50,
        image: { width: 1, height: 1, data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nxoAAAAASUVORK5CYII=' } } }, [], 'deferred'),
    ] })
    const files = await websiteSource(projectSchema.parse({ ...initialProject, stack, builder }))
    const runtime = files[stack === 'html' ? 'scripts/builder.js' : isPythonStack(stack) ? 'static/scripts/builder.js' : 'src/portfolio.js']
    expect(runtime).toContain('function startLibraryVariants(')
    expect(runtime).toContain('function libraryResultsControls(')
    expect(runtime).toContain('function startLibraryOverlays(')
    expect(runtime).toContain('function startSharedTextAnimations(')
    for (const text of ['An editable transcript','Demo only']) expect(Object.values(files).some((file) => file.includes(text))).toBe(true)
    expect(Object.values(files).some((file) => file.includes('data-animation-off-phone') && file.includes('data-animation-offset'))).toBe(true)
    const rendered = Object.values(files).find((file) => file.includes('Image fallback') && file.includes('data-viewport-image'))
    expect(rendered).toContain('<noscript')
    const source = Object.entries(files).filter(([path]) => /\.(html|jsx|tsx)$/.test(path)).map(([, file]) => file).join('\n')
    expect(source).toContain('data-listing-map-plot')
    expect(source).toContain('data-stay-month')
    expect(source).toContain('builder-monogram')
    expect(source).toContain('data-timeline-layout')
    expect(source).toContain('data-nudge-arrow')
    expect(source).toContain('data-morph-icon')
    expect(source).toContain('data-animation-scroll-range')
  })
})
