import { catalogThemes } from '../elements/themes'
import type { Project } from '../../project/project'
import type { Artwork } from '../../project/assets'
import { itemPageId, relativeSitePath, pageFile, type SitePage } from '../../project/layout'
import { escapeHtml as h } from '../../exports/markup'
import { portfolioFonts } from './assets'
import { portfolioPages, portfolioProjectPrefix, portfolioRecipe } from './template'
import { sectionNames, type PortfolioSection } from './model'
import {
  aboutTimeline, bentoGrid, caseStudy, contact, experienceTimeline, floatingForm, footer, hero, image,
  navigation, overlayCard, quoteCards, rolesLine, skillsStrip, testimonials, workGrid,
} from './components'
import { defaultElementText, portfolioInsertableKinds, type ElementPlacement, type InsertedElement } from '../elements/model'
import { catalogBreadcrumb } from '../elements/details'
import { configureElements, element, scopedElement } from '../elements/render'
import styles from './portfolio.css?raw'
import elementStyles from '../elements/elements.css?raw'
export { portfolioRuntime } from './shared-runtime'

export function portfolioStyles(inlineFonts: boolean) {
  let css = styles + '\n' + elementStyles
  if (inlineFonts) for (const [data, path] of portfolioFonts) css = css.replace('../' + path, data)
  return css
}

function luminosity(hex: string) {
  const rgb = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
}

export function renderPortfolio(project: Project, page: SitePage, options: {
  preview?: boolean
  asset: (path: string) => string
  picture: (asset: Artwork) => string
  brand: (href: string, routing: string) => string
}) {
  const p = project.portfolio!
  const theme = page.design?.theme ?? p.theme
  const motion = page.design?.motion ?? p.motion
  const colors = page.design?.colors ?? {}
  const preset = catalogThemes.portfolio[theme]
  const primary = colors.primary ?? (page.design?.theme ? preset.primary : p.primary)
  const accent = colors.accent ?? (page.design?.theme ? preset.accent : p.accent)
  const ink = luminosity(primary) > .179 ? '#000000' : '#ffffff'
  const tail = `color-mix(in srgb,${primary} 82%,${ink === '#ffffff' ? '#000000' : '#ffffff'})`
  const vars = [`--pf-primary:${primary}`, `--pf-accent:${accent}`, `--pf-on-primary:${ink}`, `--pf-tail:${tail}`,
    `--pf-rating:${theme === 'ink' ? '#ffb290' : '#9a391e'}`,
    ...(['paper', 'ink', 'surface'] as const).map((key) => `--page-${key}:${colors[key] ?? preset[key]}`),
    ...(page.design?.offset !== undefined ? [`--page-offset:${page.design.offset}px`] : []),
    ...(page.design?.width ? [`--page-width:${page.design.width}px`] : []),
  ]
  const body = ` class="pf-site" data-theme="${theme}" data-ambient="${page.design?.ambient ?? 'aurora'}" data-site-fade="${page.id !== project.layout.home}" data-motion="${motion}" data-scroll="${page.design?.scroll ?? 'smooth'}" data-spacing="${page.design?.spacing ?? 'standard'}" data-font="${page.design?.font ?? 'editorial'}" style="${vars.join(';')}"`
  const settings = p.elementEdits ?? {}
  const additions = (p.insertedElements ?? []).filter((item) => item.page === page.id || item.placement?.shared)
  const placed = new Set<string>()
  const { layout } = project
  const filename = pageFile(layout, page)
  const home = layout.pages.find(({ id }) => id === layout.home)!
  const visible = p.sections.filter(({ visible, key }) => visible && !settings[`section-${key}`]?.removed)
    .map(({ key }) => key)
  const group = (key: PortfolioSection) => key === 'praise' ? 'about' : key
  const owner = (key: PortfolioSection) => {
    if (['work', 'about', 'contact'].includes(group(key))) {
      const target = layout.pages.find(({ id }) => id === `portfolio-${group(key)}`)
      if (target) return target
    }
    return home
  }
  const destination = (target: SitePage, hash: string) => {
    const remote = target.id !== page.id
    const href = remote && !options.preview ? relativeSitePath(filename, pageFile(layout, target)) + hash : hash
    const routing = remote && options.preview ? ` data-page="${h(target.id)}" data-anchor="${h(hash.slice(1))}"` : ''
    return { href, routing }
  }
  const makeLink = (target: SitePage, hash: string, label: string, classes = '', marker = '') => {
    const { href, routing } = destination(target, hash)
    return `<a href="${h(href)}"${marker}${routing}${classes ? ` class="${classes}"` : ''}${target.id === page.id && hash === '#content' ? ' aria-current="page"' : ''}>${h(label)}</a>`
  }
  const sectionLink = (key: 'work' | 'about' | 'contact', label: string, classes?: string, marker?: string) =>
    visible.includes(key) && !settings[`section-${key}`]?.hidden && label.trim() && (!owner(key).id.startsWith('portfolio-') || owner(key).inNavigation || !!classes)
      ? makeLink(owner(key), `#pf-${key}`, label, classes, marker) : ''
  const workPage = owner('work')
  const caseItem = p.projects.find((item) => itemPageId(portfolioProjectPrefix, item.id) === page.id)
  const reveal = page.design?.revealSections === false ? '' : ` data-element-trigger="scroll" data-element-animation="${motion === 'expressive' ? 'rise' : 'fade'}"`
  function projectLink(id: string, markup: string) {
    const target = layout.pages.find((entry) => entry.id === itemPageId(portfolioProjectPrefix, id))
    if (!target) return
    const route = destination(target, '#content')
    return `<a class="pf-case-trigger" href="${h(route.href)}"${route.routing}>${markup}</a>`
  }
  const brand = destination(home, '#content')
  const extra = layout.pages.filter((entry) => entry.inNavigation && entry.id !== home.id &&
    !portfolioPages.some(({ id }) => id === entry.id)).map((entry) => makeLink(entry, '#content', entry.title))
  const components = {
    HERO1: () => hero({ ...p, motion }, project.name, options.picture, sectionLink, options.asset, !!options.preview),
    CAR6: () => skillsStrip({ ...p, motion }),
    GRID3: (level: 1 | 2) => workGrid(p, options.picture, level, projectLink),
    INFO4: (level: 1 | 2) => aboutTimeline(p, options.picture, level),
    TST1: (level: 1 | 2) => testimonials(p, level),
    FORM3: (level: 1 | 2) => contact(p, level, !!options.preview),
  }
  function insert({ id, kind: candidate }: InsertedElement) {
    const kind = portfolioInsertableKinds.find((item) => item === candidate)
    if (!kind) return ''
    const value = settings[id]
    const contentModel = p.elementContent?.[id] ?? p
    const media = value?.image ?? { alt: 'Sample portrait', position: 50 }
    const label = (type: keyof typeof defaultElementText) => h(value?.text ?? defaultElementText[type])
    const marker = element(id, kind)
    const content = {
      NAV3: () => scopedElement(navigation({ ...contentModel, elementEdits: value && { nav: value } }, options.brand(brand.href, brand.routing), sectionLink, []), id),
      HERO1: () => scopedElement(hero({ ...contentModel, motion }, project.name, options.picture, sectionLink, options.asset, !!options.preview, 2), id),
      FOOT4: () => scopedElement(footer(contentModel, project.name), id),
      HEAD1: () => `<h2>${label('HEAD1')}</h2>`,
      TEXT1: () => `<p class="pf-pitch">${label('TEXT1')}</p>`,
      TEXT5: () => scopedElement(rolesLine({ ...contentModel, motion }), id),
      BTN1: () => `<a class="pf-button pf-added-action" href="#content"${marker}>${label('BTN1')} <span aria-hidden="true">↗</span></a>`,
      BTN2: () => `<a class="pf-button pf-outline pf-added-action" href="#content"${marker}>${label('BTN2')}</a>`,
      BTN4: () => `<a class="pf-added-action" href="#content"${marker}>${label('BTN4')} <span aria-hidden="true">↗</span></a>`,
      UTL2: () => `<a class="pf-added-action" href="#content"${marker}>Back to top ↑</a>`,
      UTL5: () => `<span class="pf-inline-badge">${label('UTL5')}</span>`,
      IMG3: () => `<div class="pf-added-image pf-arch">${image(media, options.picture)}</div>`,
      IMG5: () => `<div class="pf-added-image pf-offset">${image(media, options.picture)}</div>`,
      CAR6: () => scopedElement(skillsStrip({ ...contentModel, motion, skills: value?.text !== undefined ? value.text.split('\n') : contentModel.skills }), id),
      GRID3: () => scopedElement(bentoGrid(contentModel, options.picture), id),
      CARD3: () => contentModel.projects[0] ? scopedElement(overlayCard(contentModel.projects[0], 0, options.picture), id) : '',
      INFO4: () => scopedElement(experienceTimeline(contentModel), id),
      TST1: () => scopedElement(quoteCards(contentModel), id),
      FORM3: () => scopedElement(floatingForm(contentModel, !!options.preview), id),
    }[kind]()
    if (kind.startsWith('BTN') || kind === 'UTL2') return content
    return `<div class="pf-added-element" ${marker.trim()}>${content}</div>`
  }
  function insertAt(target: string, position: ElementPlacement['position']) {
    return additions.filter(({ id, placement }) => !placed.has(id) && placement?.target === target && placement.position === position)
      .map((item) => { placed.add(item.id); return insert(item) }).join('')
  }
  const configure = (markup: string, group?: string) => configureElements(markup, settings, !!options.preview, group, insertAt,
    (id, anchor) => {
      const target = layout.pages.find((entry) => entry.id === id)
      if (!target) return
      const { href } = destination(target, '#' + anchor)
      return { href, previewPage: options.preview && target.id !== page.id ? target.id : undefined }
    }, options.picture)
  const header = configure(navigation(p, options.brand(brand.href, brand.routing), sectionLink, extra))
  const footerMarkup = configure(footer(p, project.name))
  let hasHeading = false
  const sections = visible.filter((key) => owner(key).id === page.id).flatMap((key) => {
    const level = hasHeading || (page.id === home.id && visible.includes('hero')) ? 2 : 1
    if (key !== 'skills') hasHeading = true
    const content = components[portfolioRecipe[key]](level)
    return content ? [configure(`<section id="pf-${key}"${key === 'hero' ? '' : reveal}${element(`section-${key}`, portfolioRecipe[key], key, `${sectionNames[key]} section`)}>
      ${content}${additions.filter(({ parent, placement }) => !placement && parent === key).map((item) => {
        placed.add(item.id)
        return insert(item)
      }).join('')}
    </section>`, key)] : []
  })
  if (page.id === home.id && workPage.id !== home.id && visible.includes('work') && !settings['section-work']?.hidden) {
    sections.push(configure(`<section id="portfolio-work-preview"${reveal}${element('work-preview', 'GRID3', 'projects', 'Project previews')}>
      ${workGrid({ ...p, projects: p.projects.slice(0, 3) }, options.picture, hasHeading ? 2 : 1, projectLink)}
      <div class="pf-shell">${makeLink(workPage, '#pf-work', 'View all projects', 'pf-button pf-outline')}</div></section>`, 'work'))
    hasHeading = true
  }
  if (caseItem) {
    sections.push(configure(`<section class="catalog-detail"${element('detail-' + (p.projects.indexOf(caseItem) + 1), 'CARD3', 'project:' + caseItem.id, 'Project details')}>
      ${catalogBreadcrumb(makeLink(workPage, '#pf-work', 'All projects'), caseItem.name)}
      <h1>${h(caseItem.name)}</h1>${caseStudy(caseItem, p.projects.indexOf(caseItem), options.picture)}</section>`, 'work'))
    hasHeading = true
  }
  const extraElements: string[] = []
  for (const targeted of [false, true]) {
    for (const item of additions) {
      if (placed.has(item.id) || item.page !== page.id || !!item.placement !== targeted) continue
      placed.add(item.id)
      extraElements.push(configure(`<section id="${h(item.id)}" class="pf-shell pf-element-section">${insert(item)}</section>`))
    }
  }
  return {
    body,
    header: header || '<header hidden></header>',
    content: (hasHeading ? '' : `<div class="pf-shell pf-basic"><h1${options.preview ? ' data-studio-page="title"' : ''}>${h(page.title)}</h1></div>`)
      + [...sections, ...extraElements].join('\n'),
    footer: footerMarkup || '<footer hidden></footer>',
  }
}

export function portfolioCv(project: Project) {
  const p = project.portfolio!
  return [project.name, p.roles.join(' / '), p.pitch, '', 'Experience',
    ...p.timeline.map(({ date, title, description }) => `${date} — ${title}\n${description}`),
    '', 'Skills', p.skills.join(', '), '', p.email].join('\n') + '\n'
}
