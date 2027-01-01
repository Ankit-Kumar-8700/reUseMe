import { escapeHtml as h } from '../../exports/markup'
import type { Artwork } from '../../project/assets'
import type { Portfolio, PortfolioMedia } from './model'
import { samplePortrait } from './assets'
import { element } from '../elements/render'
import { catalogDialog } from '../elements/details'

type AssetUrl = (path: string) => string
type SectionLink = (section: 'work' | 'about' | 'contact', label: string, classes?: string, marker?: string) => string
type PictureUrl = (asset: Artwork) => string

const arrow = '<span aria-hidden="true">↗</span>'

export function image(media: PortfolioMedia, url: PictureUrl, eager = false, fallback = true) {
  const picture = media.image ?? (fallback ? samplePortrait : undefined)
  if (!picture) return ''
  return `<img src="${h(url(picture))}" alt="${h(media.alt)}" width="${picture.width}" height="${picture.height}" loading="${eager ? 'eager' : 'lazy'}" ${eager ? 'fetchpriority="high"' : 'decoding="async"'} style="object-position:var(--catalog-focal-x,${media.positionX ?? 50}%) ${media.position}%">`
}

export function navigation(p: Portfolio, brand: string, link: SectionLink, extra: string[]) {
  const settings = p.elementEdits?.nav?.navbar
  return `<header class="pf-nav"${element('nav', 'NAV3', 'navigation')} data-navbar-tablet="${settings?.tablet ?? 'dropdown'}" data-navbar-phone="${settings?.phone ?? 'sidebar'}" data-navbar-side="${settings?.toggleSide ?? 'right'}"><div class="pf-nav-inner" data-element-layout-target>${brand}
  <button type="button" class="pf-menu-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="portfolio-navigation"><span aria-hidden="true"></span></button>
  <div class="pf-menu-scrim" hidden></div><div class="pf-nav-panel" id="portfolio-navigation">
  <div class="pf-menu-heading" hidden><span>Menu</span><button type="button" class="pf-menu-close" aria-label="Close navigation"><span aria-hidden="true">×</span></button></div>
  <div class="pf-menu-items" data-element-zone="navbar" data-element-slot="nav"><nav aria-label="Portfolio navigation" data-element-zone="children" data-position-default-x="center"${element('navbar-links', 'GROUP', undefined, 'Navbar links')}>
  ${link('work', p.navWork, '', element('nav-work', 'BTN4', 'navWork'))}${link('about', p.navAbout, '', element('nav-about', 'BTN4', 'navAbout'))}${link('contact', p.navContact, '', element('nav-contact', 'BTN4', 'navContact'))}${extra.join('')}</nav><div class="pf-nav-actions" data-element-zone="children" data-position-default-x="right"${element('navbar-actions', 'GROUP', undefined, 'Navbar actions')}>${link('contact', p.hireLabel + ' ↗', 'pf-button pf-hire', element('nav-hire', 'BTN1', 'hireLabel'))}</div></div>
  </div></div></header>`
}

export function hero(p: Portfolio, name: string, picture: PictureUrl, link: SectionLink, asset: AssetUrl, preview: boolean, level = 1) {
  const cvHref = !preview && (p.cvUrl || asset('assets/portfolio/cv.txt'))
  return `<div class="pf-shell pf-hero"${element('hero', 'HERO1', 'hero')}><div class="pf-hero-copy">
    ${rolesLine(p)}
    <h${level}${element('hero-heading', 'HEAD1', 'heroLead')}>${h(p.heroLead)} <em>${h(name)}</em><span aria-hidden="true">.</span></h${level}><p class="pf-pitch"${element('hero-pitch', 'TEXT1', 'pitch')}>${h(p.pitch)}</p>
    <div class="pf-actions" data-element-zone="children"${element('hero-actions', 'GROUP', undefined, 'Hero buttons')}>${link('work', p.workLabel + ' ↘', 'pf-button', element('hero-work', 'BTN1', 'workLabel'))}${cvHref ? `<a class="pf-button pf-outline"${element('hero-cv', 'BTN2', 'cvLabel')} href="${h(cvHref)}"${p.cvUrl ? '' : ' download'}>${h(p.cvLabel)} <span aria-hidden="true">↓</span></a>` : `<button title="Available in the exported site" class="pf-button pf-outline"${element('hero-cv', 'BTN2', 'cvLabel')} type="button" aria-disabled="true">${h(p.cvLabel)} <span aria-hidden="true">↓</span></button>`}</div>
  </div><div class="pf-portrait"><div class="pf-arch"${element('hero-image', 'IMG3', 'portrait')}>${image(p.portrait, picture, true)}</div>
    ${p.available ? `<span class="pf-chip pf-available"${element('hero-availability', 'UTL5', 'available')}>${h(p.available)}</span>` : ''}${p.experience ? `<span class="pf-chip pf-experience"${element('hero-experience', 'UTL5', 'experience')}>${h(p.experience)}</span>` : ''}</div></div>`
}

export function rolesLine(p: Pick<Portfolio, 'roles' | 'motion'>) {
  const roles = p.roles.filter((role) => role.trim())
  return roles.length ? `<p class="pf-eyebrow pf-roles"${element('hero-roles', 'TEXT5', 'roles')}><span class="pf-sr">${h(roles.join(' · '))}</span><span aria-hidden="true" data-role-word data-roles="${h(JSON.stringify(roles))}">${h(roles[0])}</span>${roles.length > 1 && p.motion !== 'none' ? '<button hidden type="button" class="pf-motion-icon" data-role-toggle aria-label="Pause rotating roles">Ⅱ</button>' : ''}</p>` : ''
}

export function skillsStrip(p: Portfolio) {
  if (!p.skills.some((skill) => skill.trim())) return ''
  const words = p.skills.filter((skill) => skill.trim()).map((skill) => `<li><span aria-hidden="true">✦</span>${h(skill)}</li>`).join('')
  return `<div class="pf-skills"${element('skills', 'CAR6', 'skills')}><div class="pf-skip-scroll" tabindex="0" aria-label="Skills"><div class="pf-marquee"><ul>${words}</ul><ul aria-hidden="true" class="pf-marquee-copy">${words}</ul></div></div>${p.motion !== 'none' ? '<button hidden class="pf-motion-icon" type="button" data-marquee-toggle aria-label="Pause skills strip">Ⅱ</button>' : ''}</div>`
}

function heading(level: 1 | 2, title: string, description: string, group: string, titleBinding: string, introBinding?: string) {
  return `<div class="pf-section-heading"><h${level}${element(`${group}-heading`, 'HEAD1', titleBinding)}>${h(title)}</h${level}>${description ? `<p${element(`${group}-intro`, 'TEXT1', introBinding)}>${h(description)}</p>` : ''}</div>`
}

function artwork(index: number, name: string) {
  return `<div class="pf-art pf-art-${index % 5}" aria-hidden="true"><div class="pf-art-frame"><i></i><i></i><i></i><span>${h(name)}</span></div></div>`
}

type ProjectLink = (id: string, markup: string) => string | undefined
export function caseStudy(project: Portfolio['projects'][number], index: number, picture: PictureUrl) {
  const gallery = project.gallery.map((entry) => image(entry, picture, false, false)).filter(Boolean)
  return `<div class="pf-case-body"><dl><dt>Problem</dt><dd>${h(project.problem)}</dd><dt>Process</dt><dd>${h(project.process)}</dd><dt>Result</dt><dd>${h(project.result)}</dd></dl>
    <div class="pf-case-gallery" aria-label="Project gallery">${gallery.length ? gallery.join('') : artwork(index, project.name) + artwork(index + 1, project.name)}</div></div>`
}

export function overlayCard(project: Portfolio['projects'][number], index: number, picture: PictureUrl, link?: ProjectLink) {
    const caption = [project.type, project.year].filter(Boolean).map(h).join(' · ')
    const media = image(project.media, picture, false, false) || artwork(index, project.name)
    const dialog = 'case-dialog-' + project.id
    const label = `<span><strong>${h(project.name)}</strong><small>${caption}</small></span><span class="pf-case-action"><span>View case study</span>${arrow}</span>`
    const action = link?.(project.id, label)
    return `<article class="pf-work-item" data-catalog-item data-catalog-category="${h(project.type)}" data-reveal style="--delay:${Math.min(index, 5) * 80}ms"${element(`work-card-${project.id}`, 'CARD3', `project:${project.id}`, project.name)}>
      <div class="pf-tile-media"${element(`work-cover-${project.id}`, 'IMG5', `cover:${project.id}`, 'Project cover')}>${media}</div>
      <div class="pf-case">${action || `<button class="pf-case-trigger" type="button" aria-haspopup="dialog" data-catalog-open="${h(dialog)}">${label}</button>`}</div>
      ${action ? '' : catalogDialog(dialog, project.name, caseStudy(project, index, picture))}</article>`
}

export function bentoGrid(p: Portfolio, picture: PictureUrl, link?: ProjectLink) {
  return `<div class="pf-work-grid" data-catalog-list${element('work', 'GRID3', 'projects')}>${p.projects.map((project, index) => overlayCard(project, index, picture, link)).join('') || '<p>No projects yet.</p>'}</div>`
}

export function workGrid(p: Portfolio, picture: PictureUrl, level: 1 | 2, link?: ProjectLink) {
  return `<div class="pf-shell">${heading(level, p.workTitle, p.workIntro, 'work', 'workTitle', 'workIntro')}${bentoGrid(p, picture, link)}</div>`
}

export function experienceTimeline(p: Portfolio) {
  const steps = p.timeline.map(({ id, date, title, description }, index) =>
    `<li data-reveal${element(`timeline-step-${id ?? index}`, 'INFO4', `step:${index}`, title)}><span>${h(date)}</span><h3>${h(title)}</h3><p>${h(description)}</p></li>`).join('')
  return steps ? `<ol class="pf-timeline"${element('about-timeline', 'INFO4', 'timeline')}>${steps}</ol>` : ''
}

export function aboutTimeline(p: Portfolio, picture: PictureUrl, level: 1 | 2) {
  return `<div class="pf-shell"><div class="pf-about"><div class="pf-offset"${element('about-image', 'IMG5', 'aboutPhoto')}>${image(p.aboutPhoto, picture)}</div>
    <div>${heading(level, p.aboutTitle, '', 'about', 'aboutTitle')}<p${element('about-story', 'TEXT1', 'story')}>${h(p.story)}</p><p${element('about-interests', 'TEXT1', 'interests')}>${h(p.interests)}</p></div></div>
    ${experienceTimeline(p)}</div>`
}

export function quoteCards(p: Pick<Portfolio, 'quotes'>, references = false, avatar?: (id: string) => string) {
  return `<div class="pf-quotes${references ? ' cv-quotes' : ''}"${element('praise', 'TST1', references ? 'references' : 'quotes')}>
  ${p.quotes.map(({ id, quote, name, role }, index) => `<figure data-reveal${element(`quote-${id ?? index}`, 'TST1', references ? `references:${id}` : `quote:${index}`, name)}><div class="pf-stars" aria-hidden="true">★★★★★</div><span class="pf-sample">Sample testimonial</span><blockquote>“${h(quote)}”</blockquote><figcaption>${(id && avatar?.(id)) || `<span class="pf-avatar" aria-hidden="true">${h(name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0] ?? '').join(''))}</span>`}<span><strong>${h(name)}</strong><small>${h(role)}</small></span></figcaption></figure>`).join('')}
  </div>`
}

export function testimonials(p: Portfolio, level: 1 | 2) {
  return `<div class="pf-shell">${heading(level, p.praiseTitle, '', 'praise', 'praiseTitle')}${quoteCards(p)}</div>`
}

function formField(field: Portfolio['fields'][number], floatingLabels: boolean) {
  const { id, type, required, label, placeholder, limit, options, help } = field
  const key = `pf-field-${id}`
  const hint = help ? `<small id="${key}-help">${h(help)}</small>` : ''
  const textAttrs = ['text', 'email', 'tel', 'textarea'].includes(type)
    ? ` placeholder="${h(placeholder || ' ')}"${limit ? ` maxlength="${limit}"` : ''}` : ''
  const attrs = `id="${key}" name="${id}"${required ? ' required' : ''}${help ? ` aria-describedby="${key}-help"` : ''}${textAttrs}`
  if (type === 'radio') return `<fieldset${element(`form-${id}`, 'FORM3', `field:${id}`, label)}${help ? ` aria-describedby="${key}-help"` : ''}><legend>${h(label)}${required ? ' *' : ''}</legend>${options.filter((option) => option.trim()).map((option) => `<label class="pf-choice"><input type="radio" name="${id}" value="${h(option)}"${required ? ' required' : ''}>${h(option)}</label>`).join('')}${hint}</fieldset>`
  const control = type === 'textarea' ? `<textarea ${attrs} rows="4"></textarea>`
    : type === 'select' ? `<select ${attrs}><option value="">${h(placeholder || 'Select an option')}</option>${options.filter((option) => option.trim()).map((option) => `<option>${h(option)}</option>`).join('')}</select>`
    : `<input type="${type}" ${attrs}${type === 'number' && limit ? ` max="${limit}"` : ''}>`
  const floating = floatingLabels && ['text', 'email', 'tel', 'textarea'].includes(type)
  return `<div class="${type === 'checkbox' ? 'pf-check' : floating ? 'pf-field pf-floating' : 'pf-field'}"${element(`form-${id}`, 'FORM3', `field:${id}`, label)}><label for="${key}">${h(label)}${required ? ' *' : ''}</label>${control}${hint}</div>`
}

export function floatingForm(p: Pick<Portfolio, 'endpoint' | 'fields' | 'success' | 'error' | 'submitLabel'>, preview: boolean, variant: 'FORM3' | 'FORM1' = 'FORM3') {
  const enabled = !!p.endpoint && !preview
  return `<form class="pf-form${variant === 'FORM1' ? ' cv-stacked-form' : ''}"${element('contact', variant, 'fields')} method="post" ${preview ? 'data-preview-form' : enabled ? `data-endpoint="${h(p.endpoint)}" data-success="${h(p.success)}" data-error="${h(p.error)}"` : ''}
    aria-describedby="pf-form-note"><p id="pf-form-note">${preview ? 'Studio preview. Entries stay in this frame.' : enabled ? 'Required fields are marked with an asterisk.' : 'Demo form. Messages are disabled until an endpoint is configured.'}</p>
    ${p.fields.map((field) => formField(field, variant === 'FORM3')).join('')}
    <button type="${preview ? 'button' : 'submit'}" class="pf-button"${element('contact-submit', 'BTN1', 'submitLabel')} ${preview ? 'aria-disabled="true"' : 'disabled'}>${h(p.submitLabel)} ${arrow}</button><p role="status" data-form-status></p></form>`
}

export function contact(p: Portfolio, level: 1 | 2, preview: boolean) {
  return `<div class="pf-shell pf-contact"><div>${heading(level, p.contactTitle, p.invitation, 'contact', 'contactTitle', 'invitation')}
  ${p.email ? `<div class="pf-email"><a${element('contact-email', 'BTN4', 'email')} href="mailto:${h(p.email)}">${h(p.email)}</a><button hidden class="pf-button pf-outline" type="button" ${element('contact-copy', 'BTN2', 'email')} data-copy="${h(p.email)}">Copy email</button><span class="pf-sr" role="status" data-copy-status></span></div>` : ''}</div>
  ${floatingForm(p, preview)}</div>`
}

export function footer(p: Portfolio, name: string) {
  return `<footer class="pf-footer"${element('footer', 'FOOT4', 'socials')}><div class="pf-shell"><div class="pf-footer-meta">
  <div data-element-zone="children"${element('footer-links', 'GROUP', undefined, 'Footer links')}>${p.socials.filter(({ url }) => url).map(({ label, url }) => `<a href="${h(url)}">${h(label)} ${arrow}</a>`).join('')}</div><a${element('footer-top', 'UTL2', 'back-to-top')} href="#content">Back to top ↑</a></div>
  <p${element('footer-name', 'HEAD1', 'site-name')}>${h(name)}<span aria-hidden="true">.</span></p></div></footer>`
}
