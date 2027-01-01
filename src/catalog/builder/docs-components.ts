import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps as Props } from './components'
import type { AppMotion } from './model'

function timing(prefix: string, settings: AppMotion | undefined, duration: number, defaults = { delay: 0, easing: 'ease-out' }) {
  const delay = settings?.delay ?? defaults.delay
  const repeat = typeof settings?.repeat === 'number' ? settings.repeat : 1
  const style = `--docs-${prefix}-time:${duration}ms;--docs-${prefix}-delay:${delay}ms;--docs-${prefix}-easing:${settings?.easing ?? defaults.easing};--docs-${prefix}-repeat:${repeat};--docs-${prefix}-strength:${(settings?.intensity ?? 100) / 100}`
  return { style, end: delay + duration * repeat }
}

function highlight(code: string, language: string) {
  if (language === 'text') return h(code)
  const tokens = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:import|from|export|const|let|return|await|type|interface|true|false|null)\b|\b\d+(?:\.\d+)?\b|--[\w-]+)/g
  let result = ''
  let end = 0
  for (const match of code.matchAll(tokens)) {
    const start = match.index
    const value = match[0]
    const tone = /^["']/.test(value) ? 'string' : /^\d/.test(value) ? 'number' : 'keyword'
    result += h(code.slice(end, start)) + `<span class="docs-token-${tone}">${h(value)}</span>`
    end = start + value.length
  }
  return result + h(code.slice(end))
}

export function docsElement({ node: { id, kind }, marker, value, config, children, heading, sitePages, link, preview }: Props) {
  const name = value.title?.trim()
  const title = name ? `<h${heading}>${h(name)}</h${heading}>` : ''
  const copy = value.text ? `<p>${h(value.text)}</p>` : ''
  const body = children.map(({ html }) => html).join('')
  switch (kind) {
    case 'BROWSE7': {
      const dialog = id + '-palette'
      const label = name || 'Search documentation'
      const pages = value.docsPalettePages === false ? '' : (sitePages ?? []).map((page) => link(h(page.title), '#content', '', page.id)).join('')
      return `<div class="builder-command-palette"${marker} data-docs-palette data-docs-shortcut="${value.docsShortcut !== false}">
        <button type="button" class="builder-button" data-docs-search-open aria-haspopup="dialog" aria-controls="${h(dialog)}"${value.docsShortcut !== false ? ' aria-keyshortcuts="Control+K Meta+K"' : ''}>
          ${h(value.action || 'Search')}${value.docsShortcut !== false ? ' <kbd aria-hidden="true">Ctrl+K</kbd>' : ''}
        </button>
        <dialog class="docs-search-dialog" id="${h(dialog)}" aria-label="${h(label)}">
          <button type="button" data-docs-search-close>Close search</button><h2>${h(label)}</h2>
          <label class="docs-search-label">Search pages and actions
          <input type="search" autocomplete="off" placeholder="${h(value.location || 'Try “install”')}" data-docs-query autofocus></label>
          <div data-docs-results data-element-layout-target>${pages}${body}</div>
          <p role="status" data-docs-search-status></p>
        </dialog>
      </div>`
    }
    case 'CODE': {
      const code = value.docsCode ?? ''
      const language = value.docsLanguage ?? 'text'
      const steps = Math.max(1, Math.min(100, code.length))
      const typing = timing('type', value.docsTypingTiming, config.duration ?? 950, { delay: config.delay ?? 0, easing: 'linear' })
      const checkmark = timing('copy', value.docsCopyTiming, value.docsCopyDuration ?? 260)
      return `<figure class="builder-docs-code"${marker} data-element-container="false"
        data-docs-type="${!!code && !code.includes('\n') && value.docsType === true}" data-docs-copy-motion="${value.docsCopyMotion !== false}"
        data-docs-copy-budget="${checkmark.end}"
        style="${typing.style};--docs-type-steps:${steps};${checkmark.style}">
        <figcaption><span>${h(name || language)}</span>
          ${code && value.docsCopy !== false ? '<button type="button" data-docs-copy hidden>Copy<span aria-hidden="true">&#10003;</span></button>' : ''}
        </figcaption>${code ? `<pre tabindex="0" aria-label="${h(name || 'Code example')}"><code>${highlight(code, language)}</code></pre>`
          : `<p>${h(value.emptyMessage || 'No code added yet.')}</p>`}
        <span class="docs-copy-status" role="status"></span>
      </figure>`
    }
    case 'INFO2':
      return `<section class="builder-tabset builder-docs-tabs${value.menuTabs ? ' builder-menu-tabs' : ''}"${marker} data-builder-tabs data-docs-tabs${value.menuTabs ? ' data-menu-tabs' : ''}
        aria-label="${h(name || (value.menuTabs ? 'Menu categories' : 'Code examples'))}" style="${timing('tab', value.docsTransitionTiming, value.transitionMs ?? 250, {delay: 0, easing: config.easing ?? 'ease-out'}).style}">
        ${title}${copy}<div class="builder-tab-panels" data-builder-tab-panels data-element-layout-target>${body}</div>
        ${children.every(({ hidden }) => hidden) ? `<p>${h(value.emptyMessage || 'No examples yet.')}</p>` : ''}
      </section>`
    case 'SIDE9':
      return `<nav class="builder-docs-tree"${marker} aria-label="${h(name || 'Documentation')}"
        data-docs-tree data-docs-drawer="${value.docsDrawer !== false}" data-docs-breakpoint="${value.docsBreakpoint ?? 899}">
        <button type="button" class="builder-button" data-docs-tree-toggle hidden>${h(value.action || 'Browse docs')}</button>
        <div data-docs-tree-panel>${title}
          <div class="docs-tree-items" data-element-layout-target>${body || '<p>No documentation links yet.</p>'}</div>
        </div>
        <dialog data-docs-tree-dialog aria-label="${h(name || 'Documentation')}">
          <button type="button" data-docs-tree-close>Close</button>
        </dialog>
      </nav>`
    case 'SIDE5':
      return `<nav class="builder-docs-contents"${marker} aria-label="${h(name || 'On this page')}"
        data-docs-contents data-docs-breakpoint="${value.docsBreakpoint ?? 899}" data-docs-marker="${value.scrollEffect !== false}"
        style="${timing('marker', value.docsTransitionTiming, value.transitionMs ?? 240, {delay: 0, easing: config.easing ?? 'ease-out'}).style}">
        <details open><summary>${h(name || 'On this page')}</summary>
          <div class="docs-contents-list" data-element-layout-target>${body || '<p>No section links yet.</p>'}<span class="docs-marker" aria-hidden="true"></span></div>
        </details>
      </nav>`
    case 'PAGE2':
      return `<nav class="builder-docs-page-links"${marker} aria-label="${h(name || 'Neighboring pages')}">
        ${title}<div data-element-layout-target>${body || (preview ? '<p>Add a card for each neighboring page.</p>' : '')}</div></nav>`
    case 'GROUP':
      if (value.docsLayout) return `<div class="builder-docs-layout"${marker} data-element-layout-target>${body}</div>`
      if (value.docsBranch) return `<details class="builder-docs-branch"${marker}${value.accordionOpen !== false ? ' open' : ''}>
        <summary>${h(name || 'Section')}</summary><div data-element-layout-target>${copy}${body}</div></details>`
      if (value.docsArticle) return `<article class="builder-docs-article"${marker} data-element-layout-target>${title}${copy}${body}</article>`
      if (value.docsCallout) return `<aside class="builder-docs-callout"${marker} data-docs-callout="${value.docsCallout}" data-element-layout-target>
        ${title || `<strong>${h(value.docsCallout.charAt(0).toUpperCase() + value.docsCallout.slice(1))}</strong>`}${copy}${body}</aside>`
      return
    case 'HERO3':
      if (value.docsLayout) return `<section class="builder-docs-hero"${marker}>${title}${copy}<div data-element-layout-target>${body}</div></section>`
      return
    case 'INFO4':
      if (value.docsRelease) return `<article class="builder-timeline builder-docs-release"${marker}>
        <div><span class="docs-release-badge" data-docs-release="${value.docsRelease}">${h(value.docsRelease)}</span>
          ${value.location ? `<span>${h(value.location)}</span>` : ''}</div>${title}${copy}
        ${value.details?.some(Boolean) ? `<ul>${value.details.filter(Boolean).map((item) => `<li>${h(item)}</li>`).join('')}</ul>` : ''}
        <div data-element-layout-target>${body}</div></article>`
  }
}
