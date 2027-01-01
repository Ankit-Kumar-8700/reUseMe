import { escapeHtml as h } from '../../exports/markup'
import { element } from './render'

export function circlePhoto(picture: string, marker = '', options?: { status?: boolean; spin?: boolean }) {
  return `<div class="cv-circle"${marker}${options?.spin === false ? ' data-ring-static' : ''}>
    ${picture}${options?.spin === false ? '' : '<button type="button" class="cv-ring-toggle" data-cv-ring-toggle aria-pressed="false">Pause portrait ring</button>'}${options?.status ? '<span class="cv-portrait-status" role="img" aria-label="Available"></span>' : ''}</div>`
}

export function downloadLink(label: string, url: string, marker = '', file?: { name: string; size?: string }, bundled = false) {
  const body = `<span>${h(label)}${file ? `<small>${h(file.name)}${file.size ? ' · ' + h(file.size) : ''}</small>` : ''}</span>
    <span aria-hidden="true" class="cv-download-icon"><span>↓</span><span>✓</span></span>`
  return url
    ? `<a class="pf-button cv-download" href="${h(url)}"${marker}${bundled ? ' download="resume.html"' : ''}>${body}</a>`
    : `<button type="button" class="pf-button cv-download" aria-disabled="true"${marker}>${body}</button>`
}

export function profileSidebar(content: {
  portrait: string; name: string; title: string; contacts: string; navigation: string; download: string
}, id = 'cv-profile') {
  const tag = id === 'cv-profile' ? 'header' : 'aside'
  return `<${tag} class="${tag === 'header' ? 'cv-sidebar' : 'cv-sidebar cv-sidebar-embedded'}"${element(id, 'SIDE1', 'profile')}><div class="cv-profile" data-element-layout-target>
    ${content.portrait}<div class="cv-identity"><p${element('cv-name', 'HEAD1', 'site-name', 'Name')}>${h(content.name)}</p>
    <p${element('cv-role', 'TEXT1', 'role', 'Professional title')}>${h(content.title)}</p></div>
    <div class="cv-contacts"${element('cv-contacts', 'GROUP', 'profile', 'Contact details')}>${content.contacts}</div>
    <nav class="cv-navigation" aria-label="Résumé sections"${element('cv-navigation', 'GROUP', 'navigation', 'Section links')}>${content.navigation}</nav>
    <div class="cv-downloads"${element('cv-downloads', 'GROUP', 'profile', 'Download and print')}>${content.download}</div>
  </div></${tag}>`
}

export function progressBar(label: string, value: number, marker = '') {
  return `<div class="cv-progress"${marker} data-cv-progress>
    <div class="cv-progress-label"><span class="cv-badge" data-component="UTL5">${h(label)}</span><span>${value}%</span></div>
    <div class="cv-progress-track" role="progressbar" aria-label="${h(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}">
      <span style="--cv-progress:${value}%"></span>
    </div></div>`
}

export function equalGrid(cards: string[], marker = '') {
  return `<div class="cv-equal-grid" data-catalog-list data-cv-grid${marker}>${cards.join('')}</div>`
}

export function experienceTimeline(roles: { id: string; role: string; company: string; dates: string; bullets: string[]; collapsed: boolean }[], print = false, marker = '') {
  return `<ol class="cv-timeline" data-cv-timeline${marker}>${roles.map(({ id, role, company, dates, bullets, collapsed }) =>
    `<li${element('cv-role-' + id, 'INFO4', 'experience:' + id, role)}><details${!collapsed || print ? ' open' : ''}>
      <summary><span><strong>${h(role)}</strong><small>${h(company)}</small></span><span class="cv-dates">${h(dates)}</span></summary>
      <ul>${bullets.filter((bullet) => bullet.trim()).map((bullet) => `<li>${h(bullet)}</li>`).join('')}</ul>
    </details></li>`).join('')}</ol>`
}

export function horizontalCard(entry: { title: string; detail: string; date: string; url: string; picture?: string }, marker = '') {
  const date = `<div class="cv-card-date">${h(entry.date)}</div>`
  return `<article class="cv-horizontal-card${entry.picture ? ' cv-card-with-image' : ''}"${marker}>
    ${entry.picture ? `<div class="cv-credential-picture">${entry.picture}</div>` : date}
    <div><h3>${h(entry.title)}</h3>${entry.picture ? date : ''}<p>${h(entry.detail)}</p>
    ${entry.url ? `<a href="${h(entry.url)}">Verify <span aria-hidden="true">↗</span></a>` : ''}</div></article>`
}

export function imageCard(entry: { name: string; description: string; tags: string[]; url: string; picture: string; action?: string }, marker = '') {
  return `<article class="cv-image-card" data-catalog-item data-catalog-category="${h(entry.tags[0] ?? '')}"${marker}><div class="cv-card-picture">${entry.picture}</div><div class="cv-card-body">
    <h3>${h(entry.name)}</h3><p>${h(entry.description)}</p>
    ${entry.tags.some((tag) => tag.trim()) ? `<ul class="cv-badges">${entry.tags.filter((tag) => tag.trim()).map((tag) => `<li>${h(tag)}</li>`).join('')}</ul>` : ''}
    ${entry.action ?? (entry.url ? `<a href="${h(entry.url)}">View project <span aria-hidden="true">↗</span></a>` : '')}</div></article>`
}

export function centeredFooter(brand: string, name: string, links: string, socials: string, marker = '', embedded = false) {
  const tag = embedded ? 'div' : 'footer'
  return `<${tag} class="cv-footer"${marker}>${brand}<p>${h(name)}</p>
    <div class="cv-footer-links">${links}</div>${socials ? `<div class="cv-footer-socials">${socials}</div>` : ''}</${tag}>`
}
