import { z } from 'zod'
import { colorToken, creatorInsertableKinds, developerInsertableKinds, elementEditsSchema, elementMediaSchema, insertedElementsSchema, isHttpsLink, photographyInsertableKinds } from '../elements/model'
import { safeId } from '../../project/id'
import { portfolioContentSchema } from '../portfolio/model'
import { siteBindingsSchema } from '../../project/site-details'
import { isExternalImageUrl } from '../../project/assets'

const short = z.string().max(160)
const text = z.string().max(1200)
const list = z.array(short).max(16)
export const attachmentTypes = ['image/png','image/jpeg','image/webp','application/pdf'] as const
const bookingFieldSchema = portfolioContentSchema.shape.fields.element.extend({
  label: short, limit: z.int().min(0).max(2000), options: list,
  validationMessage: short.optional(),
  password: z.boolean().optional(),
  formStep: z.int().min(1).max(5).optional(),
  presentation: z.enum(['standard', 'service', 'slot']).optional(), unavailable: list.optional(),
  condition: z.strictObject({ source: safeId, value: short }).optional(),
  attachment: z.strictObject({ types: z.array(z.enum(attachmentTypes)).min(1).max(4), maxMB: z.int().min(1).max(10) }).optional(),
})
export type BookingField = z.infer<typeof bookingFieldSchema>
export const photoSamples = ['wedding', 'portrait', 'coast', 'editorial'] as const
const sampleNames = [...photoSamples, 'signal', 'schema', 'workbench', 'creator-avatar', 'creator-desk', 'creator-journal'] as const
export const photoContentSchema = z.strictObject({
  siteBindings: siteBindingsSchema.optional(),
  externalImageUrl: z.string().max(1200).refine(isExternalImageUrl).optional(),
  title: short.optional(), text: text.optional(), category: short.optional(), location: short.optional(),
  action: short.optional(), url: text.refine((value) => !value || /^#[a-z][a-z0-9-]*$/.test(value) || isHttpsLink(value)).optional(),
  media: elementMediaSchema.optional(), sample: z.enum(sampleNames).optional(), usePlaceholder: z.boolean().optional(),
  tier: z.boolean().optional(), featured: z.boolean().optional(), price: short.optional(), details: list.optional(),
  email: z.union([z.literal(''), z.email().max(150)]).optional(),
  endpoint: z.string().max(1200).refine((value) => !value || isHttpsLink(value)).optional(),
  services: list.optional(), times: list.optional(), unavailable: list.optional(), labels: list.optional(),
  fields: z.array(bookingFieldSchema).max(16).refine((items) => new Set(items.map(({ id }) => id)).size === items.length).optional(),
  captionMode: z.enum(['on-interaction', 'always', 'hidden']).optional(),
  filterMotion: z.boolean().optional(), lightboxMotion: z.boolean().optional(), magnifier: z.boolean().optional(),
  zoom: z.boolean().optional(), captionMotion: z.boolean().optional(), revealWords: z.boolean().optional(),
  menuMotion: z.boolean().optional(), transitionMs: z.int().min(100).max(2000).optional(),
  revealDelay: z.int().min(0).max(200).optional(), useStudioName: z.boolean().optional(),
  icon: z.string().max(16).optional(), figure: z.int().min(0).max(999999).optional(),
  author: short.optional(), readingTime: short.optional(), avatar: elementMediaSchema.optional(),
  columns: z.int().min(2).max(4).optional(), tooltipDelay: z.int().min(0).max(2000).optional(),
  scramble: z.boolean().optional(), spotlight: z.boolean().optional(), typing: z.boolean().optional(),
  stagger: z.boolean().optional(), countMotion: z.boolean().optional(), alternating: z.boolean().optional(), timelineMotion: z.boolean().optional(),
  typingMode: z.enum(['once', 'cycle']).optional(),
  typingPause: z.int().min(250).max(6000).optional(), typingDelete: z.int().min(5).max(150).optional(),
  destinationPage: safeId.optional(), pageHeading: z.boolean().optional(),
  dialogTarget: safeId.optional(),
  emptyMessage: short.optional(), success: short.optional(), error: short.optional(),
  body: text.optional(), videoUrl: z.string().max(1200).refine((value) => !value || isHttpsLink(value)).optional(),
  captions: z.string().max(8000).refine((value) => !value.trim() || /^WEBVTT(?:[ \t].*)?\r?\n/.test(value.trimStart()),
    'Begin the captions with a WEBVTT header.').optional(),
  sampleVideo: z.boolean().optional(), videoPulse: z.boolean().optional(), closeLabel: short.optional(),
  ring: z.boolean().optional(), statusDot: z.boolean().optional(),
  arrows: z.boolean().optional(), dots: z.boolean().optional(),
  desktopSlides: z.number().min(1).max(4).optional(), tabletSlides: z.number().min(1).max(4).optional(),
  phoneSlides: z.number().min(1).max(4).optional(), carouselMotion: z.enum(['smooth', 'instant']).optional(),
  staggerInterval: z.int().min(0).max(400).optional(), liquid: z.boolean().optional(),
  motionDuration: z.int().min(8).max(90).optional(), intensity: z.int().min(0).max(100).optional(),
  gradientStart: colorToken.optional(), gradientEnd: colorToken.optional(),
  shareOptions: z.array(z.enum(['native', 'copy', 'email'])).max(3).optional(), shareFeedback: short.optional(),
  activeLink: z.boolean().optional(),
})
export type PhotoContent = z.infer<typeof photoContentSchema>
export type PhotoKind = typeof photographyInsertableKinds[number]

const compositionSchema = z.strictObject({
  insertedElements: insertedElementsSchema,
  elementEdits: elementEditsSchema.optional(),
  content: z.record(safeId, photoContentSchema).refine((content) => Object.keys(content).length <= 100),
})
const validKinds = (kinds: readonly string[]) => insertedElementsSchema.refine((nodes) => nodes.every(({ kind }) => kinds.includes(kind)))
export const photographySchema = compositionSchema.extend({ insertedElements: validKinds(photographyInsertableKinds) })
export const developerSchema = compositionSchema.extend({ insertedElements: validKinds(developerInsertableKinds) })
export const creatorSchema = compositionSchema.extend({ insertedElements: validKinds(creatorInsertableKinds) })
export type Photography = z.infer<typeof photographySchema>

export const photoColors = { paper: '#0e0e0e', ink: '#f2f0eb', surface: '#191816', primary: '#f2f0eb', accent: '#c9a227' }
export const bookingLabels = ['Session type', 'Preferred date', 'Preferred time', 'Email address', 'Tell us about your plans']
export const basicPhotoContent: Record<PhotoKind, PhotoContent> = {
  NAV5: { title: 'Menu', action: 'Close menu' },
  HERO6: {},
  CAR5: { title: 'Featured photographs' },
  HEAD1: { title: 'New heading' },
  TEXT1: { text: 'Add your introduction here.' },
  BTN4: { title: 'Learn more', url: '' },
  GRID5: { title: 'Gallery', action: 'All work', emptyMessage: 'No photographs match this category.' },
  GRID2: { title: 'Photo collection' },
  IMG8: { title: 'New photograph', category: 'Editorial', usePlaceholder: true },
  GRID4: { title: 'Featured story' },
  IMG5: { title: 'New image', usePlaceholder: true },
  PRC1: { title: 'Packages', price: 'Price on request', details: ['Session duration', 'Edited photo collection'] },
  TST4: { title: 'Sample client', text: 'Add a client quote here.', location: 'Sample testimonial' },
  FORM7: {
    title: 'Request a session', text: 'Share your preferred date and tell us what you have in mind.',
    labels: bookingLabels, services: ['Wedding', 'Portrait', 'Editorial'], times: ['09:00', '12:00', '16:00'],
    unavailable: [], action: 'Send enquiry', success: 'Your enquiry was sent.', error: 'The enquiry could not be sent. Please try again.',
  },
  FOOT8: {},
}

export function makeBookingField(id: string, type: BookingField['type'], label: string): BookingField {
  return { id, type, label, placeholder: '', help: '', required: true, limit: 0, options: [] }
}

export function bookingFields(value: PhotoContent): BookingField[] {
  if (value.fields) return value.fields
  const labels = bookingLabels.map((label, index) => value.labels?.[index] || label)
  const fields: BookingField[] = []
  if (value.services?.some((option) => option.trim())) {
    fields.push({ ...makeBookingField('service', 'radio', labels[0]), presentation: 'service', options: value.services })
  }
  fields.push(makeBookingField('date', 'date', labels[1]))
  if (value.times?.some((option) => option.trim())) {
    fields.push({ ...makeBookingField('time', 'radio', labels[2]), presentation: 'slot', options: value.times, unavailable: value.unavailable })
  }
  fields.push(makeBookingField('email', 'email', labels[3]), { ...makeBookingField('message', 'textarea', labels[4]), limit: 2000 })
  return fields
}

export function photoControlId(owner: string, key: string) {
  const id = owner + '-' + key
  if (id.length <= 66) return id
  let hash = 2166136261
  for (const character of id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619)
  return id.slice(0, 55) + '-' + (hash >>> 0).toString(36)
}

export function photoImages(photography?: Photography) {
  return Object.values(photography?.content ?? {}).flatMap(({ media, avatar }) =>
    [media?.image, avatar?.image].filter((image) => image !== undefined))
    .concat(Object.values(photography?.elementEdits ?? {}).flatMap(({ backdrop }) =>
      backdrop?.mode === 'image' && backdrop.media.image ? [backdrop.media.image] : []))
}
