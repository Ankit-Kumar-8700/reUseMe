import { escapeHtml as h } from '../../exports/markup'
import { isHttpsLink } from '../elements/model'
import type { BuilderComponentProps } from './components'

export function stayElement({ node, value, marker, preview, heading, children, variantTargetAnchor }: BuilderComponentProps) {
  if (node.kind === 'HEAD3') {
    return `<section class="builder-split-heading"${marker}>
      ${value.title?.trim() ? `<h${heading}>${h(value.title)}</h${heading}>` : ''}
      <div class="builder-split-heading-details">
        ${value.text?.trim() ? `<p>${h(value.text)}</p>` : ''}${children.map(({ html }) => html).join('')}
      </div></section>`
  }
  if (node.kind !== 'BROWSE10') return
  const { id } = node
  const title = value.title?.trim() || 'Plan your stay'
  const collection = variantTargetAnchor
  const provider = !collection && !preview && isHttpsLink(value.url ?? '') ? value.url : undefined
  const [checkIn, checkOut, guests] = value.labels ?? []
  const month = value.stayPeriod === 'month'
  const destination = h(value.stayDestinationLabel?.trim() || 'Destination')
  return `<section class="builder-stay-search"${marker} data-element-container="false" data-stay-search data-stay-style="${value.stayBarStyle ?? 'capsule'}"
    data-stay-sheet-enabled="${value.stayMobileSheet !== false}" data-stay-minimum="${value.stayMinimumNights ?? 1}"
    ${collection ? `data-stay-collection="${h(collection)}"` : ''}
    ${provider ? `data-stay-provider="${h(provider)}"` : ''} ${value.hoursTimeZone?.trim() ? `data-stay-zone="${h(value.hoursTimeZone.trim())}"` : ''}>
    <button type="button" class="builder-button builder-stay-open" data-stay-open aria-haspopup="dialog" aria-controls="${id}-sheet" hidden>${h(value.staySheetLabel?.trim() || 'Choose dates and guests')}</button>
    <div data-stay-inline>
      <form class="builder-stay-form" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${h(title)}</h2>
        ${value.text?.trim() ? `<p>${h(value.text)}</p>` : ''}
        <div class="builder-stay-fields">
          ${collection ? `<label data-stay-location-group hidden>${destination} <select data-stay-location><option value="">All destinations</option></select></label>`
            : month ? `<label>${destination} <input type="search" maxlength="120" data-stay-location></label>` : ''}
          ${month ? `<label>${h(value.stayMonthLabel?.trim() || 'Travel month')}
            <input type="month" data-stay-month max="9999-12" pattern="[0-9]{4}-(0[1-9]|1[0-2])" placeholder="YYYY-MM" title="Use YYYY-MM" required></label>`
            : `<label for="${id}-arrival">${h(checkIn?.trim() || 'Check-in')}<input type="date" id="${id}-arrival" data-stay-arrival required></label>
            <label for="${id}-departure">${h(checkOut?.trim() || 'Check-out')}<input type="date" id="${id}-departure" data-stay-departure max="9999-12-31" required></label>`}
          <div class="builder-stay-party">
            <label for="${id}-guests">${h(guests?.trim() || 'Guests')}</label>
            <div class="builder-stay-stepper">
              <button type="button" data-stay-step="-1" aria-label="Remove one guest" disabled>−</button>
              <input type="number" id="${id}-guests" data-stay-guests inputmode="numeric" min="1" max="${value.stayGuestLimit ?? 6}" step="1" value="${Math.min(2, value.stayGuestLimit ?? 6)}" required>
              <button type="button" data-stay-step="1" aria-label="Add one guest" disabled>+</button>
            </div>
          </div>
          <button type="submit" class="builder-button builder-BTN1" disabled>${h(value.action?.trim() || 'Check availability')}</button>
          ${collection ? '<button type="button" data-stay-clear hidden>Clear stay filters</button>' : ''}
        </div>
        <p class="builder-stay-note">${collection ? 'Search dates and guest limits listed on this page.' : provider ? 'Continue to the booking provider with these dates and guest count.' : 'Demo only. Live availability and booking require a provider.'}</p>
        <p class="builder-stay-result" data-stay-result role="status"></p>
      </form>
    </div>
    <dialog class="builder-stay-sheet" id="${id}-sheet" aria-labelledby="${id}-title" data-stay-sheet>
      <button type="button" data-stay-close class="builder-button builder-outline" aria-label="Close stay planner">Close</button>
    </dialog>
  </section>`
}
