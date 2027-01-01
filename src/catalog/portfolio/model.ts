import { z } from 'zod'
import { imageSchema } from '../../project/assets'
import { safeId } from '../../project/layout'
import { elementEditsSchema, insertedElementsSchema } from '../elements/model'

export const sectionKeys = ['hero', 'skills', 'work', 'about', 'praise', 'contact'] as const
export const sectionNames = { hero: 'Hero', skills: 'Skills strip', work: 'Selected work', about: 'About & timeline', praise: 'Praise', contact: 'Contact' }
export const fieldTypes = ['text', 'email', 'tel', 'number', 'date', 'time', 'textarea', 'select', 'radio', 'checkbox'] as const
export const fieldNames = { text: 'Text', email: 'Email', tel: 'Phone', number: 'Number', date: 'Date', time: 'Time', textarea: 'Long text', select: 'Dropdown', radio: 'Radio', checkbox: 'Checkbox' }
const short = z.string().max(120)
const long = z.string().max(1200)
const https = z.string().max(1200).refine((value) => {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash
  } catch { return false }
}, 'Enter an HTTPS URL without credentials or a fragment.')
const media = z.strictObject({ image: imageSchema.optional(), alt: short, position: z.int().min(0).max(100),
  positionX: z.int().min(0).max(100).optional() })
const work = z.strictObject({ id: safeId, name: short, type: short, year: short, problem: long, process: long, result: long, media, gallery: z.array(media).max(4) })
const field = z.strictObject({ id: safeId, type: z.enum(fieldTypes), label: short, placeholder: short, help: short, required: z.boolean(), limit: z.int().min(0).max(1200), options: z.array(short).max(12) })
export const portfolioContentSchema = z.strictObject({
  theme: z.enum(['paper', 'ink', 'mint']),
  motion: z.enum(['none', 'subtle', 'expressive']),
  primary: z.string().regex(/^#[0-9a-f]{6}$/i),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  sections: z.array(z.strictObject({ key: z.enum(sectionKeys), visible: z.boolean(), locked: z.boolean() })).length(sectionKeys.length).refine((items) => new Set(items.map(({ key }) => key)).size === sectionKeys.length),
  heroLead: short, roles: z.array(short).max(8), pitch: long, workLabel: short, cvLabel: short, cvUrl: https,
  navWork: short, navAbout: short, navContact: short, hireLabel: short, available: short, experience: short,
  portrait: media, aboutPhoto: media,
  skills: z.array(short).max(16),
  workTitle: short, workIntro: long, projects: z.array(work).max(12).refine((items) => new Set(items.map(({ id }) => id)).size === items.length),
  aboutTitle: short, story: long, interests: short,
  timeline: z.array(z.strictObject({ id: safeId.optional(), date: short, title: short, description: long })).max(10),
  praiseTitle: short, quotes: z.array(z.strictObject({ id: safeId.optional(), quote: long, name: short, role: short })).max(8),
  contactTitle: short, invitation: long, email: z.union([z.literal(''), z.email().max(150)]),
  endpoint: https, submitLabel: short, success: long, error: long, fields: z.array(field).max(16)
    .refine((items) => new Set(items.map(({ id }) => id)).size === items.length)
    .refine((items) => items.every((item) => item.label.trim() && (!['select', 'radio'].includes(item.type) || item.options.some((option) => option.trim()))), 'Give each contact field a label and give dropdowns and radio fields at least one option.'),
  socials: z.array(z.strictObject({ label: short, url: https })).max(8),
})
export const portfolioSchema = portfolioContentSchema.extend({
  elementEdits: elementEditsSchema.optional(),
  insertedElements: insertedElementsSchema.optional(),
  elementContent: z.record(safeId, portfolioContentSchema).refine((entries) => Object.keys(entries).length <= 100).optional(),
})
export type Portfolio = z.infer<typeof portfolioSchema>
export type PortfolioContent = z.infer<typeof portfolioContentSchema>
export type PortfolioSection = typeof sectionKeys[number]
export type PortfolioMedia = z.infer<typeof media>

export const portfolioDefaults: Portfolio = {
  theme: 'paper', motion: 'subtle', primary: '#e4572e', accent: '#17bebb',
  sections: sectionKeys.map((key) => ({ key, visible: true, locked: false })),
  heroLead: 'Hi, I’m', roles: ['Product designer', 'Curious collaborator', 'Design systems thinker'],
  pitch: 'I make digital things feel a little more human. Currently designing thoughtful products for people and the planet.',
  workLabel: 'See my work', cvLabel: 'Download CV', cvUrl: '',
  navWork: 'Work', navAbout: 'About', navContact: 'Contact', hireLabel: 'Hire me', available: 'Available for projects', experience: '6 years in design',
  portrait: { alt: 'Sample portrait of designer Alex Morgan', position: 46 },
  aboutPhoto: { alt: 'Sample portrait of Alex in natural studio light', position: 56 },
  skills: ['Art direction', 'Product design', 'Design systems', 'Creative strategy', 'Prototyping'],
  workTitle: 'Selected work', workIntro: 'A few explorations in making the everyday clearer, calmer, and more useful.',
  projects: [
    { id: 'fieldwork', name: 'Fieldwork', type: 'Product design', year: '2025', problem: 'Community gardeners needed an easier way to coordinate planting and share resources.', process: 'Mapped the seasonal routines of volunteer gardeners and prototyped a shared growing calendar.', result: 'An example design for a quieter weekly planning experience.' },
    { id: 'common-thread', name: 'Common Thread', type: 'Visual identity', year: '2024', problem: 'A neighborhood maker collective needed a recognizable identity for events and workshops.', process: 'Built a flexible typographic system around the geometry of woven thread.', result: 'A sample identity that scales from postcards to wayfinding.' },
    { id: 'orbit-notes', name: 'Orbit Notes', type: 'Design systems', year: '2024', problem: 'A small team needed shared cross-platform patterns for a writing product.', process: 'Documented the typography, component states and keyboard paths.', result: 'A sample library with consistent reading and writing surfaces.' },
    { id: 'goodsoil', name: 'Goodsoil', type: 'Art direction', year: '2023', problem: 'A garden journal needed a visual voice for new gardeners.', process: 'Designed a warm editorial palette and a set of geometric illustrations.', result: 'A sample visual language for seasonal stories.' },
    { id: 'stillroom', name: 'Stillroom', type: 'Creative strategy', year: '2023', problem: 'An independent studio needed a clearer introduction to its services.', process: 'Reworked the hierarchy around a short welcome and a focused offer.', result: 'An example brief and landing page direction.' },
  ].map((item) => ({ ...item, media: { alt: '', position: 50 }, gallery: [] })),
  aboutTitle: 'A little about me', story: 'I’m Alex, an independent designer drawn to the small decisions that make a big difference. I like taking a messy problem, asking better questions, and making room for the people who will actually use the thing.',
  interests: 'Outside of work, you’ll find me at a neighborhood plant swap, in a ceramics studio, or halfway through a very slow hike.',
  timeline: [
    { id: 'first-role', date: '2021', title: 'Found my footing', description: 'Joined a small product team and learned to work from research through delivery.' },
    { id: 'systems', date: '2022', title: 'Built systems', description: 'Helped document and grow a shared component library.' },
    { id: 'design-lead', date: '2024', title: 'Led product design', description: 'Partnered with engineers and researchers to improve key journeys.' },
    { id: 'independent', date: 'Now', title: 'Working independently', description: 'Collaborating with thoughtful teams on useful products.' },
  ],
  praiseTitle: 'Kind words',
  quotes: [
    { id: 'product-lead', quote: 'Alex makes a complex problem feel manageable and brings everyone along in the process.', name: 'Taylor Chen', role: 'Product lead' },
    { id: 'creative-director', quote: 'Every decision was thoughtful, from the first conversation down to the smallest detail.', name: 'Sam Rivera', role: 'Creative director' },
    { id: 'engineer', quote: 'A generous collaborator who asks the questions the rest of us forgot to ask.', name: 'Jordan Ellis', role: 'Engineer' },
  ],
  contactTitle: 'Let’s make something good.', invitation: 'Have a project in mind? I’d love to hear about it.', email: 'alex@example.com',
  endpoint: '', submitLabel: 'Send message', success: 'Thanks for your message.', error: 'The message could not be sent. Please try again or use email.',
  fields: [
    { id: 'name', type: 'text', label: 'Name', placeholder: 'Your name', help: '', required: true, limit: 100, options: [] },
    { id: 'email', type: 'email', label: 'Email', placeholder: 'you@example.com', help: '', required: true, limit: 120, options: [] },
    { id: 'project-type', type: 'select', label: 'Project type', placeholder: 'Choose a project type', help: '', required: false, limit: 0, options: ['Product design', 'Brand & art direction', 'Something else'] },
    { id: 'message', type: 'textarea', label: 'Tell me about your project', placeholder: 'A little about your idea', help: '', required: true, limit: 1200, options: [] },
  ],
  socials: [{ label: 'LinkedIn', url: '' }, { label: 'Instagram', url: '' }],
}
