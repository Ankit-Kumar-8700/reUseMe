import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import type { Project } from '../project/project'
import { pageFile } from '../project/layout'
import { builderPageDesign, builderPalette, builderVisitorPalettes } from '../catalog/builder/model'
import { contrastRatio } from '../catalog/elements/themes'
import { renderSite, siteAssets } from './export'

export type ProjectDiagnostic = { message: string; page: string; anchor?: string }

const localOrigin = 'https://export.invalid'
const headings = /^h([1-6])$/
const attribute = (node: Tree.Element, name: string) => node.attrs.find((entry) => entry.name === name)?.value

export function projectDiagnostics(project: Project): ProjectDiagnostic[] {
  const assets = siteAssets(project)
  const paths = new Set(assets.values())
  const pages = new Map(project.layout.pages.map((page) => {
    const file = pageFile(project.layout, page)
    const tree = parse(renderSite(project, { pageId: page.id, assets }))
    const elements: Tree.Element[] = []
    function visit(node: Tree.Node) {
      if ('tagName' in node) elements.push(node)
      if ('childNodes' in node) node.childNodes.forEach(visit)
    }
    visit(tree)
    const ids = new Set(elements.flatMap((node) => attribute(node, 'id') ?? []))
    return [file, { page, elements, ids }] as const
  }))
  const issues: ProjectDiagnostic[] = []
  for (const [file, { page, elements }] of pages) {
    const seen = new Set<string>()
    const labels = new Set(elements.filter(({ tagName }) => tagName === 'label').flatMap((node) => attribute(node, 'for') ?? []))
    function warn(message: string, node?: Tree.Element) {
      let parent: Tree.Node | undefined = node
      let anchor
      while (parent && !anchor) {
        if ('tagName' in parent) anchor = attribute(parent, 'id')
        parent = 'parentNode' in parent ? parent.parentNode ?? undefined : undefined
      }
      const key = JSON.stringify([message, anchor])
      if (seen.has(key)) return
      seen.add(key)
      issues.push({ message, page: page.id, anchor })
    }
    const primary = elements.filter(({ tagName }) => tagName === 'h1')
    if (primary.length !== 1) warn(primary.length ? 'Use a single main heading on this page.' : 'Add a main heading to this page.')
    let level = 0
    const ids = new Set<string>()
    for (const node of elements) {
      const id = attribute(node, 'id')
      if (id && ids.has(id)) warn(`This page repeats the anchor “${id}”.`, node)
      if (id) ids.add(id)
      const heading = headings.exec(node.tagName)
      if (heading) {
        const next = Number(heading[1])
        if (level && next > level + 1) warn(`Heading order jumps from H${level} to H${next}.`, node)
        level = next
      }
      if (node.tagName === 'img' && (attribute(node, 'alt') === undefined || attribute(node, 'data-image-alt-needed') !== undefined)) {
        warn('Add alt text, or mark this image as decorative.', node)
      }
      const src = attribute(node, 'src') ?? attribute(node, 'data-viewport-image')
      if (node.tagName === 'img' && src) {
        try {
          const url = new URL(src, `${localOrigin}/${file}`)
          const path = url.pathname.slice(1)
          if (url.origin === localOrigin && path.startsWith('assets/') && !paths.has(path)) warn(`Image asset is missing at ${path}.`, node)
          if (attribute(node, 'data-external-image') !== undefined) warn('This image loads from an external host and is not bundled.', node)
        } catch { warn('This image has an invalid source.', node) }
      }
      if (['input','select','textarea'].includes(node.tagName) && attribute(node, 'type') !== 'hidden' &&
          !attribute(node, 'aria-label') && !attribute(node, 'aria-labelledby') && (!id || !labels.has(id))) {
        let ancestor = node.parentNode
        while (ancestor && (!('tagName' in ancestor) || ancestor.tagName !== 'label')) {
          ancestor = 'parentNode' in ancestor ? ancestor.parentNode : null
        }
        if (!ancestor) warn('Give this form control a visible or accessible label.', node)
      }
      const href = node.tagName === 'a' && attribute(node, 'href')
      if (href && !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href) && !node.attrs.some(({ name }) => name === 'download')) {
        try {
          const url = new URL(href, `${localOrigin}/${file}`)
          const target = pages.get(url.pathname.slice(1) || 'index.html')
          const hash = decodeURIComponent(url.hash.slice(1))
          if (!target) warn(`Link “${href}” points to a page outside this export.`, node)
          else if (hash && hash !== 'top' && !target.ids.has(hash)) warn(`Link target “${hash}” is missing.`, node)
        } catch { warn(`Link “${href}” is invalid.`, node) }
      }
    }
    if (project.builder) {
      const design = builderPageDesign(project.builder.appearance, page.design)
      const schemes = { page: { ...builderPalette(design), ...design.colors }, ...builderVisitorPalettes(design) }
      for (const [scheme, { ink, paper, surface }] of Object.entries(schemes)) {
        if (contrastRatio(ink, paper) < 4.5 || contrastRatio(ink, surface) < 4.5) {
          warn(`Review text contrast for the ${scheme} palette.`)
        }
      }
      const built = new Map(project.builder.insertedElements.map(({ id }) => [project.builder!.elementEdits[id]?.anchor || id, id]))
      const readable = new Set(['HEAD1','HEAD2','HEAD3','HEAD4','TEXT1','TEXT2','BTN1','BTN2','BTN3','BTN4','BTN5','BTN9'])
      for (const node of elements) {
        const id = built.get(attribute(node, 'id') || '')
        if (!id || !readable.has(attribute(node, 'data-component') || '')) continue
        const options = project.builder.elementEdits[id]
        if (!options || (!options.color && !options.background && !options.hover && !options.stateStyles)) continue
        if (options.backdrop || options.opacity !== undefined && options.opacity < 100) continue
        const simple = (value: string | undefined): value is string => !!value && /^#[0-9a-f]{6}$/i.test(value)
        const color = options.color ?? schemes.page.ink
        // Navigation buttons and themed cards may supply their backgrounds through stylesheet rules.
        const background = options.background ?? (node.tagName === 'button' || node.tagName === 'a' ? undefined : schemes.page.paper)
        const states = { normal: { color, background }, hover: options.hover, ...options.stateStyles }
        for (const [state, style] of Object.entries(states)) {
          if (!style || (state !== 'normal' && !style.color && !style.background)) continue
          const foreground = style.color ?? color
          const surface = style.background ?? background
          if (simple(foreground) && simple(surface) && contrastRatio(foreground, surface) < 4.5) {
            warn('Review text contrast in the ' + state + ' state.', node)
          }
        }
      }
    }
  }
  return issues
}
