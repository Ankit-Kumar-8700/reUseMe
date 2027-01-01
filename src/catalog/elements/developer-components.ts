import { catalogBreadcrumb, catalogDialog } from './details'
import { escapeHtml as h } from '../../exports/markup'
import type { DeveloperKind } from '../developer/model'
import { photographyComponents, type CompositionComponent } from './photography-components'
import { element } from './render'
import { photoControlId } from '../photography/model'

function heading(title: string | undefined, scramble = true, level = 2, marker = '') {
  if (!title) return ''
  return `<h${level}${marker}>${scramble
    ? `<span aria-hidden="true" data-dev-scramble>${h(title)}</span><span class="dev-sr">${h(title)}</span>`
    : h(title)}</h${level}>`
}
const copy = (value?: string) => value ? `<p>${h(value)}</p>` : ''
const paragraphs = (value: string) => value.split(/\n\s*\n/).map(copy).join('')
function details(id: string, label: string, title: string, body?: string) {
  return body ? `<button type="button" data-catalog-open="${h(id)}" aria-haspopup="dialog">${h(label)}</button>${catalogDialog(id, title, paragraphs(body))}` : ''
}

export const developerComponents: Record<DeveloperKind, CompositionComponent> = {
  NAV1: ({ id, marker, region, name, children, logo, value, navbar }) => {
    const tag = region === 'header' ? 'header' : 'div'
    return `<${tag} class="dev-nav"${marker} data-tablet-nav="${navbar?.tablet ?? 'expanded'}" data-phone-nav="${navbar?.phone ?? 'sidebar'}"
      data-menu-side="${navbar?.toggleSide ?? 'right'}" data-drawer-side="${navbar?.drawerSide ?? 'right'}"><div class="dev-nav-inner">
      <a class="dev-brand" href="#content">${logo}${h(name)}</a>
      <button class="dev-menu-button" type="button" data-dev-menu aria-expanded="false" aria-controls="${id}-links">${h(value.title ?? 'Menu')}</button>
      <div id="${id}-links" class="dev-nav-panel" data-dev-nav-panel>
        <button class="dev-menu-button dev-menu-close" type="button" data-dev-menu-close hidden>Close menu</button>
        <nav aria-label="Portfolio" class="dev-nav-links">${children.join('')}</nav>
      </div>
    </div><button class="dev-nav-scrim" type="button" data-dev-nav-scrim aria-label="Close menu" tabindex="-1" hidden></button></${tag}>`
  },
  HERO1: ({ marker, value, children, links, name, headingLevel }) => `<div class="dev-section dev-hero"${marker}>
    <div><p class="dev-eyebrow">${h(value.category || 'Developer portfolio')}</p>
    ${heading(value.title || name, value.scramble !== false, headingLevel)}${copy(value.text)}
    <div class="dev-hero-actions">${children.join('')}</div></div>
    <div class="dev-hero-terminal">${links.join('')}</div></div>`,
  TEXT5: ({ marker, value, children }) => `<figure class="dev-terminal"${marker} data-dev-terminal
    data-typing="${value.typing !== false}" data-typing-delay="${value.revealDelay ?? 25}" data-typing-mode="${value.typingMode ?? 'cycle'}"
    data-typing-pause="${value.typingPause ?? 1800}" data-typing-delete="${value.typingDelete ?? 20}">
    <figcaption><span class="dev-window-dots" aria-hidden="true">● ● ●</span>${h(value.title ?? 'Terminal')}
      <button class="dev-terminal-toggle" type="button" data-dev-typing-toggle hidden>Pause typing</button></figcaption>
    <pre tabindex="0" aria-label="Terminal transcript"><code data-dev-transcript aria-hidden="true">${(value.details ?? []).map((line) =>
      `<span data-dev-line${line.startsWith('$') ? ' class="dev-command"' : ''}>${h(line)}</span>`).join('\n')}</code><code data-dev-stream aria-hidden="true" hidden></code></pre>
    <span class="dev-sr">${h((value.details ?? []).join(' '))}</span>${children.join('')}</figure>`,
  GRID1: ({ marker, value, children }) => `<section class="dev-section dev-grid-section"${marker}>
    ${heading(value.title, value.scramble !== false)}${copy(value.text)}
    <div class="dev-grid" data-catalog-list${value.stagger === false ? '' : ' data-dev-grid'} style="--dev-columns:${value.columns ?? 3}">${children.join('')}</div></section>`,
  OVR6: ({ marker, id, value, children }) => `<article class="dev-tech"${marker}>
    <div class="dev-tech-face" tabindex="0"${value.text ? ` aria-describedby="${id}-tip"` : ''}>
      <span class="dev-tech-icon" aria-hidden="true">${h(value.icon ?? '</>')}</span><strong>${h(value.title ?? '')}</strong>
      ${value.text ? `<span role="tooltip" id="${id}-tip" style="--dev-tip-delay:${value.tooltipDelay ?? 300}ms">${h(value.text)}</span>` : ''}
    </div>${children.join('')}</article>`,
  GRID5: ({ marker, value, children }) => `<section class="ph-gallery"${marker} data-catalog-list="filtered" data-ph-gallery data-all-label="${h(value.action ?? 'All projects')}"
    data-filter-motion="${value.filterMotion !== false}" data-filter-duration="${value.transitionMs ?? 250}">
    ${heading(value.title, value.scramble !== false)}${copy(value.text)}
    <div class="ph-filters" data-ph-filters aria-label="Filter projects"></div>
    ${children.join('')}<p data-ph-gallery-empty hidden role="status">${h(value.emptyMessage ?? 'No projects match this filter.')}</p></section>`,
  CARD12: ({ id, marker, value, children, picture }) => `<article class="dev-project"${marker} data-catalog-item data-ph-item
    data-category="${h(value.category ?? '')}"${value.spotlight === false ? '' : ' data-dev-spotlight'}>
    <div class="dev-project-image">${picture}</div><div class="dev-project-body">
    <p class="dev-eyebrow">${h(value.category ?? '')}</p>${heading(value.title, false, 3)}
    ${copy(value.text)}${value.details?.length ? `<ul class="dev-tags">${value.details.map((tag) => `<li>${h(tag)}</li>`).join('')}</ul>` : ''}
    <div class="dev-card-actions">${details(id + '-detail', value.action || 'Project details', value.title || 'Project', value.body)}${children.join('')}</div></div></article>`,
  INFO3: ({ marker, value, children }) => typeof value.figure === 'number'
    ? `<div class="dev-stat"${marker}><strong${value.countMotion === false ? '' : ` data-dev-count="${value.figure}"`}><span aria-hidden="true" data-dev-count-value>${value.figure}</span><span class="dev-sr">${value.figure}</span></strong>
      <p>${h(value.title ?? '')}</p>${copy(value.text)}${children.join('')}</div>`
    : `<section class="dev-section dev-open-work"${marker}>${heading(value.title, value.scramble !== false)}
      ${copy(value.text)}<div class="dev-stats">${children.join('')}</div></section>`,
  INFO4: ({ marker, value, children }) => value.tier
    ? `<article class="dev-commit"${marker}><span><samp>${h(value.icon ?? '')}</samp> <span>${h(value.category ?? '')}</span></span>
      ${heading(value.title, false, 3)}${copy(value.text)}${children.join('')}</article>`
    : `<section class="dev-section dev-experience"${marker}>${heading(value.title, value.scramble !== false)}
      ${copy(value.text)}<div class="dev-commit-list"${value.alternating ? ' data-alternating' : ''}${value.timelineMotion === false ? '' : ' data-dev-timeline'}>${children.join('')}</div></section>`,
  CARD9: ({ id, marker, value, children, picture, avatar, link }) => `<article class="dev-note" data-catalog-item data-catalog-category="${h(value.category ?? '')}"${marker}>
    <div class="dev-note-image">${picture}</div><div class="dev-note-body">
      ${value.category ? `<span class="dev-eyebrow">${h(value.category)}</span>` : ''}${heading(value.title, false, 3)}
      ${copy(value.text)}
      <div class="dev-note-meta">${avatar || (value.author ? `<span aria-hidden="true">${h(value.author.slice(0, 1))}</span>` : '')}
        <small>${[value.author, value.location, value.readingTime].filter(Boolean).map((text) => h(text!)).join(' · ')}</small></div>
      ${value.url || value.destinationPage ? link(value.action || 'Read article', value.url ?? '', undefined, value.destinationPage) : details(id + '-detail', value.action || 'Read article', value.title || 'Article', value.body)}${children.join('')}
    </div></article>`,
  FORM1: (props) => {
    const copyId = photoControlId(props.id, 'copy')
    const copyBinding = 'developer-copy:' + props.id
    const formAddon = props.value.email ? `<div class="dev-contact-copy">
      <a href="mailto:${h(props.value.email)}">${h(props.value.email)}</a>
      <button type="button" data-dev-copy="${h(props.value.email)}"${element(copyId, 'BTN4', copyBinding, 'Copy email')}>${h(props.value.category || 'Copy email')}</button>
      <span role="status"></span></div>` : ''
    return `<div class="dev-contact">${photographyComponents.FORM7({ ...props, formMode: 'contact', formAddon })}</div>`
  },
  FOOT2: ({ marker, children, name, logo, value, region }) => {
    const tag = region === 'footer' ? 'footer' : 'section'
    return `<${tag} class="dev-footer"${marker}><div class="dev-brand">${logo || '<span aria-hidden="true">&gt;_</span>'}${h(name)}</div>
      ${copy(value.text)}<div class="dev-footer-links">${children.join('')}</div></${tag}>`
  },
  TEXT1: ({ marker, value, children }) => `<div class="dev-section dev-lead"${marker}>${(value.text ?? '').split(/\n\s*\n/).map(copy).join('')}${children.join('')}</div>`,
  HEAD1: ({ marker, value, headingLevel }) => `<div class="dev-section dev-section-heading"${marker}>
    ${heading(value.title || 'New heading', value.scramble !== false, headingLevel)}${copy(value.text)}</div>`,
  BTN4: ({ marker, value, link }) => link(value.title ?? 'Link', value.url ?? '', marker, value.destinationPage, undefined, value.activeLink),
  UTL1: ({marker, value, link, children}) => catalogBreadcrumb(
    value.destinationPage ? link(value.action || 'Back', '', '', value.destinationPage) : '', value.text || '', marker) + children.join(''),
}
