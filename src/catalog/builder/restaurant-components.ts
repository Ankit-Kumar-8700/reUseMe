import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps } from './components'

export function restaurantElement({ node: { kind }, marker, value, children, heading, step }: BuilderComponentProps) {
  const label = value.title?.trim()
  const title = label ? `<h${heading}>${h(label)}</h${heading}>` : ''
  const copy = value.text?.trim() ? `<p>${h(value.text)}</p>` : ''
  const body = children.map(({ html }) => html).join('')
  switch (kind) {
    case 'GROUP':
      if (value.photoOverlap === undefined) return
      return `<div class="builder-photo-pair"${marker} data-element-layout-target style="--photo-overlap:${value.photoOverlap}%">${title}${copy}${body}</div>`
    case 'PRC6':
      return `<section class="builder-price-list"${marker}>${title}${copy}
        ${value.price?.trim() ? `<p class="builder-menu-price">${h(value.price)}</p>` : ''}
        <div data-element-layout-target>${children.some(({ hidden }) => !hidden) ? body : `<p>${h(value.emptyMessage || 'No menu items yet.')}</p>`}</div></section>`
    case 'PRCITEM': {
      const tags = (value.details ?? []).filter((tag) => tag.trim())
      return `<div class="builder-menu-item"${marker}>
        <div class="builder-menu-item-name"${step ? ' data-numbered-course' : ''}>${step ? `<span class="builder-course-number"><span class="builder-sr">Course </span>${String(step).padStart(2, '0')}</span>` : ''}<strong>${h(label || 'Menu item')}</strong>
          ${value.price?.trim() ? `<span class="builder-price-leader" aria-hidden="true"></span><span>${h(value.price)}</span>` : ''}</div>
        ${copy}${value.pairingNote?.trim() ? `<p class="builder-pairing"><strong>Pairing</strong> ${h(value.pairingNote)}</p>` : ''}${tags.length ? `<ul aria-label="Dietary labels">${tags.map((tag) => `<li>${h(tag)}</li>`).join('')}</ul>` : ''}
        ${body}</div>`
    }
  }
}
