import { escapeHtml as h } from '../../exports/markup'
import { bookingField } from '../elements/photography-components'
import { isHttpsLink } from '../elements/model'
import { waitlistTiming } from './waitlist-components'
import type { BuilderComponentProps } from './components'

export function phoneLink(phone?: string, contents?: string, marker = '') {
  const number = phone?.replace(/[^+0-9]/g, '') ?? ''
  return /^\+?[0-9]{7,15}$/.test(number)
    ? `<a${marker} href="tel:${number}">${contents || h(phone || '')}</a>` : ''
}

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
function mapPreview(id: string, title: string, coordinates: BuilderComponentProps['value']['coordinates'], preview: boolean, linked = false) {
  if (!coordinates && !linked) return ''
  const { lat, lng } = coordinates ?? { lat: 0, lng: 0 }
  if (preview) return `<div class="builder-map-preview"><details><summary>Preview map location</summary>
    <p>${coordinates ? `${lat.toFixed(4)}, ${lng.toFixed(4)}. ` : ''}The live map loads on request in the exported site.</p></details></div>`
  const query = new URLSearchParams({
    bbox: [Math.max(-180,lng - .12), lat - .07, Math.min(180,lng + .12), lat + .07].join(','),
    layer: 'mapnik', marker: [lat, lng].join(','),
  })
  return `<div class="builder-map-preview" data-builder-map="${coordinates ? `https://www.openstreetmap.org/export/embed.html?${h(query.toString())}` : ''}" data-map-title="${h(title)}"${linked ? ' data-map-base="https://www.openstreetmap.org/export/embed.html"' : ''}>
    <button type="button" data-map-toggle aria-expanded="false" aria-controls="${id}-map"${coordinates ? '' : ' disabled'}>Load interactive map</button>
    <div id="${id}-map" hidden></div>
    ${coordinates ? `<noscript><a href="https://www.openstreetmap.org/?mlat=${lat}&amp;mlon=${lng}">Open map on OpenStreetMap</a></noscript>` : ''}
  </div>`
}

function quoteForm({ node, marker, value, preview, children }: BuilderComponentProps) {
  const fields = value.fields ?? []
  const incomplete = fields.some(({ required, type, options, unavailable, attachment }) =>
    !attachment && required && ['radio', 'select'].includes(type) && !options.some((option) => option.trim() && !unavailable?.includes(option)))
  const endpoint = !preview && fields.length && !incomplete && isHttpsLink(value.endpoint ?? '') ? value.endpoint : undefined
  const labels = value.formSteps?.length ? value.formSteps : ['Project']
  const photo = value.photoLabel?.trim()
  const limit = value.photoLimit ?? 5
  const review = value.reviewLabel?.trim() || 'Review'
  const stepIndex = (step?: number) => Math.min((step ?? 1) - 1, labels.length - 1)
  const groups = labels.map((label, index) => {
    const members = fields.filter(({ formStep }) => stepIndex(formStep) === index)
    const photoField = photo && stepIndex(value.photoStep) === index
      ? `<div class="ph-booking-field"><label for="${node.id}-job-photo">${h(photo)}</label>
          <input id="${node.id}-job-photo" name="project_photo" type="file" accept="image/jpeg,image/png,image/webp" data-quote-photo="${limit}" aria-describedby="${node.id}-photo-help">
          <small id="${node.id}-photo-help">Optional. JPEG, PNG or WebP up to ${limit} MB.</small></div>` : ''
    const controls = members.map((field) => `<div data-quote-invalid="${h(field.validationMessage ?? '')}">${bookingField(node.id, field, undefined, value.formFieldStyle === 'float')}</div>`)
    return { label: label.trim() || 'Step ' + (index + 1), content: controls.join('') + photoField,
      condition: value.formStepConditions?.find(({ step }) => step === index + 1) }
  }).filter(({ content }) => content)
  const state = preview ? 'Preview only. Entries and photos stay here.' : incomplete ? 'Complete the required choice fields in Studio.'
    : 'Connect a submission endpoint to send this request.'
  return `<section class="builder-form builder-FORM4"${marker}>
    <h2>${h(value.title || 'Request a quote')}</h2>${value.text ? `<p>${h(value.text)}</p>` : ''}
    ${groups.length ? `<form class="pf-form builder-quote-form" aria-label="${h(value.title || 'Request a quote')}" method="post"
      data-builder-quote data-form-field-style="${value.formFieldStyle ?? 'standard'}" data-form-field-motion="${value.formFieldMotion !== false}"${photo || fields.some(({ attachment }) => !!attachment) ? ' enctype="multipart/form-data" data-form-multipart' : ''}${endpoint ? ` data-endpoint="${h(endpoint)}"` : ''}
      ${value.bookingFutureOnly ? ` data-future-booking data-hours-time-zone="${h(value.hoursTimeZone?.trim() ?? '')}"` : ''}
      ${value.stepEffect && value.stepEffect !== 'none' ? ` data-form-step-effect="${value.stepEffect}"` : ''}
      ${value.formConfetti ? 'data-waitlist-confetti' : ''}
      style="--form-step-time:${value.transitionMs ?? 280}ms;--form-step-easing:${value.stepEasing ?? 'ease-out'};--confetti-time:${value.confettiDuration ?? 680}ms;${waitlistTiming('confetti', value.confettiTiming)}"
      data-sending="${h(value.sendingMessage || 'Sending request...')}" data-success="${h(value.success || 'Your request was sent.')}" data-error="${h(value.error || 'The request could not be sent.')}" novalidate>
      <ol class="builder-form-progress" style="--quote-count:${groups.length + 1}" aria-label="Quote progress" role="list" hidden>${[...groups.map(({ label }) => label), review].map((label) => `<li>${h(label)}</li>`).join('')}</ol>
      ${groups.map(({ label, content, condition }) => `<fieldset data-quote-step${condition
        ? ` data-stage-condition="${h(JSON.stringify(condition))}"` : ''}><legend tabindex="-1">${h(label)}</legend>${content}</fieldset>`).join('')}
      <fieldset data-quote-step data-quote-review hidden><legend tabindex="-1">${h(value.reviewLabel?.trim() || 'Review your request')}</legend><dl data-quote-summary></dl>
        <button class="builder-button" type="submit" disabled>${h(value.action || 'Send quote request')}</button></fieldset>
      <div class="builder-quote-controls" hidden><button type="button" data-quote-back>${h(value.backLabel?.trim() || 'Back')}</button><button type="button" data-quote-next>${h(value.nextLabel?.trim() || 'Next')}</button></div>
      <p data-quote-error role="alert" hidden></p>
      <p role="status" data-form-status>${endpoint ? '' : state}</p>
      <noscript><p>Enable JavaScript to review and send a quote.</p></noscript>
    </form>` : `<p>${h(value.emptyMessage || 'Add a field to make this form available.')}</p>`}
    <div class="builder-quote-extra" data-element-layout-target>${children.map(({ html }) => html).join('')}</div>
  </section>`
}

export function constructionElement(props: BuilderComponentProps) {
  const { node, value, marker, picture, secondaryPicture, children, link, siteName, homePage, logo, preview } = props
  const title = value.title || ''
  const copy = value.text ? `<p>${h(value.text)}</p>` : ''
  const body = children.map(({ html }) => html).join('')
  switch (node.kind) {
    case 'HERO2': return `<section class="builder-hero builder-full-photo"${marker} data-hero-zoom="${!value.heroCutout && value.heroImageMotion !== false}"
      ${value.photoParallax ? ' data-photo-parallax' : ''}
      ${value.heroCutout ? `data-cutout-hero data-cutout-zoom="${value.heroImageMotion === true}"${value.scrollEffect !== false ? ` data-cutout-scale="${value.heroScrollScale ?? 116}"` : ''}` : ''}
      style="--full-photo-height:${value.heroHeight ?? 84}svh;--full-photo-veil:${(value.overlayShade ?? 62) / 100};--full-photo-zoom:${value.heroZoomSeconds ?? 20}s;${value.photoParallax ? `--photo-parallax:${value.photoParallax}px;` : ''}${value.heroCutout ?
        `;--cutout-zoom-end:${1 + (value.heroZoomAmount ?? 6) / 100};--cutout-zoom-delay:${value.heroZoomDelay ?? 0}ms;--cutout-zoom-easing:${value.heroZoomEasing ?? 'ease-out'};--cutout-zoom-repeat:${value.heroZoomLoop ? 'infinite' : '1'}` : ''}">
      <div class="builder-full-photo-media">${picture}</div>
      <div class="builder-full-photo-copy" data-element-layout-target>${title ? `<h2>${h(title)}</h2>` : ''}${copy}${body}</div>
    </section>`
    case 'IMG7': {
      const start = value.compareStart ?? 50
      const [before = 'Before', after = 'After'] = value.labels ?? []
      return `<figure class="builder-compare"${marker} data-builder-compare data-compare-hint="${value.compareHint !== false}" style="--compare-position:${start}%;--compare-hint-time:${value.transitionMs ?? 850}ms">
        <div class="builder-compare-stage">
          ${picture}${secondaryPicture ? `<div class="builder-compare-second">${secondaryPicture}</div>
            <span class="builder-compare-label builder-compare-before">${h(before)}</span>
            <span class="builder-compare-label builder-compare-after">${h(after)}</span>
            <span class="builder-compare-handle" aria-hidden="true"><span>&#8596;</span></span>
            <input type="range" min="0" max="100" value="${start}" aria-label="${h((title || 'Image comparison') + ': amount of ' + after + ' image shown')}"> ` : ''}
        </div>
        ${title || copy ? `<figcaption>${title ? `<strong>${h(title)}</strong>` : ''}${copy}</figcaption>` : ''}</figure>`
    }
    case 'UTL7': return `<section class="builder-service-map"${marker}${props.variantTargetAnchor ? ` data-listing-map="${h(props.variantTargetAnchor)}" data-map-phone-view="${value.mapPhoneView ?? 'list'}" data-map-pin-motion="${value.mapPinMotion !== false}"` : ''}>
      ${title ? `<h2>${h(title)}</h2>` : ''}${copy}
      <div class="builder-map-content" data-element-layout-target>
        ${props.variantTargetAnchor ? `<div data-listing-map-views role="group" aria-label="Location view" hidden>
          <button type="button" data-map-view="list" aria-controls="${node.id}-locations">List</button>
          <button type="button" data-map-view="map" aria-controls="${node.id}-pins">Map</button></div>
          <div id="${node.id}-locations" data-listing-map-controls role="group" aria-label="Locations on the map" hidden></div>
          ${value.mapPins === false ? '' : `<div id="${node.id}-pins" data-listing-map-plot hidden>
            <span>Locations overview</span><div class="builder-map-pins" role="group" aria-label="Location pins"
              style="--listing-map-height:${value.mapHeight ?? 270}px;--map-route-time:${value.mapRouteDuration ?? 1000}ms">
              ${value.mapRoute ? '<svg class="builder-map-route" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline pathLength="1" /></svg>' : ''}
            </div></div>`}
          <p data-listing-map-status role="status"></p>` : ''}
        ${mapPreview(node.id, title || 'Service area map', value.coordinates, preview, !!props.variantTargetAnchor)}
        ${value.details?.some(Boolean) ? `<ul>${value.details.filter(Boolean).map((town) => `<li>${h(town)}</li>`).join('')}</ul>` : ''}${body}
      </div></section>`
    case 'FOOT6': return `<div class="builder-footer builder-hours-footer"${marker}${value.hoursTimeZone?.trim() ? ` data-hours-time-zone="${h(value.hoursTimeZone.trim())}"` : ''}>
      <div class="builder-hours-details">
        ${link(logo + h(value.useStudioName === false ? title : siteName), '#top', ' class="builder-brand"', homePage)}${copy}
        ${value.location ? `<p>${h(value.location)}</p>` : ''}
        ${phoneLink(value.phone)}${value.email ? `<a href="mailto:${h(value.email)}">${h(value.email)}</a>` : ''}
        ${value.hours?.some(Boolean) ? `<dl class="builder-office-hours" aria-label="Business hours">${weekdays.map((day, index) => value.hours?.[index]
          ? `<div${value.highlightToday !== false ? ` data-office-day="${(index + 1) % 7}"` : ''}><dt>${day}</dt><dd>${h(value.hours[index])}</dd></div>` : '').join('')}</dl>` : ''}
      </div><div class="builder-hours-map" data-element-layout-target>${mapPreview(node.id, 'Location map', value.coordinates, preview)}${body}</div></div>`
    case 'NAV7': return `<nav class="builder-mobile-dock"${marker} aria-label="${h(title || 'Quick actions')}" data-element-layout-target
      data-dock-max="${props.config.navbar?.phoneMax ?? 639}" data-dock-fixed="${props.config.navbar?.sticky !== false}"
      data-dock-surface="${props.config.navbar?.transparent ? 'glass' : 'solid'}"
      data-dock-highlight="${value.dockHighlight !== false}" style="--dock-duration:${value.transitionMs ?? 240}ms">${body}</nav>`
    case 'FORM4': return quoteForm(props)
  }
}
