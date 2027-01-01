import { creatorInsertableKinds } from '../elements/model'
import { makeBookingField, type PhotoContent } from '../photography/model'

export type CreatorKind = typeof creatorInsertableKinds[number]
export const creatorHeader = 'creator-navigation'
export const creatorFooter = 'creator-footer'
export const creatorSamples = ['creator-avatar', 'creator-desk', 'creator-journal'] as const
export const creatorCaptionPath = (id: string) => `assets/creator/${id}.vtt`
export const creatorPalettes = {
  sunset: { paper: '#1b1033', ink: '#ffffff', surface: '#2c1b43', primary: '#ff8a65', accent: '#ffd54f' },
  mint: { paper: '#e8fff7', ink: '#093b30', surface: '#f7fffc', primary: '#087f5b', accent: '#e8590c' },
  studio: { paper: '#fff4ec', ink: '#391e37', surface: '#fffbf7', primary: '#853e6d', accent: '#773456' },
}
export const basicCreatorContent: Record<CreatorKind, PhotoContent> = {
  IMG2: { title: 'Profile photo', ring: true, statusDot: false },
  HEAD1: { title: 'New heading' },
  TEXT1: { text: 'Add your text here.' },
  BTN9: { title: 'New link', icon: 'arrow', liquid: true },
  BTN5: { title: 'Social profile', icon: 'link' },
  GROUP: { title: 'Links', stagger: false },
  TST5: { title: 'Featured video', category: 'Watch', action: 'Play video', closeLabel: 'Close video', videoPulse: true },
  CAR2: { title: 'Latest', arrows: true, dots: true, desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2 },
  CARD9: { title: 'New post', text: 'Add a short description.', action: 'Read post' },
  CARD2: { title: 'Support my work', text: 'Add options to support or collaborate.', icon: 'heart', spotlight: true },
  FORM6: { title: 'Newsletter', text: 'Get new updates in your inbox.', action: 'Subscribe',
    fields: [{ ...makeBookingField('email', 'email', 'Email address'), placeholder: 'you@example.com' }],
    success: 'Thanks for subscribing!', error: 'Could not subscribe. Please try again.' },
  UTL4: { title: 'Share this page', shareOptions: ['native', 'copy', 'email'], shareFeedback: 'Link copied' },
  FOOT2: {},
  BG2: { title: 'Gradient mesh', motionDuration: 24, intensity: 76 },
  UTL1: { title: 'Breadcrumb' },
}

