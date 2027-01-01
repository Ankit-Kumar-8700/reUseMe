import { z } from 'zod'
import { exportStacks, type ExportStack } from '../exports/export-stacks'

export const sourceFileLimit = 512 * 1024
export const sourcePath = z.string().min(1).max(240).refine(
  (path) => path.split('/').every((part) => /^[a-z0-9._-]+$/i.test(part) && part !== '.' && part !== '..'),
  'Use a relative source path with no traversal segments.',
)

const sourceOverride = z.object({
  stack: z.enum(exportStacks),
  path: sourcePath,
  baseline: z.string().max(sourceFileLimit),
  contents: z.string().max(sourceFileLimit),
})

export const sourceOverridesSchema = z.array(sourceOverride).max(80).superRefine((overrides, context) => {
  const seen = new Set<string>()
  let total = 0
  for (const [index, value] of overrides.entries()) {
    const key = `${value.stack}:${value.path}`
    if (seen.has(key)) context.addIssue({ code: 'custom', path: [index, 'path'], message: 'Duplicate source override.' })
    seen.add(key)
    total += value.baseline.length + value.contents.length
  }
  if (total > 4 * 1024 * 1024) context.addIssue({ code: 'custom', message: 'Saved source overrides exceed the project limit of four million characters.' })
})

export type SourceOverride = z.infer<typeof sourceOverride>
export type SourceFiles = Record<string, string>
export type OverrideStatus = 'edited' | 'changed' | 'missing'
export const normalizeSource = (text: string) => text.replace(/\r\n?/g, '\n')
export const sourceFile = (files: SourceFiles, path: string): string | undefined =>
  Object.hasOwn(files, path) ? files[path] : undefined

export function overrideStatus(override: SourceOverride, files: SourceFiles): OverrideStatus {
  const generated = sourceFile(files, override.path)
  if (generated === undefined) return 'missing'
  const latest = normalizeSource(generated)
  return latest !== normalizeSource(override.baseline) && latest !== normalizeSource(override.contents) ? 'changed' : 'edited'
}

export function activeOverrides(stack: ExportStack, overrides: SourceOverride[]) {
  return overrides.filter((entry) => entry.stack === stack)
}

export function sourceOverrideAt(stack: ExportStack, path: string, overrides: SourceOverride[]) {
  return overrides.find((entry) => entry.stack === stack && entry.path === path)
}

export function withoutSourceOverride(stack: ExportStack, path: string, overrides: SourceOverride[]) {
  return overrides.filter((entry) => entry.stack !== stack || entry.path !== path)
}

export function saveSourceOverride(
  stack: ExportStack, path: string, text: string, generated: string | undefined, overrides: SourceOverride[],
) {
  const contents = normalizeSource(text)
  const current = generated === undefined ? undefined : normalizeSource(generated)
  const existing = sourceOverrideAt(stack, path, overrides)
  if (existing?.contents === contents || (existing === undefined && current === undefined)) return overrides
  const rest = withoutSourceOverride(stack, path, overrides)
  if (contents === current) return existing ? rest : overrides
  const baseline = existing?.baseline ?? current!
  return [...rest, { stack, path, baseline, contents }]
}

export function acceptSourceOverride(stack: ExportStack, path: string, generated: string, overrides: SourceOverride[]) {
  return overrides.map((override) => override.stack === stack && override.path === path
    ? { ...override, baseline: normalizeSource(generated) } : override)
}
