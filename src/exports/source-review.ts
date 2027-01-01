import type { ExportStack } from './export-stacks'
import { activeOverrides, overrideStatus, type SourceFiles, type SourceOverride } from '../project/source-overrides'
import type { FileIssue } from './file-checks'

export interface SourceReview {
  files: SourceFiles
  errors: string[]
  warnings: string[]
  conflicts: string[]
  fileIssues?: FileIssue[]
}

function checkDependencyLock(files: SourceFiles, issues: SourceReview) {
  const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
  try {
    const manifest: unknown = JSON.parse(files['package.json'])
    const lock = JSON.parse(files['package-lock.json'])
    if (!record(manifest) || !record(lock?.packages?.[''])) throw new Error()
    const locked = lock.packages['']
    for (const key of ['dependencies', 'devDependencies', 'optionalDependencies'] as const) {
      const declared = manifest[key] ?? {}
      const expected = locked[key] ?? {}
      if (!record(declared) || !record(expected) || Object.entries(declared).some(([name, value]) =>
        typeof value !== 'string' || value !== expected[name]) || Object.keys(declared).length !== Object.keys(expected).length) {
        issues.errors.push(`package.json and package-lock.json disagree on ${key}. Keep their dependency declarations in sync.`)
      }
    }
  } catch {
    issues.errors.push('package.json and package-lock.json must contain a manifest and a matching root lock entry.')
  }
}

export async function reviewSourceOverrides(
  stack: ExportStack, generated: SourceFiles, overrides: SourceOverride[],
): Promise<SourceReview> {
  const active = activeOverrides(stack, overrides)
  const review: SourceReview = { files: { ...generated }, errors: [], warnings: [], conflicts: [] }
  if (!active.length) return review
  const { sourceDiagnostics, sourceLanguage, useSyntaxParser } = await import('./source-languages')
  for (const override of active) {
    const status = overrideStatus(override, generated)
    if (status !== 'edited') {
      review.conflicts.push(override.path)
      review.errors.push(status === 'missing'
        ? `${override.path} is no longer generated. Copy your edits, remove the override, or restore the file in the visual editor.`
        : `${override.path} has generated changes. Review the diff and keep your override or use the generated file.`)
      continue
    }
    review.files[override.path] = override.contents
    const language = useSyntaxParser(stack, override.path) ? await sourceLanguage(override.path) : undefined
    const diagnostics = sourceDiagnostics(stack, override.path, override.contents, language)
    if (diagnostics.length > 0) {
      const line = override.contents.slice(0, diagnostics[0].from).split('\n').length
      const issue = `${override.path}, line ${line}. ${diagnostics[0].message}`
      if (override.path.endsWith('.json')) review.errors.push(issue)
      else review.warnings.push(issue)
    }
  }
  if (active.some(({ path }) => path === 'package.json' || path === 'package-lock.json') &&
      !review.conflicts.some((path) => path === 'package.json' || path === 'package-lock.json')) {
    checkDependencyLock(review.files, review)
  }
  review.warnings.push('Source overrides are included in your ZIP. Studio does not run them. Follow the README to verify your changes locally.')
  return review
}
