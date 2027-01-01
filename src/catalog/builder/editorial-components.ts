import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps } from './components'

export function editorialText(value: string, interval: number) {
  let letter = 0
  const lines = value.split(/\n/).filter((line) => line.trim())
  return lines.map((line) => '<span class="builder-editorial-line" aria-hidden="true">' +
    line.trim().split(/\s+/).map((word) => '<span class="builder-editorial-word">' +
      Array.from(word, (character) => `<span style="--letter-delay:${Math.min(letter++ * interval, 2400)}ms">${h(character)}</span>`).join('') +
    '</span>').join(' ') + '</span>').join('')
}

export function editorialQuote(value: string, interval: number) {
  let word = 0
  return value.split(/\n\s*\n/).filter((line) => line.trim()).map((line) =>
    `<p><span class="builder-sr">${h(line)}</span><span aria-hidden="true">${line.trim().split(/\s+/).map((token) =>
      `<span class="builder-quote-word" style="--quote-delay:${Math.min(word++ * interval, 3000)}ms">${h(token)}</span>`).join(' ')}</span></p>`).join('')
}

export function editorialElement({ node, marker, value, children, accordion }: BuilderComponentProps) {
  const name = value.title
  const title = name ? `<h2>${h(name)}</h2>` : ''
  const parts = children.map(({ html }) => html).join('')
  const empty = (fallback: string) => parts ? '' : `<p class="builder-empty-message">${h(value.emptyMessage?.trim() || fallback)}</p>`
  switch (node.kind) {
    case 'HERO4':
      return `<div class="builder-editorial-hero"${marker} data-editorial-loop="${value.heroImageMotion !== false}" data-editorial-restrained="${value.restrainedHero === true}" style="--editorial-image-time:${value.motionDuration ?? 24}s">
        ${title}<div class="builder-editorial-content" data-element-layout-target>${parts}</div></div>`
    case 'INFO13':
      return `<section class="builder-image-accordion"${marker}>${title}
        <div class="builder-image-accordion-items" data-element-layout-target>${parts}</div>${empty('No services to show yet.')}</section>`
    case 'INFO13ITEM':
      return `<details class="builder-image-accordion-item"${marker} data-element-container="true"${accordion ? ` name="${h(accordion.group)}"` : ''}${(accordion?.open ?? value.accordionOpen) ? ' open' : ''}>
        <summary>${h(name || 'Service')}<span aria-hidden="true"></span></summary>
        <div class="builder-image-accordion-content" data-element-layout-target>${value.text ? `<p>${h(value.text)}</p>` : ''}${parts}</div></details>`
    case 'GRID9':
      return `<section class="builder-travel"${marker} data-travel="${value.scrollEffect !== false}" style="--gallery-size:${value.gallerySize ?? 440}px">
        <div class="builder-travel-stage">${title}<div class="builder-travel-items" data-element-layout-target role="region"
          aria-label="${h(name || 'Gallery')}" tabindex="0">${parts}</div>
          <div class="builder-travel-buttons" hidden>
            <button type="button" data-travel-back aria-label="Previous gallery panel">&larr;</button>
            <button type="button" data-travel-next aria-label="Next gallery panel">&rarr;</button>
          </div>${empty('No gallery images to show yet.')}</div></section>`
    case 'GRID10':
      return `<section class="builder-sticky-stack"${marker} data-sticky-stack="${value.scrollEffect !== false}"
        style="--stack-offset:${value.stackOverlap ?? 20}px">${title}
        <div class="builder-stack-items" data-element-layout-target>${children.map(({ html }, index) =>
          `<div class="builder-stack-card" style="--stack-index:${Math.min(index, 6)}">${html}</div>`).join('')}</div>${empty('No process steps to show yet.')}</section>`
    case 'BG6':
      return `<div class="builder-grain"${marker} aria-hidden="true" data-element-container="false"
        style="--grain-opacity:${(value.intensity ?? 25) / 100}"></div>`
    default: return undefined
  }
}
