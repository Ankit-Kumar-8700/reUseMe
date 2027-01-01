import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { builderDownloadPath } from '../catalog/builder/consulting-components'
import { projectSchema, type Project } from '../project/project'
import { activeOverrides } from '../project/source-overrides'
import { bundledVideoBytes, studioVideo } from '../project/bundled-video'
import { pageFile, relativeSitePath, slugify } from '../project/layout'
import { escapeHtml as h } from './markup'
import { isPythonStack, publicDirectory } from './export-stacks'
import { reviewSourceOverrides } from './source-review'
import { checkFinalFiles } from './file-checks'
import siteStyles from './site/site.css?raw'
import { samplePortrait, portfolioImages, portfolioFonts, fontNotices } from '../catalog/portfolio/assets'
import { portfolioStyles, portfolioRuntime, portfolioCv, renderPortfolio } from '../catalog/portfolio/render'
import { element } from '../catalog/elements/render'
import { printableResume, renderResume, resumeRuntime, resumeStyles } from '../catalog/resume/render'
import { resumeFonts, resumeNotices } from '../catalog/resume/assets'
import { resumeImages } from '../catalog/resume/model'
import { renderComposition, photographyStyles, photographyRuntime } from '../catalog/photography/render'
import { photographyFonts, photographyNotices, samplePhotos } from '../catalog/photography/assets'
import { photoImages } from '../catalog/photography/model'
import { developerRuntime, developerStyles } from '../catalog/developer/render'
import { developerFonts, developerNotices, developerScreenshots } from '../catalog/developer/assets'
import { creatorRuntime, creatorStyles } from '../catalog/creator/render'
import { creatorArtwork, creatorFonts, creatorNotices, creatorVideo, creatorVideoPath } from '../catalog/creator/assets'
import { creatorCaptionPath } from '../catalog/creator/model'
import { builderInteractions, builderRuntime, builderRuntimePath, builderSamples, builderStyles, manropeFont, manropePath, renderBuilder, usesAgencyFonts, usesConsultantFonts, usesConstructionFonts, usesFirmFonts, usesManrope, usesStoreFont } from '../catalog/builder/render'
import { storeFont } from '../catalog/store/assets'
import { downloadFonts } from '../catalog/downloads/assets'
import { usesDownloadFonts } from '../catalog/builder/render'
import { usesAppFont, usesDocsFonts, usesElectronicsFonts, usesFashionFonts, usesGroceryFonts, usesLaunchFont, usesSaasFonts } from '../catalog/builder/render'
import { campaignFilm, campaignFilmPath, fashionFonts } from '../catalog/fashion/assets'
import { electronicsFonts } from '../catalog/electronics/assets'
import { groceryFonts } from '../catalog/grocery/assets'
import { saasFonts } from '../catalog/saas/assets'
import { launchFilm, launchFilmPath, launchFont } from '../catalog/launch/assets'
import { appFont } from '../catalog/mobile-app/assets'
import { docsFonts } from '../catalog/developer-tool/assets'
import { waitlistFonts } from '../catalog/waitlist/assets'
import { usesWaitlistFonts } from '../catalog/builder/render'
import { usesRestaurantFonts } from '../catalog/builder/render'
import { restaurantFonts } from '../catalog/restaurant/assets'
import { bakeryFonts } from '../catalog/bakery/assets'
import { usesBakeryFonts, usesFineDiningFonts, usesResortFonts, usesTruckFonts } from '../catalog/builder/render'
import { candleFilm, candleFilmPath, fineDiningFonts } from '../catalog/fine-dining/assets'
import { resortFonts } from '../catalog/resort/assets'
import { truckFonts } from '../catalog/food-truck/assets'
import { consultantFonts, consultantNotices } from '../catalog/consultant/assets'
import { constructionFonts, constructionNotices } from '../catalog/construction/assets'
import { firmFonts, firmNotices } from '../catalog/firm/assets'
import { articlePageDetails, linkedArticlePage } from '../catalog/builder/article-page'
import { storePageProduct } from '../catalog/builder/store-model'
import { agencyFonts, agencyNotices } from '../catalog/agency/assets'
import { corporateNotices } from '../catalog/corporate/assets'
import { builderImages, formKinds, kindIn, starterValue, supportsLocalForm } from '../catalog/builder/model'

export function siteAssets(project: Project): ReadonlyMap<string, string> {
  const assets = new Map<string, string>()
  function add(data: string, name: string) {
    const type = /^data:image\/(png|jpeg|webp);base64,/.exec(data)?.[1]
    if (type && !assets.has(data)) assets.set(data, `${name}.${type === 'jpeg' ? 'jpg' : type}`)
  }
  if (project.logo) add(project.logo.data, 'assets/logo')
  if (project.favicon) add(project.favicon.data, 'assets/favicon')
  if (project.details?.photo?.image) add(project.details.photo.image.data, 'assets/site-photo')
  if (project.builder) {
    builderImages({ ...project.builder, combinations: undefined }).forEach(({ data }, index) => add(data, `assets/builder/image-${index + 1}`))
    for (const { id, kind } of project.builder.insertedElements) {
      const value = project.builder.content[id]
      const sample = value?.sample && !value.usePlaceholder && !value.media?.image && builderSamples[value.sample]
      if (sample) add(sample.data, 'assets/builder/' + value.sample)
      if (value?.sampleVideo && !value.videoUrl && ['VIDEO', 'TST5'].includes(kind)) assets.set(creatorVideo, creatorVideoPath)
      if (value?.launchFilm && !value.videoUrl && ['VIDEO', 'TST5'].includes(kind)) assets.set(launchFilm, launchFilmPath)
      if (kind === 'HERO5' && !value?.videoUrl) {
        if (value?.candleFilm) assets.set(candleFilm, candleFilmPath)
        else if (value?.campaignFilm) assets.set(campaignFilm, campaignFilmPath)
      }
    }
  }
  if (project.portfolio) {
    add(samplePortrait.data, 'assets/portfolio/sample-portrait')
    portfolioImages(project.portfolio).forEach(({ data }, index) => add(data, `assets/portfolio/image-${index + 1}`))
  }
  if (project.resume) {
    add(samplePortrait.data, 'assets/resume/sample-portrait')
    resumeImages(project.resume).forEach(({ data }, index) => add(data, `assets/resume/image-${index + 1}`))
  }
  if (project.photography) {
    Object.entries(samplePhotos).forEach(([key, { data }]) => {
      if (Object.values(project.photography!.content).some(({ sample, media, usePlaceholder }) => sample === key && !media?.image && !usePlaceholder)) {
        add(data, 'assets/photography/' + key)
      }
    })
    photoImages(project.photography).forEach(({ data }, index) => add(data, `assets/photography/image-${index + 1}`))
  }
  if (project.developer) {
    const content = Object.values(project.developer.content)
    Object.entries(developerScreenshots).forEach(([key, { data }]) => {
      if (content.some(({ sample, media, usePlaceholder }) => sample === key && !media?.image && !usePlaceholder)) {
        add(data, 'assets/developer/' + key)
      }
    })
    photoImages(project.developer).forEach(({ data }, index) => add(data, `assets/developer/image-${index + 1}`))
  }
  if (project.creator) {
    const content = Object.values(project.creator.content)
    for (const [key, { data }] of Object.entries(creatorArtwork)) {
      if (content.some(({ sample, media, usePlaceholder }) => sample === key && !media?.image && !usePlaceholder)) add(data, 'assets/creator/' + key)
    }
    photoImages(project.creator).forEach(({ data }, index) => add(data, `assets/creator/image-${index + 1}`))
    if (content.some(({ sampleVideo, videoUrl }) => sampleVideo && !videoUrl)) assets.set(creatorVideo, creatorVideoPath)
  }
  return assets
}

function publicBase(value: string): URL | undefined {
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash || url.search) return
    url.pathname = url.pathname.replace(/\/+$/, '') + '/'
    return url
  } catch { return undefined }
}

const previewScript = `<script nonce="preview">
let canvasTool;
let canvasSource;
let markedTarget;
const placementMime = 'application/x-reuseme-placement';
const editableTargets = new Map();
function markPlacement(element, position) {
  markedTarget?.removeAttribute('data-canvas-placement');
  markedTarget = element;
  if (element) element.dataset.canvasPlacement = position;
}
function placementAt(event, keyboard = false) {
  const element = event.target.closest('[data-canvas-target]');
  const rule = element && editableTargets.get(element);
  if (element?.dataset.studioElement && element.dataset.studioElement === canvasSource) return { target: '', position: 'ignore', element: null };
  if (!rule) return { target: '', position: 'page', element: null };
  const bounds = element.getBoundingClientRect();
  const part = (event.clientY - bounds.top) / Math.max(1, bounds.height);
  const preferred = event.shiftKey || (!keyboard && part < .25) ? 'above' : event.altKey || (!keyboard && part > .75) ? 'below' : 'inside';
  const position = preferred === 'inside' && !rule.inside ? rule.beside ? 'below' : 'page'
    : preferred !== 'inside' && !rule.beside ? rule.inside ? 'inside' : 'page' : preferred;
  return { target: position === 'page' ? '' : element.dataset.studioElement, position, element };
}
function requestPlacement(event, keyboard) {
  const { target, position } = placementAt(event, keyboard);
  if (position === 'ignore') return;
  markPlacement(null);
  parent.postMessage({ type: 'reuseme:canvas-place', source: canvasSource, target, position }, '*');
}
document.addEventListener('click', (event) => {
  if (!canvasTool) return;
  event.preventDefault(); event.stopImmediatePropagation();
  requestPlacement(event);
}, true);
document.addEventListener('keydown', (event) => {
  if (!canvasTool || !['Enter','Escape'].includes(event.key)) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (event.key === 'Escape') parent.postMessage({ type: 'reuseme:canvas-cancel' }, '*');
  else requestPlacement(event, true);
}, true);
document.addEventListener('dragstart', (event) => {
  if (canvasTool !== 'move' || !event.target.closest('[data-canvas-source]')) return;
  event.dataTransfer.setData(placementMime, 'move');
  event.dataTransfer.effectAllowed = 'move';
});
document.addEventListener('dragover', (event) => {
  if (!canvasTool || !event.dataTransfer.types.includes(placementMime)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = canvasTool === 'move' ? 'move' : 'copy';
  const { element, position } = placementAt(event);
  markPlacement(element, position);
});
document.addEventListener('drop', (event) => {
  if (!canvasTool || !event.dataTransfer.types.includes(placementMime)) return;
  event.preventDefault();
  requestPlacement(event);
});
document.addEventListener('dragend', () => markPlacement(null));
function moveToAnchor(anchor) {
  const target = document.getElementById(anchor);
  if (!target) return;
  document.dispatchEvent(new CustomEvent('reuseme:reveal-item', { detail: target }));
  const smooth = document.body.dataset.scroll !== 'instant' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({behavior: smooth ? 'smooth' : 'instant'});
  target.setAttribute('tabindex', '-1');
  target.focus({preventScroll: true});
}
document.addEventListener('click', (event) => {
  const selected = event.target.closest('[data-studio-element], [data-studio-target], [data-studio-page]');
  if (selected) parent.postMessage({
    type: 'reuseme:select',
    element: selected.dataset.studioTarget || selected.dataset.studioElement,
    pageSettings: selected.dataset.studioPage,
  }, '*');
  const link = event.target.closest('a[data-page], a[href^="#"]');
  if (!link) {
    if (event.target.closest('a[data-studio-element], [data-studio-element] a')) event.preventDefault();
    return;
  }
  event.preventDefault();
  if (link.dataset.page) parent.postMessage({type: 'reuseme:navigate', page: link.dataset.page, anchor: link.dataset.anchor, category: link.dataset.storeCategoryLink}, '*');
  else moveToAnchor(link.getAttribute('href').slice(1));
});
let hovered;
let styleState = 'normal';
let styleSelectorsReady = false;
function applyStyleState() {
  document.querySelectorAll('[data-studio-style-state]').forEach((node) => node.removeAttribute('data-studio-style-state'));
  if (styleState === 'normal') return;
  if (!styleSelectorsReady) {
    const selectors = { hover: 'hover', active: 'active', focus: 'focus', 'focus-visible': 'focus', 'focus-within': 'focus', disabled: 'disabled' };
    function setup(rules) {
      for (const rule of rules) {
        if (rule.selectorText && /:(hover|active|focus-visible|focus-within|focus|disabled)(?![a-z-])/.test(rule.selectorText)) {
          rule.selectorText = rule.selectorText.replace(
            /:(hover|active|focus-visible|focus-within|focus|disabled)(?![a-z-])/g,
            (part, state) => ':is(' + part + ',[data-studio-style-state="' + selectors[state] + '"])'
          );
        }
        if (rule.cssRules) setup(rule.cssRules);
      }
    }
    const sheet = document.querySelector('style[data-studio-styles]')?.sheet;
    if (sheet) setup(sheet.cssRules);
    styleSelectorsReady = true;
  }
  const selected = document.querySelector('[data-studio-selected]');
  selected?.setAttribute('data-studio-style-state', styleState);
}
document.addEventListener('pointerover', (event) => {
  const next = event.target.closest('[data-studio-element]');
  if (next === hovered) return;
  hovered?.removeAttribute('data-studio-hover');
  next?.setAttribute('data-studio-hover', '');
  hovered = next;
});
let scheduled = false;
window.addEventListener('scroll', () => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    parent.postMessage({type: 'reuseme:scroll', y: window.scrollY}, '*');
  });
}, {passive: true});
window.addEventListener('message', (event) => {
  if (event.source !== parent) return;
  if (event.data?.type === 'reuseme:canvas-tool') {
    for (const [node, entry] of editableTargets) {
      node.removeAttribute('data-canvas-target');
      node.removeAttribute('data-canvas-source');
      for (const [attribute, original] of [['tabindex', entry.index], ['draggable', entry.draggable]]) {
        if (original === null) node.removeAttribute(attribute);
        else node.setAttribute(attribute, original);
      }
    }
    editableTargets.clear();
    markPlacement(null);
    canvasTool = event.data.mode;
    canvasSource = canvasTool === 'move' ? event.data.selected : undefined;
    document.body.toggleAttribute('data-canvas-armed', !!canvasTool);
    if (canvasTool) {
      const allowed = new Map(event.data.targets.map((target) => [target.id, target]));
      for (const node of document.querySelectorAll('[data-studio-element],main#content')) {
        const rule = allowed.get(node.dataset.studioElement);
        if (!rule && node.id !== 'content') continue;
        editableTargets.set(node, { ...rule, index: node.getAttribute('tabindex'), draggable: node.getAttribute('draggable') });
        if (rule) node.setAttribute('data-canvas-target', '');
        node.setAttribute('tabindex', '0');
        if (canvasSource && node.dataset.studioElement === canvasSource) {
          node.setAttribute('draggable', 'true');
          node.setAttribute('data-canvas-source', '');
        }
      }
    }
  }
  if (event.data?.type === 'reuseme:anchor') moveToAnchor(event.data.anchor);
  if (event.data?.type === 'reuseme:style-state' && ['normal','hover','focus','active','disabled'].includes(event.data.state)) {
    styleState = event.data.state;
    applyStyleState();
  }
  if (event.data?.type === 'reuseme:selection') {
    document.querySelector('[data-studio-selected]')?.removeAttribute('data-studio-selected');
    const selected = [...document.querySelectorAll('[data-studio-element]')]
      .find((node) => node.dataset.studioElement === event.data.element);
    selected?.setAttribute('data-studio-selected', '');
    applyStyleState();
    const preview = selected?.closest('dialog.builder-glow-modal');
    if (selected && (event.data.scroll || (preview && !preview.open))) {
      document.dispatchEvent(new CustomEvent('reuseme:reveal-item', { detail: selected }));
      if (preview && !preview.open) preview.showModal();
      if (event.data.scroll) selected.scrollIntoView({block: 'nearest'});
    }
  }
  if (event.data?.type === 'reuseme:restore-scroll') window.scrollTo({top: event.data.y, behavior: 'instant'});
});
</script>`

function nativeCatalog(project: Project) {
  if (project.creator) return { runtime: creatorRuntime, path: 'scripts/creator.js', styles: creatorStyles, theme: 'creator' } as const
  if (project.developer) return { runtime: developerRuntime, path: 'scripts/developer.js', styles: developerStyles, theme: 'developer' } as const
  if (project.photography) return { runtime: photographyRuntime, path: 'scripts/photography.js', styles: photographyStyles, theme: 'photography' } as const
  if (project.resume) return { runtime: resumeRuntime, path: 'scripts/resume.js', styles: resumeStyles, theme: 'resume' } as const
  if (project.portfolio) return { runtime: portfolioRuntime, path: 'scripts/portfolio.js', styles: portfolioStyles, theme: 'portfolio' } as const
}

function sitePresentation(project: Project, native = nativeCatalog(project)) {
  const usesBuilder = !!project.builder && (!native || project.builder.insertedElements.length > 0)
  return {
    runtime: usesBuilder ? native ? `${native.runtime}\n;(() => {\n${builderInteractions}\n})()` : builderRuntime : native?.runtime,
    path: native?.path ?? (usesBuilder ? builderRuntimePath : undefined),
    styles: (inline: boolean) => [siteStyles, native?.styles(inline), usesBuilder && builderStyles(project, inline)].filter(Boolean).join('\n'),
  }
}

export function renderSite(project: Project, options: {
  preview?: boolean; assets?: ReadonlyMap<string, string>; pageId?: string; python?: boolean; fileSize?: number
} = {}) {
  const { layout } = project
  const home = layout.pages.find(({ id }) => id === layout.home) ?? layout.pages[0]
  const page = layout.pages.find(({ id }) => id === options.pageId) ?? home
  const filename = pageFile(layout, page)
  const prefix = options.python ? 'static/' : ''
  const pageDetails = articlePageDetails(project.builder, page)
  const product = storePageProduct(project.builder, page)
  const pageTitle = product?.linkTitle ? product.product.title?.trim() || pageDetails.title : pageDetails.title
  const title = page.id === home.id ? project.title : `${pageTitle} | ${project.title}`
  const description = (product?.linkDescription ? product.product.text ?? '' : pageDetails.description) || project.description
  const base = publicBase(project.siteUrl)
  const canonical = base && new URL(filename === 'index.html' ? './' : filename, base).href

  function pageLink(id: string, label: string, current = false) {
    const destination = layout.pages.find((entry) => entry.id === id)!
    const href = options.preview || page.id === id ? '#content' : relativeSitePath(filename, pageFile(layout, destination))
    const routing = options.preview && page.id !== id ? ` data-page="${h(id)}"` : ''
    return `<a href="${h(href)}"${routing}${current ? ' aria-current="page"' : ''}>${label}</a>`
  }

  const media = options.assets ?? siteAssets(project)
  const logoPath = project.logo && media.get(project.logo.data)
  const logoUrl = project.logo && (options.preview ? project.logo.data : logoPath && relativeSitePath(filename, prefix + logoPath))
  const logo = project.logo && logoUrl ? `<img src="${h(logoUrl)}" alt="" width="${project.logo.width}" height="${project.logo.height}"> ` : ''
  const navigation = layout.pages.length > 1
    ? layout.pages.filter(({ inNavigation }) => inNavigation).map((item) => pageLink(item.id, h(item.title), item.id === page.id)).join('')
    : ''
  const assetUrl = (path: string) => relativeSitePath(filename, prefix + path)
  const iconPath = project.favicon && media.get(project.favicon.data)
  const favicon = options.preview ? project.favicon?.data : iconPath && assetUrl(iconPath)
  const article = linkedArticlePage(project.builder, page)?.article
  const featured = product?.product ?? article
  const featuredImage = featured?.media?.image ?? (featured?.sample ? builderSamples[featured.sample] : undefined) ??
    (page.id === home.id ? project.logo : undefined)
  const featuredImagePath = featuredImage && media.get(featuredImage.data)
  const socialImage = base && featuredImagePath && new URL(prefix + featuredImagePath, base).href
  const schemaType = product ? 'Product' : article ? 'Article' : page.id === home.id ? 'WebSite' : 'WebPage'
  const structuredData = canonical && !options.preview
    ? JSON.stringify({
      '@context': 'https://schema.org', '@type': schemaType, name: schemaType === 'WebSite' ? project.name : pageTitle, url: canonical,
      ...(description ? { description } : {}),
      ...(schemaType === 'Article' && article ? { headline: pageTitle, mainEntityOfPage: canonical,
        ...(article.author ? { author: { '@type': 'Person', name: article.author } } : {}) } : {}),
      ...(socialImage ? { image: socialImage } : {}),
    }).replaceAll('<', '\\u003c') : undefined
  const visualOptions = {
    preview: options.preview,
    fileSize: options.fileSize,
    asset: assetUrl,
    picture: ({ data }: { data: string }) => options.preview ? data : assetUrl(media.get(data) ?? ''),
    videoSample: (project.creator || project.builder) && (options.preview ? studioVideo(creatorVideo) : assetUrl(creatorVideoPath)),
    shareUrl: canonical,
  }
  const native = nativeCatalog(project)
  const presentation = sitePresentation(project, native)
  const portfolio = project.photography || project.developer || project.creator ? renderComposition(project, page, visualOptions) : project.resume ? renderResume(project, page, visualOptions) : project.portfolio ? renderPortfolio(project, page, {
    ...visualOptions,
    brand: (href, routing) => `<a class="pf-brand"${element('nav-brand', 'HEAD1', 'site-name', 'Navigation brand')} href="${h(href)}"${routing}>${logo}${h(project.name)}</a>`,
  }) : project.builder ? renderBuilder(project, page, visualOptions) : undefined
  const shared = native && project.builder?.insertedElements.length ? renderBuilder(project, {
    ...page, design: { ...page.design, builderTheme: page.design?.builderTheme ?? project.builder.appearance?.palette ?? native.theme },
  }, { ...visualOptions, embedded: true }) : undefined
  const sharedMarkup = shared?.hasElements
    ? `<div${shared.body} data-shared-catalog>${shared.header}<div data-shared-catalog-content>${shared.content}</div>${shared.footer}</div>` : ''
  const studioOrigin = typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol) ? ' ' + window.location.origin : ''
  const mediaPolicy = project.creator || project.builder ? ' media-src data: https:' + studioOrigin + ';' : ''
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${options.preview ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:;${mediaPolicy} style-src 'unsafe-inline'; script-src 'nonce-preview'; base-uri 'none'; form-action 'none'">` : ''}
  ${options.preview && (project.creator || project.builder) ? '<meta name="referrer" content="no-referrer">' : ''}
  <title>${h(title)}</title>
  <meta name="description" content="${h(description)}">
  <meta property="og:title" content="${h(title)}">
  <meta property="og:description" content="${h(description)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${h(title)}">
  <meta name="twitter:description" content="${h(description)}">
  ${socialImage ? `<meta property="og:image" content="${h(socialImage)}"><meta name="twitter:image" content="${h(socialImage)}">` : ''}
  ${favicon ? `<link rel="icon" href="${h(favicon)}">` : ''}
  ${structuredData ? `<script type="application/ld+json">${structuredData}</script>` : ''}
  ${canonical ? `<link rel="canonical" href="${h(canonical)}"><meta property="og:url" content="${h(canonical)}">` : ''}
  ${options.preview ? `<style data-studio-styles>${presentation.styles(true)}</style>` : `<link rel="stylesheet" href="${assetUrl('styles/site.css')}">`}
</head>
<body data-site-layout="${layout.pages.length > 1 ? 'pages' : 'single'}"${portfolio?.body ?? ` data-scroll="${page.design?.scroll ?? 'smooth'}"`}${sharedMarkup ? ` data-shared-catalog-page data-builder-page-mode="${layout.pages.length > 1 ? 'pages' : 'single'}"` : ''}>
  <a class="skip" href="#content">Skip to content</a>
  ${portfolio?.header ?? `<header>${pageLink(home.id, logo + h(project.name))}${navigation ? `<nav aria-label="Main navigation">${navigation}</nav>` : ''}</header>`}
  <main id="content">${portfolio?.content ?? `<h1>${h(page.title)}</h1>`}${sharedMarkup}</main>
  ${portfolio?.footer ?? `<footer>${h(project.name)}</footer>`}
  ${options.preview ? previewScript : ''}
  ${presentation.path ? options.preview ? `<script nonce="preview">${presentation.runtime}</script>` : `<script src="${assetUrl(presentation.path)}" defer></script>` : ''}
</body>
</html>`
}

export function projectWarnings(project: Project): string[] {
  const useLocalForm = (kind: Parameters<typeof starterValue>[0], id: string) => {
    const value = { ...starterValue(kind), ...project.builder?.content[id] }
    return isPythonStack(project.stack) && value.localForm && supportsLocalForm(kind, value)
  }
  return [
    ...(!project.description.trim() ? ['Add a site description for search and link previews.'] : []),
    ...(!project.siteUrl.trim() ? ['Add a public site URL to include canonical links and a sitemap.'] : []),
    ...(project.builder?.insertedElements.some(({ kind, id }) => kindIn(formKinds, kind) && !project.builder?.elementEdits[id]?.hidden &&
      !project.builder?.elementEdits[id]?.removed && !project.builder?.content[id]?.endpoint &&
      !useLocalForm(kind, id) &&
      !(kind === 'FORM1' && project.builder?.content[id]?.accountMock) &&
      !(kind === 'FORM6' && project.builder?.content[id]?.deliveryDemo))
      ? ['Configure an HTTPS form endpoint to receive submissions from your exported site.'] : []),
    ...(project.builder?.insertedElements.some(({ kind, id }) => kindIn(formKinds, kind) &&
      !(kind === 'FORM1' && project.builder?.content[id]?.accountMock) &&
      (project.builder?.content[id]?.fields ?? starterValue(kind).fields)?.some(({ label, type, required, options }) =>
        !label.trim() || (required && ['radio','select'].includes(type) && !options.some((option) => option.trim()))))
      ? ['Give each form field a label and provide options for required dropdown and radio fields.'] : []),
    ...(project.photography?.insertedElements.some(({ kind, id }) => kind === 'FORM7' && !project.photography?.elementEdits?.[id]?.removed &&
      !project.photography?.elementEdits?.[id]?.hidden && !project.photography?.content[id]?.endpoint)
      ? ['Photography booking forms need an HTTPS endpoint to accept enquiries.'] : []),
    ...(project.developer?.insertedElements.some(({ kind, id }) => kind === 'FORM1' && !project.developer?.elementEdits?.[id]?.removed &&
      !project.developer?.elementEdits?.[id]?.hidden && !project.developer?.content[id]?.endpoint)
      ? ['Developer contact forms need an HTTPS endpoint to accept messages.'] : []),
    ...(project.creator?.insertedElements.some(({ kind, id }) => kind === 'FORM6' && !project.creator?.elementEdits?.[id]?.removed &&
      !project.creator?.elementEdits?.[id]?.hidden && !project.creator?.content[id]?.endpoint)
      ? ['Creator newsletter forms need an HTTPS endpoint to accept subscriptions.'] : []),
    ...(project.resume && !project.resume.endpoint && !project.resume.elementEdits?.['section-contact']?.removed
      ? ['The résumé contact form is a demo until you configure an HTTPS endpoint.'] : []),
    ...(project.portfolio && !project.portfolio.endpoint && project.portfolio.sections.some(({ key, visible }) => key === 'contact' && visible) ? ['The portfolio contact form is a demo until you configure an HTTPS endpoint.'] : []),
    ...(portfolioImages(project.portfolio).length && project.portfolio &&
      [project.portfolio.portrait, project.portfolio.aboutPhoto].some(({ image, alt }) => image && !alt.trim())
      ? ['Add alternative text to custom portfolio portraits.'] : []),
  ]
}

function linkedDownloads(routes: { filename: string; html: string }[]) {
  const paths = new Set<string>()
  const origin = 'https://export.invalid'
  for (const { filename, html } of routes) {
    const page = new URL(filename, origin)
    function visit(node: Tree.Node, devices: readonly string[]) {
      if ('attrs' in node) {
        devices = devices.filter((device) => !node.attrs.some(({ name }) => name === 'data-hide-' + device))
        if (!devices.length) return
        if (node.tagName === 'a' && node.attrs.some(({ name }) => name === 'data-builder-download') &&
            node.attrs.some(({ name }) => name === 'download')) {
          const href = node.attrs.find(({ name }) => name === 'href')?.value
          if (href) {
            const url = new URL(href, page)
            if (url.origin === origin) paths.add(url.pathname.slice(1))
          }
        }
      }
      if ('childNodes' in node) for (const child of node.childNodes) visit(child, devices)
    }
    visit(parse(html), ['desktop', 'tablet', 'mobile'])
  }
  return paths
}

export async function websiteSource(project: Project, assets = siteAssets(project), responsiveAssets?: Map<string, string>): Promise<Record<string, string>> {
  const python = isPythonStack(project.stack)
  const portfolio = project.portfolio
  const resume = project.resume
  const inlineFonts = !python && project.stack !== 'html'
  const photo = project.photography
  const dev = project.developer
  const creator = project.creator
  const builder = project.builder
  const presentation = sitePresentation(project)
  const css = presentation.styles(inlineFonts)
  const printable = resume ? printableResume(project, ({ data }) => data) : undefined
  const fileSize = printable ? new TextEncoder().encode(printable).length : undefined
  const routes = project.layout.pages.map((page) => ({
    filename: pageFile(project.layout, page),
    html: renderSite(project, { pageId: page.id, assets, python, fileSize }),
  }))
  if (routes.some(({ html }) => html.includes('data-responsive-image='))) {
    const { addResponsiveImages } = await import('./responsive-images')
    await addResponsiveImages(routes, assets, python ? 'static/' : '', responsiveAssets)
  }
  let files: Record<string, string>
  if (project.stack === 'html') {
    files = Object.fromEntries(routes.map(({ filename, html }) => [filename, html]))
    files['styles/site.css'] = css
    files['.gitignore'] = '.DS_Store\nThumbs.db\n'
  } else if (isPythonStack(project.stack)) {
    const { pythonSourceFiles } = await import('./python-export')
    files = pythonSourceFiles(routes, { stack: project.stack, css })
  } else {
    const { reactSourceFiles } = await import('./react-export')
    files = reactSourceFiles(routes, { typescript: project.stack === 'react-ts', css, runtime: presentation.runtime })
  }
  const prefix = publicDirectory(project.stack)
  if ((python || project.stack === 'html') && presentation.path && presentation.runtime) {
    files[prefix + presentation.path] = presentation.runtime
  }
  if (builder) {
    if (usesManrope(project)) Object.assign(files, corporateNotices)
    if (usesAgencyFonts(project)) Object.assign(files, agencyNotices)
    if (usesConsultantFonts(project)) Object.assign(files, consultantNotices)
    if (usesConstructionFonts(project)) Object.assign(files, constructionNotices)
    if (usesFirmFonts(project)) Object.assign(files, firmNotices)
    if (usesStoreFont(project)) files['licenses/Plus-Jakarta-Sans.txt'] = storeFont.license
    if (usesDownloadFonts(project)) for (const { notice, license } of downloadFonts) files['licenses/' + notice] = license
    if (usesFashionFonts(project)) for (const { notice, license } of fashionFonts) files['licenses/' + notice] = license
    if (usesElectronicsFonts(project)) for (const { notice, license } of electronicsFonts) files['licenses/' + notice] = license
    if (usesGroceryFonts(project)) for (const { notice, license } of groceryFonts) files['licenses/' + notice] = license
    if (usesSaasFonts(project)) for (const { notice, license } of saasFonts) files['licenses/' + notice] = license
    if (usesLaunchFont(project)) files['licenses/' + launchFont.notice] = launchFont.license
    if (usesAppFont(project)) files['licenses/' + appFont.notice] = appFont.license
    if (usesDocsFonts(project)) for (const { notice, license } of docsFonts) files['licenses/' + notice] = license
    if (usesWaitlistFonts(project)) for (const { notice, license } of waitlistFonts) files['licenses/' + notice] = license
    if (usesRestaurantFonts(project)) for (const { notice, license } of restaurantFonts) files['licenses/' + notice] = license
    if (usesBakeryFonts(project)) for (const { notice, license } of bakeryFonts) files['licenses/' + notice] = license
    if (usesFineDiningFonts(project)) for (const { notice, license } of fineDiningFonts) files['licenses/' + notice] = license
    if (usesResortFonts(project)) for (const { notice, license } of resortFonts) files['licenses/' + notice] = license
    if (usesTruckFonts(project)) for (const { notice, license } of truckFonts) files['licenses/' + notice] = license
    const downloads = builder.insertedElements.flatMap(({ id, kind }) => {
      const file = builder.content[id]?.downloadFile
      return kind === 'UTL8' && file?.text.trim()
        ? [{ path: builderDownloadPath(id, file.name), text: file.text }] : []
    })
    if (downloads.length) {
      const linked = linkedDownloads(routes)
      for (const { path, text } of downloads) {
        if (linked.has(python ? prefix + path : path)) files[prefix + path] = text
      }
    }
    for (const { id, kind } of builder.insertedElements) {
      const value = builder.content[id]
      if (['VIDEO','TST5'].includes(kind) && (value?.videoUrl || value?.sampleVideo || value?.launchFilm) && value.captions?.trim()) {
        files[prefix + creatorCaptionPath(id)] = value.captions.trimStart()
      }
    }
  }
  if (portfolio) {
    Object.assign(files, fontNotices)
    if (!portfolio.cvUrl) files[`${prefix}assets/portfolio/cv.txt`] = portfolioCv(project)
  }
  if (printable) {
    Object.assign(files, resumeNotices)
    files[`${prefix}assets/resume/resume.html`] = printable
  }
  if (photo) {
    Object.assign(files, photographyNotices)
  }
  if (dev) {
    Object.assign(files, developerNotices)
  }
  if (creator) {
    Object.assign(files, creatorNotices)
    for (const { id, kind } of creator.insertedElements) {
      const value = creator.content[id]
      if (kind === 'TST5' && (value?.sampleVideo || value?.videoUrl) && value.captions?.trim() &&
        !creator.elementEdits?.[id]?.removed && !creator.elementEdits?.[id]?.hidden) {
        files[prefix + creatorCaptionPath(id)] = value.captions.trimStart()
      }
    }
  }
  const base = publicBase(project.siteUrl)
  files[`${prefix}robots.txt`] = `User-agent: *\nAllow: /\n${base ? `Sitemap: ${new URL('sitemap.xml', base).href}\n` : ''}`
  if (base) {
    const urls = routes.map(({ filename }) => `  <url><loc>${h(new URL(filename === 'index.html' ? './' : filename, base).href)}</loc></url>`).join('\n')
    files[`${prefix}sitemap.xml`] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  }
  const { exportReadme } = await import('./export-readme')
  files['README.md'] = exportReadme(project)
  return files
}

export async function createZip(project: Project) {
  const validated = projectSchema.parse(project)
  const assets = siteAssets(validated)
  const responsiveAssets = new Map<string, string>()
  const [generated, { default: JSZip }] = await Promise.all([websiteSource(validated, assets, responsiveAssets), import('jszip')])
  const review = await reviewSourceOverrides(validated.stack, generated, validated.sourceOverrides)
  if (review.errors.length) throw new Error(review.errors.join('\n'))
  const prefix = publicDirectory(validated.stack)
  const fileErrors = checkFinalFiles(validated.stack, review.files, [
    ...Array.from(assets.values(), (path) => prefix + path), ...Array.from(responsiveAssets.keys(), (path) => prefix + path),
  ], activeOverrides(validated.stack, validated.sourceOverrides).map(({ path }) => path), generated)
    .filter(({ severity }) => severity === 'error')
  if (fileErrors.length) throw new Error(fileErrors.map(({ path, message }) => path + ' · ' + message).join('\n'))
  const slug = slugify(validated.title) || 'website'
  const zip = new JSZip()
  const root = zip.folder(slug)!
  for (const [path, contents] of Object.entries(review.files)) root.file(path, contents)
  for (const [data, path] of assets) {
    const bytes = data.startsWith('data:') ? data.split(';base64,')[1] : await bundledVideoBytes(data, path)
    if (typeof bytes === 'string') root.file(prefix + path, bytes, { base64: true })
    else root.file(prefix + path, bytes)
  }
  for (const [path, encoded] of responsiveAssets) root.file(prefix + path, encoded, { base64: true })
  if (usesManrope(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    root.file(prefix + manropePath, manropeFont.split(',')[1], { base64: true })
  }
  if (usesAgencyFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of agencyFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesConsultantFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of consultantFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesConstructionFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of constructionFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesFirmFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of firmFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesStoreFont(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    root.file(prefix + storeFont.path, storeFont.data.split(',')[1], { base64: true })
  }
  if (usesDownloadFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of downloadFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesFashionFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of fashionFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesElectronicsFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of electronicsFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesGroceryFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of groceryFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesSaasFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { data, path } of saasFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesLaunchFont(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    root.file(prefix + launchFont.path, launchFont.data.split(',')[1], { base64: true })
  }
  if (usesAppFont(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    root.file(prefix + appFont.path, appFont.data.split(',')[1], { base64: true })
  }
  if (usesDocsFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of docsFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesWaitlistFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of waitlistFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesRestaurantFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of restaurantFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesBakeryFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of bakeryFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesFineDiningFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of fineDiningFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesResortFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of resortFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if (usesTruckFonts(validated) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const { path, data } of truckFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  if ((validated.portfolio || validated.resume || validated.photography || validated.developer || validated.creator) && (isPythonStack(validated.stack) || validated.stack === 'html')) {
    for (const [data, path] of validated.creator ? creatorFonts : validated.developer ? developerFonts : validated.photography ? photographyFonts : validated.resume ? resumeFonts : portfolioFonts) root.file(prefix + path, data.split(',')[1], { base64: true })
  }
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
  return { bytes, filename: `${slug}.zip` }
}
