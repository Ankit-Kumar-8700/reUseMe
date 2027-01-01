import type { Project } from '../../project/project'
import { defaultLayout, itemPageId, newId, uniqueSlug, type SiteLayout } from '../../project/layout'
import { elementLibrary, type ElementOptions, type ElementPlacement, type InsertableKind } from '../elements/model'
import { samplePortrait } from '../portfolio/assets'
import { portfolioDefaults } from '../portfolio/model'
import { portfolioDesign, portfolioProjectPrefix } from '../portfolio/template'
import { resumeDefaults } from '../resume/model'
import { resumeDesign, resumeProjectPrefix } from '../resume/template'
import { photographyDesign } from '../photography/template'
import { developerDesign } from '../developer/template'
import { creatorDesign } from '../creator/template'
import { consultantDesign } from '../consultant/template'
import { constructionDesign } from '../construction/template'
import { firmDesign } from '../firm/template'
import { agencyDesign } from '../agency/template'
import { corporateDesign } from '../corporate/template'
import { storeDesign } from '../store/template'
import { downloadDesign } from '../downloads/template'
import { fashionDesign } from '../fashion/template'
import { electronicsDesign } from '../electronics/template'
import { groceryDesign } from '../grocery/template'
import { saasDesign } from '../saas/template'
import { launchDesign } from '../launch/template'
import { mobileAppDesign } from '../mobile-app/template'
import { developerToolDesign } from '../developer-tool/template'
import { waitlistDesign } from '../waitlist/template'
import { restaurantDesign } from '../restaurant/template'
import { bakeryDesign } from '../bakery/template'
import { fineDiningDesign } from '../fine-dining/template'
import { resortDesign } from '../resort/template'
import { foodTruckDesign } from '../food-truck/template'
import { flatten, part, type SectionSpec } from './blueprint'
import { pageHero } from './page-sections'
import { bookingFields, photoControlId, type Photography } from '../photography/model'
import { basicCreatorContent } from '../creator/model'
import { basicDeveloperContent } from '../developer/model'
import { basicPhotoContent } from '../photography/model'
import { branch, builderLimit, emptyBuilder, footerKinds, kindIn, navKinds, newElementId, ownerId, type Builder, type BuilderContent } from './model'

const headline = (title: string, pageHeading = true) => part('HEAD1', { title, pageHeading })
const copy = (text: string) => part('TEXT1', { text })
const button = (title: string, url: string) => part('BTN4', { title, url })
const nav = (kind: InsertableKind, children: SectionSpec[]) => part(kind, { autoNavigation: false }, children)
const group = (children: SectionSpec[], key?: string) => part('SECTION', {}, children, key)
const photo = (kind: InsertableKind) => part(kind, { media: { image: samplePortrait, alt: 'Sample portrait of Alex Morgan', position: 46 }, usePlaceholder: false })
const contact = (kind: InsertableKind) => part(kind, { title: portfolioDefaults.contactTitle, text: portfolioDefaults.invitation,
  fields: portfolioDefaults.fields, action: portfolioDefaults.submitLabel }, undefined, 'contact')

function portfolioBlueprint(multi: boolean) {
  const p = portfolioDefaults
  const hero = part('HERO1', undefined, [
    part('GROUP', undefined, [part('TEXT5', { labels: p.roles }), part('HEAD1', { title: 'Hi, I’m', useStudioName: true, pageHeading: true }),
      copy(p.pitch), button(p.workLabel, '#work'), part('UTL8', { title: p.cvLabel })]),
    part('GROUP', undefined, [photo('IMG3'), part('UTL5', { title: p.available }), part('UTL5', { title: p.experience })]),
  ])
  const work = group([headline(p.workTitle, multi), copy(p.workIntro), part('GRID3', undefined, p.projects.map((item) =>
    part('CARD3', { title: item.name, category: item.type, location: item.year, text: item.problem, body: [item.problem, item.process, item.result].join('\n\n'),
      ...(multi ? { action: 'View case study', destinationPage: itemPageId(portfolioProjectPrefix, item.id) } : {}) })))], 'work')
  const about = group([part('HERO1', undefined, [photo('IMG5'), part('GROUP', undefined, [headline(p.aboutTitle, multi), copy(p.story), copy(p.interests)])]),
    ...p.timeline.map((entry) => part('INFO4', { location: entry.date, title: entry.title, text: entry.description })),
    headline(p.praiseTitle, false), part('GRID1', undefined, p.quotes.map((entry) => part('TST1', { title: entry.name, text: entry.quote, location: entry.role })))], 'about')
  return flatten({
    home: [nav('NAV3', [button(p.navWork, '#work'), button(p.navAbout, '#about'), button(p.navContact, '#contact'),
      part('BTN1', { title: p.hireLabel, url: '#contact' })]), hero, part('CAR6', { labels: p.skills }), ...(!multi ? [work, about, contact('FORM3')] : []),
      part('FOOT4', {}, [part('UTL2')])],
    ...(multi ? { 'portfolio-work': [work], 'portfolio-about': [about], 'portfolio-contact': [contact('FORM3')],
      ...Object.fromEntries(p.projects.map((item) => [itemPageId(portfolioProjectPrefix, item.id), [
        part('UTL1', {}, [button('Selected work', '#work')]), headline(item.name), copy(item.problem), headline('Process', false), copy(item.process),
        headline('Result', false), copy(item.result),
      ]])) } : {}),
  })
}

function resumeBlueprint(multi: boolean, layout: SiteLayout) {
  const r = resumeDefaults
  const summary = group([headline(r.labels.summary), copy(r.summary), part('GRID1', undefined, r.facts.map((item) =>
    part('CARD2', { title: item.label, text: item.value })))], 'summary')
  const experience = group([headline(r.labels.experience), ...r.experience.map((item) =>
    part('INFO4', { title: item.role, category: item.company, location: item.dates, details: item.bullets })),
    headline(r.labels.skills, false), part('GRID1', undefined, r.skills.map((item) =>
      part('INFO7', { title: item.label, figure: item.level })))], 'experience')
  const credentials = group([headline(r.labels.education), ...r.education.map((item) =>
    part('CARD4', { title: item.title, text: item.detail, location: item.date })),
    headline(r.labels.projects, false), part('GRID1', undefined, r.projects.map((item) => part('CARD1', {
      title: item.name, text: item.description, details: item.tags, usePlaceholder: true,
      ...(multi ? { action: 'View project', destinationPage: itemPageId(resumeProjectPrefix, item.id) } : {}),
    })))], 'credentials')
  const reach = part('FORM1', { title: r.labels.contact, text: r.invitation, fields: r.fields }, undefined, 'contact')
  const experiencePage = layout.pages.find(({ id }) => /experience/.test(id))?.id ?? 'cv-career'
  return flatten({
    home: [nav('SIDE1', [photo('IMG2'), copy(r.role), copy(r.location), button('Summary', '#summary'), button('Experience', '#experience'),
      button('Credentials', '#credentials'), button('Contact', '#contact'), part('UTL8', { title: r.downloadLabel })]),
      summary, ...(!multi ? [experience, credentials, reach] : []), part('FOOT2', {}, [part('UTL2')])],
    ...(multi ? { [experiencePage]: [experience], 'cv-credentials': [credentials], 'cv-contact': [reach],
      ...Object.fromEntries(r.projects.map((item) => [itemPageId(resumeProjectPrefix, item.id),
        [part('UTL1', {}, [button('Credentials & projects', '#credentials')]), headline(item.name), copy(item.description)]])) } : {}),
  })
}

function compositionBlueprint(source: Photography, family: string): Builder {
  const defaults: Partial<Record<InsertableKind, BuilderContent>> =
    family === 'photography' ? basicPhotoContent : family === 'developer' ? basicDeveloperContent : basicCreatorContent
  const content: Record<string, BuilderContent> = {}
  const nodes = source.insertedElements.map((node) =>
    !node.parent && node.kind === 'GROUP' && /navigation$/.test(node.id) ? { ...node, kind: 'NAV3' as const } : node)
  for (const node of nodes) {
    const value = { ...defaults[node.kind], ...source.content[node.id] } as BuilderContent
    if (kindIn(navKinds, node.kind)) { value.shared = true; value.autoNavigation = false; value.useStudioName = true }
    if (kindIn(footerKinds, node.kind)) { value.shared = true; value.useStudioName = true }
    if (node.kind === 'FORM7') value.fields = bookingFields(value)
    if (node.kind === 'HERO6') {
      value.title = undefined
      value.text = undefined
    }
    if (node.kind === 'TEXT5' || node.kind === 'CAR6') value.labels ??= value.details
    content[node.id] = value
  }
  return { insertedElements: nodes, content, elementEdits: source.elementEdits ?? {} }
}

const sectionBlueprints = {
  'hero': { label: 'Split hero and call to action', parts: [part('HERO1', undefined, [
    part('GROUP', undefined, [headline('Introduce your website'), copy('Tell visitors what you make, do, or offer.'), part('BTN1', { title: 'Explore' })]), part('IMG3'),
  ])] },
  'page-hero': { label: 'Page introduction', parts: [pageHero('Introduce this page', 'Give visitors an overview and a clear next step.', {
    label: 'Explore', actions: [part('BTN1', { title: 'Continue' })],
  })] },
  'features': { label: 'Feature or service cards', parts: [group([headline('What we offer', false), part('GRID1', undefined,
    ['First feature', 'Second feature', 'Third feature'].map((title) => part('CARD2', { title })))])] },
  'pricing': { label: 'Pricing comparison', parts: [group([headline('Choose a plan', false), part('GRID1', undefined,
    [['Starter', '$19'], ['Pro', '$39'], ['Studio', '$69']].map(([title, price]) => part('PRC1', { title, price })))])] },
  'gallery': { label: 'Searchable image gallery', parts: [part('GRID5', { title: 'Gallery' }, [
    part('IMG8', { title: 'New image', category: 'First collection' }), part('IMG8', { title: 'Another image', category: 'Second collection' }),
  ])] },
  'carousel': { label: 'Card carousel', parts: [part('CAR2', { title: 'Highlights' }, [part('CARD1'), part('CARD1'), part('CARD1')])] },
  'timeline': { label: 'Scrolling timeline', parts: [part('SECTION', { title: 'Milestones', timelineLayout: 'alternating' }, [
    part('INFO4', { title: 'First milestone', location: '2024' }),
    part('INFO4', { title: 'Second milestone', location: '2025' }),
    part('INFO4', { title: 'Third milestone', location: '2026' }),
  ])] },
  'faq': { label: 'Frequently asked questions', parts: [group([headline('Frequently asked questions', false),
    part('FAQ', { title: 'How does this work?' }), part('FAQ', { title: 'How do I get started?' })])] },
  'tabs': { label: 'Tabbed information', parts: [part('TABSET', { title: 'Details' }, [part('TAB', { title: 'Overview' }), part('TAB', { title: 'Specifications' })])] },
  'contact': { label: 'Contact and newsletter', parts: [part('GRID1', {}, [part('FORM1'), part('FORM6')], undefined, { layout: { columns: 2 } })] },
  'store': { label: 'Product catalog and cart', parts: [part('SIDE7'), part('GRID5', { title: 'Browse products' }, [
    part('CARD5', { title: 'Sample notebook', priceCents: 1800, category: 'Stationery' }),
    part('CARD5', { title: 'Sample desk set', priceCents: 3200, category: 'Accessories' }),
    part('CARD5', { title: 'Sample weekly planner', priceCents: 2400, category: 'Stationery' }),
  ])] },
} satisfies Record<string, { label: string; parts: SectionSpec[] }>

const templates = {
  portfolio: { label: '1.1 Personal Portfolio', design: portfolioDesign },
  resume: { label: '1.2 Résumé / CV', design: resumeDesign },
  photography: { label: '1.3 Photography Studio', design: photographyDesign },
  developer: { label: '1.4 Developer Portfolio', design: developerDesign },
  creator: { label: '1.5 Creator Link Page', design: creatorDesign },
  corporate: { label: '2.1 Corporate Business', design: corporateDesign },
  agency: { label: '2.2 Creative Agency', design: agencyDesign },
  consultant: { label: '2.3 Consultant / Coach', design: consultantDesign },
  construction: { label: '2.4 Construction and Home Services', design: constructionDesign },
  firm: { label: '2.5 Law and Accounting Firm', design: firmDesign },
  'online-store': { label: '3.1 Online Store', design: storeDesign },
  'digital-downloads': { label: '3.2 Digital Downloads', design: downloadDesign },
  'fashion-boutique': { label: '3.3 Fashion Boutique', design: fashionDesign },
  'electronics-gadgets': { label: '3.4 Electronics and Gadgets', design: electronicsDesign },
  'grocery-organic': { label: '3.5 Grocery and Organic', design: groceryDesign },
  'saas-landing': { label: '4.1 SaaS Landing', design: saasDesign },
  'product-launch': { label: '4.2 Product Launch', design: launchDesign },
  'mobile-app': { label: '4.3 Mobile App', design: mobileAppDesign },
  'developer-tool': { label: '4.4 Developer Tool and Docs', design: developerToolDesign },
  waitlist: { label: '4.5 Waitlist / Coming Soon', design: waitlistDesign },
  restaurant: { label: '5.1 Restaurant / Café', design: restaurantDesign },
  bakery: { label: '5.2 Bakery', design: bakeryDesign },
  'fine-dining': { label: '5.3 Fine Dining', design: fineDiningDesign },
  resort: { label: '5.4 Hotel and Resort', design: resortDesign },
  'food-truck': { label: '5.5 Food Truck / Cloud Kitchen', design: foodTruckDesign },
}
export const combinations = [
  ...Object.entries(sectionBlueprints).map(([id, { label }]) => ({ id, label, site: false })),
  ...Object.entries(templates).map(([id, { label }]) => ({ id, label, site: true })),
]

function remapValue(value: BuilderContent, ids: Map<string, string>, pages: Map<string, string>, anchors: Map<string, string>) {
  return {
    ...value,
    url: value.url?.startsWith('#') && anchors.has(value.url.slice(1)) ? '#' + anchors.get(value.url.slice(1)) : value.url,
    dialogTarget: value.dialogTarget && (ids.get(value.dialogTarget) ?? value.dialogTarget),
    productRef: value.productRef && (ids.get(value.productRef) ?? value.productRef),
    offerRef: value.offerRef && (ids.get(value.offerRef) ?? value.offerRef),
    hoursSource: value.hoursSource && (ids.get(value.hoursSource) ?? value.hoursSource),
    comparisonProduct: value.comparisonProduct && (ids.get(value.comparisonProduct) ?? value.comparisonProduct),
    browseTarget: value.browseTarget && (ids.get(value.browseTarget) ?? value.browseTarget),
    variantTarget: value.variantTarget && (ids.get(value.variantTarget) ?? value.variantTarget),
    destinationPage: value.destinationPage && (pages.get(value.destinationPage) ?? value.destinationPage),
    activeOnPages: value.activeOnPages?.map((id) => pages.get(id) ?? id),
  }
}

function remapOptions(options: ElementOptions, ids: Map<string, string>, pages: Map<string, string>, anchors: Map<string, string>) {
  const { click } = options
  return { ...options, anchor: undefined, locked: undefined, click: click && {
    ...click, target: click.target && (anchors.get(click.target) ?? click.target),
    page: click.page && (pages.get(click.page) ?? click.page),
  } }
}

export function copyBuilderNodes(source: Builder, target: Builder, sourceNodes: Builder['insertedElements'], pages: Map<string, string>,
  replacements: Map<string, string> = new Map()): { builder: Builder; first?: string } {
  if (target.insertedElements.length + sourceNodes.length > builderLimit) return { builder: target }
  const ids = new Map(sourceNodes.map(({ id }) => [id, replacements.get(id) ?? newElementId()]))
  const anchors = new Map(ids)
  for (const [before, after] of ids) {
    const alias = source.elementEdits[before]?.anchor
    if (alias) anchors.set(alias, after)
  }
  const content = { ...target.content }
  const edits = { ...target.elementEdits }
  const added = sourceNodes.map((node) => {
    const id = ids.get(node.id)!
    const value = source.content[node.id]
    if (value) content[id] = remapValue(value, ids, pages, anchors)
    if (source.elementEdits[node.id]) edits[id] = remapOptions(source.elementEdits[node.id], ids, pages, anchors)
    for (const field of value?.fields ?? []) {
      const key = 'field-' + field.id
      const fieldStyle = source.elementEdits[photoControlId(node.id, key)]
      if (fieldStyle) edits[photoControlId(id, key)] = remapOptions(fieldStyle, ids, pages, anchors)
    }
    return { ...node, id, page: pages.get(node.page) ?? node.page, parent: node.parent && ids.get(node.parent),
      placement: node.placement && ids.has(node.placement.target) ? { ...node.placement, target: ids.get(node.placement.target)! } : undefined }
  })
  if (Object.keys(edits).length > 600) return { builder: target }
  return { builder: { ...target, insertedElements: [...target.insertedElements, ...added], content, elementEdits: edits }, first: added[0]?.id }
}

export function duplicateBuilderPage(builder: Builder, from: string, to: string) {
  const shared = new Set(builder.insertedElements.filter((node) => !ownerId(node) && builder.content[node.id]?.shared)
    .flatMap(({ id }) => [...branch(builder.insertedElements, id)]))
  return copyBuilderNodes(builder, builder, builder.insertedElements.filter(({ page, id }) => page === from && !shared.has(id)), new Map([[from, to]])).builder
}

export function saveBuilderCombination(builder: Builder, root: string, name: string): Builder {
  const combinations = builder.combinations ?? []
  if (!name.trim() || combinations.length >= 20) return builder
  const ids = branch(builder.insertedElements, root)
  const nodes = builder.insertedElements.filter(({ id }) => ids.has(id))
  const slice = copyBuilderNodes(builder, emptyBuilder, nodes, new Map(nodes.map(({ page }) => [page, 'home']))).builder
  if (!slice.insertedElements.length) return builder
  return { ...builder, combinations: [...combinations, { id: newElementId(), name: name.trim().slice(0, 80), parts: slice }] }
}

export function appendCombination(project: Project, page: string, id: string, multi: boolean, theme = false, placement?: ElementPlacement) {
  const target = project.builder ?? emptyBuilder
  const base = { ...project, layout: defaultLayout, builder: undefined, portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined }
  const template = templates[id as keyof typeof templates]
  const combination = sectionBlueprints[id as keyof typeof sectionBlueprints]
  const saved = target.combinations?.find((entry) => entry.id === id)
  if (!template && !combination && !saved) return { project, first: undefined }
  const sample = template?.design(base, multi)
  const sampleLayout = sample?.layout ?? defaultLayout
  const sourceModel = sample?.photography ?? sample?.developer ?? sample?.creator
  const source = saved?.parts ?? sample?.builder ?? (sourceModel ? compositionBlueprint(sourceModel, id) : id === 'portfolio' ? portfolioBlueprint(multi)
    : id === 'resume' ? resumeBlueprint(multi, sampleLayout) : flatten({ home: combination.parts }))
  const parent = !template && placement ? target.insertedElements.find(({ id }) => id === placement.target) : undefined
  const pages = new Map([[sampleLayout.home, parent?.page ?? page]])
  let layout = project.layout
  const family = template && theme ? sample?.builder?.appearance?.palette ??
    id as NonNullable<SiteLayout['pages'][number]['design']>['builderTheme'] : undefined
  const starterAppearance = family && !target.insertedElements.length ? sample?.builder?.appearance : undefined
  const starterDesign = starterAppearance ? sampleLayout.pages.find((entry) => entry.id === sampleLayout.home)?.design : undefined
  if (family) {
    layout = { ...layout, pages: layout.pages.map((entry) => entry.id === page
      ? { ...entry, design: { ...starterDesign, ...entry.design,
        builderTheme: family, theme: undefined, colors: undefined } } : entry) }
  }
  for (const entry of sampleLayout.pages) {
    if (entry.id === sampleLayout.home) continue
    if (layout.pages.length === 20) return { project, first: undefined }
    const id = newId('page')
    pages.set(entry.id, id)
    layout = { ...layout, pages: [...layout.pages, { ...entry, id, slug: uniqueSlug(layout, entry.slug),
      design: family ? { ...entry.design, builderTheme: family } : entry.design }] }
  }
  const result = copyBuilderNodes(source, target, source.insertedElements, pages)
  if (!result.first) return { project, first: undefined }
  const builder = result.builder
  if (starterAppearance) {
    builder.appearance = { ...starterAppearance }
    builder.currency = sample?.builder?.currency
  }
  if (builder.sitePhone === undefined && sample?.builder?.sitePhone) builder.sitePhone = sample.builder.sitePhone
  if (parent && placement) {
    builder.insertedElements = builder.insertedElements.map((node, index) =>
      index >= target.insertedElements.length && !ownerId(node) ? { ...node, placement } : node)
  }
  return { project: { ...project, layout, builder }, first: result.first }
}

export function combinationName(node: Builder['insertedElements'][number], builder: Builder) {
  return builder.content[node.id]?.title || elementLibrary[node.kind]
}
