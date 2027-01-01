import { escapeHtml as h } from '../../exports/markup'
import { element } from './render'
import { isHttpsLink, type ElementOptions } from './model'
import { bookingFields, photoControlId, type BookingField, type PhotoContent, type PhotoKind } from '../photography/model'

export type CompositionComponent = (props: {
  id: string; marker: string; value: PhotoContent; children: string[]; picture: string; link: (label: string, href: string, marker?: string, page?: string, markup?: string, announceCurrent?: boolean) => string
  preview: boolean; region?: 'header' | 'footer'; name: string; logo: string; links: string[]; autoplay: boolean; interval: number; controls: boolean; loop: boolean
  avatar?: string; formMode?: 'booking' | 'contact'; formAddon?: string
  navbar?: ElementOptions['navbar']; headingLevel?: 1 | 2
  videoSample?: string; captionTrack?: string; shareUrl?: string; palette?: 'sunset' | 'mint' | 'studio'; dialogTarget?: string
}) => string

const images = (children: string[]) => children.join('')
const heading = (title?: string) => title ? `<h2>${h(title)}</h2>` : ''
const copy = (text?: string) => text ? `<p>${h(text)}</p>` : ''
const eyebrow = (category?: string, location?: string) => [category, location].filter(Boolean).map((text) => h(text!)).join(' <span aria-hidden="true">/</span> ')

export function bookingField(owner: string, field: BookingField, icons?: 'stars' | 'emoji', floatLabel = false) {
  const { type, label, id, placeholder, help, required, limit, options, presentation, unavailable } = field
  const key = photoControlId(owner, 'field-' + id)
  const marker = element(key, 'GROUP', `booking-field:${owner}:${id}`, label) + ' data-element-container="false"' +
    ` data-booking-field="${h(id)}"` + (field.condition ? ` data-field-condition="${h(JSON.stringify(field.condition))}"` : '')
  const description = help ? ` aria-describedby="${key}-help"` : ''
  const hint = help ? `<small id="${key}-help">${h(help)}</small>` : ''
  const present = options.filter((option) => option.trim())
  if (field.attachment) return `<div class="ph-booking-field"${marker}>
    <label for="${key}">${h(label)}</label>
    <input id="${key}" name="${h(id)}" type="file" accept="${field.attachment.types.join(',')}" data-attachment-limit="${field.attachment.maxMB}"
      aria-describedby="${key}-file-limit${help ? ` ${key}-help` : ''}"${required ? ' required' : ''}>
    <small id="${key}-file-limit">Maximum file size ${field.attachment.maxMB} MB.</small>${hint}</div>`
  if (type === 'radio') {
    const faces = ['🙁', '😕', '😐', '🙂', '😄']
    const rows = present.map((option, index) => {
      const disabled = unavailable?.includes(option)
      const icon = icons === 'stars' ? '★' : icons === 'emoji' && present.length <= faces.length
        ? faces[Math.round(index * (faces.length - 1) / Math.max(1, present.length - 1))] : ''
      return `<label><input type="radio" name="${h(id)}" value="${h(option)}"${disabled ? ' disabled' : required ? ' required' : ''}>
        <span>${icon ? `<b class="library-feedback-icon" aria-hidden="true">${icon}</b>` : ''}${h(option)}${disabled ? ' (unavailable)' : ''}</span></label>`
    }).join('')
    return `<fieldset class="ph-booking-choices" data-choice-layout="${presentation ?? 'standard'}"${marker}${description}>
      <legend>${h(label)}</legend>${rows}${hint}</fieldset>`
  }
  const attrs = `id="${key}" name="${h(id)}"${description}${required ? ' required' : ''}`
  const textInput = ['text', 'email', 'tel', 'textarea'].includes(type)
  const floating = textInput && floatLabel
  const textAttrs = textInput ? ` placeholder="${h(placeholder || (floating ? ' ' : ''))}"${limit ? ` maxlength="${limit}"` : ''}` : ''
  const control = type === 'textarea' ? `<textarea ${attrs}${textAttrs} rows="5"></textarea>` : type === 'select'
    ? `<select ${attrs}><option value="">${h(placeholder || 'Select an option')}</option>
      ${present.map((option) => `<option${unavailable?.includes(option) ? ' disabled' : ''}>${h(option)}</option>`).join('')}</select>`
    : `<input type="${type}" ${attrs}${textAttrs}${type === 'email' ? ' autocomplete="email"' : ''}
      ${type === 'number' && limit ? ` max="${limit}"` : ''}>`
  return `<div class="ph-booking-field${type === 'checkbox' ? ' ph-booking-check' : ''}"${marker}${floating ? ` data-float-label${placeholder ? ' data-field-has-placeholder' : ''}` : ''}>
    <label for="${key}">${h(label)}</label>${control}${hint}</div>`
}

export const photographyComponents: Record<PhotoKind, CompositionComponent> = {
  NAV5: ({ id, marker, name, logo, value, region, children }) => {
    const tag = region === 'header' ? 'header' : 'div'
    return `<${tag} class="ph-nav"${marker}><div class="ph-nav-bar"><div class="ph-wordmark">${logo}${h(name)}</div>
      <button type="button" data-ph-menu-open aria-expanded="false" aria-controls="${id}-menu">${h(value.title ?? 'Menu')} <span aria-hidden="true">☰</span></button></div>
      <dialog id="${id}-menu" class="ph-menu" aria-label="Studio navigation" data-menu-motion="${value.menuMotion !== false}"
        style="--ph-menu-duration:${value.transitionMs ?? 400}ms"><div class="ph-menu-inner">
        <button type="button" data-ph-menu-close>${h(value.action ?? 'Close menu')} <span aria-hidden="true">×</span></button>
        <nav aria-label="Studio">${images(children)}</nav>
        ${value.email ? `<a href="mailto:${h(value.email)}">${h(value.email)}</a>` : ''}</div></dialog></${tag}>`
  },
  HERO6: ({ marker, children, name }) => `<section class="ph-hero"${marker}><h1 class="ph-sr">${h(name)}</h1>${images(children)}</section>`,
  CAR5: ({ id, marker, children, autoplay, interval, controls, loop, value }) => `<div class="ph-carousel"${marker} role="region" aria-label="${h(value.title ?? 'Photo carousel')}"
    data-ph-carousel data-auto="${autoplay}" data-interval="${interval}" data-loop="${loop}"
    data-caption-motion="${value.captionMotion !== false}" data-photo-zoom="${value.zoom !== false}" style="--ph-transition:${value.transitionMs ?? 800}ms">
    <div class="ph-slides" id="${id}-slides">${children.map((html, index) => `<div class="ph-slide${index ? '' : ' is-active'}" data-ph-slide${index ? ' inert aria-hidden="true"' : ''}>${html}</div>`).join('')}</div>
    ${children.length > 1 ? `<div class="ph-carousel-controls">
      <div class="ph-segments" aria-label="Choose photograph">${children.map((_, index) => `<button type="button" data-ph-slide-to="${index}" aria-label="Show photograph ${index + 1}" aria-current="${!index}"><span></span></button>`).join('')}</div>
      ${controls ? `<div class="ph-carousel-arrows"><button type="button" data-ph-prev aria-label="Previous photograph">←</button><button type="button" data-ph-next aria-label="Next photograph">→</button></div>` : ''}
      ${autoplay ? '<button type="button" data-ph-play aria-label="Pause slideshow">Ⅱ</button>' : ''}</div>` : ''}</div>`,
  TEXT1: ({ marker, value, children }) => `<div class="ph-intro"${marker}>${copy(value.text)}${images(children)}</div>`,
  HEAD1: ({ marker, value, headingLevel = 2 }) => `<h${headingLevel}${marker}>${h(value.title ?? 'Heading')}</h${headingLevel}>`,
  BTN4: ({ marker, value, link }) => link(value.title ?? 'Link', value.url ?? '', marker, value.destinationPage, undefined, value.activeLink),
  GRID5: ({ marker, value, children }) => `<section class="ph-section ph-gallery"${marker} data-catalog-list="filtered" data-ph-gallery data-all-label="${h(value.action ?? 'All work')}"
    data-filter-motion="${value.filterMotion !== false}" data-filter-duration="${value.transitionMs ?? 250}">
    ${heading(value.title)}${copy(value.text)}<div class="ph-filters" data-ph-filters aria-label="Filter photographs"></div>
    ${images(children)}<p data-ph-gallery-empty hidden role="status">${h(value.emptyMessage ?? 'No photographs match this category.')}</p></section>`,
  GRID2: ({ marker, value, children }) => `<div class="ph-masonry" role="group" aria-label="${h(value.title ?? 'Photo collection')}"${marker}>${images(children)}</div>`,
  IMG8: ({ marker, value, picture }) => `<figure class="ph-gallery-item"${marker} data-catalog-item data-ph-item data-category="${h(value.category ?? '')}"
    data-caption-mode="${value.captionMode ?? 'on-interaction'}" data-caption-motion="${value.captionMotion !== false}"
    data-lightbox-motion="${value.lightboxMotion !== false}" data-lightbox-duration="${value.transitionMs ?? 280}">
    <button type="button" data-ph-lightbox aria-label="${h('Enlarge ' + (value.title || 'photograph'))}">${picture}${value.magnifier === false ? '' : '<span aria-hidden="true" class="ph-magnifier">＋</span>'}</button>
    <figcaption><strong>${h(value.title ?? '')}</strong>${value.category || value.location ? `<span>${eyebrow(value.category, value.location)}</span>` : ''}</figcaption></figure>`,
  GRID4: ({ marker, value, children }) => `<section class="ph-section ph-stories"${marker}>${heading(value.title)}${copy(value.text)}
    <div class="ph-story-rows">${images(children)}</div></section>`,
  IMG5: ({ id, marker, value, picture, name, link, children }) => `<article class="ph-photo"${marker} data-element-container="true">
    <div class="ph-image-frame">${picture}</div><div class="ph-photo-content" data-element-layout-target>${value.category || value.location ? `<p class="ph-eyebrow">${eyebrow(value.category, value.location)}</p>` : ''}
    ${heading(value.useStudioName || value.title === '@studio' ? name : value.title)}${copy(value.text)}
    ${value.action ? link(value.action, value.url ?? '', element(photoControlId(id, 'legacy-cta'), 'BTN4', 'photo-action:' + id, value.action)) : ''}
    ${images(children)}</div></article>`,
  PRC1: ({ marker, value, children }) => value.tier
    ? `<article class="ph-tier"${marker}${value.featured ? ' data-featured' : ''}>${value.featured ? '<span class="ph-tier-label">Featured</span>' : ''}
      ${heading(value.title)}${copy(value.text)}<p class="ph-price">${h(value.price ?? '')}</p>
      <ul>${(value.details ?? []).filter(Boolean).map((line) => `<li>${h(line)}</li>`).join('')}</ul>${images(children)}</article>`
    : `<section class="ph-section ph-pricing"${marker}>${heading(value.title)}${copy(value.text)}<div class="ph-tiers">${images(children)}</div></section>`,
  TST4: ({ marker, value, children }) => `<figure class="ph-section ph-quote"${marker}>
    <blockquote${value.revealWords === false ? '' : ` data-ph-quote="${value.revealDelay ?? 48}"`}>${(value.text ?? '').trim().split(/\s+/).filter(Boolean).map((word) => `<span>${h(word)}</span>`).join(' ')}</blockquote>
    ${images(children)}<figcaption>${h(value.title ?? '')}${value.location ? ` <span>· ${h(value.location)}</span>` : ''}</figcaption></figure>`,
  FORM7: ({ id, marker, value, children, preview, formMode, formAddon }) => {
    const fields = bookingFields(value)
    const incomplete = fields.some(({ type, required, options, unavailable }) => required && ['radio', 'select'].includes(type)
      && !options.some((option) => option.trim() && !unavailable?.includes(option)))
    const hasEndpoint = isHttpsLink(value.endpoint ?? '') && !preview && !incomplete
    const note = incomplete ? 'A required choice field has no available options.' : preview ? 'Preview form. Entries stay in this preview.'
      : formMode === 'contact' ? hasEndpoint ? '' : 'Sample form. Set an HTTPS endpoint to receive messages.'
      : hasEndpoint ? 'This sends an enquiry. Your session is confirmed separately.' : 'Sample booking. Set a form endpoint to accept enquiries.'
    return `<section class="ph-section ph-booking"${marker}>${heading(value.title)}${copy(value.text)}
      <form method="post" data-ph-booking${hasEndpoint ? ` data-endpoint="${h(value.endpoint!)}"` : ''}
        data-success="${h(value.success ?? '')}" data-error="${h(value.error ?? '')}">
        ${fields.map((field) => bookingField(id, field)).join('')}
        ${images(children)}${note ? `<p class="ph-form-note">${note}</p>` : ''}
        <button class="ph-button" type="submit" disabled>${h(value.action ?? 'Send enquiry')}</button><p data-ph-form-status role="status"></p>
      </form>${formAddon ?? ''}</section>`
  },
  FOOT8: ({ marker, children, links, name, logo, value, region }) => {
    const tag = region === 'footer' ? 'footer' : 'section'
    return `<${tag} class="ph-footer"${marker}>
      <div class="ph-footer-strip" aria-label="Studio photographs" tabindex="0">${images(children)}</div>
      <div class="ph-footer-line"><div class="ph-wordmark">${logo}${h(name)}</div>${copy(value.text)}
      <div class="ph-footer-links">${images(links)}${value.email ? `<a href="mailto:${h(value.email)}">${h(value.email)}</a>` : ''}</div></div></${tag}>`
  },
}
