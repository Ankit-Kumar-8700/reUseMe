import { escapeHtml as h } from '../../exports/markup'
import { catalogDialog } from '../elements/details'
import { isHttpsLink } from '../elements/model'
import type { BuilderComponentProps as Props } from './components'

const paragraphs = (value?: string) => (value ?? '').split(/\n\s*\n/).filter((line) => line.trim()).map((line) => `<p>${h(line)}</p>`).join('')
const list = (values: string[] = []) => values.length ? `<ul>${values.map((value) => `<li>${h(value)}</li>`).join('')}</ul>` : ''

export function libraryLayout(props: Props): string | undefined {
  const { node: { id, kind }, value, marker, heading, link, picture, hasPicture } = props
  const title = (name?: string) => name?.trim() ? `<h${heading}>${h(name)}</h${heading}>` : ''
  const children = props.children.map(({ html }) => html).join('')
  const action = value.action && (value.url || value.destinationPage)
    ? link(h(value.action), value.url ?? '', ' class="builder-button builder-BTN1"', value.destinationPage) : ''
  const body = paragraphs(value.text)
  switch (kind) {
    case 'NAV10': return `<nav class="library-section-rail"${marker} aria-label="${h(value.title || 'On this page')}" data-library-section-rail>
      <div data-element-layout-target>${children}</div><progress max="100" value="0" aria-label="Reading progress"></progress></nav>`
    case 'SIDE2': return `<aside class="library-icon-rail"${marker} aria-label="${h(value.title || 'Quick navigation')}">
      <button type="button" data-library-rail-toggle aria-expanded="true" aria-controls="${id}-rail">Menu</button><div id="${id}-rail" data-element-layout-target>${children}</div></aside>`
    case 'SIDE3': return `<div class="library-drawer"${marker}>
      <button type="button" data-catalog-open="${id}-library-drawer" aria-haspopup="dialog">${h(value.action || 'Open drawer')}</button>
      ${catalogDialog(id + '-library-drawer', value.title || 'Menu', `<div data-element-layout-target>${children}</div>`,
        ` data-library-drawer data-library-drawer-side="${value.overlaySide === 'left' ? 'left' : 'right'}"`, 'Close drawer')}</div>`
    case 'SIDE8': return `<aside class="library-aside library-SIDE8"${marker} aria-label="${h(value.title || 'Selection summary')}"
      data-library-summary="${h(props.variantTargetAnchor ?? '')}" data-library-summary-fields="${h(JSON.stringify(value.summaryFields ?? []))}"
      data-library-summary-prices="${h(JSON.stringify(value.summaryPrices ?? []))}" data-library-summary-base="${value.summaryBase ?? 0}"
      data-library-currency="${props.currencyCode ?? 'USD'}">
      ${title(value.title)}${body}${value.price ? `<strong>${h(value.price)}</strong>` : ''}
      <dl data-library-summary-items aria-live="polite" hidden></dl>
      ${value.summaryBase !== undefined || value.summaryPrices?.length ? '<p>Estimated total <output data-library-summary-total>—</output></p>' : ''}
      <div data-element-layout-target>${children}${action}</div></aside>`
    case 'SIDE6': return `<aside class="library-aside library-SIDE6"${marker} aria-label="${h(value.title || 'More from the blog')}"
      data-library-blog-target="${h(props.variantTargetAnchor ?? '')}" data-library-blog-count="${value.blogCount ?? 4}">
      ${title(value.title)}${body}
      <section data-library-featured hidden><h${Math.min(6,heading + 1)}>Featured articles</h${Math.min(6,heading + 1)}><ul></ul></section>
      ${value.blogTopics !== false ? '<div data-library-blog-topics role="group" aria-label="Article topics"></div>' : ''}
      <div data-element-layout-target>${children}</div></aside>`
    case 'SIDE10': return `<aside class="library-aside library-${kind}"${marker} aria-label="${h(value.title || 'More information')}">
      ${title(value.title)}${body}${value.price ? `<strong>${h(value.price)}</strong>` : ''}
      <div data-element-layout-target>${children}${action}</div></aside>`
    case 'CARD8': {
      const points = (value.labels ?? []).map((entry) => Number(entry)).filter(Number.isFinite)
      const floor = Math.min(...points)
      const range = Math.max(1, Math.max(...points) - floor)
      const coordinates = points.map((point, index) => `${index * 100 / (points.length - 1)},${23 - (point - floor) * 20 / range}`).join(' ')
      return `<article class="builder-card library-stat"${marker}>
        ${title(value.title)}<strong><span data-builder-count="${value.figure ?? 0}" data-count-duration="${value.countDuration ?? 1200}">${value.figure ?? 0}</span>${h(value.figureSuffix ?? '')}</strong>
        ${value.category ? `<p>${h(value.category)}</p>` : ''}${points.length > 1 ? `<svg viewBox="0 0 100 25" aria-hidden="true" focusable="false"><polyline points="${coordinates}" pathLength="1"/></svg>` : ''}
        ${body}<div data-element-layout-target>${children}</div></article>`
    }
    case 'CARD10': return `<article class="builder-card library-listing"${marker} data-library-listing>
      ${props.children.some(({ kind: child }) => child === 'CAR4') ? '' : picture}
      ${title(value.title)}${value.price ? `<strong>${h(value.price)}</strong>` : ''}${paragraphs(value.location)}${body}
      ${value.listingFacts?.some(({ label }) => label.trim()) ? `<ul class="library-listing-facts">${value.listingFacts.filter(({ label }) => label.trim()).map(({ icon, label }) =>
        `<li>${icon ? `<span aria-hidden="true">${h(icon)}</span> ` : ''}${h(label)}</li>`).join('')}</ul>` : ''}
      ${list(value.details)}
      ${value.wishlisting !== false ? `<button type="button" data-library-save aria-pressed="false" aria-label="${h('Save ' + (value.title || 'listing'))}">♡</button>` : ''}
      <div data-element-layout-target>${children}${action}</div></article>`
    case 'CARD11': return `<article class="builder-card library-flip"${marker} data-library-flip>
      <div data-library-flip-front>${picture}${title(value.title)}
        <button type="button" data-library-flip-toggle aria-controls="${id}-back" aria-expanded="false">${h(value.hoverLabel || 'Show details')}</button></div>
      <div id="${id}-back" data-library-flip-back hidden>${title(value.title)}${body}${list(value.details)}${action}
        <div data-element-layout-target>${children}</div><button type="button" data-library-flip-toggle>Show front</button></div></article>`
    case 'INFO12': return `<section class="builder-tabset library-vertical-tabs"${marker} data-builder-tabs aria-label="${h(value.title || 'Explore the details')}">
      ${title(value.title)}${body}<div data-builder-tab-panels data-element-layout-target>${children}</div></section>`
    case 'INFO11': case 'INFO15': return `<section class="library-faq library-${kind}"${marker} data-library-faq="${kind}">
      ${title(value.title)}${body}<div data-library-faq-controls></div><div data-element-layout-target>${props.children.map((child) =>
        `<div data-library-question="${h(child.category || 'General')}">${child.html}</div>`).join('')}</div></section>`
    case 'TST6': return `<section class="library-avatar-picker"${marker} data-library-avatar-picker>
      ${title(value.title)}${body}<div class="library-avatar-buttons" data-library-avatar-buttons role="group" aria-label="Choose a reviewer"></div>
      <div data-element-layout-target>${props.children.map(({ title: name, html }) => `<div data-library-quote="${h(name || 'Reviewer')}">${html}</div>`).join('')}</div></section>`
    case 'CAR8': return `<section class="library-ticker"${marker} data-library-ticker data-library-interval="${props.config.interval ?? 5}"
      data-library-auto="${props.config.autoplay !== false}" data-library-loop="${props.config.loop !== false}"
      data-library-ticker-duration="${value.transitionMs ?? 320}" aria-label="${h(value.title || 'Latest notices')}">
      ${title(value.title)}<ul tabindex="0" aria-label="Notices">${(value.labels ?? []).filter(Boolean).map((notice) => `<li>${h(notice)}</li>`).join('')}</ul>
      <div class="library-ticker-controls" hidden><button type="button" data-ticker-previous>Previous notice</button>
      <button type="button" data-library-ticker-toggle>Pause notices</button><button type="button" data-ticker-next>Next notice</button>
      <progress max="100" value="0" aria-label="Time to next notice"></progress></div>${children}</section>`
    case 'UTL3': return `<div class="library-chat-link"${marker}><details><summary>${h(value.title || 'Chat')}</summary><div>${body}
      ${isHttpsLink(value.url ?? '') ? link(h(value.action || 'Open chat'), value.url!, ' class="builder-button builder-BTN1"') : '<p>Configure an HTTPS chat link.</p>'}</div></details></div>`
    case 'UTL9': return `<div class="library-theme"${marker} data-library-theme="${value.variantSwitchStyle ?? 'system'}">
      <label>${h(value.title || 'Color theme')} <select aria-label="Color theme"><option value="system">System</option>
      <option value="light">☀ Light</option><option value="dark">☾ Dark</option></select></label>
      <div class="library-theme-swatches" role="group" aria-label="Theme swatches" hidden>
      <button type="button" data-library-theme-choice="light" aria-label="Use light theme"><span aria-hidden="true">☀</span></button>
      <button type="button" data-library-theme-choice="dark" aria-label="Use dark theme"><span aria-hidden="true">☾</span></button></div></div>`
    case 'BG7': return `<section class="library-glow-stage"${marker} data-library-pointer-glow
      style="--library-glow-opacity:${(value.intensity ?? 42) / 100};--library-glow-color:${value.catalogAccent ?? 'var(--page-primary)'}">${children}</section>`
    case 'BG10': return `<section class="library-parallax"${marker} data-library-parallax style="--library-parallax-distance:${value.photoParallax ?? 24}px">
      ${hasPicture ? `<div class="library-parallax-photo">${picture}</div>` : ''}
      ${props.secondaryPicture ? `<div class="library-parallax-photo library-parallax-near" style="opacity:${(value.intensity ?? 50) / 100}">${props.secondaryPicture}</div>` : ''}
      ${hasPicture || props.secondaryPicture ? '<div class="library-parallax-scrim" aria-hidden="true"></div>' : ''}
      <div data-element-layout-target>${children}</div></section>`
  }
}
