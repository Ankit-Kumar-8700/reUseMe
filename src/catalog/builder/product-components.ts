import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps as Props } from './components'
import { waitlistTiming } from './waitlist-components'

export function productStage({ value, marker, heading, config, children, picture, hasPicture, money }: Props) {
  const label = value.title?.trim()
  const price = value.priceCents === undefined ? '' : `<strong class="builder-stage-price">${h(money(value.priceCents))}</strong>`
  const firstAction = children.findIndex(({ kind }) => kind === 'BTN1' || kind === 'BTN2')
  const content = children.map(({ html }, index) => (index === firstAction ? price : '') + html).join('')
  return `<section class="builder-product-stage"${marker}>
    <div class="builder-product-intro" data-element-layout-target>
      ${label ? `<h${heading}>${h(label)}</h${heading}>` : ''}
      ${value.text ? `<p>${h(value.text)}</p>` : ''}
      ${content}${firstAction < 0 ? price : ''}
    </div>${hasPicture || value.usePlaceholder ? `<div class="builder-stage-art" data-stage-scroll="${value.stageScroll !== false}"
      style="--stage-tilt:${value.stageTilt ?? 12}deg;--stage-start-scale:${(value.stageScale ?? 80) / 100};
      --stage-glow:${value.stageGlow ?? 28}%;--stage-float-distance:-${value.stageFloatDistance ?? 8}px;
      --stage-cycle:${value.stageFloatSeconds ?? 4}s;--stage-delay:${config.delay ?? 0}ms;--stage-ease:${config.easing ?? 'ease-in-out'}">
      <div class="builder-stage-object"><div data-stage-float="${value.stageFloat !== false}"${value.stageBrowser ? ' class="builder-stage-browser"' : ''}>
        ${value.stageBrowser ? `<div class="builder-browser-chrome" aria-hidden="true"><i></i><i></i><i></i><span>${h(value.browserLabel || 'Product preview')}</span></div>` : ''}${picture}</div></div>
    </div>` : ''}</section>`
}

export function countdown({ value, heading, marker, children }: Props) {
  const end = value.countdownEnd && new Date(value.countdownEnd)
  const valid = end && Number.isFinite(end.valueOf())
  const deadline = valid && new Intl.DateTimeFormat('en', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC',
  }).format(end)
  return `<section class="builder-countdown"${marker}${valid ? ` data-countdown="${h(end.toISOString())}"` : ''}
    data-countdown-flip="${value.countdownFlip !== false}" style="--countdown-flip-time:${value.transitionMs ?? 320}ms;${waitlistTiming('countdown', value.countdownTiming)}">
    ${value.title ? `<h${heading}>${h(value.title)}</h${heading}>` : ''}
    ${value.text ? `<p>${h(value.text)}</p>` : ''}
    ${valid ? `<p>Ends <time datetime="${h(end.toISOString())}">${h(String(deadline))} UTC</time></p>
      <div class="builder-countdown-tiles" data-countdown-tiles aria-hidden="true" hidden>
        ${['Days','Hours','Minutes','Seconds'].map((unit) =>
          `<div><strong data-countdown-tile>00</strong><span>${unit}</span></div>`).join('')}
      </div><span class="builder-sr" role="timer" aria-label="Time remaining" data-countdown-summary hidden></span>
      <p data-countdown-ended role="status" hidden>${h(value.success || 'This countdown has ended.')}</p>`
      : `<p>${h(value.emptyMessage || (value.countdownEnd ? 'The end date is unavailable.' : 'An end date has not been set.'))}</p>`}
    <div class="builder-links" data-element-layout-target>${children.map(({ html }) => html).join('')}</div></section>`
}

export function comparisonValue(content?: string) {
  const value = content?.trim()
  if (value?.toLowerCase() === 'yes') return '<span aria-hidden="true">&#10003;</span><span class="builder-sr">Included</span>'
  if (value?.toLowerCase() === 'no') return '<span aria-hidden="true">&mdash;</span><span class="builder-sr">Not included</span>'
  return value ? h(value) : '&mdash;'
}

export function productComparison({ value, marker, storeProducts, money, children }: Props, heading: string, description: string) {
  const products = [...(storeProducts ?? [])].filter(([, product]) => product.comparable === true)
  const features = new Map<string, { label: string; group: string }>()
  const specs = products.map(([, product]) => {
    const result = new Map<string, string>()
    for (const spec of product.productSpecs ?? []) {
      const label = spec.label.trim()
      const key = label.toLowerCase()
      if (!key || result.has(key)) continue
      if (!features.has(key)) features.set(key, { label, group: spec.group?.trim() || '' })
      result.set(key, spec.value)
    }
    return result
  })
  const groups = new Map<string, [string, string][]>()
  for (const [key, { group, label }] of features) {
    const rows = groups.get(group) ?? []
    rows.push([key, label])
    groups.set(group, rows)
  }
  const name = value.title || 'Product comparison'
  const productName = (index: number) => products[index][1].title?.trim() || 'Product'
  const highlight = (key: string) => key === value.comparisonProduct ? ' data-comparison-highlight' : ''
  const cells = (getValue: (index: number) => string) => products.map(([key], index) =>
    `<td data-compare-column="${h(key)}"${highlight(key)} hidden>${comparisonValue(getValue(index))}</td>`).join('')
  return `<section class="builder-comparison builder-product-comparison"${marker} data-product-comparison>
    ${heading}${description}
    ${products.length ? `<fieldset class="builder-compare-picker" data-compare-picker hidden><legend>Select up to three products</legend>
      ${products.map(([key], index) => `<label><input type="checkbox" data-compare-product="${h(key)}"> ${h(productName(index))}</label>`).join('')}
      <button type="button" data-compare-clear>Clear selection</button></fieldset>
      <p data-compare-empty>${h(value.emptyMessage || 'Select products to compare their specifications.')}</p>
      <div class="builder-comparison-scroll" role="region" aria-label="${h(name)}" tabindex="0" hidden
        data-compare-table data-comparison-sticky="${value.comparisonSticky !== false}">
        <table aria-label="${h(name)}"><thead><tr><th scope="col">${h(value.location || 'Specifications')}</th>
          ${products.map(([key], index) => `<th scope="col" data-compare-column="${h(key)}"${highlight(key)} hidden>${h(productName(index))}</th>`).join('')}</tr></thead>
          <tbody><tr><th scope="row">Price</th>${cells((index) => money(products[index][1].priceCents ?? 0))}</tr></tbody>
          ${[...groups].map(([group, rows]) => `<tbody>
            ${group ? `<tr><th scope="rowgroup" class="builder-comparison-group" data-compare-group colspan="1"><span>${h(group)}</span></th></tr>` : ''}
            ${rows.map(([key, label]) => `<tr><th scope="row">${h(label)}</th>${cells((index) => specs[index].get(key) ?? '')}</tr>`).join('')}
          </tbody>`).join('')}
        </table></div>` : '<p>There are no comparable products yet.</p>'}
    <div class="builder-links" data-element-layout-target>${children.map(({ html }) => html).join('')}</div></section>`
}
