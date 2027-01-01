import { create } from 'zustand'
import { z } from 'zod'
import { exportStacks } from '../exports/export-stacks'
import { imageSchema } from './assets'
import { defaultLayout, itemPages, layoutSchema, safeId, type SitePage } from './layout'
import { sourceOverridesSchema } from './source-overrides'
import { portfolioSchema } from '../catalog/portfolio/model'
import { resumeSchema } from '../catalog/resume/model'
import { creatorSchema, developerSchema, photographySchema } from '../catalog/photography/model'
import { builderSchema } from '../catalog/builder/model'
import { sharedSiteDetailsSchema } from './site-details'

const siteAddress = z.union([z.literal(''), z.string().max(1500).refine((value) => {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !url.hash && !url.search
  } catch { return false }
}, 'Use an HTTP or HTTPS base URL without credentials, a query or a fragment.')])

const designSchema = z.strictObject({
  title: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(240),
  stack: z.enum(exportStacks),
  layout: layoutSchema,
  siteUrl: siteAddress,
  logo: imageSchema.optional(),
  favicon: imageSchema.optional(),
  details: sharedSiteDetailsSchema.optional(),
  personalPages: z.strictObject({
    layout: layoutSchema,
    native: z.record(safeId, safeId),
    shared: z.record(safeId, safeId),
    nativeAnchors: z.record(safeId, z.strictObject({ original: safeId, replacement: safeId })).optional(),
    sharedAnchors: z.record(safeId, z.strictObject({ original: safeId, replacement: safeId })).optional(),
  }).optional(),
  portfolio: portfolioSchema.optional(),
  resume: resumeSchema.optional(),
  photography: photographySchema.optional(),
  developer: developerSchema.optional(),
  creator: creatorSchema.optional(),
  builder: builderSchema.optional(),
})

const savedTemplateSchema = z.strictObject({
  id: safeId,
  name: z.string().trim().min(1).max(80),
  design: designSchema,
})

const librarySchema = z.array(savedTemplateSchema).max(30)
  .refine((items) => new Set(items.map(({ id }) => id)).size === items.length, 'Template IDs must be unique.')

export const projectSchema = designSchema.extend({
  version: z.literal(9),
  sourceOverrides: sourceOverridesSchema,
  templates: librarySchema,
})

export type Project = z.infer<typeof projectSchema>
export type SavedTemplate = z.infer<typeof savedTemplateSchema>

export const initialProject: Project = {
  version: 9,
  title: 'Untitled website',
  name: 'Your website',
  description: '',
  stack: 'html',
  layout: defaultLayout,
  siteUrl: '',
  sourceOverrides: [],
  templates: [],
}

export function saveTemplate(project: Project, name: string, id: string): Project {
  const existing = project.templates.some((item) => item.id === id)
  // Pick a project's design fields so source overrides and the library stay with the current project.
  const { title, name: siteName, description, stack, layout, logo, favicon, details, personalPages, portfolio, resume, photography, developer, creator, builder } = project
  const design = structuredClone({ title, name: siteName, description, stack, layout, logo, favicon, details, personalPages, portfolio, resume, photography, developer, creator, builder, siteUrl: '' })
  const entry = { id, name: name.trim(), design }
  const templates = existing ? project.templates.map((item) => item.id === id ? entry : item) : [...project.templates, entry]
  return { ...project, templates: librarySchema.parse(templates) }
}

export function applyDesign(current: Project, base: Project | SavedTemplate['design']): Project {
  const { title, name, description, stack, layout, siteUrl, logo, favicon, details, personalPages, portfolio, resume, photography, developer, creator, builder } = structuredClone(base)
  return { ...current, title, name, description, stack, layout, siteUrl, logo, favicon, details, personalPages, portfolio, resume, photography, developer, creator, builder }
}

export function updatePage(project: Project, id: string, update: (page: SitePage) => SitePage): Project {
  return { ...project, layout: { ...project.layout, pages: project.layout.pages.map((page) => page.id === id ? update(page) : page) } }
}

function addNewProjectRoutes(previous: Project, next: Project): Project {
  const { portfolio, resume } = next
  let layout = next.layout
  if (portfolio && previous.portfolio && portfolio.projects !== previous.portfolio.projects &&
    layout.pages.some(({ id }) => id === 'portfolio-work')) {
    const oldIds = new Set(previous.portfolio.projects.map(({ id }) => id))
    layout = itemPages(layout, 'portfolio-case-', portfolio.projects.filter(({ id }) => !oldIds.has(id))
      .map((item) => ({ ...item, description: item.problem })))
  }
  if (resume && previous.resume && resume.projects !== previous.resume.projects &&
    layout.pages.some(({ id }) => id === 'cv-credentials')) {
    const oldIds = new Set(previous.resume.projects.map(({ id }) => id))
    layout = itemPages(layout, 'cv-project-detail-', resume.projects.filter(({ id }) => !oldIds.has(id)))
  }
  return layout === next.layout ? next : { ...next, layout }
}

export const useProject = create<{
  project: Project
  past: Project[]
  future: Project[]
  edit: (update: (project: Project) => Project) => void
  undo: () => void
  redo: () => void
}>((set) => ({
  project: initialProject,
  past: [],
  future: [],
  edit: (update) => set((state) => {
    const project = addNewProjectRoutes(state.project, update(state.project))
    return project === state.project ? state : { project, past: [...state.past.slice(-49), state.project], future: [] }
  }),
  undo: () => set((state) => {
    const project = state.past.at(-1)
    return project ? { project, past: state.past.slice(0, -1), future: [state.project, ...state.future] } : state
  }),
  redo: () => set((state) => {
    const [project, ...future] = state.future
    return project ? { project, past: [...state.past, state.project], future } : state
  }),
}))
