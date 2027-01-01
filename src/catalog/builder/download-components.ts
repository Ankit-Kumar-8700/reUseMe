import { escapeHtml as h } from '../../exports/markup'
import { catalogDialog } from '../elements/details'
import { isHttpsLink } from '../elements/model'
import type { BuilderComponentProps } from './components'
import { comparisonValue, productComparison } from './product-components'

function comparison({ node, marker, value, children }: BuilderComponentProps, heading: string, description: string) {
  const plans = (value.labels ?? []).slice(0, 5)
  const groups = new Map<string, NonNullable<typeof value.comparisonRows>>()
  for (const row of value.comparisonRows ?? []) {
    const group = row.group.trim()
    const rows = groups.get(group) ?? []
    rows.push(row)
    groups.set(group, rows)
  }
  const highlight = (index: number) => value.comparisonHighlight === index ? ' data-comparison-highlight' : ''
  return `<section class="builder-comparison"${marker}>${heading}${description}
    ${plans.length ? `<div class="builder-comparison-scroll" role="region" aria-label="${h(value.title || 'Plan comparison')}" tabindex="0"
      data-comparison-sticky="${value.comparisonSticky !== false}">
      <table aria-label="${h(value.title || 'Plan comparison')}">
        <thead><tr><th scope="col">${h(value.location || 'Features')}</th>${plans.map((plan, index) =>
          `<th scope="col"${highlight(index)}>${h(plan || 'Plan ' + (index + 1))}</th>`).join('')}</tr></thead>
        ${[...groups].map(([name, rows], index) => `<tbody>
          ${name ? `<tr><th colspan="${plans.length + 1}" id="${node.id}-row-group-${index}" class="builder-comparison-group" scope="rowgroup">${h(name)}</th></tr>` : ''}
          ${rows.map(({ title, values }) => `<tr><th scope="row">${h(title || 'Feature')}</th>${plans.map((_, plan) =>
            `<td${highlight(plan)}>${comparisonValue(values[plan])}</td>`).join('')}</tr>`).join('')}
        </tbody>`).join('')}
      </table></div>` : '<p>Add plan names to show the comparison.</p>'}
    <div class="builder-links" data-element-layout-target>${children.map(({ html }) => html).join('')}</div></section>`
}

export function downloadElement(props: BuilderComponentProps) {
  const { node: { id, kind }, marker, value, config, heading: level } = props
  const children = props.children.map(({ html }) => html).join('')
  const title = value.title?.trim()
  const heading = title ? `<h${level}>${h(title)}</h${level}>` : ''
  const description = value.text ? `<p>${h(value.text)}</p>` : ''
  switch (kind) {
    case 'HERO7': return `<section class="builder-hero builder-search-hero"${marker}>${heading}${description}<div class="builder-search-content" data-element-layout-target>${children}</div></section>`
    case 'BG4': return `<div class="builder-particles"${marker} aria-hidden="true" data-element-container="false"
      data-particle-motion="${value.stagger !== false}" style="--particle-strength:${value.intensity ?? 42}%;--particle-cycle:${value.motionDuration ?? 24}s;
      --particle-delay:${config.delay ?? 0}ms;--particle-easing:${config.easing ?? 'ease-in-out'};--particle-repeat:${config.repeat ?? 'infinite'};
      --particle-primary:${value.gradientStart ?? 'var(--page-primary)'};--particle-accent:${value.gradientEnd ?? 'var(--page-accent)'}"></div>`
    case 'BG9': return `<div class="builder-beams"${marker} aria-hidden="true" data-element-container="false"
      data-beam-motion="${value.stagger !== false}" style="--beam-strength:${value.intensity ?? 55}%;--beam-angle:${value.beamAngle ?? -20}deg;--beam-time:${value.motionDuration ?? 24}s;
      --beam-delay:${config.delay ?? 0}ms;--beam-easing:${config.easing ?? 'ease-in-out'};--beam-repeat:${config.repeat ?? 'infinite'};
      ${value.gradientStart ? '--beam-primary:' + value.gradientStart + ';' : ''}${value.gradientEnd ? '--beam-accent:' + value.gradientEnd : ''}"></div>`
    case 'OVR1': {
      const modal = catalogDialog(id + '-glow', title || 'Preview', `${description}
        ${isHttpsLink(value.audioUrl ?? '') ? `<audio controls preload="none" aria-label="${h(title || 'Audio sample')}" src="${h(value.audioUrl!)}"></audio>` : ''}
        <div class="builder-preview-content" data-element-layout-target>${children}</div>`,
        ` class="builder-glow-modal" data-mobile-sheet="${value.mobileSheet !== false}" data-preview-scale="${value.scaleIn !== false}"
        data-preview-position="${value.previewPosition ?? 'center'}" data-preview-dismiss="${value.previewDismiss !== false}"
        data-preview-trigger="${props.preview ? 'button' : value.previewTrigger ?? 'button'}" data-preview-frequency="${value.previewFrequency ?? 'page'}"
        style="--preview-time:${value.transitionMs ?? 280}ms;--preview-glow:${value.glowIntensity ?? 35}%;--preview-width:${value.previewWidth ?? 704}px;
        --preview-backdrop:${value.previewBackdrop ?? 72}%;--preview-blur:${value.previewBlur ?? 8}px;
        --preview-delay:${config.delay ?? 0}ms;--preview-easing:${config.easing ?? 'ease-out'};--preview-repeat:${config.repeat ?? 1};
        --preview-start:${1 - Math.min(32, (config.intensity ?? 100) * .08) / 100}"`, value.backLabel || 'Close preview')
      return `<div class="builder-preview"${marker}>
        <button class="builder-button builder-outline" type="button" data-catalog-open="${id}-glow" aria-haspopup="dialog"
          ${title ? `aria-label="${h((value.action || 'Open preview') + ': ' + title)}"` : ''}>${h(value.action || 'Open preview')}</button>
        ${modal}</div>`
    }
    case 'PRC2': return value.comparisonMode === 'products'
      ? productComparison(props, heading, description) : comparison(props, heading, description)
    case 'INFO10': return `<section class="builder-accordion builder-search-faq"${marker} data-search-faq data-faq-empty="${h(value.emptyMessage || 'No matching questions.')}"
      data-accordion-motion="${value.accordionMotion !== false}" style="--accordion-time:${value.transitionMs ?? 260}ms">
      ${heading}${description}
      <label class="builder-faq-search-label">${h(value.location || 'Search questions')}
        <input type="search" data-faq-query aria-controls="${id}-questions"></label>
      <p role="status" data-faq-status class="builder-sr"></p><p data-faq-empty-message hidden>${h(value.emptyMessage || 'No matching questions.')}</p>
      <div id="${id}-questions" data-element-layout-target>${children || '<p>Add a question to get started.</p>'}</div></section>`
  }
}
