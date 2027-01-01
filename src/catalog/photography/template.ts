import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import type { InsertedElement } from '../elements/model'
import type { PhotoContent, PhotoKind } from './model'

export const photoHeader = 'photo-navigation'
export const photoFooter = 'photo-footer'

export function photographyDesign(base: Project, multi: boolean, empty = false): Project {
  const pages: SitePage[] = [...defaultLayout.pages]
  if (multi) pages.push(
    { id: 'photo-work', slug: 'work', title: 'Work', description: '', inNavigation: true },
    { id: 'photo-studio', slug: 'studio', title: 'Studio', description: '', inNavigation: true },
    { id: 'photo-book', slug: 'booking', title: 'Booking', description: '', inNavigation: true },
  )
  const insertedElements: InsertedElement[] = []
  const content: Record<string, PhotoContent> = {}
  const home = defaultLayout.home
  const work = multi ? 'photo-work' : home
  const studio = multi ? 'photo-studio' : home
  const booking = multi ? 'photo-book' : home
  function add(id: string, kind: PhotoKind, value: PhotoContent, page = home, parent?: string) {
    insertedElements.push({ id, kind, page, parent })
    content[id] = value
  }
  const photos = {
    wedding: { title: 'Blue hour vows', category: 'Weddings', location: 'Pacific coast', media: { alt: 'Wedding couple in a coastal meadow at dusk', position: 68 } },
    portrait: { title: 'In quiet light', category: 'Portraits', location: 'In studio', media: { alt: 'Portrait in warm sidelight against an ochre wall', position: 38 } },
    coast: { title: 'Where land ends', category: 'Travel', location: 'Pacific coast', media: { alt: 'Waves breaking under golden coastal cliffs', position: 55 } },
    editorial: { title: 'Studies in amber', category: 'Editorial', location: 'In studio', media: { alt: 'Calla lilies in a stone vase with a long shadow', position: 58 } },
  } satisfies Record<string, PhotoContent>
  add(photoHeader, 'NAV5', { email: 'hello@example.com' })
  for (const [key, title, url] of [
    ['work', 'Selected work', '#photo-gallery'], ['story', 'Featured story', '#photo-story'],
    ['studio', 'The studio', '#photo-about'], ['booking', 'Book a session', '#photo-booking'],
  ]) add('photo-nav-' + key, 'BTN4', { title, url, activeLink: true }, home, photoHeader)
  add('photo-hero', 'HERO6', {})
  add('photo-carousel', 'CAR5', {}, home, 'photo-hero')
  for (const sample of ['wedding', 'portrait', 'coast'] as const) {
    const id = 'photo-slide-' + sample
    add(id, 'IMG5', { ...photos[sample], sample, useStudioName: true }, home, 'photo-carousel')
    add(id + '-cta', 'BTN4', { title: 'Explore the work', url: '#photo-gallery' }, home, id)
  }
  add('photo-intro', 'TEXT1', { text: 'Photographs for the moments you want to remember as they felt.' })
  if (multi) {
    add('photo-home-highlights', 'GRID4', { title: 'From the galleries' })
    for (const sample of ['wedding', 'portrait', 'editorial'] as const) {
      add('photo-home-' + sample, 'IMG5', { ...photos[sample], sample }, home, 'photo-home-highlights')
      add('photo-home-' + sample + '-link', 'BTN4', { title: 'Browse the gallery', destinationPage: 'photo-category-' + sample }, home, 'photo-home-' + sample)
    }
  }
  add('photo-gallery', 'GRID5', { title: 'Selected work' }, work)
  add('photo-masonry', 'GRID2', {}, work, 'photo-gallery')
  for (const sample of ['wedding', 'portrait', 'coast', 'editorial'] as const) {
    add('photo-gallery-' + sample, 'IMG8', { ...photos[sample], sample }, work, 'photo-masonry')
    if (multi) {
      const category = photos[sample].category, page = 'photo-category-' + sample
      pages.push({ id: page, slug: 'gallery-' + sample, title: category, description: category + ' photographs by Stillwild Studio.', inNavigation: false })
      add(page + '-heading', 'HEAD1', { title: category, pageHeading: true }, page)
      add(page + '-collection', 'GRID2', { title: category }, page)
      add(page + '-photo', 'IMG8', { ...photos[sample], sample }, page, page + '-collection')
      add(page + '-back', 'BTN4', { title: 'All galleries', url: '#photo-gallery' }, page)
      add('photo-category-link-' + sample, 'BTN4', { title: category + ' gallery', destinationPage: page }, work, 'photo-gallery')
    }
  }
  add('photo-story', 'GRID4', { title: 'The coast at dusk' }, work)
  add('photo-story-coast', 'IMG5', {
    ...photos.coast, sample: 'coast', title: 'Along the headland', text: 'The wind picked up just as the light fell. We followed the path until the cliffs opened out to the water.',
  }, work, 'photo-story')
  add('photo-story-wedding', 'IMG5', {
    ...photos.wedding, sample: 'wedding', title: 'The last of the light', text: 'We stayed a little longer after the ceremony. A few quiet minutes gave us the images that told the whole evening.',
  }, work, 'photo-story')
  add('photo-packages', 'PRC1', { title: 'Session packages' }, studio)
  for (const [id, title, hours, amount] of [
    ['portrait', 'Portraits', '1 hour', '25 edited photographs'],
    ['editorial', 'Editorial', '3 hours', '60 edited photographs'],
    ['wedding', 'Weddings', '8 hours', '300 edited photographs'],
  ]) add('photo-package-' + id, 'PRC1', {
    tier: true, featured: id === 'editorial', title, price: 'Price on request', details: [hours, amount],
  }, studio, 'photo-packages')
  add('photo-about', 'IMG5', {
    ...photos.portrait, sample: 'portrait', title: 'Behind the camera', category: 'The studio', location: '',
    text: 'I’m Mara. I photograph people, places and objects as they are, with a little room for the unexpected. I work with natural gestures, directional light and the details that give a day its character.',
  }, studio)
  add('photo-quote', 'TST4', {
    title: 'Alex and Rowan', text: 'The pictures brought back the parts of the day we didn’t even know we’d missed.',
  }, studio)
  add('photo-booking', 'FORM7', { unavailable: ['16:00'] }, booking)
  add(photoFooter, 'FOOT8', { email: 'hello@example.com' })
  for (const sample of ['wedding', 'portrait', 'coast', 'editorial'] as const) {
    add('photo-footer-' + sample, 'IMG5', { media: photos[sample].media, sample }, home, photoFooter)
  }
  add('photo-footer-work', 'BTN4', { title: 'Work', url: '#photo-gallery' }, home, photoFooter)
  add('photo-footer-booking', 'BTN4', { title: 'Booking', url: '#photo-booking' }, home, photoFooter)
  add('photo-footer-social', 'BTN4', { title: 'Instagram', url: '' }, home, photoFooter)
  return { ...base, portfolio: undefined, resume: undefined,
    photography: empty ? { insertedElements: [], content: {} } : { insertedElements, content },
    ...(empty ? {} : { name: 'Stillwild Studio', title: 'Stillwild Studio | Photography', description: 'Wedding, portrait, travel and editorial photography by Stillwild Studio.' }),
    layout: { ...defaultLayout, pages } }
}
