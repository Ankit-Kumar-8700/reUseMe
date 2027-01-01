import { z } from 'zod'
import { elementMediaSchema, isHttpsLink } from '../catalog/elements/model'

export const sharedSiteDetailsSchema = z.strictObject({
  headline: z.string().max(160).optional(),
  about: z.string().max(1200).optional(),
  email: z.union([z.literal(''), z.email().max(150)]).optional(),
  address: z.string().max(160).optional(),
  social: z.string().max(1200).refine((value) => !value || isHttpsLink(value)).optional(),
  photo: elementMediaSchema.optional(),
})
export const siteBindingsSchema = z.strictObject({
  title: z.boolean().optional(), text: z.boolean().optional(), email: z.boolean().optional(),
  location: z.boolean().optional(), url: z.boolean().optional(), media: z.boolean().optional(),
})
export type SharedSiteDetails = z.infer<typeof sharedSiteDetailsSchema>
export type SiteBindings = z.infer<typeof siteBindingsSchema>

export const siteBindings = [
  ['title', 'headline', 'Headline'], ['text', 'about', 'About text'], ['email', 'email', 'Email address'],
  ['location', 'address', 'Address'], ['url', 'social', 'Social link'], ['media', 'photo', 'Photo'],
] as const

export function linkedSiteContent<T extends {
  siteBindings?: SiteBindings; title?: string; text?: string; location?: string; email?: string; url?: string
  media?: SharedSiteDetails['photo']; sample?: unknown; usePlaceholder?: boolean; externalImageUrl?: string
}>(value: T, details?: SharedSiteDetails): T {
  if (!value.siteBindings || !details) return value
  const { title, text, email, location, url, media } = value.siteBindings
  return { ...value,
    ...(title && details.headline !== undefined ? { title: details.headline } : {}),
    ...(text && details.about !== undefined ? { text: details.about } : {}),
    ...(email && details.email !== undefined ? { email: details.email } : {}),
    ...(location && details.address !== undefined ? { location: details.address } : {}),
    ...(url && details.social !== undefined ? { url: details.social } : {}),
    ...(media && details.photo !== undefined ? { media: details.photo, sample: undefined, usePlaceholder: false, externalImageUrl: undefined } : {}),
  }
}
