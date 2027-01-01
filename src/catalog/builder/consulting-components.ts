import { escapeHtml as h } from '../../exports/markup'
import { builderIcon, buttonAppearance } from './button-markup'
import type { BuilderComponentProps } from './components'

export function builderDownloadPath(id: string, filename: string) {
  return `downloads/${id}/${filename}`
}

const paragraph = (text?: string) => text?.trim() ? `<p>${h(text)}</p>` : ''

export function consultingElement({ node, value, config, marker, picture, hasPicture, link, children, downloadHref, iconSet }: BuilderComponentProps) {
  const name = value.title
  const parts = children.map(({ html }) => html).join('')
  switch (node.kind) {
    case 'HERO9':
      return `<section class="builder-hero builder-lead-hero"${marker}
        style="--lead-opacity:${value.leadOpacity ?? 88}%;--lead-blur:${value.leadBlur ?? 14}px;--lead-glow:${value.leadGlow ?? 58}%">
        ${children.filter(({ kind }) => kind === 'BG5').map(({ html }) => html).join('')}
        ${name ? `<h2>${h(name)}</h2>` : ''}${paragraph(value.text)}
        <div class="builder-hero-content builder-lead-content" data-element-layout-target>
          ${children.filter(({ kind }) => kind !== 'BG5').map(({ html }) => html).join('')}
        </div>
      </section>`
    case 'CARD7': {
      const features = value.details?.filter((text) => text.trim()) ?? []
      const featured = !!value.featuredPlan
      return `<article class="builder-card builder-plan"${marker} data-builder-item data-category="${h(value.category ?? '')}"
        data-plan-featured="${featured}" data-plan-glow="${featured && value.priceGlow !== false}">
        ${featured && value.featuredLabel ? `<span class="builder-badge">${h(value.featuredLabel)}</span>` : ''}
        ${hasPicture && value.cardMedia !== false ? picture : ''}
        <h3>${h(name || 'Plan')}</h3>${value.price?.trim() ? `<strong class="builder-plan-price">${h(value.price)}</strong>` : ''}
        ${value.cardDetails !== false ? paragraph(value.text) + (features.length ? `<ul class="builder-plan-features">${features.map((feature) =>
          `<li><span class="builder-check" aria-hidden="true"></span>${h(feature)}</li>`).join('')}</ul>` : '') : ''}
        ${value.action && (value.url || value.destinationPage) ? link(h(value.action), value.url ?? '', ' class="builder-button builder-BTN2"', value.destinationPage) : ''}
        <div class="builder-plan-children" data-element-layout-target>${parts}</div>
      </article>`
    }
    case 'TST9': {
      const stages = [['Starting point', value.caseChallenge], ['Approach', value.caseApproach], ['Change', value.caseResult]] as const
      return `<article class="builder-card builder-case-result"${marker} data-builder-item>
        ${value.example !== false ? '<span class="builder-example">Sample case story</span>' : ''}
        ${name ? `<h3>${h(name)}</h3>` : ''}
        ${value.caseMetric?.trim() ? `<p class="builder-case-metric">${h(value.caseMetric)}</p>` : ''}
        ${stages.some(([, text]) => text?.trim()) ? `<dl>${stages.filter(([, text]) => text?.trim()).map(([label, text]) =>
          `<div><dt>${label}</dt><dd>${h(text!)}</dd></div>`).join('')}</dl>` : ''}
        <div data-element-layout-target>${parts}</div>
      </article>`
    }
    case 'INFO9':
      return `<section class="builder-faq-split"${marker} data-accordion-motion="${value.accordionMotion !== false}"
        style="--accordion-time:${value.transitionMs ?? 260}ms;--accordion-easing:${config.easing ?? 'ease-out'}">
        <div class="builder-faq-intro">${name ? `<h2>${h(name)}</h2>` : ''}${paragraph(value.text)}
          ${value.action && (value.url || value.destinationPage) ? link(h(value.action), value.url ?? '', ' class="builder-button builder-BTN4"', value.destinationPage) : ''}
        </div>
        <div class="builder-faq-items" data-element-layout-target>${parts || paragraph(value.emptyMessage?.trim() || 'No questions to show yet.')}</div>
      </section>`
    case 'BG5':
      return `<div class="builder-waves"${marker} aria-hidden="true" data-element-container="false"
        data-wave-drift="${value.stagger !== false}" style="--wave-cycle:${value.motionDuration ?? 24}s;--wave-opacity:${(value.intensity ?? 45) / 100};
        --wave-start:${value.gradientStart ?? 'var(--page-primary)'};--wave-end:${value.gradientEnd ?? 'var(--page-accent)'}">
        <span></span><span></span>
      </div>`
    case 'UTL8': {
      const file = value.downloadFile
      if (!file?.text.trim()) return undefined
      const size = new TextEncoder().encode(file.text).byteLength
      const caption = `<span class="builder-download-copy"><strong>${h(name || 'Download guide')}</strong>
        <small>${h(file.name)} · ${size < 1024 ? size + ' B' : (size / 1024).toFixed(1) + ' KB'}</small></span>
        <span class="builder-download-arrow" aria-hidden="true"><span>${builderIcon(value.icon || '\u2193', iconSet)}</span><span class="builder-download-tick"></span></span>`
      return downloadHref
        ? `<a class="builder-button builder-download"${marker}${buttonAppearance(value)} href="${h(downloadHref)}" download="${h(file.name)}" data-builder-download>${caption}</a>`
        : `<span class="builder-button builder-download"${marker}${buttonAppearance(value)} aria-disabled="true">${caption}
          <small class="builder-sr">Available in the exported site</small></span>`
    }
    default: return undefined
  }
}
