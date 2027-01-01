import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps } from './components'

export function businessElement({ node, marker, value, picture, homePage, logo, link, siteName, children, step }: BuilderComponentProps) {
  const name = value.title ?? ''
  const body = children.map(({ html }) => html).join('')
  const paragraph = value.text ? `<p>${h(value.text)}</p>` : ''
  switch (node.kind) {
    case 'OVR9':
      return `<div class="builder-announcement"${marker} data-builder-announcement
        ${value.announcementFrequency === 'session' && value.dismissible !== false ? `data-announcement-session="${node.id}"` : ''}>
        <div class="builder-announcement-copy" data-element-layout-target>${paragraph}
          ${value.action ? link(h(value.action), value.url ?? '', '', value.destinationPage) : ''}${body}</div>
        ${value.dismissible !== false ? '<button type="button" data-announcement-close aria-label="Dismiss announcement">×</button>' : ''}</div>`
    case 'NAVGROUP':
      return `<details class="builder-menu-group"${marker} data-builder-menu data-menu-hover="${value.hoverMenu !== false}"
          data-element-container="true" style="--builder-menu-duration:${value.transitionMs ?? 250}ms">
          <summary>${h(name || 'Menu')}</summary>
          <div class="builder-mega-panel" data-element-layout-target>${value.text ? `<p class="builder-mega-intro">${h(value.text)}</p>` : ''}${body}</div>
        </details>`
    case 'TEXT3':
      return `<div class="builder-checklist"${marker} data-builder-checklist data-local-motion="${value.stagger !== false}"
        style="--list-stagger:${value.staggerInterval ?? 70}ms">
        ${name ? `<h3>${h(name)}</h3>` : ''}<ul>${(value.details ?? []).filter(Boolean).map((line, i) =>
          `<li style="--check-index:${i}"><span class="builder-check" aria-hidden="true"></span>${h(line)}</li>`).join('')}</ul>${body}</div>`
    case 'INFO5':
      return `<div class="builder-process"${marker} data-builder-process data-local-motion="${value.stagger !== false}">
        ${name ? `<h2>${h(name)}</h2>` : ''}${paragraph}<div class="builder-process-track" data-element-layout-target>${body}</div></div>`
    case 'STEP':
      return `<article class="builder-step"${marker}>
        <span class="builder-step-number" aria-hidden="true">${String(value.figure ?? step ?? 1).padStart(2, '0')}</span>
        <h3>${h(name || 'Step')}</h3>${paragraph}${body}</article>`
    case 'CARD6':
      return `<article class="builder-card builder-profile"${marker} data-profile-ring="${value.ring !== false}" data-profile-socials="${value.stagger !== false}"
        data-portrait-color="${value.portraitColor === true}" style="--profile-stagger:${value.staggerInterval ?? 100}ms;--portrait-color-time:${value.transitionMs ?? 300}ms">
        ${value.cardMedia !== false ? `<div class="builder-profile-picture">${picture}</div>` : ''}<div class="builder-card-copy" data-element-layout-target>
        <h3>${h(name || 'Team member')}</h3>${value.cardDetails !== false ? (value.location ? `<p class="builder-profile-role">${h(value.location)}</p>` : '') + paragraph : ''}
        ${body}</div></article>`
    case 'FOOT3':
      return `<div class="builder-closing"${marker}${value.footerLandmark ? ' data-booking-footer' : ''}>
        <div class="builder-closing-copy">${name ? `<h2>${h(name)}</h2>` : ''}${paragraph}</div>
        <div class="builder-links" data-element-layout-target>${body}</div></div>`
    case 'FOOT1':
    case 'FOOT7':
      return `<div class="builder-footer builder-column-footer${node.kind === 'FOOT7' ? ' builder-wave-footer' : ''}"${marker}>
        ${node.kind === 'FOOT7' ? `<div class="builder-footer-waves" aria-hidden="true" data-wave-footer="${value.waveMotion !== false}"
          style="--footer-wave-cycle:${value.motionDuration ?? 24}s"><span></span><span></span></div>` : ''}
        <div class="builder-footer-grid">
          <div class="builder-footer-brand">${link(logo + h(value.useStudioName === false ? name : siteName), '#top', ' class="builder-brand"', homePage)}${paragraph}
            ${children.filter(({ footerSocial }) => footerSocial).map(({ html }) => html).join('')}</div>
          <div class="builder-footer-columns" data-element-layout-target>${children.filter(({ footerSocial }) => !footerSocial).map(({ html }) => html).join('')}</div>
        </div>
        ${value.location ? `<div class="builder-legal">${h(value.location)}</div>` : ''}</div>`
  }
}
