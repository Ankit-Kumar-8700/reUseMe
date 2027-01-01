import { branch, formKinds, ownerId } from '../catalog/builder/model'
import { creatorInsertableKinds, developerInsertableKinds, photographyInsertableKinds, portfolioInsertableKinds, resumeInsertableKinds,
  type ElementEntry, type ElementPlacement, type InsertableKind } from '../catalog/elements/model'
import { personalLayer } from './personal-layout'
import { resumeSections } from '../catalog/resume/model'
import type { Project } from './project'

const kinds: Record<string, readonly string[]> = {
  creator: creatorInsertableKinds, developer: developerInsertableKinds, photography: photographyInsertableKinds,
  portfolio: portfolioInsertableKinds, resume: resumeInsertableKinds,
}
const fixedRegions = new Set(['creator-navigation','creator-footer','developer-navigation','developer-footer','photo-navigation','photo-footer'])

export function isPersonalSection(project: Project, id: string) {
  return !!(project.portfolio?.sections.some(({ key }) => 'section-' + key === id) ||
    project.resume && resumeSections.some((key) => 'section-' + key === id))
}

function reordered<T extends string>(order: readonly T[], id: string, target: string, position: 'above' | 'below') {
  const from = order.findIndex((key) => 'section-' + key === id)
  if (from === -1 || id === target || !order.some((key) => 'section-' + key === target)) return order
  const next = order.filter((_, index) => index !== from)
  const to = next.findIndex((key) => 'section-' + key === target)
  next.splice(to + (position === 'below' ? 1 : 0), 0, order[from])
  return next
}

export function placePersonalElement(project: Project, entries: ElementEntry[], page: string, item: { id: string; kind?: InsertableKind },
  placement?: ElementPlacement) {
  const layer = personalLayer(project)
  if (!layer) return project
  const { key, model } = layer
  const nodes = model.insertedElements ?? []
  const edits = model.elementEdits ?? {}
  const source = nodes.find(({ id }) => id === item.id)
  if (!item.kind && isPersonalSection(project, item.id)) {
    if (!placement || (placement.position !== 'above' && placement.position !== 'below') || edits[item.id]?.locked ||
        edits[placement.target]?.locked || !entries.some(({ id }) => id === placement.target)) return project
    if (project.portfolio) {
      const sections = project.portfolio.sections
      if (sections.some(({ key, locked }) => locked && (item.id === 'section-' + key || placement.target === 'section-' + key))) return project
      const order = sections.map(({ key }) => key)
      const next = reordered(order, item.id, placement.target, placement.position)
      return next === order ? project : { ...project, portfolio: { ...project.portfolio,
        sections: next.map((key) => sections.find((section) => section.key === key)!) } }
    }
    if (project.resume) {
      const order = project.resume.sectionOrder ?? resumeSections
      const next = reordered(order, item.id, placement.target, placement.position)
      return next === order ? project : { ...project, resume: { ...project.resume, sectionOrder: [...next] } }
    }
  }
  if ((!source && (!item.kind || !kinds[key].includes(item.kind) || nodes.length >= 100)) ||
    (source && (fixedRegions.has(source.id) || edits[source.id]?.locked || edits[source.id]?.removed || edits[source.id]?.hidden))) return project
  const family = branch(nodes, item.id)
  const indexed = new Map(entries.map((entry) => [entry.id, entry]))
  const nativeNodes = new Map(nodes.map((node) => [node.id, node]))
  const sourceOwners = new Set<string>()
  for (let owner = ownerId(source) ?? indexed.get(item.id)?.parent; owner && !sourceOwners.has(owner);
    owner = ownerId(nativeNodes.get(owner)) ?? indexed.get(owner)?.parent) {
    if (edits[owner]?.locked || edits[owner]?.hidden || edits[owner]?.removed) return project
    sourceOwners.add(owner)
  }
  const containsForm = [...family].some((id) => (formKinds as readonly string[]).includes(nativeNodes.get(id)?.kind ?? item.kind ?? ''))
  const target = placement && indexed.get(placement.target)
  if (placement && !target) return project
  let ancestor = target
  const visited = new Set<string>()
  let shared = !!source?.placement?.shared
  while (ancestor && !visited.has(ancestor.id)) {
    const { id } = ancestor
    if (family.has(id) || edits[id]?.locked || edits[id]?.removed || edits[id]?.hidden) return project
    if (containsForm && (formKinds as readonly string[]).includes(ancestor.kind) &&
      (ancestor !== target || placement?.position === 'inside')) return project
    visited.add(id)
    shared ||= fixedRegions.has(id) || !!nativeNodes.get(id)?.placement?.shared ||
      ['navigation','footer','profile'].includes(ancestor.group ?? '')
    const owner = ownerId(nativeNodes.get(id)) ?? ancestor.parent
    ancestor = owner ? indexed.get(owner) : undefined
  }
  const entry = { id: item.id, kind: source?.kind ?? item.kind!, page,
    ...(placement ? { placement: { ...placement, ...(shared ? { shared: true } : {}) } } : {}) }
  const insertedElements = source ? nodes.map((node) => node.id === item.id ? entry
    : family.has(node.id) ? { ...node, page } : node) : [...nodes, entry]
  return { ...project, [key]: { ...model, insertedElements } }
}

export function personalReferences(project: Project, entries: ElementEntry[], id: string) {
  const layer = personalLayer(project)
  if (!layer) return []
  const { model } = layer
  const nodes = model.insertedElements ?? []
  const edits = model.elementEdits ?? {}
  const family = branch(nodes, id)
  const anchors = new Set([...family].flatMap((item) => [item, edits[item]?.anchor, 'pf-' + item.replace(/^section-/, ''),
    'cv-' + item.replace(/^section-/, '')].filter((anchor): anchor is string => !!anchor)))
  const labels = new Map(entries.map((entry) => [entry.id, entry.label]))
  const found = [...Object.entries(edits).flatMap(([key, options]) => !family.has(key) && options.click?.target &&
    anchors.has(options.click.target) ? [labels.get(key) ?? key] : [])]
  if ('content' in model) {
    for (const [key, content] of Object.entries(model.content)) {
      if (!family.has(key) && [content.url?.replace(/^#/, ''), content.dialogTarget].some((target) => !!target && anchors.has(target))) {
        found.push(labels.get(key) ?? content.title ?? key)
      }
    }
  }
  return [...new Set(found)]
}
