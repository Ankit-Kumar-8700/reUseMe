import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps } from './components'

export function techElement({ node: { id, kind }, marker, value, config, heading, children }: BuilderComponentProps) {
  const name = value.title?.trim()
  const title = name ? `<h${heading}>${h(name)}</h${heading}>` : ''
  const description = value.text ? `<p>${h(value.text)}</p>` : ''
  const body = children.map(({ html }) => html).join('')
  switch (kind) {
    case 'HEAD4':
      return `<h${heading} class="builder-sweep-heading"${marker} data-sweep="${value.stagger !== false}"
        style="--sweep-from:${value.gradientStart ?? 'var(--page-ink)'};--sweep-middle:${value.gradientMiddle ?? 'color-mix(in srgb,var(--page-primary) 83%,var(--page-ink))'};
        --sweep-to:${value.gradientEnd ?? 'color-mix(in srgb,var(--page-accent) 59%,var(--page-ink))'};--sweep-time:${value.motionDuration ?? 8}s">
        <span>${h(name ?? '')}</span></h${heading}>`
    case 'INFO14': {
      const tabs = children.filter(({ kind }) => kind === 'TAB')
      const label = name || 'Workflow'
      return `<section class="builder-workflow"${marker} aria-label="${h(label)}" data-workflow data-workflow-auto="${value.workflowAutoplay !== false}"
        data-workflow-interval="${value.workflowInterval ?? 8}" data-workflow-breakpoint="${value.workflowBreakpoint ?? 720}"
        style="--workflow-fade:${value.transitionMs ?? 280}ms;--workflow-easing:${config.easing ?? 'ease-out'}">
        ${title}${description}
        <div class="builder-workflow-controls" data-workflow-controls hidden>
          <div class="builder-workflow-tabs" role="tablist" aria-label="${h(label)}">
            ${tabs.map((tab, index) => `<button type="button" role="tab" id="${id}-workflow-tab-${index}"
              aria-controls="${id}-workflow-panel-${index}" aria-selected="${index === 0}" tabindex="${index ? -1 : 0}">${h(tab.title || 'Tab ' + (index + 1))}</button>`).join('')}
          </div>
          <button type="button" data-workflow-pause hidden>Pause tabs</button>
          <div class="builder-workflow-progress" aria-hidden="true"><i></i></div>
        </div>
        <div class="builder-workflow-panels" data-element-layout-target>
          ${tabs.map((tab, index) => `<div data-workflow-panel id="${id}-workflow-panel-${index}"><details${index ? '' : ' open'}>
            <summary>${h(tab.title || 'Tab ' + (index + 1))}</summary>${tab.html}</details></div>`).join('')}
          ${children.filter(({ kind }) => kind !== 'TAB').map(({ html }) => html).join('')}
        </div>
      </section>`
    }
    case 'INFO20': {
      const points = (value.chartPoints ?? []).filter(({ label }) => label.trim())
      const highest = Math.max(1, ...points.map(({ value }) => value))
      const suffix = value.figureSuffix || ''
      const type = value.chartType ?? 'bars'
      const positions = points.map(({ value }, index) => ({ x: (index + .5) / points.length * 100, y: 100 - (value / highest) * 90 }))
      const area = ['0% 100%', ...positions.map(({ x, y }) => `${x}% ${y}%`), '100% 100%']
      const line = [...positions.map(({ x, y }) => `${x}% ${y - .85}%`),
        ...[...positions].reverse().map(({ x, y }) => `${x}% ${Math.min(100, y + .85)}%`)]
      return `<figure class="builder-chart"${marker} data-chart="${type}" data-chart-motion="${value.stagger !== false}"
        style="--chart-points:${Math.max(1, points.length)};--chart-time:${value.transitionMs ?? 650}ms;
        --chart-easing:${config.easing ?? 'ease-out'};--chart-delay:${config.delay ?? 0}ms;
        --chart-color:${value.gradientStart ?? 'var(--page-primary)'};--chart-area:polygon(${area.join(',')});--chart-line:polygon(${line.join(',')})">
        <figcaption>${title}${description}</figcaption>
        ${points.length ? `<div class="builder-chart-grid" role="group" aria-label="${h(name || 'Chart values')}">
          ${points.map(({ label, value }, index) => `<button type="button" class="builder-chart-point" style="--point-height:${value / highest * 90}%;--point-index:${index}"
            aria-label="${h(label + ': ' + value + suffix)}"><span class="builder-chart-mark" aria-hidden="true"></span>
            <span class="builder-chart-label" aria-hidden="true">${h(label)}</span><span class="builder-chart-tip" aria-hidden="true">${h(String(value) + suffix)}</span></button>`).join('')}
          </div><details class="builder-chart-data"><summary>Chart values</summary><dl>${points.map(({ label, value }) =>
            `<div><dt>${h(label)}</dt><dd>${h(String(value) + suffix)}</dd></div>`).join('')}</dl></details>`
          : '<p>Add chart values to display a chart.</p>'}
        ${body}</figure>`
    }
    case 'TST3':
      return `<section class="builder-quote-wall"${marker} data-quote-wall data-wall-motion="${value.stagger !== false}"
        style="--wall-cycle:${value.motionDuration ?? 24}s;--wall-distance:${value.wallDistance ?? 32}px;--wall-easing:${config.easing ?? 'ease-in-out'}">
        ${title}${description}<button type="button" data-wall-pause hidden>Pause testimonials</button>
        <div class="builder-wall-columns" data-element-layout-target>${body || '<p>Add testimonials to begin.</p>'}</div>
      </section>`
  }
}
