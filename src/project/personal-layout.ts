import { creatorDesign } from '../catalog/creator/template'
import { developerDesign } from '../catalog/developer/template'
import { photographyDesign } from '../catalog/photography/template'
import { portfolioDesign, portfolioProjectPrefix } from '../catalog/portfolio/template'
import { resumeDesign, resumeProjectPrefix } from '../catalog/resume/template'
import { ownerId } from '../catalog/builder/model'
import type { ElementOptions, InsertedElement } from '../catalog/elements/model'
import type { Photography } from '../catalog/photography/model'
import { itemPages, pageFile, uniqueSlug, type SiteLayout } from './layout'
import type { Project } from './project'

export function personalLayer(project: Project) {
  const key: keyof typeof templates | undefined = project.creator ? 'creator' : project.developer ? 'developer' : project.photography ? 'photography'
    : project.resume ? 'resume' : project.portfolio ? 'portfolio' : undefined
  return key && { key, model: project[key]! }
}

const templates = { creator: creatorDesign, developer: developerDesign, photography: photographyDesign,
  portfolio: portfolioDesign, resume: resumeDesign }

function routeMap(nodes: InsertedElement[] | undefined) {
  return Object.fromEntries((nodes ?? []).map(({ id, page }) => [id, page]))
}

type AnchorRenames = Record<string, { original: string; replacement: string }>

function collapseAnchors(nodes: InsertedElement[], settings: Record<string, ElementOptions> | undefined, used: Set<string>, home: string) {
  const edits = { ...settings }
  const anchors: AnchorRenames = {}
  const ordered = [...nodes].sort((first, second) => Number(second.page === home) - Number(first.page === home))
  for (const { id } of ordered) {
    const original = edits[id]?.anchor
    if (!original || original === id || edits[id]?.removed) continue
    if (!used.has(original)) {
      used.add(original)
      continue
    }
    let sequence = 2
    let replacement = original.slice(0, 57) + '-' + sequence
    while (used.has(replacement)) replacement = original.slice(0, 57) + '-' + ++sequence
    used.add(replacement)
    anchors[id] = { original, replacement }
    edits[id] = { ...edits[id], anchor: replacement }
  }
  return { edits: Object.keys(anchors).length ? edits : settings, anchors }
}

function restoreAnchors(settings: Record<string, ElementOptions> | undefined, anchors?: AnchorRenames) {
  if (!anchors || !settings) return settings
  const next = { ...settings }
  for (const [id, { original, replacement }] of Object.entries(anchors)) {
    if (next[id]?.anchor === replacement) next[id] = { ...next[id], anchor: original }
  }
  return next
}

export function collapsedRouteAnchor(project: Project, layer: 'native' | 'shared', page: string, hash: string) {
  const archive = project.personalPages
  if (!archive) return hash
  const anchors = layer === 'native' ? archive.nativeAnchors : archive.sharedAnchors
  return Object.entries(anchors ?? {}).find(([id, { original }]) => archive[layer][id] === page && original === hash)?.[1].replacement ?? hash
}

export function convertPersonalLayout(project: Project): Project {
  const layer = personalLayer(project)
  if (!layer) return project
  const { key, model } = layer
  const current = project.layout
  const home = current.pages.find(({ id }) => id === current.home)!
  const native = model.insertedElements ?? []
  const shared = project.builder?.insertedElements ?? []
  if (current.pages.length > 1) {
    const moveHome = (nodes: InsertedElement[]) => nodes.map((node) => ({ ...node, page: home.id }))
    const used = new Set(['top', 'content', ...[...native, ...shared].map(({ id }) => id)])
    const nativeLayout = collapseAnchors(native, model.elementEdits, used, home.id)
    const sharedLayout = collapseAnchors(shared, project.builder?.elementEdits, used, home.id)
    return { ...project, layout: { home: home.id, pages: [home] },
      personalPages: { layout: current, native: routeMap(native), shared: routeMap(shared),
        nativeAnchors: nativeLayout.anchors, sharedAnchors: sharedLayout.anchors },
      [key]: { ...model, elementEdits: nativeLayout.edits, insertedElements: moveHome(native) },
      builder: project.builder && { ...project.builder, elementEdits: sharedLayout.edits ?? {}, insertedElements: moveHome(shared) },
    }
  }
  const archive = project.personalPages
  const sample = templates[key](project, true)
  const sampleLayer = personalLayer(sample)
  const routes = archive?.layout.pages ?? sample.layout.pages.filter(({ inNavigation }) => inNavigation)
  let layout: SiteLayout = { home: home.id, pages: [home] }
  for (const page of routes.filter(({ id }) => id !== (archive?.layout.home ?? sample.layout.home) && id !== home.id)) {
    layout.pages.push({ ...page, slug: layout.pages.some(({ slug }) => slug === page.slug) ? uniqueSlug(layout, page.slug) : page.slug })
  }
  if (!archive) {
    if (project.portfolio) layout = itemPages(layout, portfolioProjectPrefix, project.portfolio.projects.map((item) => ({ ...item, description: item.problem })))
    if (project.resume) layout = itemPages(layout, resumeProjectPrefix, project.resume.projects)
  }
  const allowed = new Set(layout.pages.map(({ id }) => id))
  const baselines = routeMap(sampleLayer?.model.insertedElements)
  const chosen = archive?.native ?? baselines
  const byId = new Map(native.map((node) => [node.id, node]))
  function route(node: InsertedElement) {
    const seen = new Set<string>()
    let root = node
    while (ownerId(root) && !seen.has(root.id)) {
      seen.add(root.id)
      const parent = byId.get(ownerId(root)!)
      if (!parent) break
      root = parent
    }
    const page = chosen[root.id] ?? chosen[node.id]
    return page && allowed.has(page) ? page : home.id
  }
  let nextModel: typeof model = { ...model, elementEdits: restoreAnchors(model.elementEdits, archive?.nativeAnchors),
    insertedElements: native.map((node) => ({ ...node, page: route(node) })) }
  if (!archive && 'content' in model && sampleLayer && 'content' in sampleLayer.model) {
    const reference = sampleLayer.model
    const hasMainContent = native.some(({ id }) => byId.has(id) && baselines[id] && baselines[id] !== home.id)
    if (hasMainContent) {
      const defaults = reference.insertedElements.filter(({ id, page }) => !byId.has(id) && !allowed.has(page))
      const extraPages = sample.layout.pages.filter(({ id }) => !allowed.has(id) &&
        defaults.some(({ page }) => page === id) &&
        Object.entries(reference.content).some(([element, value]) => byId.has(element) && value.destinationPage === id))
      const extras = new Set(extraPages.slice(0, 20 - layout.pages.length).map(({ id }) => id))
      const added = defaults.filter(({ page }) => extras.has(page))
      if (native.length + added.length <= 100 && Object.keys(model.content).length + added.length <= 100) {
        for (const page of extraPages.filter(({ id }) => extras.has(id))) {
          layout.pages.push({ ...page, slug: uniqueSlug(layout, page.slug) })
        }
        const content = { ...model.content }
        for (const node of added) content[node.id] = reference.content[node.id]
        for (const node of native) {
          const target = reference.content[node.id]?.destinationPage
          const card = content[node.id]
          if (!target || !extras.has(target) || !card || card.url || card.destinationPage) continue
          content[node.id] = { ...card, destinationPage: target }
          const heading = added.find(({ page, kind }) => page === target && kind === 'HEAD1')
          if (heading) content[heading.id] = { ...content[heading.id], title: card.title ?? content[heading.id].title,
            text: card.body || card.text || content[heading.id].text }
        }
        nextModel = { ...nextModel, content, insertedElements: [...(nextModel.insertedElements ?? []), ...added] } as Photography
      }
    }
  }
  return { ...project, layout, personalPages: undefined, [key]: nextModel,
    builder: project.builder && { ...project.builder, elementEdits: restoreAnchors(project.builder.elementEdits, archive?.sharedAnchors) ?? {},
      insertedElements: shared.map((node) => ({
      ...node, page: archive?.shared[node.id] && allowed.has(archive.shared[node.id]) ? archive.shared[node.id] : home.id,
    })) },
  }
}

export function personalLayoutChanges(before: Project, after: Project) {
  const beforePages = before.layout.pages.map((page) => pageFile(before.layout, page))
  const afterPages = after.layout.pages.map((page) => pageFile(after.layout, page))
  const origin = routeMap(personalLayer(before)?.model.insertedElements)
  const added = afterPages.filter((path) => !beforePages.includes(path))
  const removed = beforePages.filter((path) => !afterPages.includes(path))
  const moved = personalLayer(after)?.model.insertedElements?.filter((node) => !ownerId(node) && origin[node.id] !== node.page)
    .map(({ id, page }) => ({ id, page: after.layout.pages.find((entry) => entry.id === page)?.title ?? page })) ?? []
  return { added, removed, moved }
}
