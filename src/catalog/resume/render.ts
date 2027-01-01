import { catalogThemes, readableOn } from '../elements/themes'
import { circlePhoto, profileSidebar, downloadLink, equalGrid, horizontalCard, imageCard, progressBar, centeredFooter, experienceTimeline } from '../elements/resume-components'
import { defaultElementText, isHttpsLink, type ElementPlacement, type InsertedElement } from '../elements/model'
import { configureElements, element, scopedElement } from '../elements/render'
import { floatingForm, image, quoteCards } from '../portfolio/components'
import { portfolioStyles, portfolioRuntime } from '../portfolio/render'
import { escapeHtml as h } from '../../exports/markup'
import { itemPageId, pageFile, relativeSitePath, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { catalogBreadcrumb, catalogDialog } from '../elements/details'
import type { Artwork } from '../../project/assets'
import { resumeBlock, resumeSections, type Resume, type ResumeSection } from './model'
import { resumePageSections, resumeProjectPrefix } from './template'
import { resumeFonts } from './assets'
import css from './resume.css?raw'
import interactions from './runtime.js?raw'

export const resumeRuntime = portfolioRuntime + '\n' + interactions
export function resumeStyles(inlineFonts: boolean) {
  let style = portfolioStyles(false).replace(/^@font-face[^\n]*\n/gm, '') + '\n' + css
  if (inlineFonts) for (const [data, path] of resumeFonts) style = style.replace('../' + path, data)
  return style
}

const sectionKinds = { summary: 'TEXT1', experience: 'INFO4', skills: 'INFO7', education: 'CARD4', projects: 'GRID1', references: 'TST1', contact: 'FORM1' } as const

export function renderResume(project: Project, page: SitePage, options: {
  preview?: boolean; print?: boolean; fileSize?: number; asset: (path: string) => string; picture: (asset: Artwork) => string
}) {
  const resume = project.resume!
  const { layout } = project
  const home = layout.pages.find(({ id }) => id === layout.home)!
  const filename = pageFile(layout, page)
  const edits = resume.elementEdits ?? {}
  const sections = (resume.sectionOrder ?? resumeSections)
    .filter((key) => key !== 'references' || resume.showReferences || edits['section-references']?.hidden === false)
  const additions = (resume.insertedElements ?? []).filter((entry) => options.print || entry.page === page.id || entry.placement?.shared)
  const placed = new Set<string>()
  const currentSections = options.print ? sections : sections.filter((key) => page.id === owner(key).id)
  const design = page.design
  const theme = options.print ? 'paper' : design?.theme ?? 'paper'
  const color = options.print ? {} : design?.colors ?? {}
  const colors = catalogThemes.resume[theme]
  const primary = color.primary ?? (design?.theme && !options.print ? colors.primary : resume.primary)
  const accent = color.accent ?? (design?.theme && !options.print ? colors.accent : resume.accent)
  const defaults = {
    '--page-paper': color.paper ?? colors.paper, '--page-ink': color.ink ?? colors.ink, '--page-surface': color.surface ?? colors.surface,
    '--pf-primary': primary, '--pf-accent': accent,
    '--pf-rating': primary, '--pf-on-primary': readableOn(primary), '--pf-tail': primary,
  }
  const body = ` class="pf-site cv-site" data-theme="${theme}" data-ambient="${options.print ? 'none' : design?.ambient ?? 'dots'}" data-site-fade="${!options.print && page.id !== home.id}" data-motion="${options.print ? 'none' : design?.motion ?? 'subtle'}" data-font="${design?.font ?? 'editorial'}" data-spacing="${design?.spacing ?? 'standard'}" data-scroll="${design?.scroll ?? 'smooth'}" style="${Object.entries(defaults).map(([key, value]) => key + ':' + value).join(';')}${design?.width ? ';--page-width:' + design.width + 'px' : ''}${design?.offset !== undefined ? ';--page-offset:' + design.offset + 'px' : ''}"`

  function owner(key: ResumeSection) {
    const group = resumePageSections.find(([, keys]) => keys.includes(key))
    return layout.pages.find(({ id }) => id === group?.[0]) ?? home
  }
  function destination(target: SitePage, anchor: string) {
    const remote = target.id !== page.id
    const href = remote && !options.preview ? relativeSitePath(filename, pageFile(layout, target)) + '#' + anchor : '#' + anchor
    return { href, previewPage: options.preview && remote ? target.id : undefined }
  }
  function link(target: SitePage, anchor: string, label: string, marker = '') {
    const route = destination(target, anchor)
    return `<a href="${h(route.href)}"${route.previewPage ? ` data-page="${h(route.previewPage)}" data-anchor="${h(anchor)}"` : ''}${marker}>${h(label)}</a>`
  }
  function configure(markup: string, group?: string) {
    return configureElements(markup, edits, !!options.preview, group, insertAt, (id, anchor) => {
      const target = layout.pages.find((item) => item.id === id)
      return target && destination(target, anchor)
    }, options.picture)
  }
  function insertAt(target: string, position: ElementPlacement['position']): string {
    return additions.filter((item) => !placed.has(item.id) && item.placement?.target === target && item.placement.position === position)
      .map((item) => { placed.add(item.id); return inserted(item) }).join('')
  }
  function inserted(item: InsertedElement) {
    const { id, kind } = item
    const values = edits[id]
    const marker = element(id, kind)
    const label = h(values?.text ?? defaultElementText[kind as keyof typeof defaultElementText] ?? 'New element')
    if (kind === 'IMG2') return circlePhoto(image(values?.image ?? resume.portrait, options.picture), marker, values?.catalog)
    const detail = values?.catalog
    const url = values?.link && isHttpsLink(values.link) ? values.link : ''
    if (kind === 'INFO7') return progressBar(values?.text ?? 'New skill', detail?.value ?? 50, marker)
    if (kind === 'CARD4') return horizontalCard({
      title: values?.text ?? 'New credential', detail: detail?.detail ?? '', date: detail?.date ?? '', url,
      picture: optionalImage(values?.image),
    }, marker)
    if (kind === 'CARD1') return imageCard({
      name: values?.text ?? 'New project', description: detail?.detail ?? '', tags: detail?.tags ?? [], url,
      picture: values?.image?.image ? image(values.image, options.picture, false, false) : '<div class="cv-project-art" aria-hidden="true"></div>',
    }, marker)
    const content = resumeBlock(resume, id, project.name)
    if (kind === 'SIDE1') return scopedElement(profile(content, id), id, true)
    if (kind === 'UTL8') return download(content, marker)
    if (kind === 'INFO4') return `<div${marker}>${scopedElement(experienceTimeline(content.experience, options.print), id)}</div>`
    if (kind === 'GRID1') return scopedElement(projectGrid(content.projects, marker), id, true)
    if (kind === 'TST1') return `<div${marker}>${scopedElement(references(content.references), id)}</div>`
    if (kind === 'FORM1') return `<div${marker}>${scopedElement(floatingForm(content, !!options.preview || !!options.print, 'FORM1'), id)}</div>`
    if (kind === 'FOOT2') return scopedElement(footerBlock(content, marker, true), id, true)
    if (kind.startsWith('BTN') || kind === 'UTL2') return `<a class="pf-button${kind === 'BTN2' ? ' pf-outline' : ''}" href="#content"${marker}>${kind === 'UTL2' ? 'Back to top' : label}</a>`
    const tag = kind === 'HEAD1' ? 'h2' : kind === 'UTL5' ? 'span' : 'p'
    return `<${tag}${kind === 'UTL5' ? ' class="cv-badge"' : ''}${marker}>${label}</${tag}>`
  }
  function sectionLinks(prefix: string) {
    const nav = sections.filter((key) => !edits['section-' + key]?.removed && !edits['section-' + key]?.hidden && owner(key).inNavigation)
      .map((key) => link(owner(key), 'cv-' + key, resume.labels[key], element(prefix + key, 'BTN4', 'label:' + key, resume.labels[key] + ' link')))
    nav.push(...layout.pages.filter(({ id, inNavigation }) => inNavigation && !resumePageSections.some(([pageId]) => pageId === id))
      .map((item) => link(item, 'content', item.title)))
    return nav.join('')
  }
  function socialLinks(content: Resume, prefix: string, icons = false) {
    return content.links.filter(({ url }) => isHttpsLink(url)).map(({ id, url, label }) => {
      const symbol = /linkedin/i.test(label) ? 'in' : /github/i.test(label) ? 'GH' : Array.from(label.trim())[0] || '↗'
      return `<a href="${h(url)}"${element(prefix + id, 'BTN4', 'links:' + id, label)}${icons ? ` aria-label="${h(label)}"><span aria-hidden="true">${h(symbol)}</span>` : '>' + h(label)}</a>`
    }).join('')
  }
  function download(content: Resume, marker: string) {
    const external = isHttpsLink(content.downloadUrl)
    const file = options.preview || options.print ? '' : external ? content.downloadUrl : options.asset('assets/resume/resume.html')
    const metadata = external ? undefined : { name: 'resume.html', size: options.fileSize ? `${(options.fileSize / 1024).toFixed(0)} KB` : undefined }
    return downloadLink(content.downloadLabel, file, marker, metadata, !external)
  }
  function profile(content: Resume & { name: string }, id = 'cv-profile') {
    const contact = [
      content.location && `<span${element('cv-location', 'TEXT1', 'location', 'Location')}>${h(content.location)}</span>`,
      content.email && `<a href="mailto:${h(content.email)}"${element('cv-email', 'BTN4', 'email', 'Email')}>${h(content.email)}</a>`,
      content.phone && `<span${element('cv-phone', 'TEXT1', 'phone', 'Phone')}>${h(content.phone)}</span>`,
      socialLinks(content, 'cv-social-'),
    ].filter(Boolean).join('')
    const portraitKey = id === 'cv-profile' ? 'cv-portrait' : id + '-cv-portrait'
    const print = options.print ? '' : options.preview
      ? '<button type="button" class="cv-print" aria-disabled="true" title="Available in the exported site">Print / save PDF</button>'
      : `<a class="cv-print" href="${h(options.asset('assets/resume/resume.html'))}#print" target="_blank" rel="noopener">Print / save PDF</a>`
    return profileSidebar({
      name: content.name, title: content.role, contacts: contact, navigation: sectionLinks('cv-nav-'),
      portrait: circlePhoto(image(content.portrait, options.picture, id === 'cv-profile'), element('cv-portrait', 'IMG2', 'portrait', 'Profile photo'), edits[portraitKey]?.catalog),
      download: download(content, element('cv-download', 'UTL8', 'downloadLabel')) + print,
    }, id)
  }
  function projectSummary(item: Resume['projects'][number]) {
    return `<p>${h(item.description)}</p>${item.tags.length ? `<ul class="cv-badges">${item.tags.map((tag) => `<li>${h(tag)}</li>`).join('')}</ul>` : ''}
      ${item.url ? `<a href="${h(item.url)}">Open project site</a>` : ''}`
  }
  function projectGrid(projects: Resume['projects'], marker = '', details = false) {
    return equalGrid(projects.map((item, index) => {
      const target = layout.pages.find(({ id }) => id === itemPageId(resumeProjectPrefix, item.id))
      const dialog = 'cv-dialog-' + item.id
      const action = details && !options.print ? target ? link(target, 'content', 'View project')
        : `<button type="button" data-catalog-open="${h(dialog)}" aria-haspopup="dialog">View project</button>` : undefined
      return imageCard({
        ...item, action, picture: image(item.media, options.picture, false, false) || `<div class="cv-project-art art-${index % 2}" aria-hidden="true"><span>${h(item.name)}</span></div>`,
      }, element('cv-project-' + item.id, 'CARD1', 'projects:' + item.id, item.name)) +
        (action && !target ? catalogDialog(dialog, item.name, projectSummary(item)) : '')
    }), marker)
  }
  function optionalImage(media?: Resume['portrait']) {
    return media ? image(media, options.picture, false, false) : ''
  }
  function references(quotes: Resume['references']) {
    return quoteCards({ quotes }, true, (id) => optionalImage(quotes.find((quote) => quote.id === id)?.media))
  }
  function footerBlock(content: Resume & { name: string }, marker: string, embedded = false) {
    const logo = project.logo ? `<img src="${h(options.picture(project.logo))}" width="${project.logo.width}" height="${project.logo.height}" alt="">`
      : `<span class="cv-brand-mark" aria-hidden="true">${h(content.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join(''))}</span>`
    return centeredFooter(
      `<div class="cv-footer-brand"${element('cv-footer-brand', 'HEAD1', 'site-name', 'Footer brand')}>${logo}<span>${h(content.name)}</span></div>`,
      content.footer, link(home, 'content', 'Home', element('cv-footer-home', 'BTN4', undefined, 'Home link'))
        + (sections.includes('contact') && !edits['section-contact']?.removed && !edits['section-contact']?.hidden
          ? link(owner('contact'), 'cv-contact', resume.labels.contact, element('cv-footer-contact', 'BTN4', 'label:contact')) : '')
        + `<a href="#content"${element('cv-back-to-top', 'UTL2')}>Back to top ↑</a>`,
      socialLinks(content, 'cv-footer-social-', true) + (content.email
        ? `<a href="mailto:${h(content.email)}" aria-label="Email"${element('cv-footer-email', 'BTN4', 'email')}><span aria-hidden="true">✉</span></a>` : ''),
      marker, embedded)
  }
  const siteProfile = { ...resume, name: project.name }
  const header = configure(profile(siteProfile)) || '<header hidden></header>'
  const renderers: Record<ResumeSection, () => string> = {
    summary: () => `<p class="cv-summary"${element('cv-summary-text', 'TEXT1', 'summary')}>${h(resume.summary)}</p>
      <dl class="cv-facts">${resume.facts.map(({ id, label, value }) => `<div${element('cv-fact-' + id, 'TEXT1', 'facts:' + id, label)}><dt>${h(label)}</dt><dd>${h(value)}</dd></div>`).join('')}</dl>`,
    experience: () => experienceTimeline(resume.experience, options.print),
    skills: () => [...new Set(resume.skills.map(({ group }) => group))].map((group) => `<div class="cv-skill-group">
      <h3>${h(group)}</h3>${resume.skills.filter((item) => item.group === group).map(({ id, label, level }) => progressBar(label, level, element('cv-skill-' + id, 'INFO7', 'skills:' + id, label))).join('')}</div>`).join(''),
    education: () => resume.education.map((entry) => horizontalCard({ ...entry, picture: optionalImage(entry.media) },
      element('cv-education-' + entry.id, 'CARD4', 'education:' + entry.id, entry.title))).join(''),
    projects: () => projectGrid(resume.projects, element('cv-project-grid', 'GRID1', 'projects', 'Project grid'), true),
    references: () => references(resume.references),
    contact: () => `<p${element('cv-invitation', 'TEXT1', 'invitation')}>${h(resume.invitation)}</p>${scopedElement(floatingForm(resume, !!options.preview, 'FORM1'), 'cv-form')}`,
  }
  const firstVisible = currentSections.find((key) => !edits['section-' + key]?.removed && !edits['section-' + key]?.hidden &&
    !edits['cv-heading-' + key]?.removed && !edits['cv-heading-' + key]?.hidden)
  const content = currentSections.map((key) => {
    const level = key === firstVisible ? 1 : 2
    return configure(`<section id="cv-${key}"${!options.print && design?.revealSections !== false ? ` data-element-trigger="scroll" data-element-animation="${design?.motion === 'expressive' ? 'rise' : 'fade'}"` : ''}${element('section-' + key, sectionKinds[key], key, resume.labels[key])}>
      <h${level}${element('cv-heading-' + key, 'HEAD1', 'label:' + key)}>${h(resume.labels[key])}</h${level}>
      ${renderers[key]()}${additions.filter(({ parent, placement }) => parent === key && !placement).map((item) => {
        placed.add(item.id)
        return inserted(item)
      }).join('')}</section>`, key)
  })
  const detail = !options.print && resume.projects.find(({ id }) => itemPageId(resumeProjectPrefix, id) === page.id)
  if (detail) content.unshift(configure(`<section class="catalog-detail"${element('cv-project-detail', 'CARD1', 'projects:' + detail.id, 'Project details')}>
    ${catalogBreadcrumb(link(owner('projects'), 'cv-projects', 'Projects'), detail.name)}
    <h1>${h(detail.name)}</h1>${optionalImage(detail.media)}${projectSummary(detail)}</section>`))
  const footer = options.print ? '' : configure(footerBlock(siteProfile, element('footer', 'FOOT2', 'footer'))) || '<footer hidden></footer>'
  for (const item of additions) if (!placed.has(item.id) && (options.print || item.page === page.id)) {
    placed.add(item.id)
    content.push(configure(`<section id="${h(item.id)}" class="cv-added">${inserted(item)}</section>`))
  }
  return { body, header, footer, content: content.filter(Boolean).join('\n') || `<section><h1>${h(page.title)}</h1></section>` }
}

export function printableResume(project: Project, picture: (asset: Artwork) => string) {
  const { body, header, content } = renderResume(project, project.layout.pages[0], { print: true, picture, asset: (path) => path })
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(project.title)}</title>
<style>${resumeStyles(true)}</style><body${body}><div class="cv-print-document">${header}
<main id="content">${content}</main></div>
<script>if (location.hash === '#print') window.addEventListener('load', () => window.print());</script>
</body></html>`
}
