import { escapeHtml as h } from '../../exports/markup'
import { isHttpsLink, loadingVariants } from '../elements/model'
import type { BuilderComponentProps as Props } from './components'

const copy = (value = '') => value.split(/\n\s*\n/).filter((line) => line.trim()).map((line) => `<p>${h(line)}</p>`).join('')
const items = (values: string[] = []) => values.length ? `<ul>${values.map((value) => `<li>${h(value)}</li>`).join('')}</ul>` : ''
const percent = (value = 0) => Math.max(0, Math.min(100, value))

export function pictureSwap({ value, picture, secondaryPicture, hasPicture }: Props, keyboardFocus: boolean) {
  if (!value.imageSwap || !secondaryPicture || !hasPicture) return picture
  return `<span class="catalog-photo-swap"${keyboardFocus ? ' tabindex="0"' : ''} style="--photo-swap-time:${value.imageSwapDuration ?? 260}ms">
    ${picture}<span class="catalog-photo-alternate" aria-hidden="true">${secondaryPicture}</span></span>`
}

function progressRing(value: number) {
  return `<span class="library-ring" aria-hidden="true" style="--library-progress:${value}%"><b>${value}%</b></span>`
}

function loader(props: Props, label: string) {
  const { node: { kind }, value, marker, logo, preview } = props
  const source = value.loaderSource ?? 'page'
  const amount = preview || source === 'manual' ? percent(value.figure) : 0
  const visual = kind === 'LOAD4' ? progressRing(amount) : kind === 'LOAD10'
    ? `<ol>${(value.details ?? []).map((step, index) => `<li${index < (value.figure ?? 0) ? ' data-complete' : ''}><span aria-hidden="true">${index < (value.figure ?? 0) ? '✓' : '○'}</span>${h(step)}</li>`).join('')}</ol>`
    : kind === 'LOAD7' ? `<span class="library-loader-logo" aria-hidden="true">${logo || h(props.siteName.slice(0, 1))}</span>`
      : `<span class="library-loader-art" aria-hidden="true"><i></i><i></i><i></i></span>`
  const role = kind === 'LOAD4' ? ` role="progressbar"${source === 'form' && !preview ? '' : ` aria-valuenow="${amount}"`} aria-valuemin="0" aria-valuemax="100" aria-label="${h(label)}"` : ' role="status"'
  return `<div class="library-loader library-${kind}"${marker}${role} data-element-container="false" data-library-loader="${source}"
    data-library-target="${h(props.variantTargetAnchor ?? '')}"${preview ? ' data-loader-editor' : ''}${!preview && (source === 'form' || (source === 'manual' && !value.loaderActive)) ? ' hidden' : ''}
    style="--library-cycle:${value.loaderCycle ?? 1200}ms;--library-size:${value.loaderScale ?? 40}px;--library-accent:${value.catalogAccent ?? 'var(--page-primary)'}">
    ${visual}<span class="library-loader-label">${h(label)}</span></div>`
}

function pricing(props: Props, name: string, children: string) {
  const { node: { kind }, value, marker, money, link, heading } = props
  const base = value.priceCents ?? 0
  const choices = value.pricingChoices ?? []
  const min = value.pricingMin ?? 1
  const max = Math.max(min, value.pricingMax ?? 20)
  const route = value.action && (value.url || value.destinationPage) ? link(h(value.action), value.url ?? '', ' class="builder-button builder-BTN1"', value.destinationPage) : ''
  const title = `<h${heading}>${h(name)}</h${heading}>`
  if (kind === 'PRC4' && value.pricingMode === 'loan') {
    return `<section class="library-plan library-PRC4"${marker} data-library-loan data-library-currency="${props.currencyCode ?? 'USD'}">
      ${title}${copy(value.text)}<fieldset><legend>Loan assumptions</legend>
      <label>Loan amount <input data-loan-amount type="number" min="100" max="100000000" step="1" value="${value.loanAmount ?? 200000}" required></label>
      <label>Annual interest (%) <input data-loan-rate type="number" min="0" max="35" step="0.01" value="${value.loanRate ?? 5}" required></label>
      <label>Term (years) <input data-loan-years type="number" min="1" max="50" step="1" value="${value.loanYears ?? 30}" required></label></fieldset>
      <p>Estimated monthly principal and interest <output data-loan-payment>—</output></p>
      <p>Illustration only. Taxes, insurance, and fees are excluded.</p>
      <div data-element-layout-target>${route}${children}</div></section>`
  }
  if (kind === 'PRC8' || kind === 'PRC9') {
    const price = value.price ? `<strong>${h(value.price)}</strong>` : ''
    const availability = kind === 'PRC8' ? { available: 'Available', limited: 'Limited availability', 'sold-out': 'Sold out' }[value.ticketAvailability ?? 'available'] : ''
    const badge = value.category || availability ? `<span class="builder-badge">${h(value.ticketAvailability === 'sold-out' ? availability : value.category || availability)}</span>` : ''
    const details = copy(value.text) + items(value.details) + (kind === 'PRC8' && value.ticketAvailability === 'sold-out' ? '' : route) + children
    if (kind === 'PRC9') return `<details class="library-plan library-PRC9"${marker}><summary><span>${h(name)}</span>${price}</summary>
      <div data-element-layout-target>${badge}${details}</div></details>`
    return `<article class="library-plan library-PRC8"${marker}>${title}${badge}${price}<div data-element-layout-target>${details}</div></article>`
  }
  const initial = kind === 'PRC4' ? base * min : kind === 'PRC10' ? choices[0]?.cents ?? 0 : base
  const fields = kind === 'PRC4' ? `<label>Quantity <output data-library-quantity-output>${min}</output>
    <input type="range" data-library-quantity min="${min}" max="${max}" value="${min}"></label>`
    : `<fieldset><legend>${kind === 'PRC10' ? 'Donation amount' : 'Optional extras'}</legend>
      ${choices.map(({ label, cents }, index) => `<label><input type="${kind === 'PRC10' ? 'radio' : 'checkbox'}" name="${props.node.id}-amount"
        value="${cents}" data-library-choice${kind === 'PRC10' && index === 0 ? ' checked' : ''}> ${h(money(cents))} · ${h(label)}</label>`).join('')}
      ${kind === 'PRC10' && value.pricingCustom !== false ? `<label>Custom amount <input type="number" data-library-custom min="0.01" max="99999.99" step="0.01"></label>` : ''}</fieldset>`
  return `<section class="library-plan library-${kind}"${marker} data-library-pricing="${kind}" data-library-base="${base}" data-library-currency="${props.currencyCode ?? 'USD'}">
    ${title}${copy(value.text)}${fields}<p>${kind === 'PRC10' ? 'Selected amount' : 'Estimated total'} <output data-library-total>${h(money(initial))}</output></p>
    <div data-element-layout-target>${kind === 'PRC10' ? isHttpsLink(value.url ?? '')
      ? `<a class="builder-button builder-BTN1" data-library-donation href="${h(value.url!)}">${h(value.action || 'Continue to donation provider')}</a>`
      : '<p>Set a donation provider link to enable donations.</p>' : route}${children}</div></section>`
}

export function libraryVariant(props: Props): string | undefined {
  const { node: { kind }, value, marker, heading, picture, hasPicture, link } = props
  const label = value.title?.trim() || 'Loading'
  if (Object.hasOwn(loadingVariants, kind)) return loader(props, label)
  if (['PAGE1','PAGE3','PAGE4','PAGE5','PAGE6','PAGE7','PAGE8','PAGE9','BROWSE5','BROWSE6'].includes(kind)) {
    return `<div class="library-results-control library-${kind}"${marker} data-catalog-results-control="${kind}"
      data-catalog-target="${h(props.variantTargetAnchor ?? '')}" data-list-default="${!!value.catalogListView}"
      data-catalog-control-label="${h(value.action || 'Load more')}" data-catalog-size="${props.config.pageSize ?? ''}"
      data-library-currency="${props.currencyCode ?? 'USD'}"${props.preview ? ' data-catalog-control-preview' : ''}>
      <p data-catalog-control-hint>${props.preview ? 'Choose a collection or place this control inside one.' : ''}</p>
      <div data-catalog-control-body role="group" aria-label="${h(value.title || 'Results controls')}"></div></div>`
  }
  const children = props.children.map(({ html }) => html).join('')
  switch (kind) {
    case 'HEAD2': return `<h${heading} class="library-brush"${marker} data-brush-heading>${h(value.title ?? '')}</h${heading}>`
    case 'HEAD5': return `<h${heading} class="library-numbered"${marker} data-brush-heading><span aria-hidden="true">${value.figure ?? 1}</span>${h(value.title ?? '')}</h${heading}>`
    case 'TEXT4': return `<section class="library-editorial"${marker}>${value.title ? `<h${heading}>${h(value.title)}</h${heading}>` : ''}
      <div class="library-editorial-columns" data-element-layout-target>${hasPicture ? picture : ''}${copy(value.text)}${children}</div></section>`
    case 'IMG1': case 'IMG6': return value.lightbox && hasPicture ? undefined : `<figure class="library-photo library-${kind}"${marker}>
      <div class="library-photo-frame">${pictureSwap(props, true)}</div>${value.title || value.text ? `<figcaption>${h(value.title ?? '')}${copy(value.text)}</figcaption>` : ''}${children}</figure>`
    case 'BTN6': return `<div class="library-split"${marker}>
      ${link(h(value.title || 'Continue'), value.url ?? '', ' class="builder-button builder-BTN1"', value.destinationPage)}
      <details><summary aria-label="${h(value.action || 'More options')}">⌄</summary><div data-element-layout-target>${children || '<p>Add links to this menu.</p>'}</div></details></div>`
    case 'BTN10': return `<button class="builder-button library-status-button"${marker} type="button" data-library-submit="${h(props.variantTargetAnchor ?? '')}"
      data-label-ready="${h(value.title || 'Submit')}" data-label-sending="${h(value.sendingMessage || 'Sending…')}"
      data-label-success="${h(value.success || 'Sent')}" data-label-error="${h(value.error || 'Try again')}" disabled>
      <span data-library-button-label>${h(value.title || 'Submit')}</span></button>`
    case 'INFO17': return `<section class="library-meter"${marker}><h${heading}>${h(value.title || 'Progress')}</h${heading}>
      <div role="meter" aria-label="${h(value.title || 'Progress')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent(value.figure)}">${progressRing(percent(value.figure))}</div>${copy(value.text)}${children}</section>`
    case 'UTL6': return `<div class="library-avatars"${marker} data-element-layout-target>${children}<span aria-label="${h(value.title || 'Members')}">+${Math.max(0, value.figure ?? 0)}</span></div>`
    case 'UTL10': return `<div class="library-reading-progress"${marker} data-library-reading="${h(props.variantTargetAnchor ?? '')}">
      <progress max="100" value="0" aria-label="${h(value.title || 'Reading progress')}"></progress></div>`
    case 'PAGE10': return `<div class="library-calendar"${marker} data-catalog-calendar="${value.calendarMonthStep ? 'month' : 'day'}" data-catalog-target="${h(props.variantTargetAnchor ?? '')}">
      <button type="button" data-calendar-step="-1" aria-label="Previous ${value.calendarMonthStep ? 'month' : 'day'}">←</button>
      <label>${h(value.title || 'Choose a date')} <input type="date" data-catalog-date></label>
      <button type="button" data-calendar-step="1" aria-label="Next ${value.calendarMonthStep ? 'month' : 'day'}">→</button></div>`
    case 'PRC4': case 'PRC7': case 'PRC8': case 'PRC9': case 'PRC10':
      return pricing(props, value.title || 'Plan', children)
  }
}
