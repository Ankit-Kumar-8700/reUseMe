import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps as Props } from './components'

export function launchElement({ node: { kind }, marker, value, children, heading, config, link, preview }: Props) {
  const name = value.title?.trim()
  const title = name ? `<h${heading}>${h(name)}</h${heading}>` : ''
  const copy = value.text ? `<p>${h(value.text)}</p>` : ''
  switch (kind) {
    case 'BROWSE8': {
      if (!value.finishGallery) return
      const frames = children.filter(({ kind }) => kind === 'IMG5')
      const preferred = (value.finishStart ?? 1) - 1
      const available = frames.findIndex(({ finish }) => !finish?.unavailable)
      const selected = frames[preferred] && !frames[preferred].finish?.unavailable ? preferred : Math.max(0, available)
      return `<section class="builder-finish-picker"${marker} data-finish-gallery data-finish-start="${selected}"
        style="--finish-time:${value.imageSwap === false ? 0 : value.transitionMs ?? 300}ms;--finish-easing:${config.easing ?? 'ease-out'}">
        ${title}${copy}<div class="builder-finish-stage" data-element-layout-target>
          ${frames.map(({ html, finish }, index) => `<div class="builder-finish-frame" data-finish-frame="${index}"
            data-finish-filter="${finish?.filter ?? 'original'}"${index === selected ? ' data-finish-active' : ' aria-hidden="true" inert'}>${html}</div>`).join('')}
        </div>
        ${frames.length ? `<div class="builder-finish-swatches" role="group" aria-label="${h(name || 'Product finishes')}">
          ${frames.map(({ id, title, finish }, index) => `<button type="button" data-finish-choice="${index}" aria-pressed="${index === selected && available >= 0}"
            ${preview ? `data-studio-target="${h(id)}"` : ''}
            disabled${finish?.unavailable ? ' data-finish-unavailable' : ''}>
            <span class="builder-finish-chip" aria-hidden="true" style="--finish-color:${finish?.color ?? '#8694aa'}"></span>
            ${h(title?.trim() || 'Finish ' + (index + 1))}${finish?.unavailable ? '<span class="builder-sr"> unavailable</span>' : ''}</button>`).join('')}
         </div>${available < 0 ? '<p>No finishes are available.</p>' : ''}<p class="builder-sr" role="status" data-finish-status></p>`
          : '<p>No finishes are available.</p>'}
        ${children.filter(({ kind }) => kind !== 'IMG5').map(({ html }) => html).join('')}
      </section>`
    }
    case 'GRID10': {
      if (!value.pinnedStory) return
      const media = children.find(({ kind }) => kind === 'IMG5')
      const steps = children.filter((child) => child !== media)
      return `<section class="builder-pinned-story"${marker} data-pinned-story data-story-motion="${value.scrollEffect !== false}"
        data-story-breakpoint="${value.storyBreakpoint ?? 980}"
        style="--story-offset:${value.storyOffset ?? 100}px;--story-step-scale:${(value.storyScale ?? 4.5) / 100};--story-duration:${value.storyDuration ?? 650}ms;--story-delay:${value.storyDelay ?? 0}ms;--story-easing:${value.storyEasing ?? 'ease-out'}">
        ${title}${copy}<div class="builder-pinned-layout" data-element-layout-target>
          ${media ? `<div class="builder-pinned-media">${media.html}</div>` : ''}
          <div class="builder-pinned-steps">${steps.map(({ html }, index) =>
            `<article data-story-step="${index}">${html}</article>`).join('') || '<p>Add a section for each part of the story.</p>'}</div>
        </div>
      </section>`
    }
    case 'INFO6': {
      const columns = value.labels?.length ? value.labels : ['Item', 'Details']
      const rows = (value.details ?? []).map((row) => row.split('|').map((cell) => cell.trim())).filter((row) => row.some(Boolean))
      const sortable = value.sortableTable === true && rows.length > 1
      return `<div class="builder-table builder-spec-table"${marker} data-element-container="false" data-spec-sort="${sortable}"
        data-spec-cards="${value.mobileTableCards === true}"${value.tableHeight ? ` style="--spec-height:${value.tableHeight}px"` : ''}>
        <table role="table"><caption>${h(name || 'Data table')}</caption>
        <thead role="rowgroup"><tr role="row">${columns.map((column, index) => `<th scope="col" role="columnheader">
          ${sortable ? `<button type="button" class="builder-spec-sort" data-spec-column="${index}" disabled>${h(column)}<span aria-hidden="true">↕</span></button>` : h(column)}</th>`).join('')}</tr></thead>
        <tbody role="rowgroup">${rows.length ? rows.map((row) => '<tr role="row">' + columns.map((column, index) => index === 0
          ? `<th scope="row" role="rowheader">${h(row[index] ?? '')}</th>`
          : `<td role="cell"><span class="builder-spec-label" aria-hidden="true">${h(column)}</span><span>${h(row[index] ?? '')}</span></td>`).join('') + '</tr>').join('')
          : `<tr role="row"><td role="cell" colspan="${columns.length}" class="builder-spec-empty">${h(value.emptyMessage || 'No specifications are available.')}</td></tr>`}</tbody></table>
      </div>`
    }
    case 'PRC5':
      return `<section class="builder-single-offer"${marker}>
        <div class="builder-offer-copy">${title}${copy}
          ${value.price ? `<p class="builder-offer-price">${h(value.price)}</p>` : ''}
          ${value.url || value.destinationPage ? link(h(value.action || 'Buy'), value.url || '#content', ' class="builder-button builder-BTN1"', value.destinationPage) : ''}
        </div><div class="builder-offer-details" data-element-layout-target>
          ${value.details?.length ? `<h3>What’s included</h3><ul>${value.details.filter(Boolean).map((item) => `<li>${h(item)}</li>`).join('')}</ul>` : ''}
          ${children.map(({ html }) => html).join('')}
        </div>
      </section>`
  }
}
