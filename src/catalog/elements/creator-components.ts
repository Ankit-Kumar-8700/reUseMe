import { escapeHtml as h } from '../../exports/markup'
import { basicCreatorContent, type CreatorKind } from '../creator/model'
import { isHttpsLink } from './model'
import { bookingField, type CompositionComponent } from './photography-components'

const icons = {
  arrow: 'M6 18 18 6M8 6h10v10',
  link: 'M10 13a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-6-6l-2 2m3 4a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 6 6l2-2',
  play: 'm9 5 11 7-11 7z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  book: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zm16 0h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  heart: 'M12 20 4.4 12.5a4.5 4.5 0 0 1 6.4-6.4L12 7.3l1.2-1.2a4.5 4.5 0 1 1 6.4 6.4z',
  spark: 'M12 2v20M2 12h20M5 5l14 14M5 19 19 5',
  share: 'M5 12v8h14v-8M12 15V3m-4 4 4-4 4 4',
} as const
export const creatorIcons = Object.keys(icons)
function icon(name = 'arrow') {
  const path = icons[name as keyof typeof icons] ?? icons.arrow
  return `<svg class="cl-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"></path></svg>`
}
const paragraph = (text?: string) => text ? text.trim().split(/\n\s*\n/).map((line) => `<p>${h(line)}</p>`).join('') : ''
const title = (text?: string) => text ? `<h2>${h(text)}</h2>` : ''

export const creatorComponents: Record<CreatorKind, CompositionComponent> = {
  BG2: ({ marker, value, children, palette }) => `<div class="cl-mesh" data-element-container="false" data-cl-drift="${value.stagger !== false}"${marker}
    style="--cl-mesh-a:${value.gradientStart ?? (palette === 'mint' ? '#9debd3' : '#ff8a65')};--cl-mesh-b:${value.gradientEnd ?? (palette === 'mint' ? '#a0cbed' : '#7e57c2')};--cl-mesh-speed:${value.motionDuration ?? 24}s;--cl-mesh-opacity:${(value.intensity ?? 76) / 100}">
      ${value.stagger !== false ? '<button class="cl-mesh-toggle" type="button" data-cl-mesh-toggle aria-pressed="false">Pause background motion</button>' : ''}
    </div>${children.join('')}`,
  IMG2: ({ marker, value, picture }) => `<figure class="cl-avatar"${marker} data-ring="${value.ring !== false}" data-status="${!!value.statusDot}">
    <div class="cl-avatar-image">${picture}</div>
    ${value.ring !== false ? '<button class="cl-ring-toggle" type="button" data-cl-ring-toggle aria-pressed="false" aria-label="Pause avatar ring">&#10074;&#10074;</button>' : ''}</figure>`,
  HEAD1: ({ marker, value, headingLevel, name }) => {
    const tag = headingLevel === 1 ? 'h1' : 'h2'
    return `<div class="cl-heading"${marker} data-element-container="false">
      ${value.category ? `<span class="cl-kicker">${h(value.category)}</span>` : ''}
      <${tag}>${h(value.useStudioName ? name : value.title ?? '')}</${tag}>${paragraph(value.text)}</div>`
  },
  TEXT1: ({ marker, value, children }) => `<div class="cl-text"${marker}>${paragraph(value.text)}${children.join('')}</div>`,
  GROUP: ({ marker, value, children, region }) => {
    const tag = region === 'header' ? 'header' : 'div'
    const role = value.tier && children.length ? ' role="navigation" aria-label="' + h(value.title || 'Creator links') + '"' : ''
    return `<${tag} class="cl-group${value.category === 'profile' ? ' cl-profile' : value.category === 'social' ? ' cl-socials' : ''}"${marker}${role} ${value.stagger ? `data-cl-stagger="${value.staggerInterval ?? 80}"` : ''}>${children.join('')}</${tag}>`
  },
  BTN5: ({ marker, value, link }) => link(value.title ?? 'Social profile', value.url ?? '',
    marker + ' data-cl-social data-element-linkable aria-label="' + h(value.title ?? 'Social profile') + '" title="' + h(value.title ?? 'Social profile') + '"', value.destinationPage, icon(value.icon)),
  BTN9: ({ marker, value, link, dialogTarget }) => {
    const attributes = marker + ` data-cl-pill data-element-linkable data-liquid="${value.liquid !== false}" data-featured="${!!value.featured}"`
    const contents = `<span class="cl-pill-icon">${icon(value.icon)}</span><span>${h(value.title ?? 'Link')}</span>
      <span class="cl-pill-tail">${value.featured ? `<span class="cl-featured">${h(value.category || 'Featured')}</span>` : icon('arrow')}</span>`
    return dialogTarget
      ? `<button type="button"${attributes} data-cl-dialog-open="${h(dialogTarget)}" aria-haspopup="dialog">${contents}</button>`
      : link(value.title ?? 'Link', value.url ?? '', attributes, value.destinationPage, contents, value.activeLink)
  },
  TST5: ({ id, marker, value, picture, children, videoSample, captionTrack }) => {
    const video = isHttpsLink(value.videoUrl ?? '') ? value.videoUrl : value.sampleVideo ? videoSample : undefined
    return `<figure class="cl-video-card"${marker}>
      <div class="cl-video-poster">${picture}
        ${video ? `<button class="cl-play" type="button" data-cl-dialog-open="${id}-video" aria-label="${h(value.action ?? 'Play video')}" aria-haspopup="dialog"
          data-pulse="${value.videoPulse !== false}">${icon('play')}</button>` : ''}
      </div>
      <figcaption>${value.category ? `<span class="cl-kicker">${h(value.category)}</span>` : ''}
        ${title(value.title)}${paragraph(value.text)}
        ${video ? '' : '<p class="cl-note">Add a video source to enable playback.</p>'}
      </figcaption>
      ${video ? `<dialog class="cl-dialog" id="${id}-video" aria-labelledby="${id}-video-label">
        <div class="cl-dialog-head"><h2 id="${id}-video-label">${h(value.title || 'Video')}</h2>
          <button class="cl-dialog-close" type="button" data-cl-close autofocus aria-label="${h(value.closeLabel ?? 'Close video')}">&times;</button></div>
        <div data-cl-video="${h(video)}" aria-label="${h(value.title || 'Video')}" data-cl-video-label="${h(value.error || 'Could not load this video. Check the source URL.')}"${captionTrack ? ` data-cl-caption="${h(captionTrack)}"` : ''}></div>
        <p class="cl-note" data-cl-video-status role="status"></p>${paragraph(value.body || value.text)}
      </dialog>` : ''}${children.join('')}</figure>`
  },
  CAR2: ({ id, marker, value, children, autoplay, loop, controls, interval }) => `<section class="cl-carousel"${marker} aria-label="${h(value.title || 'Carousel')}"
    data-cl-carousel data-catalog-list data-cl-loop="${loop}" data-cl-autoplay="${autoplay}" data-cl-interval="${interval}"
    data-cl-carousel-motion="${value.carouselMotion ?? 'smooth'}" style="--cl-card-count:${Math.max(1, children.length)};--cl-slides-desktop:${value.desktopSlides ?? 3};--cl-slides-tablet:${value.tabletSlides ?? 2};--cl-slides-phone:${value.phoneSlides ?? 1.2}">
    <div class="cl-carousel-heading"><div>${title(value.title)}${paragraph(value.text)}</div>
      ${children.length > 1 && controls && value.arrows !== false ? `<div class="cl-carousel-arrows">
        <button aria-label="Previous slide" aria-controls="${id}-track" type="button" data-cl-step="-1">&larr;</button>
        <button aria-label="Next slide" aria-controls="${id}-track" type="button" data-cl-step="1">&rarr;</button></div>` : ''}
    </div>
    <div class="cl-track" id="${id}-track" tabindex="0" aria-label="${h(value.title ?? 'Slides')}" data-cl-track>
      ${children.map((slide, index) => `<div class="cl-slide" data-catalog-item role="group" aria-label="Slide ${index + 1} of ${children.length}">${slide}</div>`).join('')}
    </div>
    ${children.length > 1 ? `<div class="cl-carousel-controls">
       ${value.dots !== false ? '<div class="cl-dots" data-cl-dots aria-label="Choose slide"></div>' : ''}
       ${autoplay ? '<button type="button" data-cl-carousel-pause>Pause carousel</button><span class="cl-carousel-progress" data-cl-carousel-progress aria-hidden="true"><i></i></span>' : ''}
    </div>` : ''}
    </section>`,
  CARD9: ({ id, marker, value, picture, link, children }) => `<article class="cl-article" data-catalog-category="${h(value.category ?? '')}"${marker}>
    <div class="cl-article-image">${picture}</div>
    <div class="cl-article-info">${value.category ? `<span class="cl-kicker">${h(value.category)}</span>` : ''}
      <h3>${h(value.title || 'Post')}</h3>${paragraph(value.text)}
      ${value.location || value.readingTime ? `<small>${[value.location, value.readingTime].filter(Boolean).map((note) => h(note!)).join(' &middot; ')}</small>` : ''}
      ${value.destinationPage || value.url ? link(value.action || 'Read post', value.url ?? '', ' data-cl-article-link', value.destinationPage)
        : value.body ? `<button type="button" data-cl-article-link data-cl-dialog-open="${id}-post" aria-haspopup="dialog">${h(value.action || 'Read post')}</button>` : ''}
      ${children.join('')}</div>
    ${!value.destinationPage && !value.url && value.body ? `<dialog class="cl-dialog" id="${id}-post" aria-labelledby="${id}-post-title">
      <div class="cl-dialog-head"><h2 id="${id}-post-title">${h(value.title ?? 'Post')}</h2>
      <button class="cl-dialog-close" type="button" data-cl-close autofocus aria-label="Close post">&times;</button></div>
      ${paragraph(value.body)}</dialog>` : ''}</article>`,
  CARD2: ({ marker, value, children }) => `<section class="cl-feature"${marker} data-cl-spotlight="${value.spotlight !== false}">
    <span class="cl-feature-icon">${icon(value.icon ?? 'heart')}</span>${title(value.title)}${paragraph(value.text)}
    ${children.length ? `<div class="cl-feature-actions">${children.join('')}</div>` : ''}</section>`,
  FORM6: ({ id, marker, value, preview, children }) => {
    const fields = value.fields ?? basicCreatorContent.FORM6.fields!
    const incomplete = !fields.some(({ type }) => type === 'email') || fields.some(({ type, required, options, unavailable }) =>
      required && ['radio', 'select'].includes(type) && !options.some((option) => option.trim() && !unavailable?.includes(option)))
    const endpoint = !preview && !incomplete && isHttpsLink(value.endpoint ?? '') ? value.endpoint : ''
    const note = incomplete ? 'Add an email field and check required field options.' : preview ? 'Preview form. Entries stay in this preview.'
      : endpoint ? '' : 'Add a newsletter endpoint to accept subscriptions.'
    return `<section class="cl-newsletter"${marker}>${title(value.title)}${paragraph(value.text)}
      <form method="post" data-cl-newsletter data-endpoint="${h(endpoint ?? '')}"
        data-success="${h(value.success ?? '')}" data-error="${h(value.error ?? '')}" data-single="${fields.length === 1}">
        <div class="cl-form-fields">${fields.map((field) => bookingField(id, field)).join('')}
          <button type="submit" disabled>${h(value.action ?? 'Subscribe')}</button></div>
        ${note ? `<p class="cl-note">${note}</p>` : ''}<p class="cl-form-status" role="status"></p>
      </form>${children.join('')}</section>`
  },
  UTL4: ({ id, marker, value, shareUrl, preview }) => {
    const options = [...new Set(value.shareOptions ?? ['native', 'copy', 'email'])]
    return `<div class="cl-share"${marker} data-element-container="false" data-cl-share data-cl-preview="${preview}"
      data-cl-share-url="${h(shareUrl ?? '')}" data-cl-share-feedback="${h(value.shareFeedback || 'Link copied')}">
      <button type="button" data-cl-share-toggle aria-expanded="false" aria-controls="${id}-share-list"${options.length ? '' : ' disabled'}>${icon('share')}${h(value.title || 'Share this page')}</button>
      <div id="${id}-share-list" class="cl-share-options" hidden>${options.map((option) => `<button type="button" data-cl-share-action="${option}"${option === 'native' ? ' hidden' : ''}>${{ native: 'Share', copy: 'Copy link', email: 'Email link' }[option]}</button>`).join('')}</div>
      <p role="status"></p><input type="url" aria-label="Shareable link" readonly hidden></div>`
  },
  FOOT2: ({ marker, value, children, name, logo, region }) => {
    const tag = region === 'footer' ? 'footer' : 'section'
    return `<${tag} class="cl-footer"${marker}><div class="cl-footer-brand">${logo}${h(name)}</div>
      ${paragraph(value.text)}<div class="cl-footer-actions">${children.join('')}</div></${tag}>`
  },
  UTL1: ({ marker, value, link, children }) => `<nav class="cl-crumb"${marker} aria-label="${h(value.title || 'Breadcrumb')}">
    ${value.destinationPage ? link(value.action || 'All posts', '', '', value.destinationPage) : ''}
    ${value.text ? `<span aria-current="page">${h(value.text)}</span>` : ''}${children.join('')}</nav>`,
}

