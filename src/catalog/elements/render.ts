import { defaultTreeAdapter, html, parseFragment, serialize, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { escapeHtml as h } from '../../exports/markup'
import type { Artwork } from '../../project/assets'
import { activeDeviceLayout } from './device-layout'
import { animationTiming, elementLibrary, isHttpsLink, layoutDevices, responsiveSizes, type ElementEntry, type ElementKind, type ElementOptions, type ElementPlacement, type LayoutDevice, type ResponsiveSizeKey } from './model'

const siblingContainers = new Set(['div', 'main', 'section', 'nav', 'header', 'footer', 'aside', 'article', 'li', 'figure', 'figcaption'])
const drawableIcons: Record<string, string> = {
  '→': 'M4 12h15m-6-6 6 6-6 6',
  '←': 'M20 12H5m6-6-6 6 6 6',
  '↑': 'M12 20V5m-6 6 6-6 6 6',
  '↓': 'M12 4v15m-6-6 6 6 6-6',
  '↗': 'M5 19 19 5M9 5h10v10',
  '⬈': 'M5 19 19 5M9 5h10v10',
  '+': 'M12 5v14M5 12h14',
  '×': 'm6 6 12 12M18 6 6 18',
  '✓': 'm5 12 4 4L19 6',
  '◇': 'm12 3 9 9-9 9-9-9z',
  '◆': 'm12 3 9 9-9 9-9-9z',
  '□': 'M5 5h14v14H5z',
  '◎': 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-5 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
}
type PageLink = (page: string, anchor: string) => { href: string; previewPage?: string } | undefined

export function element(id: string, kind: ElementKind, binding?: string, label?: string) {
  return ` data-element-key="${h(id)}" data-component="${kind}"${binding ? ` data-element-binding="${h(binding)}"` : ''}${label ? ` data-element-label="${h(label)}"` : ''}`
}

function attr(node: Tree.Element, key: string) {
  return node.attrs.find(({ name }) => name === key)?.value
}
function set(node: Tree.Element, name: string, value: string) {
  const attribute = node.attrs.find((item) => item.name === name)
  if (attribute) attribute.value = value
  else node.attrs.push({ name, value })
}
function isElement(node: Tree.ChildNode): node is Tree.Element {
  return 'tagName' in node
}

function canContain(node: Tree.Element) {
  const kind = attr(node, 'data-component')
  const override = attr(node, 'data-element-container')
  if (override !== undefined) return override === 'true'
  return siblingContainers.has(node.tagName) && !kind?.startsWith('IMG') && !kind?.startsWith('BTN')
}

function groupBox(className: string, children: Tree.ChildNode[]) {
  const box = defaultTreeAdapter.createElement('div', html.NS.HTML, [{ name: 'class', value: className }])
  for (const child of children) defaultTreeAdapter.appendChild(box, child)
  return box
}

const xZones = ['left', 'center', 'right'] as const
const yZones = ['top', 'middle', 'bottom'] as const
const alignX = { left: 'start', center: 'center', right: 'end', stretch: 'stretch' } as const
const alignY = { top: 'start', middle: 'center', bottom: 'end', stretch: 'stretch' } as const

function positionFor(child: Tree.ChildNode, defaultX: string, containerX?: string, containerY = 'middle', device?: LayoutDevice) {
  let x = defaultX
  let y = containerY
  if (isElement(child)) {
    x = (device && attr(child, `data-${device}-position-x`)) ?? attr(child, 'data-position-x') ??
      containerX ?? attr(child, 'data-position-default-x') ?? defaultX
    y = (device && attr(child, `data-${device}-position-y`)) ?? attr(child, 'data-position-y') ?? containerY
  }
  return [x === 'stretch' ? defaultX : x, y === 'stretch' ? 'middle' : y] as const
}

function responsiveZones(node: Tree.Element, children: Tree.ChildNode[], defaultX: string, containerX: string | undefined, containerY: string) {
  const cells = children.map((child) => groupBox('element-position-cell device-position-cell', [child]))
  const positions = cells.map(() => [] as string[])
  const tracks: string[] = []
  for (const device of layoutDevices) {
    const coordinates = children.map((child) => positionFor(child, defaultX, containerX, containerY, device))
    const rows: string[] = []
    const ordered = coordinates.map((_, index) => index).sort((a, b) => {
      const [ax, ay] = coordinates[a]
      const [bx, by] = coordinates[b]
      return yZones.indexOf(ay as typeof yZones[number]) - yZones.indexOf(by as typeof yZones[number]) ||
        xZones.indexOf(ax as typeof xZones[number]) - xZones.indexOf(bx as typeof xZones[number])
    })
    for (const y of yZones) {
      if (y !== 'top') rows.push('minmax(0,1fr)')
      const firstRow = rows.length + 1
      let rowCount = 0
      for (const [column, x] of xZones.entries()) {
        let offset = 0
        for (const index of ordered) {
          if (coordinates[index][0] !== x || coordinates[index][1] !== y) continue
          positions[index].push(
            `--${device}-cell-column:${column + 1}`, `--${device}-cell-row:${firstRow + offset}`,
            `--${device}-cell-order:${ordered.indexOf(index) + 1}`, `--${device}-cell-align:${alignX[x]}`,
          )
          offset++
        }
        rowCount = Math.max(rowCount, offset)
      }
      for (let row = 0; row < rowCount; row++) rows.push('auto')
    }
    tracks.push(`--${device}-zone-rows:${rows.join(' ')}`)
  }
  set(node, 'data-responsive-zones', '')
  set(node, 'style', [attr(node, 'style'), ...tracks].filter(Boolean).join(';'))
  node.childNodes = []
  cells.forEach((cell, index) => {
    set(cell, 'style', positions[index].join(';'))
    defaultTreeAdapter.appendChild(node, cell)
  })
}

function zoneChildren(node: Tree.Element, defaultX: string) {
  const elements = node.childNodes.filter(isElement)
  const responsive = elements.some((child) => layoutDevices.some((device) =>
    attr(child, `data-${device}-position-x`) || attr(child, `data-${device}-position-y`)))
  if (!responsive && attr(node, 'data-arrangement') !== 'positions' && !elements.some((child) => attr(child, 'data-position-x') || attr(child, 'data-position-y'))) return
  const containerX = xZones.find((value) => value === attr(node, 'data-content-x'))
  const containerY = yZones.find((value) => value === attr(node, 'data-content-y')) ?? 'middle'
  const children = node.childNodes.filter((child) => isElement(child) || ('value' in child && child.value.trim()))
  set(node, 'data-position-grid', '')
  if (responsive) {
    responsiveZones(node, children, defaultX, containerX, containerY)
    return
  }
  const cells = new Map<string, Tree.ChildNode[]>()
  for (const child of children) {
    const [x, y] = positionFor(child, defaultX, containerX, containerY)
    const key = `${y} ${x}`
    cells.set(key, [...(cells.get(key) ?? []), child])
  }
  node.childNodes = []
  for (const y of yZones) {
    for (const x of xZones) {
      const children = cells.get(`${y} ${x}`)
      if (!children?.length) continue
      const cell = groupBox('element-position-cell', children)
      set(cell, 'data-cell-x', x)
      set(cell, 'data-cell-y', y)
      defaultTreeAdapter.appendChild(node, cell)
    }
  }
}

export function scopedElement(markup: string, scope: string, keepRootKey = false) {
  const root = parseFragment(markup)
  function visit(parent: Tree.ParentNode) {
    for (const node of parent.childNodes.filter(isElement)) {
      for (const name of ['id', 'for', 'aria-describedby', 'aria-controls', 'aria-labelledby', 'data-catalog-open', 'data-element-key']) {
        if (keepRootKey && parent === root && name === 'data-element-key') continue
        const value = attr(node, name)
        if (value) {
          const hash = Array.from(value).reduce((sum, character) => Math.imul(sum ^ character.charCodeAt(0), 16777619), 2166136261)
          const suffix = value.length > 39 ? `${value.slice(0, 28)}-${(hash >>> 0).toString(36)}` : value
          set(node, name, `${scope}-${suffix}`)
        }
      }
      if (attr(node, 'data-element-key')) set(node, 'data-element-owner', scope)
      visit(node)
    }
  }
  visit(root)
  return serialize(root)
}

function styles(node: Tree.Element, config: ElementOptions, picture?: (art: Artwork) => string) {
  const declarations: string[] = []
  const add = (property: string, value: number | string | undefined, unit = '') => {
    if (value !== undefined && !/[;{}<>]/.test(String(value))) declarations.push(`${property}:${value}${unit}`)
  }
  add('padding', config.padding, 'px')
  add('margin', config.margin, 'px')
  add('width', config.width, '%')
  add('height', config.height, 'px')
  add('border-radius', config.radius, 'px')
  if (attr(node, 'data-builder-media') !== undefined) add('--element-radius', config.radius, 'px')
  add('font-size', config.fontSize, 'px')
  if (config.fontSize !== undefined) set(node, 'data-element-text-size', '')
  if (config.font) set(node, 'data-element-font', config.font)
  add('text-transform', config.textCase)
  add('font-weight', config.weight)
  add('line-height', config.lineHeight)
  add('letter-spacing', config.letterSpacing, 'px')
  add('--element-type-weight', config.weight)
  add('--element-type-leading', config.lineHeight)
  add('--element-type-tracking', config.letterSpacing, 'px')
  add('text-align', config.align)
  add('color', config.color)
  add('background', config.background)
  const backdrop = config.backdrop
  if (backdrop?.mode === 'gradient') {
    add('background-image', `linear-gradient(${backdrop.angle}deg,${backdrop.start},${backdrop.end})`)
  } else if (backdrop?.mode === 'image' && backdrop.media.image && picture) {
    const source = picture(backdrop.media.image)
    if (source && !/["\\\s]/.test(source)) {
      declarations.push(`background-image:url("${source}")`)
      add('background-size', backdrop.fit)
      add('background-position', `50% ${backdrop.media.position}%`)
      add('background-repeat', 'no-repeat')
    }
  }
  if (config.border || config.borderWidth !== undefined || config.borderStyle) {
    add('border', `${config.borderWidth ?? 1}px ${config.borderStyle ?? 'solid'} ${config.border ?? 'currentColor'}`)
  }
  add('z-index', config.layer)
  if (config.layer !== undefined) set(node, 'data-element-layer', '')
  if (config.opacity !== undefined) add('opacity', config.opacity / 100)
  if (config.shadow) add('box-shadow', { none: 'none', soft: '0 8px 30px #201a1626', raised: '0 20px 45px #201a1640' }[config.shadow])
  const look = config.imageLook
  if (look) {
    add('--catalog-focal-x', look.focalX, '%')
    if (look.zoom !== undefined || look.rotation !== undefined) {
      set(node, 'data-image-crop', '')
      add('--catalog-crop-scale', (look.zoom ?? 100) / 100)
      add('--catalog-crop-rotation', look.rotation ?? 0, 'deg')
    }
    if (look.mask) set(node, 'data-image-mask', look.mask)
    if (look.filter) set(node, 'data-image-filter', look.filter)
    if (look.tint) {
      add('--catalog-image-tint', look.tint)
      add('--catalog-image-tint-opacity', (look.opacity ?? 25) / 100)
      set(node, 'data-image-tint', '')
    }
  }
  if (node.tagName === 'img') add('object-fit', config.fit)
  else add('--element-fit', config.fit)
  if (attr(node, 'data-builder-media') === undefined && !['CARD12', 'CARD9', 'TST5'].includes(attr(node, 'data-component') ?? '')) {
    add('aspect-ratio', config.ratio)
  }
  add('--element-ratio', config.ratio)
  add('gap', config.gap, 'px')
  add('--element-gap', config.layout?.gap ?? config.gap, 'px')
  add('--element-columns', config.columns)
  add('--element-duration', config.duration ?? (config.animation === 'rotate-word' ? 2500 : undefined), 'ms')
  add('--element-distance', config.animationDistance, 'px')
  add('--element-delay', config.delay, 'ms')
  add('--element-easing', animationTiming(config))
  add('--element-curtain-color', config.animationColor)
  if (config.intensity !== undefined) add('--element-strength', config.intensity / 100)
  add('--element-iterations', config.repeat)
  add('--element-hover-color', config.hover?.color)
  add('--element-hover-background', config.hover?.background)
  add('--element-hover-border', config.hover?.border)
  add('--element-hover-duration', config.hover?.duration, 'ms')
  add('--element-nudge-distance', config.hover?.nudgeDistance, 'px')
  for (const [state, colors] of Object.entries(config.stateStyles ?? {})) {
    if (!colors) continue
    for (const [property, color] of Object.entries(colors)) add('--element-' + state + '-' + property, color)
  }
  add('--element-click-duration', config.click?.duration, 'ms')
  const layout = config.layout
  if (layout?.widthMode) add('width', layout.widthMode === 'fit' ? 'fit-content' : '100%')
  add('max-width', layout?.maxWidth, 'px')
  add('min-height', layout?.minHeight, 'px')
  add('overflow', layout?.overflow)
  add('--layout-gap', layout?.gap, 'px')
  add('--layout-columns', layout?.columns)
  add('--shared-catalog-columns', layout?.columns)
  for (const device of layoutDevices) {
    const overrides = activeDeviceLayout(config, device)
    const order = overrides?.order ?? layout?.order
    if (order) set(node, `data-element-order-${device}`, String(order))
    if (!overrides) continue
    add(`--${device}-catalog-columns`, overrides.columns)
    if (overrides.columns !== undefined) set(node, `data-${device}-catalog-columns`, '')
    for (const key of Object.keys(responsiveSizes) as ResponsiveSizeKey[]) {
      if (overrides[key] === undefined) continue
      const property = key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
      add(`--${device}-${property}`, overrides[key], responsiveSizes[key].unit)
      set(node, `data-${device}-${property}`, '')
    }
    for (const [key, property, unit] of [
      ['lineHeight','line-height',''], ['letterSpacing','letter-spacing','px'], ['weight','font-weight',''],
      ['textCase','text-transform',''], ['align','text-align',''],
    ] as const) {
      if (overrides[key] === undefined) continue
      add(`--${device}-${property}`, overrides[key], unit)
      set(node, `data-${device}-${property}`, '')
    }
    if (overrides.widthMode) {
      add(`--${device}-width`, overrides.widthMode === 'fit' ? 'fit-content' : '100%')
      set(node, `data-${device}-width`, '')
    }
    if (overrides.horizontal) {
      set(node, `data-${device}-position-x`, overrides.horizontal)
      add(`--${device}-item-x`, alignX[overrides.horizontal])
      add(`--${device}-margin-start`, ['center', 'right'].includes(overrides.horizontal) ? 'auto' : '0')
      add(`--${device}-margin-end`, ['left', 'center'].includes(overrides.horizontal) ? 'auto' : '0')
    }
    if (overrides.vertical) {
      set(node, `data-${device}-position-y`, overrides.vertical)
      add(`--${device}-item-y`, alignY[overrides.vertical])
      add(`--${device}-margin-top`, ['middle', 'bottom'].includes(overrides.vertical) ? 'auto' : '0')
      add(`--${device}-margin-bottom`, ['top', 'middle'].includes(overrides.vertical) ? 'auto' : '0')
    }
  }
  const current = attr(node, 'style')
  if (declarations.length) set(node, 'style', [current, ...declarations].filter(Boolean).join(';'))
}

export function configureElements(markup: string, settings: Record<string, ElementOptions>, preview: boolean, rootGroup?: string,
  insert?: (target: string, position: ElementPlacement['position']) => string, pageLink?: PageLink, picture?: (art: Artwork) => string) {
  if (!markup) return markup
  const root = parseFragment(markup)
  const toggleTargets = new Set(Object.values(settings).flatMap(({ click }) => click?.action === 'toggle' && click.target ? [click.target] : []))
  function inserted(parent: Tree.ParentNode, target: string, position: ElementPlacement['position'], group?: string) {
    const fragment = parseFragment(insert?.(target, position) ?? '')
    visit(fragment, group, parent)
    for (const child of fragment.childNodes) child.parentNode = parent
    return fragment.childNodes
  }
  function visit(parent: Tree.ParentNode, group?: string, siblingHost: Tree.ParentNode = parent) {
    parent.childNodes = parent.childNodes.flatMap((node) => {
      if (!isElement(node)) return [node]
      const id = attr(node, 'data-element-key')
      const slot = attr(node, 'data-element-slot')
      const zone = attr(node, 'data-element-zone')
      const inner = node.childNodes.filter(isElement).find((child) => attr(child, 'data-element-layout-target') !== undefined)
      const config = id ? settings[id] : undefined
      const ownGroup = attr(node, 'data-element-group') ?? group
      if (config?.removed || (config?.hidden && !preview && !toggleTargets.has(attr(node, 'id') ?? config.anchor ?? ''))) return []
      if (id && preview) {
        set(node, 'data-studio-element', id)
        if (ownGroup) set(node, 'data-studio-group', ownGroup)
      }
      node.attrs = node.attrs.filter(({ name }) => !['data-element-key', 'data-element-slot', 'data-element-zone', 'data-element-layout-target'].includes(name) &&
        (preview || !['data-element-binding', 'data-element-label', 'data-element-group', 'data-element-owner'].includes(name)))
      if (config) {
        if (config.hidden) set(node, 'hidden', '')
        styles(node, config, picture)
        if (config.anchor && !attr(node, 'id')) set(node, 'id', config.anchor)
        if (config.animationSequence) set(node, 'data-animation-sequence', String(config.animationSequence))
        if (config.animationOrder !== undefined) set(node, 'data-animation-order', String(config.animationOrder))
        if (config.exitAnimation) {
          set(node, 'data-element-exit', config.exitAnimation)
          if (config.exitDuration) set(node, 'data-element-exit-duration', String(config.exitDuration))
        }
        if (config.animation && config.animation !== 'default') {
          set(node, 'data-element-animation', config.animation)
          const followsScroll = ['scroll-fill','scroll-read','scroll-scale'].includes(config.animation)
          set(node, 'data-element-trigger', followsScroll ? 'scroll' : config.trigger ?? 'scroll')
          if (config.animationOffset) set(node, 'data-animation-offset', String(config.animationOffset))
          if (followsScroll && config.animationScrollRange) set(node, 'data-animation-scroll-range', String(config.animationScrollRange))
          if (config.animationEdge) set(node, 'data-animation-edge', config.animationEdge)
          if (config.animation === 'rotate-word' && config.animationWords?.length) {
            set(node, 'data-animation-words', config.animationWords.map((word) => word.replace(/[\r\n]/g, ' ')).join('\n'))
          }
          for (const device of layoutDevices) {
            if (config.animationDevices?.[device] === false) set(node, 'data-animation-off-' + device, '')
          }
          if (!followsScroll && config.trigger === 'click' && !['a', 'button', 'input', 'summary'].includes(node.tagName) && attr(node, 'tabindex') === undefined) {
            set(node, 'tabindex', '0')
          }
        }
        if (config.mobile === false) set(node, 'data-hide-mobile', '')
        if (config.tablet === false) set(node, 'data-hide-tablet', '')
        if (config.desktop === false) set(node, 'data-hide-desktop', '')
        if (config.mobileWidth) set(node, 'data-element-fullwidth', '')
        if (config.button) set(node, 'data-button-variant', config.button)
        if (config.link !== undefined && node.tagName === 'a' && (!config.link || config.link.startsWith('#') || isHttpsLink(config.link))) {
          if (config.link) set(node, 'href', config.link)
          else node.attrs = node.attrs.filter(({ name }) => name !== 'href')
          node.attrs = node.attrs.filter(({ name }) => !['data-page', 'data-anchor', 'download'].includes(name))
        }
        if (config.text !== undefined && attr(node, 'data-element-text') !== undefined) {
          const text = node.childNodes.find((child): child is Tree.TextNode => child.nodeName === '#text' && 'value' in child && !!child.value.trim())
          if (text) text.value = config.text
          else node.childNodes.unshift({ nodeName: '#text', value: config.text, parentNode: node })
        }
        if (attr(node, 'data-dock-fixed') === undefined) {
          for (const key of ['sticky','transparent'] as const) {
            if (config.navbar?.[key] !== undefined) set(node, 'data-catalog-nav-' + key, String(config.navbar[key]))
          }
        }
        if (config.pageSize !== undefined) set(node, 'data-catalog-size', String(config.pageSize))
        if (config.autoplay !== undefined) set(node, 'data-carousel-auto', String(config.autoplay))
        if (config.interval !== undefined) set(node, 'data-carousel-interval', String(config.interval))
        if (config.loop !== undefined) set(node, 'data-carousel-loop', String(config.loop))
        if (config.controls !== undefined) set(node, 'data-carousel-controls', String(config.controls))
        applyInteraction(node, config, pageLink)
        const layout = config.layout
        if (layout?.horizontal) set(node, 'data-position-x', layout.horizontal)
        if (layout?.vertical) set(node, 'data-position-y', layout.vertical)
        if (layout?.arrangement && canContain(node)) set(inner ?? node, 'data-arrangement', layout.arrangement)
        if (layout?.contentHorizontal) set(inner ?? node, 'data-content-x', layout.contentHorizontal)
        if (layout?.contentVertical) set(inner ?? node, 'data-content-y', layout.contentVertical)
        if (layout?.wrap !== undefined) set(inner ?? node, 'data-content-wrap', String(layout.wrap))
        if (layout?.gap !== undefined) set(inner ?? node, 'data-layout-gap', '')
      }
      node.attrs = node.attrs.filter(({ name }) => name !== 'data-element-text')
      if (id && id !== 'nav' && inner && insert && canContain(node)) {
        for (const child of parseFragment(insert(id, 'inside')).childNodes) defaultTreeAdapter.appendChild(inner, child)
      }
      visit(node, ownGroup)
      if (slot && insert) node.childNodes.push(...inserted(node, slot, 'inside', ownGroup))
      if (id && !inner && insert && canContain(node)) node.childNodes.push(...inserted(node, id, 'inside', ownGroup))
      const arrangement = attr(node, 'data-arrangement')
      if (arrangement === 'positions' || (zone && !arrangement)) zoneChildren(node, zone === 'navbar' ? 'left' : 'center')
      const region = parent === root && (node.tagName === 'header' || node.tagName === 'footer') ? node.tagName : undefined
      const acceptsSiblings = ('tagName' in siblingHost && siblingContainers.has(siblingHost.tagName)) || (parent === root && node.tagName === 'section')
      if (id && insert && (acceptsSiblings || region)) {
        const left = inserted(siblingHost, id, 'left', ownGroup)
        const right = inserted(siblingHost, id, 'right', ownGroup)
        const above = inserted(siblingHost, id, 'above', ownGroup)
        const below = inserted(siblingHost, id, 'below', ownGroup)
        if (left.length || right.length || above.length || below.length) {
          const row = left.length || right.length
            ? groupBox('element-placement-row', [
              ...(left.length ? [groupBox('element-placement-side', left)] : []),
              groupBox('element-placement-target', [node]),
              ...(right.length ? [groupBox('element-placement-side', right)] : []),
            ]) : node
          const box = groupBox('element-placement', [...above, row, ...below])
          box.parentNode = parent
          if (region) set(box, 'data-site-region', region)
          for (const key of ['data-position-x', 'data-position-y', 'data-position-default-x',
            ...layoutDevices.flatMap((device) => [`data-${device}-position-x`, `data-${device}-position-y`])]) {
            const value = attr(node, key)
            if (value) set(box, key, value)
          }
          const positions = attr(node, 'style')?.split(';').filter((value) =>
            /^--(?:desktop|tablet|phone)-(?:item-[xy]|margin-(?:start|end|top|bottom)):/.test(value))
          if (positions?.length) set(box, 'style', positions.join(';'))
          return [...inserted(siblingHost, id, 'before', ownGroup), box, ...inserted(siblingHost, id, 'after', ownGroup)]
        }
      }
      if (id && insert && acceptsSiblings) {
        return [...inserted(siblingHost, id, 'before', ownGroup), node, ...inserted(siblingHost, id, 'after', ownGroup)]
      }
      return [node]
    })
  }
  visit(root, rootGroup)
  return serialize(root)
}

function applyInteraction(node: Tree.Element, config: ElementOptions, pageLink?: PageLink) {
  const { hover, click } = config
  for (const [state, colors] of Object.entries(config.stateStyles ?? {})) {
    for (const [property, color] of Object.entries(colors ?? {})) if (color) set(node, 'data-style-' + state + '-' + property, '')
  }
  if (hover) {
    set(node, 'data-hover-config', '')
    if (hover.effect && hover.effect !== 'default') set(node, 'data-hover-effect', hover.effect)
    if (hover.effect === 'arrow-nudge' || hover.effect === 'icon-morph' || hover.effect === 'icon-draw') {
      const children = node.childNodes.filter(isElement)
      const decorativeIcon = children.find((child) => attr(child, 'data-library-rail-icon') !== undefined)
      const decorativeGlyph = children.flatMap((child) => {
        const glyph = child.childNodes[0]
        return child.tagName === 'span' && attr(child, 'aria-hidden') === 'true' && child.childNodes.length === 1 &&
          glyph && 'value' in glyph ? [{ child, glyph: glyph.value.trim() }] : []
      })
      const menu = [...children, ...children.flatMap((child) => child.childNodes.filter(isElement))]
        .find((child) => attr(child, 'class')?.split(/\s+/).includes('pf-menu-toggle'))
      const control = hover.effect === 'icon-morph' && menu ? menu : node
      if (['a','button'].includes(control.tagName) || attr(control, 'data-element-linkable') !== undefined) {
        if (hover.effect === 'arrow-nudge') {
          const symbol = decorativeGlyph.find(({ glyph }) => ['→','←','↑','↓','↗','⬈'].includes(glyph))
          const existingArrow = children.find((child) => attr(child, 'class')?.split(/\s+/).includes('builder-horizontal-arrow'))
            ?? symbol?.child
          if (existingArrow) {
            const direction = symbol?.glyph === '←' ? 'back' : symbol?.glyph === '↑' ? 'up' : symbol?.glyph === '↓' ? 'down'
              : ['↗','⬈'].includes(symbol?.glyph ?? '') ? 'diagonal' : ''
            set(existingArrow, 'data-nudge-arrow', direction)
          }
          else addControlArt(control, '<svg data-nudge-arrow aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M4 12h14m-5-5 5 5-5 5"/></svg>')
        } else if (hover.effect === 'icon-morph') {
          if (menu) menu.childNodes = menu.childNodes.filter((child) => !isElement(child) || attr(child, 'aria-hidden') !== 'true')
          if (!menu && decorativeIcon) set(decorativeIcon, 'data-morph-original', '')
          set(control, 'data-morph-control', hover.morphIcon ?? 'menu')
          if (menu) set(control, 'data-morph-expanded-only', '')
          addControlArt(control, '<svg data-morph-icon aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M5 12h14"/><path d="M5 12h14"/></svg>')
        } else {
          const icon = decorativeGlyph.find(({ child, glyph }) => child === decorativeIcon || Object.hasOwn(drawableIcons, glyph))
          if (icon) {
            const path = Object.hasOwn(drawableIcons, icon.glyph) ? drawableIcons[icon.glyph] : undefined
            if (path) {
              icon.child.childNodes = []
              addControlArt(icon.child, `<svg data-draw-icon aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="${path}"/></svg>`)
            } else set(icon.child, 'data-draw-glyph', '')
          }
        }
      }
    }
    if (hover.effect === 'magnify' && hover.magnification) set(node, 'data-magnification', String(hover.magnification))
    if (hover.color) set(node, 'data-hover-color', '')
    if (hover.background) set(node, 'data-hover-background', '')
    if (hover.border) set(node, 'data-hover-border', '')
  }
  if (click?.feedback && click.feedback !== 'default') set(node, 'data-click-feedback', click.feedback)
  const linkable = node.tagName === 'span' && attr(node, 'data-element-linkable') !== undefined
  if (!click?.action || click.action === 'default' || (!linkable && !['a', 'button'].includes(node.tagName)) || attr(node, 'type') === 'submit') return

  node.attrs = node.attrs.filter(({ name }) => ![
    'href', 'target', 'rel', 'download', 'data-page', 'data-anchor', 'disabled', 'aria-disabled', 'aria-current', 'type',
    'data-cl-dialog-open', 'data-catalog-open', 'aria-haspopup', 'data-cl-active-section',
  ].includes(name) && !(linkable && name === 'role'))
  if (click.action === 'scroll' || click.action === 'link' || click.action === 'page') {
    node.nodeName = node.tagName = 'a'
    if (click.action === 'scroll' && click.target) set(node, 'href', '#' + click.target)
    if (click.action === 'page' && click.page) {
      const anchor = click.target || 'content'
      const link = pageLink?.(click.page, anchor)
      if (link) {
        set(node, 'href', link.href)
        if (link.previewPage) {
          set(node, 'data-page', link.previewPage)
          set(node, 'data-anchor', anchor)
        }
      }
    }
    if (click.action === 'link' && isHttpsLink(config.link ?? '')) {
      set(node, 'href', config.link!)
      if (click.newTab) {
        set(node, 'target', '_blank')
        set(node, 'rel', 'noopener noreferrer')
      }
    }
    return
  }
  node.nodeName = node.tagName = 'button'
  set(node, 'type', 'button')
  set(node, 'data-click-action', click.action)
  if (click.action === 'copy') set(node, 'data-click-text', click.text ?? '')
  if (click.action === 'toggle' && click.target) {
    set(node, 'aria-controls', click.target)
    set(node, 'data-click-target', click.target)
  }
}

function addControlArt(control: Tree.Element, markup: string) {
  for (const icon of parseFragment(markup).childNodes) {
    icon.parentNode = control
    control.childNodes.push(icon)
  }
}

export function readElementEntries(html: string): ElementEntry[] {
  const root = parseFragment(html)
  const entries: ElementEntry[] = []
  function visit(node: Tree.ParentNode, parent?: string, sharedCatalog = false) {
    for (const child of node.childNodes.filter(isElement)) {
      const id = attr(child, 'data-studio-element')
      const kind = attr(child, 'data-component') as ElementKind | undefined
      const shared = sharedCatalog || attr(child, 'data-shared-catalog') !== undefined
      if (id && kind && Object.hasOwn(elementLibrary, kind)) {
        const label = attr(child, 'data-element-label') ?? elementLibrary[kind]
        entries.push({ id, kind, label, group: attr(child, 'data-studio-group'), parent,
          binding: attr(child, 'data-element-binding'), owner: attr(child, 'data-element-owner'),
          canPlaceBeside: ('tagName' in node && siblingContainers.has(node.tagName)) || child.tagName === 'header' || child.tagName === 'footer',
          canContain: canContain(child), ...(shared ? { sharedCatalog: true } : {}) })
      }
      visit(child, id ?? parent, shared)
    }
  }
  visit(root)
  return entries
}
