import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps as Props } from './components'

export function groceryElement({ node, marker, value, heading, children, config }: Props) {
  const title = value.title?.trim() ? `<h${heading}>${h(value.title)}</h${heading}>` : ''
  const copy = value.text ? `<p>${h(value.text)}</p>` : ''
  switch (node.kind) {
    case 'HERO8': {
      const images = children.filter(({ kind }) => kind.startsWith('IMG'))
      const content = children.filter((child) => !images.includes(child))
      const rows = Math.max(1, Math.ceil(images.length / 2))
      return `<section class="builder-collage"${marker} data-collage data-collage-drift="${value.collageDrift !== false}"
        data-collage-pointer="${value.collagePointer ?? 10}" style="--collage-angle:${value.collageAngle ?? 7}deg;
        --collage-cycle:${value.motionDuration ?? 24}s;--collage-ease:${config.easing ?? 'ease-in-out'};
        --collage-rows:${rows};--collage-ratio:${rows >= 3 ? '16 / 9' : '4 / 3'}">
        <div class="builder-collage-intro" data-element-layout-target>${title}${copy}${content.map(({ html }) => html).join('')}</div>
        ${images.map(({ html }, index) => `<div class="builder-collage-tile"
          style="--collage-order:${index};--collage-row:${Math.floor(index / 2) + 1}">${html}</div>`).join('')}
      </section>`
    }
    case 'PRC3': {
      const labels = [value.labels?.[0]?.trim() || 'Weekly', value.labels?.[1]?.trim() || 'Monthly']
      return `<section class="builder-period"${marker} data-period data-featured-first="${value.featuredPlan === true}" data-start-period="${value.alternatePeriod ? 1 : 0}"
        style="--period-duration:${value.transitionMs ?? 300}ms">${title}${copy}
        <div class="builder-period-switch" role="group" aria-label="Billing period" hidden>
          ${labels.map((label, index) =>
            `<button type="button" data-period-choice="${index}" aria-pressed="${index === Number(!!value.alternatePeriod)}">${h(label)}</button>`).join('')}
        </div>
        <p class="builder-sr" role="status" data-period-status></p>
        <div class="builder-period-cards" data-element-layout-target>${children.map(({ html }) => html).join('')}</div>
      </section>`
    }
    case 'BG8': return `<div class="builder-floating-shapes"${marker} aria-hidden="true" data-element-container="false"
      data-floating-shapes="${value.stagger !== false}" data-shape-preset="${value.shapePreset ?? 'floating'}" style="--shapes-cycle:${value.motionDuration ?? (value.shapePreset === 'breathing' ? 8 : 24)}s;
      --shapes-strength:${value.intensity ?? 36}%;--shapes-primary:${value.gradientStart ?? 'var(--page-primary)'};
      --shapes-secondary:${value.gradientEnd ?? 'var(--page-accent)'}">${value.shapePreset === 'breathing' ? '<span></span>'
        : value.shapePreset === 'petals' ? Array.from({ length: 7 }, (_, index) => `<i style="--petal-index:${index};--petal-left:${9 + index * 14}%;--petal-top:${12 + (index * 27) % 74}%"></i>`).join('') : ''}</div>`
  }
}
