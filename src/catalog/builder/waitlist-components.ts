import { escapeHtml as h } from '../../exports/markup'
import type { AppMotion } from './model'
import type { BuilderComponentProps as Props } from './components'

export function waitlistTiming(prefix: string, timing: AppMotion | undefined, fallback: number | 'infinite' = 1) {
  const repeat = typeof timing?.repeat === 'number' ? timing.repeat : fallback
  return `--${prefix}-delay:${timing?.delay ?? 0}ms;--${prefix}-ease:${timing?.easing ?? 'ease-out'};--${prefix}-repeat:${repeat};--${prefix}-strength:${(timing?.intensity ?? 100) / 100}`
}

export function waitlistElement({ node: { id, kind }, marker, value, heading, children, roadmapPhase }: Props) {
  const name = value.title?.trim()
  const title = name ? `<h${heading}>${h(name)}</h${heading}>` : ''
  const copy = value.text ? `<p>${h(value.text)}</p>` : ''
  const body = children.map(({ html }) => html).join('')
  switch (kind) {
    case 'BG1':
      return `<div class="builder-aurora"${marker} aria-hidden="true" data-element-container="false" data-waitlist-aurora="${value.auroraMotion !== false}"
        style="--aurora-first:${value.gradientStart ?? 'var(--page-primary)'};--aurora-second:${value.gradientEnd ?? 'var(--page-accent)'};--aurora-third:${value.auroraThird ?? 'color-mix(in srgb,var(--page-accent),var(--page-primary))'};--aurora-time:${value.motionDuration ?? 24}s;--aurora-alpha:${(value.intensity ?? 55) / 100};${waitlistTiming('aurora', value.auroraTiming, 'infinite')}">
        <span></span><span></span><span></span></div>`
    case 'HERO10': {
      const venue = value.location?.trim()
      const elements = children.filter(({ kind }) => kind !== 'BG1')
      const content = elements.map(({ html }) => html)
      if (venue) {
        const countdown = elements.findIndex(({ kind }) => kind === 'INFO8')
        content.splice(countdown < 0 ? content.length : countdown, 0, `<p class="builder-launch-venue">Venue: ${h(venue)}</p>`)
      }
      return `<section class="builder-launch-hero"${marker}>
        ${children.filter(({ kind }) => kind === 'BG1').map(({ html }) => html).join('')}
        <div class="builder-launch-hero-content" data-element-layout-target>${title}${copy}
          ${content.join('')}
        </div></section>`
    }
    case 'INFO18':
      return `<section class="builder-roadmap"${marker} data-waitlist-roadmap data-roadmap-drag="${value.roadmapDrag !== false}">
        ${title}${copy}
        ${value.roadmapControls !== false ? '<div class="roadmap-controls" hidden><button type="button" data-roadmap-back aria-label="Previous roadmap phases">&larr;</button><button type="button" data-roadmap-next aria-label="Next roadmap phases">&rarr;</button></div>' : ''}
        <div class="roadmap-track" id="${h(id)}-phases" data-element-layout-target>${body}
          ${children.every(({ hidden }) => hidden) ? `<p>${h(value.emptyMessage || 'No phases have been added yet.')}</p>` : ''}
        </div></section>`
    case 'STEP': {
      if (!roadmapPhase && !value.roadmapStatus) return
      const status = value.roadmapStatus ?? 'planned'
      const label = value.roadmapStatusLabel || { planned: 'Planned', active: 'In progress', complete: 'Complete' }[status]
      return `<article class="roadmap-phase"${marker} data-roadmap-phase>
        <div class="roadmap-phase-meta"><span class="roadmap-status" data-roadmap-status="${status}">${h(label)}</span>
          ${value.location ? `<span>${h(value.location)}</span>` : ''}</div>
        <h3>${h(name || 'Roadmap phase')}</h3>${copy}<div data-element-layout-target>${body}</div>
      </article>`
    }
  }
}
