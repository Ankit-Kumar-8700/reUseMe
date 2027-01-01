import { catalogThemes, readableOn } from '../elements/themes'
import type { Project } from '../../project/project'
import { pageFile, relativeSitePath, type SitePage } from '../../project/layout'
import type { Artwork } from '../../project/assets'
import { linkedSiteContent } from '../../project/site-details'
import { collapsedRouteAnchor } from '../../project/personal-layout'
import { escapeHtml as h } from '../../exports/markup'
import { isHttpsLink, type ElementPlacement, type InsertedElement, type InsertableKind } from '../elements/model'
import { configureElements, element } from '../elements/render'
import { photographyComponents, type CompositionComponent } from '../elements/photography-components'
import { developerComponents } from '../elements/developer-components'
import { basicDeveloperContent, devFooter, devHeader } from '../developer/model'
import { developerScreenshots } from '../developer/assets'
import { creatorComponents } from '../elements/creator-components'
import { basicCreatorContent, creatorCaptionPath, creatorFooter, creatorHeader, creatorPalettes } from '../creator/model'
import { creatorArtwork } from '../creator/assets'
import baseCss from '../elements/elements.css?raw'
import { portfolioRuntime as sharedRuntime } from '../portfolio/shared-runtime'
import { basicPhotoContent, bookingFields, photoControlId, type PhotoContent } from './model'
import { samplePhotos, photographyFonts } from './assets'
import { photoFooter, photoHeader } from './template'
import css from './photography.css?raw'
import runtime from './runtime.js?raw'

export const photographyRuntime = sharedRuntime + '\n' + runtime
export function photographyStyles(inline: boolean) {
  let result = baseCss + '\n' + css
  if (inline) for (const [data, path] of photographyFonts) result = result.replace('../' + path, data)
  return result
}

export function renderComposition(project: Project, page: SitePage, options: {
  preview?: boolean; picture: (art: Artwork) => string; videoSample?: string; shareUrl?: string; asset?: (path: string) => string
}) {
  const creator = !!project.creator
  const developer = !!project.developer
  const model = project.creator ?? project.developer ?? project.photography!
  const components: Partial<Record<InsertableKind, CompositionComponent>> = creator ? creatorComponents : developer ? developerComponents : photographyComponents
  const defaults: Partial<Record<InsertableKind, PhotoContent>> = creator ? basicCreatorContent : developer ? basicDeveloperContent : basicPhotoContent
  const samples: Partial<Record<NonNullable<PhotoContent['sample']>, Artwork>> = creator ? creatorArtwork : developer ? developerScreenshots : samplePhotos
  const headerId = creator ? creatorHeader : developer ? devHeader : photoHeader
  const footerId = creator ? creatorFooter : developer ? devFooter : photoFooter
  const layout = project.layout
  const design = page.design
  const settings = model.elementEdits ?? {}
  const placed = new Set<string>()
  const all = model.insertedElements
  const nodes = all.filter((node) => node.page === page.id || node.placement?.shared)
  const children = (id: string) => all.filter(({ parent, placement, page: owner }) =>
    (parent === id || (placement?.position === 'inside' && placement.target === id)) &&
    (owner === page.id || placement?.shared || [headerId, footerId].includes(id)))
  const creatorPalette = design?.creatorTheme ?? 'sunset'
  const colors = { ...(creator ? creatorPalettes[creatorPalette] : developer ? catalogThemes.developer[design?.theme ?? 'ink'] : catalogThemes.photography[design?.theme ?? 'ink']), ...design?.colors }
  const regionRoots = new Set([headerId, footerId])
  const headingCandidates = developer ? nodes.filter(({ kind, id, parent, placement }) =>
    !parent && !placement && !settings[id]?.removed && !settings[id]?.hidden &&
    settings[id]?.desktop !== false && settings[id]?.tablet !== false && settings[id]?.mobile !== false &&
    (kind === 'HERO1' || (kind === 'HEAD1' && model.content[id]?.pageHeading))) : []
  function primaryEligible(node: InsertedElement, seen = new Set<string>()): boolean {
    const edit = settings[node.id]
    if (seen.has(node.id) || regionRoots.has(node.id) || edit?.removed || edit?.hidden ||
      edit?.desktop === false || edit?.tablet === false || edit?.mobile === false) return false
    seen.add(node.id)
    const owner = node.parent ?? node.placement?.target
    return !owner || nodes.some((parent) => parent.id === owner && primaryEligible(parent, seen))
  }
  const primaryHeading = !developer ? nodes.find((node) => node.kind === 'HEAD1' && model.content[node.id]?.pageHeading && primaryEligible(node))
    : headingCandidates.find(({ kind }) => kind === 'HEAD1') ?? headingCandidates[0]
  const anchor = (id: string) => settings[id]?.anchor || id
  function collapsedAnchor(pageId: string, hash: string) {
    const archived = project.personalPages
    if (!archived?.layout.pages.some(({ id }) => id === pageId)) return
    if (hash !== 'content' && hash !== 'top') return collapsedRouteAnchor(project, 'native', pageId, hash)
    const section = all.find((node) => archived.native[node.id] === pageId &&
      !node.parent && !node.placement && !settings[node.id]?.hidden && !settings[node.id]?.removed)
    return section ? anchor(section.id) : 'content'
  }
  const regionFor = (id: string) => id === headerId ? 'header' : id === footerId ? 'footer' : undefined
  const regionNode = (id: string) => all.find((node) => node.id === id)
  const overlay = nodes.some(({ kind, id, parent, placement }) => kind === 'HERO6' && !parent && !placement && !settings[id]?.removed && !settings[id]?.hidden)
  const logo = project.logo ? `<img width="${project.logo.width}" height="${project.logo.height}" src="${h(options.picture(project.logo))}" alt="">` : ''
  function destination(target: SitePage, hash: string) {
    const remote = target.id !== page.id
    const url = remote && !options.preview ? relativeSitePath(pageFile(layout, page), pageFile(layout, target)) : ''
    return { href: url + '#' + hash, previewPage: remote && options.preview ? target.id : undefined }
  }
  function link(label: string, href: string, marker = '', pageId?: string, markup = h(label), announceCurrent = false, originPage?: string): string {
    const inactive = () => `<span class="ph-link ph-link-empty"${marker}${creator && marker.includes('data-element-linkable') ? ' role="link" aria-disabled="true"' : ''}>${markup}</span>`
    if (pageId) {
      const target = layout.pages.find(({ id }) => id === pageId)
      const hash = /^#[a-z][a-z0-9-]*$/.test(href) ? href.slice(1) : 'content'
      if (!target) {
        const collapsed = collapsedAnchor(pageId, hash)
        return collapsed ? link(label, '#' + collapsed, marker, undefined, markup, announceCurrent) : inactive()
      }
      const route = destination(target, hash)
      return `<a class="ph-link" href="${h(route.href)}"${marker}${announceCurrent && target.id === page.id ? ' aria-current="page"' : ''}${route.previewPage ? ` data-page="${h(route.previewPage)}" data-anchor="${h(hash)}"` : ''}>${markup}</a>`
    }
    if (!href.startsWith('#') && !isHttpsLink(href)) return inactive()
    if (!href.startsWith('#')) return `<a class="ph-link" href="${h(href)}"${marker}>${markup}</a>`
    const hash = originPage ? collapsedRouteAnchor(project, 'native', originPage, href.slice(1)) : href.slice(1)
    const node = all.find(({ id }) => id === hash || anchor(id) === hash)
    if (node && (settings[node.id]?.hidden || settings[node.id]?.removed)) return ''
    const target = node && layout.pages.find(({ id }) => id === node.page)
    const route = destination(target ?? page, node ? anchor(node.id) : hash)
    return `<a class="ph-link" href="${h(route.href)}"${marker}${announceCurrent && (!target || target.id === page.id) ? layout.pages.length > 1 ? ' aria-current="page" data-cl-active-section' : ' data-cl-active-section' : ''}${route.previewPage ? ` data-page="${h(route.previewPage)}" data-anchor="${h(node ? anchor(node.id) : hash)}"` : ''}>${markup}</a>`
  }
  function render(node: InsertedElement, parent?: InsertedElement): string {
    if (placed.has(node.id)) return ''
    placed.add(node.id)
    const kind = node.kind
    const component = components[kind]
    if (!component) return ''
    const values = model.content[node.id]
    const value = linkedSiteContent({ ...defaults[kind], ...values }, project.details)
    if (kind === 'FORM7' || kind === 'FORM1' || kind === 'FORM6') value.fields = bookingFields(value).filter(({ id }) => {
      const field = settings[photoControlId(node.id, 'field-' + id)]
      return !field?.removed && (options.preview || !field?.hidden)
    })
    if (kind === 'PRC1' && parent?.kind === 'PRC1' && value.tier === undefined) value.tier = true
    const opts = settings[node.id]
    const art = value.media?.image ?? (value.sample && !values?.usePlaceholder ? samples[value.sample] : undefined)
    const eager = (creator && (kind === 'IMG2' || kind === 'TST5')) || (parent?.kind === 'CAR5' && children(parent.id)[0]?.id === node.id)
    const external = value.externalImageUrl
    const image = external && !options.preview ? `<img src="${h(external)}" alt="${h(value.media?.alt ?? '')}" data-external-image
      ${value.media?.alt?.trim() ? '' : 'data-image-alt-needed'} referrerpolicy="no-referrer" loading="${eager ? 'eager' : 'lazy'}"
      style="object-position:${value.media?.positionX ?? 50}% ${value.media?.position ?? 50}%">`
      : art && !external ? `<img src="${h(options.picture(art))}" alt="${h(value.media?.alt ?? '')}" width="${art.width}" height="${art.height}"
      loading="${eager ? 'eager' : 'lazy'}"${eager ? ' fetchpriority="high"' : ''} style="object-position:var(--catalog-focal-x,${value.media?.positionX ?? 50}%) ${value.media?.position ?? 50}%">`
      : '<span class="ph-placeholder" aria-hidden="true"></span>'
    const childNodes = children(node.id).filter((child) => !settings[child.id]?.removed && (options.preview || !settings[child.id]?.hidden))
    const links = kind === 'FOOT8' ? childNodes.filter(({ kind: childKind }) => childKind === 'BTN4')
      : kind === 'HERO1' ? childNodes.filter(({ kind: childKind }) => childKind === 'TEXT5') : []
    const avatar = value.avatar?.image
    const dialogTarget = creator && value.dialogTarget && nodes.find((entry) => {
      const target = model.content[entry.id]
      return entry.id === value.dialogTarget && entry.kind === 'CARD9' && target?.body &&
        !target.url && !target.destinationPage && primaryEligible(entry)
    })
    const reveal = design?.revealSections !== false && !regionFor(node.id) && !node.parent && !node.placement &&
      kind !== 'BG2' && (!opts?.animation || opts.animation === 'default')
    const marker = element(node.id, kind, undefined, value.title && value.title !== '@studio' ? value.title : undefined) +
      (node.parent || node.placement || regionFor(node.id) ? ` id="${h(anchor(node.id))}"` : '')
    return component({
      id: node.id, marker: marker + (reveal ? ` data-element-animation="${design?.motion === 'expressive' ? 'rise' : 'fade'}" data-element-trigger="scroll" data-cl-reveal` : ''),
      children: childNodes.filter((child) => !links.includes(child)).map((child) => render(child, node)), picture: image,
      link: (label, href, attributes, destinationPage, markup, announceCurrent) =>
        link(label, href, attributes, destinationPage, markup, announceCurrent, project.personalPages?.native[node.id]),
      links: links.map((child) => render(child, node)),
      avatar: avatar ? `<img src="${h(options.picture(avatar))}" alt="${h(value.avatar?.alt ?? '')}" width="${avatar.width}" height="${avatar.height}" loading="lazy">` : undefined,
      value, preview: !!options.preview, region: regionFor(node.id), name: project.name, logo,
      navbar: opts?.navbar, headingLevel: node.id === primaryHeading?.id ? 1 : 2,
      autoplay: opts?.autoplay ?? !creator, loop: opts?.loop ?? true, controls: opts?.controls ?? true, interval: opts?.interval ?? 7,
      videoSample: options.videoSample, shareUrl: options.shareUrl, palette: creatorPalette,
      dialogTarget: dialogTarget ? dialogTarget.id + '-post' : undefined,
      captionTrack: kind === 'TST5' && value.captions?.trim() ? options.preview
        ? 'data:text/vtt;base64,' + btoa(String.fromCharCode(...new TextEncoder().encode(value.captions.trimStart())))
        : options.asset?.(creatorCaptionPath(node.id)) : undefined,
    })
  }
  function configure(markup: string, group?: string) {
    return configureElements(markup, settings, !!options.preview, group,
      (id, position: ElementPlacement['position']) => nodes.filter(({ placement }) => placement?.target === id && placement.position === position)
        .map((node) => render(node)).join(''),
      (id, hash) => {
        const target = layout.pages.find((entry) => entry.id === id)
        const collapsed = !target && collapsedAnchor(id, hash)
        return target ? destination(target, hash) : collapsed ? destination(page, collapsed) : undefined
      }, options.picture)
  }
  function headerOrFooter(id: string, tag: 'header' | 'footer') {
    const node = regionNode(id)
    return node && configure(render(node)) || `<${tag} hidden></${tag}>`
  }
  const header = headerOrFooter(headerId, 'header')
  const footer = headerOrFooter(footerId, 'footer')
  const bodyParts: string[] = []
  function section(node: InsertedElement) {
    return configure(`<section class="ph-block" id="${h(node.id)}">${render(node)}</section>`, node.id)
  }
  for (const node of nodes) {
    if (regionRoots.has(node.id) || node.parent || node.placement) continue
    bodyParts.push(section(node))
  }
  for (const node of nodes) {
    if (!placed.has(node.id) && !regionRoots.has(node.id) && !node.parent && !node.placement?.shared &&
      !all.some(({ id }) => id === node.placement?.target)) bodyParts.push(section(node))
  }
  const styles = Object.entries(colors).map(([key, value]) => '--ph-' + key + ':' + value)
  styles.push('--site-accent:' + colors.accent, '--site-primary:' + colors.primary, '--ph-on-primary:' + readableOn(colors.primary))
  if (design?.width) styles.push('--ph-width:' + design.width + 'px')
  if (design?.offset !== undefined) styles.push('--ph-scroll:' + design.offset + 'px')
  const body = ` class="pf-site ${creator ? 'cl-site' : developer ? 'dev-site' : 'ph-site'}" data-scroll="${design?.scroll ?? 'smooth'}" data-font="${design?.font ?? 'editorial'}"${creator ? ` data-cl-palette="${creatorPalette}" data-cl-inner="${page.id !== layout.home}"${options.preview ? ' data-studio-page="design"' : ''}` : ''}
    data-page-inner="${page.id !== layout.home}" data-ambient="${design?.ambient ?? (creator ? 'none' : developer ? 'dots' : 'grain')}" data-spacing="${design?.spacing ?? 'standard'}" data-motion="${design?.motion ?? 'subtle'}"${overlay ? ' data-photo-hero' : ''} style="${styles.join(';')}"`
  const hasHeroHeading = overlay || !!primaryHeading
  return { body, header, footer, content: (hasHeroHeading ? '' : `<h1 class="ph-sr">${h(page.title)}</h1>`) + bodyParts.join('\n') }
}
