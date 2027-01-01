import { z } from 'zod'
import { pageDesignSchema } from '../catalog/elements/model'
import { safeId } from './id'
export { safeId } from './id'

const pageSchema = z.strictObject({
  id: safeId,
  title: z.string().trim().min(1).max(80),
  slug: z.string().regex(/^(?!index$)[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),
  description: z.string().max(240),
  inNavigation: z.boolean(),
  articlePage: z.boolean().optional(),
  useProductSeo: z.boolean().optional(),
  design: pageDesignSchema.optional(),
})

export const layoutSchema = z.strictObject({
  home: safeId,
  pages: z.array(pageSchema).min(1).max(20),
}).superRefine(({ home, pages }, context) => {
  for (const key of ['id', 'slug'] as const) {
    if (new Set(pages.map((page) => page[key])).size !== pages.length) {
      context.addIssue({ code: 'custom', path: ['pages'], message: `Page ${key}s must be unique.` })
    }
  }
  if (!pages.some(({ id }) => id === home)) context.addIssue({ code: 'custom', path: ['home'], message: 'Choose a valid home page.' })
})

export type SiteLayout = z.infer<typeof layoutSchema>
export type SitePage = z.infer<typeof pageSchema>
export const defaultLayout: SiteLayout = {
  home: 'home',
  pages: [{ id: 'home', title: 'Home', slug: 'home', description: '', inNavigation: true }],
}

export function pageFile(layout: SiteLayout, page: SitePage): string {
  return page.id === layout.home ? 'index.html' : `pages/${page.slug}.html`
}

export function relativeSitePath(from: string, to: string): string {
  const fromFolders = from.split('/').slice(0, -1)
  const toParts = to.split('/')
  while (fromFolders.length && toParts.length > 1 && fromFolders[0] === toParts[0]) {
    fromFolders.shift()
    toParts.shift()
  }
  return '../'.repeat(fromFolders.length) + toParts.join('/')
}

export function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function uniqueSlug(layout: SiteLayout, value: string): string {
  const base = slugify(value).slice(0, 48).replace(/-$/, '') || 'page'
  const used = new Set(['index', ...layout.pages.map(({ slug }) => slug)])
  let candidate = base
  for (let suffix = 2; used.has(candidate); suffix++) candidate = `${base}-${suffix}`
  return candidate
}

export function itemPageId(prefix: string, id: string) {
  const value = prefix + id
  if (value.length <= 66) return value
  let hash = 2166136261
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619)
  return value.slice(0, 55) + '-' + (hash >>> 0).toString(36)
}

export function itemPages(layout: SiteLayout, prefix: string, items: readonly { id: string; name: string; description: string }[]) {
  return items.reduce((current, item) => {
    const id = itemPageId(prefix, item.id)
    if (current.pages.length >= 20 || current.pages.some((page) => page.id === id)) return current
    const title = item.name.trim().slice(0, 80) || 'Untitled project'
    return { ...current, pages: [...current.pages, {
      id, title, description: item.description.slice(0, 240), slug: uniqueSlug(current, 'Project ' + title), inNavigation: false,
    }] }
  }, layout)
}

export function newId(prefix: 'page' | 'template'): string {
  return `${prefix}-${crypto.randomUUID()}`
}

export function reorder<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items
  const next = [...items]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
