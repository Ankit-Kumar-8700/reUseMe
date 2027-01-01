import type { ElementOptions, InsertableKind } from '../elements/model'
import { newElementId, starterValue, type Builder, type BuilderContent } from './model'

export type SectionSpec = { kind: InsertableKind; value?: BuilderContent; children?: SectionSpec[]; key?: string; settings?: ElementOptions }
export const part = (kind: InsertableKind, value?: BuilderContent, children?: SectionSpec[], key?: string, settings?: ElementOptions): SectionSpec =>
  ({ kind, value, children, key, settings })

export function flatten(pages: Record<string, SectionSpec[]>): Builder {
  const model: Builder = { insertedElements: [], elementEdits: {}, content: {} }
  function add(spec: SectionSpec, page: string, parent?: string) {
    const id = spec.key ?? newElementId()
    model.insertedElements.push({ kind: spec.kind, id, page, parent })
    model.content[id] = { ...starterValue(spec.kind), ...spec.value }
    if (spec.settings) model.elementEdits[id] = spec.settings
    for (const child of spec.children ?? []) add(child, page, id)
  }
  for (const [page, specs] of Object.entries(pages)) for (const spec of specs) add(spec, page)
  return model
}
