import { diffLines } from 'diff'
import { normalizeSource } from './source-overrides'

type Edit = { start: number; end: number; text: string }

function changes(base: string, next: string): Edit[] | undefined {
  const parts = diffLines(base, next, { timeout: 300 })
  if (!parts) return undefined
  const result: Edit[] = []
  let offset = 0
  let pending: Edit | undefined
  for (const part of parts) {
    if (!part.added && !part.removed) {
      if (pending) result.push(pending)
      pending = undefined
      offset += part.value.length
    } else {
      pending ??= { start: offset, end: offset, text: '' }
      if (part.removed) {
        offset += part.value.length
        pending.end = offset
      } else pending.text += part.value
    }
  }
  if (pending) result.push(pending)
  return result
}

export function mergeSource(baseline: string, generated: string, manual: string): string | undefined {
  const base = normalizeSource(baseline)
  const first = changes(base, normalizeSource(generated))
  const second = changes(base, normalizeSource(manual))
  if (!first || !second) return undefined
  const ordered = [...first, ...second].sort((a, b) => a.start - b.start || a.end - b.end)
  let result = ''
  let offset = 0
  let previous: Edit | undefined
  for (const edit of ordered) {
    if (previous && previous.start === edit.start && previous.end === edit.end && previous.text === edit.text) continue
    if (edit.start < offset || (previous?.start === edit.start && previous.end === edit.end)) return undefined
    result += base.slice(offset, edit.start) + edit.text
    offset = edit.end
    previous = edit
  }
  return result + base.slice(offset)
}
