import type { ElementPlacement } from '../elements/model'
import { branch, formKinds, ownerId, type Builder } from './model'

function available(builder: Builder, id: string, visibleOnly: boolean) {
  const settings = builder.elementEdits[id]
  return !settings?.locked && !settings?.removed && !(visibleOnly && settings?.hidden)
}

export function placementAllowed(builder: Builder, ids: Set<string>, placement?: ElementPlacement, visibleOnly = false) {
  if (!placement) return true
  const byId = new Map(builder.insertedElements.map((node) => [node.id, node]))
  const target = byId.get(placement.target)
  if (!target || ids.has(target.id) || !available(builder, target.id, visibleOnly)) return false
  const hasForm = [...ids].some((id) => formKinds.some((kind) => byId.get(id)?.kind === kind))
  const visited = new Set<string>()
  let parent = placement.position === 'inside' ? target : byId.get(ownerId(target) ?? '')
  while (parent && !visited.has(parent.id)) {
    if (!available(builder, parent.id, visibleOnly) || (hasForm && formKinds.some((kind) => parent?.kind === kind))) return false
    visited.add(parent.id)
    parent = byId.get(ownerId(parent) ?? '')
  }
  return true
}

export function moveCanvasElement(builder: Builder, id: string, page: string, placement?: ElementPlacement, visibleOnly = false) {
  const byId = new Map(builder.insertedElements.map((item) => [item.id, item]))
  const node = byId.get(id)
  const ids = branch(builder.insertedElements, id)
  if (!node || !placementAllowed(builder, ids, placement, visibleOnly)) return builder
  const visited = new Set<string>()
  for (let current: typeof node | undefined = node; current && !visited.has(current.id); current = byId.get(ownerId(current) ?? '')) {
    if (!available(builder, current.id, visibleOnly)) return builder
    visited.add(current.id)
  }
  const moved = builder.insertedElements.map((item) => item.id === id ? { ...item, page, parent: undefined, placement }
    : ids.has(item.id) ? { ...item, page } : item)
  return { ...builder, insertedElements: moved }
}

export function referencesTo(builder: Builder, id: string) {
  const deleted = branch(builder.insertedElements, id)
  const anchors = new Set([...deleted].flatMap((key) => [key, builder.elementEdits[key]?.anchor].filter(Boolean)))
  const kinds = new Map(builder.insertedElements.map((node) => [node.id, node.kind]))
  return [...new Set([...Object.entries(builder.content).flatMap(([key, content]) => {
    if (deleted.has(key) || !kinds.has(key)) return []
    return [content.url?.startsWith('#') ? content.url.slice(1) : undefined, content.productRef, content.offerRef,
      content.hoursSource, content.dialogTarget, content.variantTarget, content.browseTarget, content.comparisonProduct]
      .some((target) => !!target && anchors.has(target)) ? [content.title || kinds.get(key)!] : []
  }), ...Object.entries(builder.elementEdits).flatMap(([key, options]) => {
    if (deleted.has(key) || !kinds.has(key)) return []
    return options.click?.target && anchors.has(options.click.target) ? [builder.content[key]?.title || kinds.get(key)!] : []
  })])]
}
