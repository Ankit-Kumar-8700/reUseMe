import { z } from 'zod'
import { elementEditsSchema, elementMediaSchema, insertedElementsSchema, isHttpsLink } from '../elements/model'
import { portfolioContentSchema, portfolioDefaults } from '../portfolio/model'
import { safeId } from '../../project/id'

const text = z.string().max(240)
const long = z.string().max(1600)
const link = z.string().max(1200).refine((value) => !value || isHttpsLink(value), 'Use an HTTPS URL.')
export const resumeSections = ['summary', 'experience', 'skills', 'education', 'projects', 'references', 'contact'] as const
export type ResumeSection = typeof resumeSections[number]
export const resumeSectionNames: Record<ResumeSection, string> = {
  summary: 'Summary', experience: 'Experience', skills: 'Skills', education: 'Education & certificates',
  projects: 'Projects', references: 'References', contact: 'Contact',
}
const collection = <T extends z.ZodType<{ id: string }>>(shape: T) =>
  z.array(shape).max(16).refine((rows) => new Set(rows.map(({ id }) => id)).size === rows.length, 'Item IDs must be unique.')
const resumeContentSchema = z.strictObject({
  role: text, location: text, email: z.union([z.literal(''), z.email().max(150)]), phone: text, primary: z.string().regex(/^#[0-9a-f]{6}$/i),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i), portrait: elementMediaSchema, downloadLabel: text, downloadUrl: link,
  summary: long, showReferences: z.boolean(),
  labels: z.record(z.enum(resumeSections), text),
  sectionOrder: z.array(z.enum(resumeSections)).length(resumeSections.length)
    .refine((order) => new Set(order).size === order.length, 'Section names must be unique.').optional(),
  facts: collection(z.strictObject({ id: safeId, label: text, value: text })),
  experience: collection(z.strictObject({ id: safeId, role: text, company: text, dates: text, bullets: z.array(text).max(8), collapsed: z.boolean() })),
  skills: collection(z.strictObject({ id: safeId, group: text, label: text, level: z.int().min(0).max(100) })),
  education: collection(z.strictObject({ id: safeId, title: text, detail: text, date: text, url: link, media: elementMediaSchema.optional() })),
  projects: collection(z.strictObject({ id: safeId, name: text, description: long, tags: z.array(text).max(8), url: link, media: elementMediaSchema })),
  references: collection(z.strictObject({ id: safeId, name: text, role: text, quote: long, media: elementMediaSchema.optional() })),
  links: collection(z.strictObject({ id: safeId, label: text, url: link })),
  invitation: long, endpoint: link, fields: portfolioContentSchema.shape.fields,
  success: long, error: long, submitLabel: text, footer: text,
  elementEdits: elementEditsSchema.optional(), insertedElements: insertedElementsSchema.optional(),
})
const blockContentSchema = resumeContentSchema.pick({
  role: true, location: true, email: true, phone: true, portrait: true, downloadLabel: true, downloadUrl: true,
  experience: true, projects: true, references: true, links: true, endpoint: true, fields: true,
  success: true, error: true, submitLabel: true, footer: true,
}).extend({ name: text }).partial()
export type ResumeBlockContent = z.infer<typeof blockContentSchema>
export const resumeBlockFields = blockContentSchema.keyof().options
export const resumeSchema = resumeContentSchema.extend({
  blockContent: z.record(safeId, blockContentSchema).refine((blocks) => Object.keys(blocks).length <= 100).optional(),
})
export type Resume = z.infer<typeof resumeSchema>

export const resumeDefaults: Resume = {
  role: 'Senior product designer', location: 'Portland, Oregon', email: 'alex@example.com', phone: '',
  primary: '#1d4ed8', accent: '#f59e0b', portrait: { alt: 'Sample portrait of Alex Morgan', position: 43 },
  downloadLabel: 'Download résumé', downloadUrl: '',
  summary: 'Product designer with six years of experience turning complex workflows into tools people can use with confidence. I work across research, interaction design, and design systems, with a focus on accessible product decisions and clear collaboration.',
  showReferences: false, labels: { ...resumeSectionNames },
  facts: [
    { id: 'years', label: 'Years in design', value: '6+' },
    { id: 'focus', label: 'Specialty', value: 'Design systems' },
    { id: 'strength', label: 'Strength', value: 'Accessible products' },
  ],
  experience: [
    { id: 'lead', role: 'Senior product designer', company: 'Fieldwork Studio', dates: '2024 – Present', collapsed: false,
      bullets: ['Led discovery and interaction design for a shared seasonal planning tool.', 'Introduced accessible components and documented keyboard behavior.', 'Partnered with engineers to test workflows before release.'] },
    { id: 'systems', role: 'Product designer', company: 'Orbit Notes', dates: '2022 – 2024', collapsed: false,
      bullets: ['Built a library of cross-platform patterns for reading and writing.', 'Ran moderated usability sessions with first-time users.', 'Coordinated design reviews with product and engineering.'] },
    { id: 'associate', role: 'Associate designer', company: 'Common Thread', dates: '2020 – 2022', collapsed: true,
      bullets: ['Prototyped service flows and wrote UI guidance for handoffs.', 'Supported identity and accessibility reviews.', 'Documented reusable patterns for a small cross-functional team.'] },
  ],
  skills: [
    { id: 'figma', group: 'Tools', label: 'Figma', level: 92 },
    { id: 'prototypes', group: 'Tools', label: 'Prototyping', level: 86 },
    { id: 'research', group: 'Strengths', label: 'User research', level: 88 },
    { id: 'systems', group: 'Strengths', label: 'Design systems', level: 93 },
    { id: 'english', group: 'Languages', label: 'English', level: 100 },
    { id: 'spanish', group: 'Languages', label: 'Spanish', level: 65 },
  ],
  education: [
    { id: 'degree', title: 'BFA in Communication Design', detail: 'Westbridge College · Example institution', date: '2020', url: '' },
    { id: 'accessibility', title: 'Digital Accessibility Certificate', detail: 'Example credential', date: '2023', url: '' },
  ],
  projects: [
    { id: 'fieldwork', name: 'Fieldwork', description: 'A community planning tool for coordinating seasonal gardening work.', tags: ['Product design', 'Research'], url: '', media: { alt: '', position: 50 } },
    { id: 'orbit', name: 'Orbit Notes', description: 'A compact library of accessible patterns for a cross-platform writing product.', tags: ['Design systems', 'Accessibility'], url: '', media: { alt: '', position: 50 } },
  ],
  references: [
    { id: 'taylor', name: 'Taylor Chen', role: 'Product lead', quote: 'Alex translates ambiguous problems into clear decisions that teams can act on.' },
    { id: 'sam', name: 'Sam Rivera', role: 'Design director', quote: 'A reliable collaborator with care for both detail and accessibility.' },
  ],
  links: [{ id: 'linkedin', label: 'LinkedIn', url: '' }],
  invitation: 'For roles, collaborations, or references, send me a note.', endpoint: '',
  fields: portfolioDefaults.fields.filter(({ id }) => id !== 'project-type'),
  success: 'Thanks for reaching out.', error: 'The message could not be sent. Please try email.', submitLabel: 'Send message',
  footer: 'Résumé · Alex Morgan',
}

export function resumeImages(resume?: Resume) {
  if (!resume) return []
  const sources = [resume, ...Object.values(resume.blockContent ?? {})]
  const media = sources.flatMap(({ portrait, projects, references }) => [portrait, ...(projects ?? []).map(({ media }) => media),
    ...(references ?? []).map(({ media }) => media)])
  media.push(...resume.education.map(({ media }) => media))
  return [...media, ...Object.values(resume.elementEdits ?? {}).flatMap(({ image, backdrop }) => [image, backdrop?.mode === 'image' ? backdrop.media : undefined])]
    .flatMap((item) => item?.image ? [item.image] : [])
}

export function resumeBlock(resume: Resume, id: string, name: string) {
  return { ...resumeDefaults, name, ...resume.blockContent?.[id] }
}
