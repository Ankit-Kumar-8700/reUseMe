import type { Project } from '../../project/project'
import type { Artwork } from '../../project/assets'
import { linkedSiteContent } from '../../project/site-details'
import { studioVideo } from '../../project/bundled-video'
import { collapsedRouteAnchor } from '../../project/personal-layout'
import { pageFile, relativeSitePath, type SitePage } from '../../project/layout'
import { escapeHtml as h } from '../../exports/markup'
import { configureElements, element } from '../elements/render'
import { isHttpsLink, type ElementPlacement, type InsertedElement } from '../elements/model'
import { isPythonStack } from '../../exports/export-stacks'
import { readableOn } from '../elements/themes'
import { linkedArticlePage } from './article-page'
import { creatorArtwork, creatorVideoPath } from '../creator/assets'
import { developerScreenshots } from '../developer/assets'
import { samplePhotos } from '../photography/assets'
import { creatorCaptionPath } from '../creator/model'
import { accordionOwner, builderAmbient, builderPageDesign, builderPalette, builderVisitorPalettes, cardKinds, defaultImageAccordionRow, footerKinds, formKinds, gridKinds, imageKinds, kindIn, navKinds, ownerId, starterValue } from './model'
import { photoControlId } from '../photography/model'
import { builderDownloadPath } from './consulting-components'
import { builderComponent } from './components'
import libraryVariantsCss from './library-variants.css?raw'
import libraryVariantsRuntime from './library-variants-runtime.js?raw'
import libraryResultsRuntime from './library-results-runtime.js?raw'
import libraryLayoutRuntime from './library-layout-runtime.js?raw'
import libraryOverlayRuntime from './library-overlay-runtime.js?raw'
import { downloadSummary, isStoreProduct, storeCatalog, storeImageLink, storePageProduct, storeProducts } from './store-model'
import storeCss from './store.css?raw'
import storeRuntime from './store-runtime.js?raw'
import { storeFont } from '../store/assets'
import { downloadFonts } from '../downloads/assets'
import { campaignFilm, campaignFilmPath, fashionFonts } from '../fashion/assets'
import fashionCss from './fashion.css?raw'
import fashionRuntime from './fashion-runtime.js?raw'
import { electronicsFonts } from '../electronics/assets'
import { groceryFonts } from '../grocery/assets'
import { saasFonts } from '../saas/assets'
import { launchFilm, launchFilmPath, launchFont } from '../launch/assets'
import launchCss from './launch.css?raw'
import launchRuntime from './launch-runtime.js?raw'
import appCss from './app.css?raw'
import appRuntime from './app-runtime.js?raw'
import docsCss from './docs.css?raw'
import docsRuntime from './docs-runtime.js?raw'
import { docsFonts } from '../developer-tool/assets'
import waitlistCss from './waitlist.css?raw'
import waitlistRuntime from './waitlist-runtime.js?raw'
import { waitlistFonts } from '../waitlist/assets'
import restaurantCss from './restaurant.css?raw'
import { restaurantFonts } from '../restaurant/assets'
import bakeryCss from './bakery.css?raw'
import stayCss from './stay.css?raw'
import stayRuntime from './stay-runtime.js?raw'
import scheduleRuntime from './schedule-runtime.js?raw'
import lightboxRuntime from './lightbox-runtime.js?raw'
import truckCss from './food-truck.css?raw'
import { bakeryFonts } from '../bakery/assets'
import fineDiningCss from './fine-dining.css?raw'
import { candleFilm, candleFilmPath, fineDiningFonts } from '../fine-dining/assets'
import { resortFonts } from '../resort/assets'
import { truckFonts } from '../food-truck/assets'
import { appFont } from '../mobile-app/assets'
import techCss from './tech.css?raw'
import techRuntime from './tech-runtime.js?raw'
import groceryCss from './grocery.css?raw'
import groceryRuntime from './grocery-runtime.js?raw'
import productCss from './products.css?raw'
import productRuntime from './product-runtime.js?raw'
import downloadCss from './downloads.css?raw'
import downloadRuntime from './download-runtime.js?raw'
import elementsCss from '../elements/elements.css?raw'
import css from './builder.css?raw'
import { portfolioRuntime as sharedRuntime } from '../portfolio/shared-runtime'
import runtime from './runtime.js?raw'
import businessRuntime from './business-runtime.js?raw'
import consultingCss from './consulting.css?raw'
import consultingRuntime from './consulting-runtime.js?raw'
import editorialCss from './editorial.css?raw'
import editorialRuntime from './editorial-runtime.js?raw'
import businessCss from './business.css?raw'
import constructionCss from './construction.css?raw'
import constructionRuntime from './construction-runtime.js?raw'
import firmCss from './firm.css?raw'
import { consultantFonts } from '../consultant/assets'
import { constructionFonts } from '../construction/assets'
import { firmFonts } from '../firm/assets'
import { agencyFonts } from '../agency/assets'
import manrope from '../corporate/assets/manrope.ttf?inline'

export const manropePath = 'assets/corporate/manrope.ttf'
export const manropeFont = manrope
export function usesManrope(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'corporate')
}
export function usesAgencyFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'agency')
}
export function usesConsultantFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'consultant')
}
export function usesConstructionFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'construction')
}
export function usesFirmFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'firm')
}
export function builderStyles(project: Project, inlineFont: boolean) {
  const font = usesManrope(project) ? `@font-face{font-family:Manrope;src:url("${inlineFont ? manrope : '../' + manropePath}");
    font-weight:200 800;font-display:swap}\n` : ''
  const editorialFonts = usesAgencyFonts(project) ? agencyFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const guidanceFonts = usesConsultantFonts(project) ? consultantFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const tradeFonts = usesConstructionFonts(project) ? constructionFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const officeFonts = usesFirmFonts(project) ? firmFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const retailFont = usesStoreFont(project) ? `@font-face{font-family:'Plus Jakarta Sans';src:url("${inlineFont ? storeFont.data : '../' + storeFont.path}");font-weight:200 800;font-display:swap}` : ''
  const digitalFonts = usesDownloadFonts(project) ? downloadFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const boutiqueFonts = usesFashionFonts(project) ? fashionFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const electronicsType = usesElectronicsFonts(project) ? electronicsFonts
    .filter(({ family }) => family !== 'Inter' || !digitalFonts)
    .map(({ family, weights, data, path }) =>
      `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const groceryType = usesGroceryFonts(project) ? groceryFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const saasType = usesSaasFonts(project) ? saasFonts.filter(({ family }) => family !== 'Inter' || !(digitalFonts || electronicsType))
    .map(({ family, weights, data, path }) => `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const launchType = usesLaunchFont(project) ? `@font-face{font-family:'Urbanist';src:url("${inlineFont ? launchFont.data : '../' + launchFont.path}");font-weight:${launchFont.weights};font-display:swap}` : ''
  const appType = usesAppFont(project) ? `@font-face{font-family:'Lexend';src:url("${inlineFont ? appFont.data : '../' + appFont.path}");font-weight:${appFont.weights};font-display:swap}` : ''
  const docsType = usesDocsFonts(project) ? docsFonts.map(({ family, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:100 900;font-display:swap}`).join('\n') : ''
  const waitlistType = usesWaitlistFonts(project) ? waitlistFonts.filter(({ family }) => family !== 'Inter' || !(digitalFonts || electronicsType || saasType))
    .map(({ family, weights, data, path }) => `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const restaurantType = usesRestaurantFonts(project) ? restaurantFonts.filter(({ family }) => family !== 'DM Sans' || !editorialFonts)
    .map(({ family, weights, data, path }) => `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const bakeryType = usesBakeryFonts(project) ? bakeryFonts.filter(({ family }) => family !== 'Nunito' || !groceryType)
    .map(({ family, weights, data, path }) => `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const diningType = usesFineDiningFonts(project) ? fineDiningFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const resortType = usesResortFonts(project) ? resortFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  const truckType = usesTruckFonts(project) ? truckFonts.map(({ family, weights, data, path }) =>
    `@font-face{font-family:'${family}';src:url("${inlineFont ? data : '../' + path}");font-weight:${weights};font-display:swap}`).join('\n') : ''
  return [font, editorialFonts, guidanceFonts, tradeFonts, officeFonts, retailFont, digitalFonts, boutiqueFonts, electronicsType, groceryType, saasType, launchType, appType, docsType, waitlistType, restaurantType, bakeryType, diningType, resortType, truckType, elementsCss, css, businessCss, editorialCss, consultingCss, constructionCss, firmCss, storeCss, downloadCss, fashionCss, productCss, groceryCss, techCss, launchCss, appCss, docsCss, waitlistCss, restaurantCss, bakeryCss, fineDiningCss, stayCss, truckCss, libraryVariantsCss].join('\n')
}
export function usesStoreFont(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'store')
}
export function usesDownloadFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'downloads')
}
export function usesFashionFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'fashion')
}
export function usesElectronicsFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'electronics')
}
export function usesGroceryFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'grocery')
}
export function usesSaasFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'saas')
}
export function usesLaunchFont(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'launch')
}
export function usesAppFont(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'mobile-app')
}
export function usesDocsFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'developer-tool')
}
export function usesWaitlistFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'waitlist')
}
export function usesRestaurantFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'restaurant')
}
export function usesBakeryFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'bakery')
}
export function usesFineDiningFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'fine-dining')
}
export function usesResortFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'resort')
}
export function usesTruckFonts(project: Project) {
  return !!project.builder && project.layout.pages.some(({ design }) =>
    builderPageDesign(project.builder?.appearance, design).builderTheme === 'food-truck')
}
export const builderInteractions = [runtime, businessRuntime, editorialRuntime, consultingRuntime, constructionRuntime,
  storeRuntime, downloadRuntime, fashionRuntime, productRuntime, groceryRuntime, techRuntime, launchRuntime, appRuntime, docsRuntime, waitlistRuntime, stayRuntime, scheduleRuntime, lightboxRuntime, libraryVariantsRuntime, libraryResultsRuntime, libraryLayoutRuntime, libraryOverlayRuntime].join('\n')
export const builderRuntime = sharedRuntime + '\n' + builderInteractions
export const builderRuntimePath = 'scripts/builder.js'
export const builderSamples = { ...samplePhotos, ...developerScreenshots, ...creatorArtwork }
export { creatorVideoPath, creatorCaptionPath }
export function renderBuilder(project: Project, page: SitePage, options: {
  preview?: boolean; picture: (art: Artwork) => string; asset: (path: string) => string; videoSample?: string; embedded?: boolean
}) {
  const builder = project.builder!
  const { layout } = project
  const currency = new Intl.NumberFormat('en', { style: 'currency', currency: builder.currency ?? 'USD' })
  const appearance = builder.appearance ?? {}
  const design = builderPageDesign(appearance, page.design)
  const edits = builder.elementEdits
  const motionEdits = { ...edits }
  const all = builder.insertedElements
  const linkedArticle = linkedArticlePage(builder, page)
  const byId = new Map(all.map((node) => [node.id, node]))
  const products = storeProducts(builder)
  const compareCatalog = [...products].filter(([, product]) => product.comparable).map(([id]) => id)
  const productPage = storePageProduct(builder, page, products)
  function root(node: InsertedElement) {
    const seen = new Set<string>()
    for (let parent = ownerId(node); parent; parent = ownerId(node)) {
      if (seen.has(parent)) return node
      seen.add(parent)
      const next = byId.get(parent)
      if (!next) return node
      node = next
    }
    return node
  }
  const nodes = all.filter((node) => {
    const anchor = root(node)
    return anchor.page === page.id || builder.content[anchor.id]?.shared
  })
  const children = new Map<string, InsertedElement[]>()
  for (const node of nodes) {
    const parent = node.parent ?? (node.placement?.position === 'inside' ? node.placement.target : undefined)
    if (parent) children.set(parent, [...(children.get(parent) ?? []), node])
  }
  const anchor = (id: string) => edits[id]?.anchor || id
  const visible = (node: InsertedElement) => !edits[node.id]?.removed &&
    (options.preview || !edits[node.id]?.hidden || toggleTargets.has(anchor(node.id)))
  function storeDialog(id: string) {
    const node = nodes.find((candidate) => candidate.id === id)
    if (!node || !visible(node) || edits[id]?.hidden) return
    for (let parent = ownerId(node); parent; parent = ownerId(byId.get(parent))) {
      const owner = byId.get(parent)
      if (!owner || !visible(owner) || edits[parent]?.hidden) return
    }
    if (node.kind === 'OVR1') return id + '-glow'
    const value = builder.content[id]
    if (isStoreProduct(node.kind, value) && value?.productModal) return id + '-product-dialog'
    if (value?.body && !value.url && !value.destinationPage) return id + '-details'
  }
  const toggleTargets = new Set(Object.values(edits).flatMap(({ click }) => click?.action === 'toggle' && click.target ? [click.target] : []))
  const placements = new Map<string, InsertedElement[]>()
  for (const node of nodes) if (node.placement && node.placement.position !== 'inside') {
    const key = node.placement.target + ':' + node.placement.position
    placements.set(key, [...(placements.get(key) ?? []), node])
  }
  function placedInOrder(node: InsertedElement): InsertedElement[] {
    if (!visible(node)) return []
    const placed = (positions: ElementPlacement['position'][]) =>
      positions.flatMap((position) => (placements.get(node.id + ':' + position) ?? []).flatMap(placedInOrder))
    return [...placed(['before','above','left']), node, ...placed(['right','below','after'])]
  }
  const panels = new Map<string, { single: boolean; group: string; open: boolean; number?: number }>()
  const processSteps = new Map<string, { parent: InsertedElement; index: number }>()
  const collectionItems = new Map<string, string>()
  const browseParents = new Map<string, string>()
  const galleryFrames = new Map<string, string>()
  for (const node of nodes) {
    if (node.kind === 'CAR4') {
      for (const item of (children.get(node.id) ?? []).flatMap(placedInOrder)) {
        if (kindIn(imageKinds, item.kind)) galleryFrames.set(item.id, node.id)
      }
    }
    if (kindIn(gridKinds, node.kind)) {
      for (const item of (children.get(node.id) ?? []).flatMap(placedInOrder)) {
        if (['BROWSE1','BROWSE2','BROWSE3','BROWSE4','BROWSE5','BROWSE6','BROWSE9','PAGE1','PAGE3','PAGE4','PAGE5','PAGE6','PAGE7','PAGE8','PAGE9','SIDE4'].includes(item.kind)) browseParents.set(item.id, node.id)
        else collectionItems.set(item.id, node.id)
      }
    }
    if (!['INFO1', 'INFO5', 'INFO9', 'INFO10', 'INFO13', 'INFO16'].includes(node.kind)) continue
    const ordered = (children.get(node.id) ?? []).flatMap(placedInOrder)
    if (node.kind === 'INFO5') {
      ordered.filter((row) => row.kind === 'STEP').forEach(({ id }, index) => processSteps.set(id, { parent: node, index }))
      continue
    }
    const value = builder.content[node.id]
    const imageAccordion = node.kind === 'INFO13'
    const single = imageAccordion || (value?.accordionSingle ?? node.kind === 'INFO16')
    const rows = ordered.filter((row) => accordionOwner(row, byId)?.id === node.id)
    const initiallyOpen = rows.find(({ id }) => builder.content[id]?.accordionOpen === true)?.id ??
      (imageAccordion ? defaultImageAccordionRow(node.id, rows, builder.content) : undefined)
    rows.forEach(({ id }, index) => panels.set(id, {
      single, group: imageAccordion ? node.id : node.id + '-items',
      open: single ? initiallyOpen === id : !!builder.content[id]?.accordionOpen,
      number: node.kind === 'INFO16' ? (value?.numberedFrom ?? 1) + index : undefined,
    }))
  }
  const region = (node: InsertedElement) => node.kind === 'OVR9' || kindIn(navKinds, node.kind) ? 'header'
    : kindIn(footerKinds, node.kind) || (node.kind === 'FOOT3' && builder.content[node.id]?.footerLandmark) ? 'footer' : undefined
  function headingVisible(node: InsertedElement): boolean {
    const edit = edits[node.id]
    const parent = ownerId(node)
    return !region(root(node)) && !edit?.hidden && !edit?.removed && edit?.desktop !== false && edit?.tablet !== false &&
      edit?.mobile !== false && !['CAR2', 'CAR5', 'TST2', 'TST3', 'FAQ', 'TABSET', 'INFO14', 'TAB'].includes(node.kind) &&
      (!parent || !!byId.get(parent) && headingVisible(byId.get(parent)!))
  }
  const primary = nodes.find((node) => (node.kind === 'HEAD1' || node.kind === 'HEAD4' ||
    (node.kind === 'HEAD3' && builder.content[node.id]?.pageHeading)) && headingVisible(node) &&
    (builder.content[node.id]?.pageHeading ?? true) &&
    ((linkedArticle?.headingId === node.id && linkedArticle.linkTitle ? linkedArticle.article.title?.trim() : '') ||
      products.get(builder.content[node.id]?.productRef ?? '')?.title?.trim() ||
      (node.kind === 'HEAD1' && builder.content[node.id]?.useStudioName ? project.name.trim() : '') ||
      (builder.content[node.id]?.title ?? 'New heading').trim()))

  function destination(target: SitePage, hash: string) {
    const remote = target.id !== page.id
    return {
      href: (remote && !options.preview ? relativeSitePath(pageFile(layout, page), pageFile(layout, target)) : '') + '#' + hash,
      previewPage: remote && options.preview ? target.id : undefined,
    }
  }
  function linkTarget(url: string, pageId?: string) {
    let hash = url.startsWith('#') ? url.slice(1) : 'content'
    const archived = pageId && project.personalPages?.layout.pages.some(({ id }) => id === pageId)
    if (archived && (hash === 'top' || hash === 'content')) {
      const section = all.find((node) => project.personalPages?.shared[node.id] === pageId &&
        !ownerId(node) && !builder.content[node.id]?.shared && visible(node))
      if (section) hash = anchor(section.id)
    } else if (archived && pageId) hash = collapsedRouteAnchor(project, 'shared', pageId, hash)
    const match = all.find((node) => node.id === hash || anchor(node.id) === hash)
    const owner = match && root(match)
    const target = layout.pages.find(({ id }) => id === ((archived ? layout.home : pageId)
      || (owner && !builder.content[owner.id]?.shared ? owner.page : page.id)))
    return { hash, match, target }
  }
  function link(label: string, url: string, marker = '', pageId?: string, announce = false, related = false, shopCategory?: string, shopFormat?: string) {
    const empty = () => `<span aria-disabled="true" data-element-linkable${marker}>${label}</span>`
    if (!pageId && isHttpsLink(url)) return `<a href="${h(url)}"${marker}>${label}</a>`
    if (!pageId && !/^#[a-z][a-z0-9-]*$/.test(url)) return empty()
    const { hash, match, target } = linkTarget(url, pageId)
    if (!target || (match && (edits[match.id]?.removed || edits[match.id]?.hidden))) return empty()
    if (!match && !['top', 'content'].includes(hash)) return empty()
    const route = destination(target, match ? anchor(match.id) : hash)
    const filter = shopFormat ? 'format:' + shopFormat : shopCategory
    const href = filter && target.id !== page.id && !options.preview
      ? route.href.replace('#', '?' + new URLSearchParams(shopFormat ? { format: shopFormat } : { category: filter }) + '#') : route.href
    const productSection = productPage && announce && !filter && (match
      ? builder.content[match.id]?.shopFilters
      : all.some((node) => node.page === target.id && builder.content[node.id]?.shopFilters && !edits[node.id]?.removed))
    const currentPage = announce && target.id === page.id && !(layout.pages.length === 1 &&
      ['store', 'downloads', 'fashion', 'electronics', 'grocery', 'saas', 'launch', 'mobile-app', 'developer-tool','waitlist','restaurant','bakery','fine-dining','resort','food-truck'].includes(design.builderTheme ?? ''))
    return `<a href="${h(href)}"${marker}${filter ? ' data-store-category-link="' + h(filter) + '"' : ''}${currentPage ? ' aria-current="page"' : related || productSection ? ' aria-current="true"' : ''}${route.previewPage
      ? ` data-page="${h(route.previewPage)}" data-anchor="${h(match ? anchor(match.id) : hash)}"` : ''}>${label}</a>`
  }
  const logo = project.logo ? `<img src="${h(options.picture(project.logo))}" alt="" width="${project.logo.width}" height="${project.logo.height}">` : ''
  const rendered = new Set<string>()
  function render(node: InsertedElement): string {
    if (rendered.has(node.id) || !visible(node)) return ''
    rendered.add(node.id)
    const value = { ...starterValue(node.kind), ...builder.content[node.id] }
    if (node.kind === 'CARD1' && value.productRef) {
      const source = products.get(value.productRef)
      if (source) {
        if (!value.localProductTitle) value.title = source.title
        if (!value.localProductText) value.text = source.text
        if (!value.localProductPhoto) {
          value.media = source.media
          value.sample = source.sample
          value.usePlaceholder = source.usePlaceholder
        }
      }
    }
    if (node.kind === 'HERO3' && value.productRef) {
      const source = products.get(value.productRef)
      if (source) {
        value.priceCents = source.priceCents
        if (!value.media?.image && !value.usePlaceholder) value.media = source.media
      }
    }
    if ((node.kind === 'HEAD1' || node.kind === 'OVR1') && value.productRef) value.title = products.get(value.productRef)?.title ?? value.title
    if (node.kind === 'TEXT1' && value.productRef) value.text = products.get(value.productRef)?.text ?? value.text
    if (node.kind === 'TEXT1' && value.offerRef) {
      const offer = byId.get(value.offerRef)
      const price = offer?.kind === 'PRC5' && visible(offer) && builder.content[offer.id]?.price?.trim()
      value.text = price ? (value.text || '') + price : ''
    }
    if (node.kind === 'TEXT3' && value.downloadSummary && value.productRef && value.useProductSummary !== false) {
      const source = products.get(value.productRef)
      if (source) value.details = downloadSummary(source, value.downloadSummary)
    }
    if (node.kind === 'UTL1' && productPage && !value.text) value.text = productPage.product.title?.trim() || page.title
    const imageLink = storeImageLink(builder, node, byId)
    if (imageLink && products.has(imageLink.id)) {
      const source = products.get(imageLink.id)!
      value.media = imageLink.slot === 'alternate' ? source.compareMedia : source.media
      value.sample = imageLink.slot === 'primary' ? source.sample : undefined
      value.usePlaceholder = source.usePlaceholder
    }
    const productKey = isStoreProduct(node.kind, value) ? value.productRef ?? node.id : node.kind === 'HOTSPOT' ? value.productRef : undefined
    const product = productKey ? products.get(productKey) : undefined
    if (value.productRef && product) {
      const { title, text, category, media, compareMedia, usePlaceholder, sample, priceCents, oldPriceCents, productBadge, productOptions, productOptionGroups, destinationPage, url, dialogTarget } = product
      Object.assign(value, { title: node.kind === 'HOTSPOT' ? builder.content[node.id]?.title || title : title,
        text: node.kind === 'HOTSPOT' ? builder.content[node.id]?.text : text, category, media, compareMedia, priceCents, oldPriceCents, productBadge, productOptions,
        productOptionGroups, usePlaceholder, sample, fileSizeLabel: product.fileSizeLabel, formats: product.formats, details: product.details,
        productSpecs: product.productSpecs, comparable: value.comparable ?? product.comparable,
        destinationPage: builder.content[node.id]?.destinationPage ?? destinationPage,
        url: builder.content[node.id]?.url ?? url, dialogTarget })
    }
    let swatchProduct: string | undefined
    if (node.kind === 'BROWSE8') {
      const parentId = ownerId(node)
      const parent = parentId && byId.get(parentId)
      if (parent && isStoreProduct(parent.kind, builder.content[parent.id])) {
        swatchProduct = builder.content[parent.id]?.productRef ?? parent.id
        const source = products.get(swatchProduct)
        if (source) {
          value.productOptions = source.productOptions
          value.productOptionGroups = source.productOptionGroups
        }
      }
    }
    const linkedByline = linkedArticle?.headingId === node.id ? linkedArticle.article : undefined
    if (linkedArticle?.linkTitle && linkedArticle.headingId === node.id && linkedArticle.article.title?.trim()) {
      value.title = linkedArticle.article.title
    }
    if (node.kind === 'UTL1' && !value.text && linkedArticle?.linkTitle && linkedArticle.article.title?.trim()) {
      value.text = linkedArticle.article.title
    }
    if (linkedArticle?.linkExcerpt && linkedArticle.excerptId === node.id) value.text = linkedArticle.article.text
    if (linkedArticle?.linkCover && linkedArticle.coverId === node.id) {
      const { media, sample, cardMedia, usePlaceholder } = linkedArticle.article
      Object.assign(value, { media: cardMedia === false ? undefined : media, sample: cardMedia === false ? undefined : sample, usePlaceholder })
    }
    if (value.useSitePhone) value.phone = builder.sitePhone
    if (value.hoursSource && (node.kind === 'FORM7' || node.kind === 'FORM4' || node.kind === 'UTL5')) {
      const source = byId.get(value.hoursSource)
      if (source?.kind === 'FOOT6') {
        const venue = builder.content[source.id]
        if (node.kind === 'UTL5') value.hours = venue?.hours
        value.hoursTimeZone = venue?.hoursTimeZone || value.hoursTimeZone
      }
    }
    if (value.appStore && !value.url?.trim()) value.url = value.appStore === 'ios' ? builder.iosStoreUrl : builder.androidStoreUrl
    if (kindIn(formKinds, node.kind)) value.fields = value.fields?.filter(({ id }) => {
      const field = edits[photoControlId(node.id, 'field-' + id)]
      return !field?.removed && (options.preview || !field?.hidden)
    })
    Object.assign(value, linkedSiteContent(value, project.details))
    const media = value.media
    const art = media?.image ?? (!value.usePlaceholder && value.sample ? builderSamples[value.sample] : undefined)
    const parentId = ownerId(node)
    const processStep = processSteps.get(node.id)
    const parent = processStep?.parent ?? (parentId ? byId.get(parentId) : undefined)
    const insideLead = parent && parent.kind === 'CAR5' && children.get(parent.id)?.[0]?.id === node.id
    const hero = root(node)
    const eager = value.eager ?? (hero.id === lead?.id && ['HERO1', 'HERO2', 'HERO3', 'HERO4', 'HERO5', 'HERO6', 'HERO7', 'HERO8', 'HERO9', 'HERO10'].includes(hero.kind) && (!parent || parent.kind !== 'CAR5' || insideLead))
    function image(source: Artwork, alt: string, position: number, immediate = false, needsAlt = false, positionX = 50) {
      const horizontal = 'var(' + (node.kind === 'HERO5' ? '--campaign-x' : '--catalog-focal-x') + ',' + positionX + '%)'
      const deferred = value.imageLoading === 'viewport' && !immediate
      const loadNow = value.imageLoading === 'eager' || (value.imageLoading !== 'defer' && immediate)
      const imageSource = h(options.picture(source))
      const dimensions = `width="${source.width}" height="${source.height}" alt="${h(alt)}"`
      const positionStyle = `object-position:${horizontal} ${position}%`
      return `<img ${dimensions}${needsAlt ? ' data-image-alt-needed' : ''} ${deferred
        ? `data-viewport-image="${imageSource}"` : `src="${imageSource}"`}
        loading="${loadNow ? 'eager' : 'lazy'}" decoding="async"${value.imageLoading === 'defer' || deferred ? ' fetchpriority="low"' : ''}${value.responsiveImage && !options.preview ? ` data-responsive-image="${value.responsiveImage}"` : ''}
        ${value.imagePlaceholderColor ? 'data-image-loading-backdrop' : ''} style="${positionStyle}${value.imagePlaceholderColor ? `;background-color:${value.imagePlaceholderColor}` : ''}">${deferred && !options.preview
        ? `<noscript data-viewport-fallback><img ${dimensions} src="${imageSource}" loading="lazy" decoding="async" style="${positionStyle}"></noscript>` : ''}`
    }
    const external = value.externalImageUrl
    const primaryAlt = value.imageDecorative ? '' : media?.alt ?? ''
    const needsAlt = !value.imageDecorative && !primaryAlt.trim()
    const picture = external && !options.preview
      ? `<img src="${h(external)}" data-external-image${needsAlt ? ' data-image-alt-needed' : ''} alt="${h(primaryAlt)}" referrerpolicy="no-referrer" loading="${eager ? 'eager' : 'lazy'}" decoding="async" style="object-position:${media?.positionX ?? 50}% ${media?.position ?? 50}%">`
      : art && !external ? image(art, primaryAlt, media?.position ?? 50, eager, !!media?.image && needsAlt, media?.positionX)
        : '<div class="builder-placeholder" aria-hidden="true"></div>'
    const secondary = value.compareMedia
    const avatar = linkedByline?.avatar ?? value.avatar
    const members = (children.get(node.id) ?? []).filter(visible)
    const heading = node.id === primary?.id ? 1 : value.heading ?? 2
    const config = edits[node.id] ?? {}
    const parentValue = parent ? { ...starterValue(parent.kind), ...builder.content[parent.id] } : undefined
    const siblingIndex = processStep?.index ?? (parent ? children.get(parent.id)?.findIndex(({ id }) => id === node.id) ?? 0 : 0)
    const courseIndex = node.kind === 'PRCITEM' && parent?.kind === 'PRC6' && parentValue?.courseNumbers
      ? children.get(parent.id)?.filter((item) => item.kind === 'PRCITEM' && visible(item) && !edits[item.id]?.hidden).findIndex(({ id }) => id === node.id)
      : undefined
    if (parentValue?.stagger && (!config.animation || config.animation === 'default')) {
      const course = parent?.kind === 'PRC6' && node.kind === 'PRCITEM'
      const animation = course ? parentValue.courseReveal ?? 'rise'
        : parent?.kind === 'TST7' ? 'pop' : parent?.kind === 'GRID4' && parentValue.storyLayout !== 'stacked'
        ? siblingIndex % 2 === 0 ? 'slide-right' : 'slide-left' : 'rise'
      motionEdits[node.id] = { ...config, animation, trigger: 'scroll',
        ...(parent?.kind === 'TST7' ? { duration: config.duration ?? parentValue.transitionMs ?? 500 } : {}),
        ...(course ? { duration: config.duration ?? parentValue.transitionMs } : {}),
        delay: config.delay ?? Math.min(3000, Math.max(0, courseIndex ?? siblingIndex) * (parentValue.staggerInterval ?? 80)) }
    }
    const shouldReveal = design?.revealSections !== false && !value.curtainReveal && !ownerId(node) && !region(node) &&
      !['BG1','BG2','BG3','BG4','BG5','BG6','BG7','BG8','BG9','BG10','BTN7','RULE','LOAD3','UTL3','UTL10','SIDE10','OVR8','FOOT9'].includes(node.kind) &&
      (!config.animation || config.animation === 'default')
    const manualPages = new Set(node.kind === 'NAV6' ? nodes.flatMap((item) => {
      const entry = builder.content[item.id]
      if (!entry || !visible(item) || root(item).id !== node.id || entry.shopCategory || entry.shopFormat ||
          !(entry.destinationPage || entry.url?.startsWith('#'))) return []
      const { target } = linkTarget(entry.url ?? '#content', entry.destinationPage)
      return target && (target.id !== layout.home || entry.destinationPage === layout.home || entry.url === '#top') ? [target.id] : []
    }) : [])
    return builderComponent({
      node, value, config, heading, picture, hasPicture: !!art || !!external, link, siteName: project.name, logo, page, homePage: layout.home,
      productKey: productKey ?? swatchProduct, productAvailable: !!product,
      storeProducts: ['NAV6','BROWSE1','PRC2'].includes(node.kind) ? products : undefined,
      storeDialog,
      browseTarget: value.browseTarget ?? browseParents.get(node.id) ??
        (['BROWSE2','BROWSE3','BROWSE4','BROWSE9'].includes(node.kind) ? nodes.find((item) =>
          kindIn(gridKinds, item.kind) && visible(item) && builder.content[item.id]?.shopFilters)?.id ??
          nodes.find((item) => kindIn(gridKinds, item.kind) && visible(item))?.id : undefined),
      browseEmbedded: browseParents.has(node.id) && (!value.browseTarget || browseParents.get(node.id) === value.browseTarget),
      accordion: panels.get(node.id),
      articleByline: linkedByline,
      secondaryPicture: secondary?.image ? image(secondary.image, secondary.alt, secondary.position, false, false, secondary.positionX) : undefined,
      avatarPicture: avatar?.image ? image(avatar.image, avatar.alt, avatar.position, false, false, avatar.positionX) : undefined,
      iconSet: appearance.icons,
      downloadHref: node.kind === 'UTL8' && value.downloadFile && !options.preview
        ? options.asset(builderDownloadPath(node.id, value.downloadFile.name)) : undefined,
      step: processStep ? processStep.index + 1 : courseIndex !== undefined ? courseIndex + 1 : node.kind === 'HOTSPOT' ? siblingIndex + 1 : undefined,
      letters: parent?.kind === 'HERO4' && parentValue?.heroLetters !== false ? parentValue?.letterInterval ?? 25 : undefined,
      money: (amount) => currency.format(amount / 100),
      currencyCode: builder.currency,
      variantTargetAnchor: value.variantTarget ? anchor(value.variantTarget) : undefined,
      anchor: anchor(node.id),
      navigation: layout.pages.filter(({ inNavigation, id }) => inNavigation && !manualPages.has(id)),
      sitePages: layout.pages,
      roadmapPhase: parent?.kind === 'INFO18',
      preview: !!options.preview,
      python: isPythonStack(project.stack),
      dialogTarget: value.dialogTarget ? storeDialog(value.dialogTarget) : undefined,
      children: members.map((child) => {
        const content = builder.content[child.id]
        return { html: render(child), id: child.id, kind: child.kind, title: content?.title, hidden: edits[child.id]?.hidden,
          category: content?.category, menuFooter: content?.menuFooter, footerSocial: content?.footerSocial,
          finish: content && { color: content.finishColor, unavailable: content.finishUnavailable, filter: content.finishFilter } }
      }),
      video: value.videoUrl || ((node.kind === 'VIDEO' || node.kind === 'TST5') && value.launchFilm
        ? options.preview ? studioVideo(launchFilm) : options.asset(launchFilmPath) : node.kind === 'HERO5' && value.candleFilm
        ? options.preview ? studioVideo(candleFilm) : options.asset(candleFilmPath) : node.kind === 'HERO5' && value.campaignFilm
        ? options.preview ? studioVideo(campaignFilm) : options.asset(campaignFilmPath)
        : value.sampleVideo ? options.videoSample : undefined),
      captions: value.captions?.trim() ? options.preview
        ? 'data:text/vtt;base64,' + btoa(String.fromCharCode(...new TextEncoder().encode(value.captions.trimStart())))
        : options.asset(creatorCaptionPath(node.id)) : undefined,
      marker: element(node.id, node.kind, undefined, value.title || undefined) + ' id="' + h(anchor(node.id)) + '"' +
        (value.skeleton && art ? ' data-store-skeleton' : '') +
        (value.promotionSlides ? ' data-store-promotions' : '') +
        (value.curtainReveal ? ` data-fashion-curtain="${value.curtainDirection ?? 'right'}" data-curtain-ms="${config.duration ?? 680}" data-curtain-delay="${config.delay ?? 0}"
          data-curtain-easing="${config.easing ?? 'ease-out'}" data-curtain-repeat="${config.repeat ?? 1}"
          data-curtain-opacity="${Math.min(100, config.intensity ?? 100) / 100}"${value.curtainColor ? ` data-curtain-color="${h(value.curtainColor)}"` : ''}` : '') +
        (galleryFrames.has(node.id) ? ` data-store-gallery-frame="${h(galleryFrames.get(node.id)!)}"` : '') +
        (value.bentoSpan && byId.get(collectionItems.get(node.id) ?? '')?.kind === 'GRID3' ? ` data-bento-span="${value.bentoSpan}"` : '') +
        (value.glassSurface && node.kind !== 'CARD12' ? ' data-bento-glass' : '') +
        (value.wallColumnDuration ? ` data-wall-column-duration="${value.wallColumnDuration}"` : '') +
        (collectionItems.has(node.id) ? ` data-builder-list-item="${h(collectionItems.get(node.id)!)}" data-list-category="${h(value.category ?? '')}"
          ${value.browseLocation?.trim() ? `data-list-location="${h(value.browseLocation.trim())}"` : ''}
          ${value.audioEpisode && isHttpsLink(value.audioUrl ?? '') ? `data-episode-url="${h(value.audioUrl!)}"
            data-episode-duration="${h(value.audioDuration ?? '')}" data-episode-transcript="${h(value.audioTranscript ?? '')}"` : ''}
          ${value.coordinates ? `data-list-lat="${value.coordinates.lat}" data-list-lng="${value.coordinates.lng}"` : ''}
          ${value.stayAvailability ? `data-list-stay="${h(JSON.stringify(value.stayAvailability))}"` : ''}` : '') +
        (collectionItems.has(node.id) && value.priceCents !== undefined ? ` data-catalog-price="${value.priceCents}"` : '') +
        (kindIn(cardKinds, node.kind) || kindIn(imageKinds, node.kind) || node.kind === 'HERO2' || node.kind === 'HERO3' ? ' data-builder-media' : '') +
        (options.preview && !members.length && !value.title && !value.text &&
          ['GROUP','SECTION','GRID1','GRID2','GRID3','GRID4','GRID5','GRID9','GRID10','INFO9','INFO13','CAR2','CAR5','HERO1','HERO2','HERO4','HERO6','HERO7','HERO9','NAV7'].includes(node.kind) ? ' data-builder-empty' : '') +
        (shouldReveal ? ` data-element-animation="${design?.motion === 'expressive' ? 'rise' : 'fade'}" data-element-trigger="scroll"` : ''),
    })
  }
  function configure(markup: string) {
    return configureElements(markup, motionEdits, !!options.preview, undefined, (id, position: ElementPlacement['position']) =>
      position === 'inside' ? '' : (placements.get(id + ':' + position) ?? []).map(render).join(''),
    (id, hash) => {
      const target = layout.pages.find((entry) => entry.id === id)
      return target && destination(target, hash)
    }, options.picture)
  }
  const roots = nodes.filter((node) => !ownerId(node) && visible(node))
  const lead = roots.find((node) => !region(node) && !['BG1','BG2','BG3','BG4','BG5','BG6','BG9','BTN7','RULE'].includes(node.kind))
  const headers = roots.filter((node) => region(node) === 'header').sort((a, b) => headerOrder(a) - headerOrder(b))
  function headerOrder(node: InsertedElement) {
    return node.kind !== 'OVR9' ? 1 : builder.content[node.id]?.announcementPosition === 'below' ? 2 : 0
  }
  const footers = roots.filter((node) => region(node) === 'footer')
  function renderRegion(entries: InsertedElement[], tag: 'header' | 'footer') {
    const navigation = entries.find(({ kind }) => kindIn(navKinds, kind))
    const sticky = tag === 'header' && navigation && edits[navigation.id]?.navbar?.sticky !== false
    const wrapper = options.embedded ? 'div' : tag
    return configure(`<${wrapper} class="builder-region" data-site-region="${tag}"${entries.length ? '' : ' hidden'}${sticky ? ' data-builder-sticky' : ''}>${entries.map(render).join('')}</${wrapper}>`)
  }
  const header = renderRegion(headers, 'header')
  const footer = renderRegion(footers, 'footer')
  const blocks = roots.filter((node) => !region(node)).map((node) => {
    // Give the source adapter a section boundary without creating another editable layer.
    const scope = builder.content[node.id]?.shared ? page.slug + '-' : ''
    return `<section class="builder-block" data-block-kind="${node.kind}" id="block-${h(scope + node.id)}">${render(node)}</section>`
  })
  const colors = { ...builderPalette(design), ...design?.colors }
  const switchPalettes = all.some(({ kind }) => kind === 'UTL9')
    ? Object.entries(builderVisitorPalettes(design)).flatMap(([scheme, palette]) => [
      ...Object.entries(palette).map(([key, color]) => `--switch-${scheme}-${key}:${color}`),
      `--switch-${scheme}-on-primary:${readableOn(palette.primary)}`,
      `--switch-${scheme}-gradient-shade:${readableOn(palette.primary) === '#ffffff' ? '#000000' : '#ffffff'}`,
    ]) : []
  const ambient = builderAmbient(design)
  const meshMotion = ambient === 'mesh' ? ` data-mesh-animated="${design.meshMotion !== false}"` : ''
  const beamMotion = ambient === 'beams' && design.beamMotion === false ? ' data-beams-static' : ''
  const onPrimary = readableOn(colors.primary)
  const style = [
    ...Object.entries(colors).map(([key, color]) => '--page-' + key + ':' + color),
    ...switchPalettes,
    '--builder-on-primary:' + onPrimary,
    '--builder-gradient-shade:' + (onPrimary === '#ffffff' ? '#000000' : '#ffffff'),
    ...(design?.width || design?.builderTheme === 'creator' ? ['--builder-width:' + (design?.width ?? 480) + 'px'] : []),
    ...(design?.pageTransitionDuration ? ['--builder-page-duration:' + design.pageTransitionDuration + 'ms'] : []),
    ...(design?.pageTransitionEasing ? ['--builder-page-easing:' + design.pageTransitionEasing] : []),
    ...(design?.offset !== undefined ? ['--builder-scroll:' + design.offset + 'px'] : []),
    ...(ambient === 'mesh' && design.meshDuration !== undefined ? ['--mesh-cycle:' + design.meshDuration + 's'] : []),
    ...(ambient === 'grain' && design.grainStrength !== undefined ? ['--page-grain-strength:' + design.grainStrength / 100] : []),
    ...(ambient === 'beams' && design.beamDirection !== undefined ? ['--ambient-beam-angle:' + design.beamDirection + 'deg'] : []),
    ...(ambient === 'beams' && design.beamCycle !== undefined ? ['--ambient-beam-cycle:' + design.beamCycle + 's'] : []),
    ...(ambient === 'beams' && design.beamStrength !== undefined ? ['--ambient-beam-strength:' + design.beamStrength + '%'] : []),
  ].join(';')
  const appearanceAttrs = Object.entries({
    'type-scale': appearance.scale, 'radius': appearance.radius, 'shadow': appearance.shadow, 'buttons': appearance.buttons,
  }).filter(([, value]) => value).map(([key, value]) => ` data-builder-${key}="${h(value!)}"`).join('')
  const cartCatalog = storeCatalog(products, options.picture)
  return {
    hasElements: !!(blocks.length || headers.length || footers.length),
    body: ` class="pf-site builder-site" data-page-inner="${page.id !== layout.home && (!design?.pageTransition || design.pageTransition === 'fade')}" data-page-transition="${layout.pages.length > 1 ? design?.pageTransition ?? (page.id !== layout.home ? 'fade' : 'none') : 'none'}" data-builder-page-mode="${layout.pages.length > 1 ? 'pages' : 'single'}" data-builder-style="${design?.builderTheme ?? 'portfolio'}" data-scroll="${design?.scroll ?? 'smooth'}" data-font="${design?.font ?? 'editorial'}" data-motion="${design?.motion ?? 'subtle'}" data-spacing="${design?.spacing ?? 'standard'}" data-ambient="${ambient}"${meshMotion}${beamMotion} style="${style}"${appearanceAttrs}${design?.builderTheme === 'downloads' && design.theme === 'mint' ? ' data-downloads-light' : ''}`,
    header, footer,
    content: (options.embedded ? '' : '<span id="top"></span>') + (cartCatalog.length || all.some(({ kind }) => ['SIDE7','CHECKOUT'].includes(kind))
      ? `<span hidden data-builder-catalog="${h(JSON.stringify(cartCatalog))}" data-currency="${builder.currency ?? 'USD'}"></span>` : '') +
      (compareCatalog.length ? `<span hidden data-compare-catalog="${h(JSON.stringify(compareCatalog))}"></span>` : '') +
      (!primary && !options.embedded ? `<h1 class="builder-sr">${h(page.title)}</h1>` : '') + configure(blocks.join('\n')) +
      (!blocks.length && options.preview && !options.embedded ? `<div class="builder-empty"><strong>${h(page.title)}</strong><p>Add an element or a combination from the Elements panel.</p></div>` : ''),
  }
}
