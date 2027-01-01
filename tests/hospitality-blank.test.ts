import { expect, test } from 'vitest'
import { bakeryDesign } from '../src/catalog/bakery/template'
import { flatten, part } from '../src/catalog/builder/blueprint'
import { emptyBuilder, type Builder } from '../src/catalog/builder/model'
import { insertableKinds } from '../src/catalog/elements/model'
import { fineDiningDesign } from '../src/catalog/fine-dining/template'
import { foodTruckDesign } from '../src/catalog/food-truck/template'
import { resortDesign } from '../src/catalog/resort/template'
import { restaurantDesign } from '../src/catalog/restaurant/template'
import { renderSite } from '../src/exports/export'
import { defaultLayout, newId } from '../src/project/layout'
import { initialProject, projectSchema, type Project } from '../src/project/project'

// Place individual library elements, then apply the same content, anchor and page settings exposed in Studio.
function assembleFromBlank(example: Project) {
  const source = example.builder!
  const pageIds = new Map(example.layout.pages.map(({ id }) => [id, id === example.layout.home ? defaultLayout.home : newId('page')]))
  const layout = { home: defaultLayout.home, pages: example.layout.pages.map((page) => ({ ...page, id: pageIds.get(page.id)!,
    design: { ...page.design, builderTheme: source.appearance?.palette } })) }
  const builder: Builder = { ...emptyBuilder, insertedElements: [], elementEdits: {}, content: {},
    appearance: source.appearance, currency: source.currency, sitePhone: source.sitePhone }
  const elementIds = new Map<string, string>()

  for (const { id, kind, page, parent } of source.insertedElements) {
    expect(insertableKinds).toContain(kind)
    if (parent) expect(elementIds.has(parent)).toBe(true)
    const destination = pageIds.get(page)!
    const inserted = flatten({ [destination]: [part(kind)] })
    const element = inserted.insertedElements[0]
    elementIds.set(id, element.id)
    builder.insertedElements.push({ ...element, placement: parent ? { position: 'inside', target: elementIds.get(parent)! } : undefined })
    builder.content[element.id] = inserted.content[element.id]
    builder.elementEdits[element.id] = { ...source.elementEdits[id], anchor: source.elementEdits[id]?.anchor ?? id }
  }

  for (const [original, current] of elementIds) {
    const content = source.content[original]
    builder.content[current] = {
      ...builder.content[current], ...content,
      hoursSource: content.hoursSource && elementIds.get(content.hoursSource),
      productRef: content.productRef && elementIds.get(content.productRef),
      destinationPage: content.destinationPage && pageIds.get(content.destinationPage),
    }
  }

  return projectSchema.parse({ ...initialProject, name: example.name, title: example.title, description: example.description, layout, builder })
}

const behavior = /(?:data-component|data-builder-style|data-element-animation|data-element-trigger|data-motion|data-scroll|data-hero-zoom|data-carousel-fade|data-stay-sheet-enabled|data-photo-parallax|data-lightbox-gallery|data-lightbox-zoom|data-badge-corner|data-spice-level|data-store-add-motion|data-schedule-zone|data-booking-stage|data-form-step|data-venue-hours)="[^"]*"/g

test.each([
  { name: 'Restaurant / Café', design: restaurantDesign },
  { name: 'Bakery', design: bakeryDesign },
  { name: 'Fine Dining', design: fineDiningDesign },
  { name: 'Hotel and Resort', design: resortDesign },
  { name: 'Food Truck / Cloud Kitchen', design: foodTruckDesign },
])('$name can be assembled element by element in Blank for either layout', ({ design }) => {
    for (const multi of [false, true]) {
      const example = projectSchema.parse(design(initialProject, multi))
      const rebuilt = assembleFromBlank(example)
      expect(rebuilt.builder?.template).toBeUndefined()
      for (const sourcePage of example.layout.pages) {
        const localPage = rebuilt.layout.pages.find(({ slug }) => slug === sourcePage.slug)!
        const expected = renderSite(example, { pageId: sourcePage.id })
        const actual = renderSite(rebuilt, { pageId: localPage.id })
        expect(actual.match(behavior)).toEqual(expected.match(behavior))
        const links = (markup: string) => [...markup.matchAll(/<a href="([^"?]*(?:\.html|#[^"?]+))"/g)].map((match) => match[1])
          .filter((href) => !href.includes('#element-'))
        expect(links(actual)).toEqual(links(expected))
      }
    }
  }, 30000)
