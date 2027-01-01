import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { resortArtwork } from './assets'

const booking = '#cove-booking'
const roomsLink = '#cove-rooms'
const experiencesLink = '#cove-experiences'
const locationLink = '#cove-location'
const design = { ambient: 'none', scroll: 'smooth', pageTransition: 'fade', pageTransitionDuration: 420, revealSections: true } as const
const book = (title = 'Book a stay') => part('BTN1', { title, url: booking })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })

const rooms = [
  { id: 'king', title: 'Cove King', text: 'Cedar, soft linen, and a broad view of the cove.', details: ['34 m²', 'One king bed', 'Up to two guests'] },
  { id: 'suite', title: 'Oceanfront Suite', text: 'A little more room for slow mornings together.', details: ['52 m²', 'Two queen beds', 'Up to four guests'] },
] as const
const scenes = [
  { art: 'coast', title: 'A slower pace by the sea', text: 'A coastal lodge set between the Pacific and the evergreens.', action: 'Explore the rooms', url: roomsLink },
  { art: 'pool', title: 'Let the afternoon linger', text: 'Open-air swims with a view across the headland.', action: 'See the experiences', url: experiencesLink },
  { art: 'trails', title: 'Follow the coast', text: 'Follow the trail from the trees down to the water.', action: 'Plan your visit', url: locationLink },
] as const

export function resortDesign(base: Project, multi: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multi) pages.push(
    { id: 'cove-rooms-page', slug: 'rooms', title: 'Rooms', description: 'Compare the sample rooms and resort amenities.', inNavigation: true, design },
    { id: 'cove-experiences-page', slug: 'experiences', title: 'Experiences', description: 'Discover the pool, coastal walks, and resort gallery.', inNavigation: true, design },
    { id: 'cove-location-page', slug: 'location', title: 'Location', description: 'Find the sample location and travel distances.', inNavigation: true, design },
  )

  const nav = part('NAV1', { title: 'Resort navigation', shared: true, autoNavigation: false, glassOnScroll: true }, [
    link('Rooms', roomsLink, true), link('Experiences', experiencesLink, true), link('Location', locationLink, true), book(),
  ], 'cove-nav', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar' } })
  const hero = part('HERO6', { landscapeHero: true }, [
    part('HEAD1', { title: '', useStudioName: true, pageHeading: true }, [], 'cove-heading'),
    part('CAR5', { title: 'Resort scenery', scenicProgress: true, transitionMs: 1000, zoom: false,
      desktopSlides: 1, tabletSlides: 1, phoneSlides: 1, dots: true, arrows: true },
    scenes.map(({ art, title, text, action, url }, index) => part('HERO2', {
      title, text, media: resortArtwork[art], usePlaceholder: false, heroHeight: 80, overlayShade: 55,
      heroImageMotion: false, photoParallax: 24, eager: index === 0,
    }, [link(action, url)], 'cove-scene-' + art)), 'cove-scenes', { autoplay: true, controls: true, interval: 7, loop: true }),
    part('BROWSE10', { title: 'Plan your stay', hoursTimeZone: 'America/Los_Angeles', stayGuestLimit: 6,
      stayMobileSheet: true, staySheetLabel: 'Choose dates and guests' }, [], 'cove-booking'),
  ], 'cove-hero')
  const welcome = part('HEAD3', { title: 'Welcome to the cove', text: 'Wake to salt air and spend the day between sheltered coves, cedar trails and the pool. Driftwood Cove is a fictional resort designed to show what your own stay can feel like.' },
    [link('Find your room', roomsLink)], 'cove-welcome')
  const roomList = part('CAR1', { title: 'Rooms and suites', arrows: true, dots: true, transitionMs: 680 },
    rooms.map(({ id, title, text, details }) => part('CARD4', {
      title, text, details: [...details], price: 'Rate available on request', media: resortArtwork[id],
      usePlaceholder: false, cardWipe: true, action: 'Choose your dates', url: booking,
    }, [], 'cove-room-' + id)), 'cove-rooms', { autoplay: true, controls: true, interval: 5, loop: true })
  const amenities = part('GRID1', { title: 'Resort amenities', stagger: true, staggerInterval: 85 }, [
    part('CARD2', { title: 'Clifftop pool', text: 'An open-air pool looking out over the water.', icon: '≈' }),
    part('CARD2', { title: 'Coastal trails', text: 'Paths from the lodge to the headland and cove.', icon: '↗' }),
    part('CARD2', { title: 'Lodge lounge', text: 'A quiet place to read, gather and look out to sea.', icon: '◇' }),
  ], 'cove-amenities', { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const experiences = part('GRID8', { title: 'Make the coast your own', panelReveal: true, panelHeight: 410, panelExpand: 2, transitionMs: 560 }, ([
    { art: 'pool', title: 'Swim above the cove', text: 'Take a dip, then stretch out by the water.' },
    { art: 'trails', title: 'Walk the headland', text: 'Follow the trail to views of the offshore rocks.' },
    { art: 'coast', title: 'Take in the shoreline', text: 'Find a quiet spot to watch the light move over the cove.' },
    { art: 'king', title: 'Stay in for a slow morning', text: 'Make time for the view from your room.' },
  ] as const).map(({ art, title, text }) => part('GROUP', {}, [
    part('IMG5', { media: resortArtwork[art], usePlaceholder: false }),
    part('HEAD1', { title, pageHeading: false }),
    part('TEXT1', { text }),
  ], 'cove-experience-' + art)), 'cove-experiences')
  const gallery = part('GRID6', { title: 'Around the resort', galleryRowHeight: 210 }, [
    ...(['coast','suite','pool','trails','king'] as const).map((key) => part('IMG5', { media: resortArtwork[key], usePlaceholder: false })),
  ], 'cove-gallery')
  const guests = part('TST10', { title: 'From our guests', text: 'Illustrative ratings and fictional guest reviews.', example: true, ratingBars: [0, 0, 1, 3, 12], countMotion: true }, [
    part('TST1', { title: 'Riley P.', text: 'We watched the fog lift from the cove over our morning coffee.', figure: 5, example: true }),
    part('TST1', { title: 'Cameron M.', text: 'The trail to the water was our favorite part of the weekend.', figure: 5, example: true }),
  ], 'cove-guests')
  const location = part('UTL7', { title: 'Find us on the coast', text: 'Example distances for this fictional resort near Newport, Oregon.',
    coordinates: { lat: 44.6368, lng: -124.0543 },
    details: ['Newport waterfront · 3 miles', 'Yaquina Head · 7 miles', 'Eugene Airport · 85 miles'],
  }, [], 'cove-location')
  const footer = part('FOOT3', { title: 'Make time for the coast', text: 'Choose dates and guests to plan your stay.',
    footerLandmark: true, shared: true }, [
    book('Plan a stay'),
    part('GROUP', {}, [link('Rooms', roomsLink), link('Experiences', experiencesLink), link('Location', locationLink)],
      undefined, { layout: { arrangement: 'row', wrap: true, gap: 12 } }),
  ], 'cove-footer')

  return {
    ...base, name: 'Driftwood Cove Resort', title: 'Driftwood Cove Resort | Oregon coast hotel',
    description: 'Explore a fictional coastal resort, compare sample rooms, and try its stay planner.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home: [nav, hero, welcome, ...(multi ? [
          pageSection('Stay overlooking the cove', 'Compare a king room and the oceanfront suite.', [link('See rooms and amenities', roomsLink)]),
          pageSection('Spend the day outdoors', 'Walk the headland, swim, or linger at the lodge.', [link('See the experiences', experiencesLink)]),
          guests,
        ] : [roomList, amenities, experiences, gallery, guests, location]), footer],
        ...(multi ? {
          'cove-rooms-page': [pageHero('Stay by the water', 'Compare room sizes, beds and sample amenities.'), roomList, amenities],
          'cove-experiences-page': [pageHero('Days at the cove', 'Plan a swim, a headland walk, or a morning with the view.'), experiences, gallery],
          'cove-location-page': [pageHero('Getting to Driftwood Cove', 'Use the sample map and distances to plan your route.'), location],
        } : {}),
      }),
      template: 'resort',
      appearance: { palette: 'resort', radius: 'soft', buttons: 'gradient', motion: 'subtle' },
    },
  }
}
