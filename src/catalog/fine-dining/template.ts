import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { makeBookingField } from '../photography/model'
import { diningArtwork } from './assets'

const menuLink = '#vesper-menu'
const roomLink = '#vesper-room'
const reserveLink = '#vesper-reserve'
const design = { ambient: 'none', scroll: 'smooth', pageTransition: 'fade', pageTransitionDuration: 480, revealSections: false } as const
const fade = { animation: 'fade', trigger: 'scroll', duration: 940, easing: 'ease-out' } as const
const primary = (title: string, url: string) => part('BTN1', { title, url })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const line = () => part('RULE', {}, [], undefined, { animation: 'draw-line', trigger: 'scroll', duration: 1100, easing: 'ease-in-out' })

const courses = [
  ['From the garden', 'Celeriac custard, pickled pear and toasted hazelnut.', 'Dry orchard cider'],
  ['From the coast', 'Butter-poached hake, charred leek and brown butter.', 'Mineral white wine'],
  ['From the hearth', 'Roasted duck, black plum and smoked shallot.', 'Light-bodied Pinot Noir'],
  ['To finish', 'Bittersweet chocolate, chicory and cultured cream.', 'Roasted barley tea'],
]

export function fineDiningDesign(base: Project, multi: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multi) pages.push(
    { id: 'vesper-menu-page', slug: 'menu', title: 'Tasting menu', description: 'Explore the courses and suggested pairings at Vesper House.', inNavigation: true, design },
    { id: 'vesper-room-page', slug: 'the-room', title: 'The room', description: 'See the dining room and private dining at Vesper House.', inNavigation: true, design },
    { id: 'vesper-reserve-page', slug: 'reservations', title: 'Reservations', description: 'Send a reservation inquiry to Vesper House.', inNavigation: true, design },
  )

  const nav = part('NAV5', { title: 'Vesper House menu', shared: true, autoNavigation: false, stagger: true, transitionMs: 480, staggerInterval: 85 }, [
    ...(multi ? [part('BTN4', { title: 'Home', url: '#top', destinationPage: 'home', activeLink: true })] : []),
    link('Tasting menu', menuLink, true), link('The room', roomLink, true), primary('Reserve', reserveLink),
    part('GROUP', { title: 'Contact', menuFooter: true }, [
      part('BTN4', { title: '', useSitePhone: true }, [], 'vesper-menu-phone'),
    ], 'vesper-menu-contact'),
  ], 'vesper-nav', { navbar: { desktop: 'sidebar', tablet: 'sidebar', phone: 'sidebar', sticky: true } })
  const hero = part('HERO5', { candleFilm: true, campaignAutoplay: true, media: diningArtwork.candlelight,
    heroHeight: 82, heroImageMotion: false, overlayShade: 47, campaignFocalX: 70, campaignPhoneFocalX: 77 }, [
    part('UTL5', { title: 'Seasonal tasting menu' }),
    part('HEAD1', { title: '', useStudioName: true, pageHeading: true }),
    part('TEXT1', { text: 'An evening at the table, at its own pace.' }),
    primary('Request a table', reserveLink),
  ], 'vesper-hero', { animation: 'fade', trigger: 'load', duration: 1050, loop: true })
  const philosophy = part('TEXT1', { text: 'We serve a short menu shaped by the season and the people who grow it. Each course leaves room for the next, and each evening makes time for conversation.' }, [], 'vesper-philosophy', { ...fade, align: 'center' })
  const menu = part('PRC6', { title: 'The tasting menu', text: 'Four illustrative courses with optional pairings.',
    price: 'Menu and pairing prices available upon inquiry.', courseNumbers: true,
    stagger: true, staggerInterval: 100, courseReveal: 'fade', transitionMs: 940 }, [
    ...courses.map(([title, text, pairingNote], index) => part('PRCITEM', { title, text, pairingNote, price: '' }, [], 'vesper-course-' + (index + 1))),
  ], 'vesper-menu')
  const chef = part('GRID4', { title: 'From the kitchen', storyLayout: 'alternating', stagger: false }, [
    part('GROUP', {}, [
      part('IMG3', { media: diningArtwork.chef, archOutline: true, archRise: true, transitionMs: 950 }, [], 'vesper-chef-photo', { ratio: '4/5' }),
      part('TEXT2', { text: 'I want the plates to taste of the season and the room to feel like an invitation to linger.', location: 'Elena Vale, sample executive chef' }, [], 'vesper-chef-quote', fade),
    ], 'vesper-chef-row'),
  ], 'vesper-chef')
  const room = part('CAR5', { title: 'The dining room', text: 'A few seats, warm light and a table set for the evening.',
    desktopSlides: 1, tabletSlides: 1, phoneSlides: 1, zoom: true, arrows: true, dots: true, transitionMs: 1200 }, [
    part('IMG5', { media: diningArtwork.room, title: 'The main room' }),
    part('IMG5', { media: diningArtwork.privateRoom, title: 'The private room' }),
  ], 'vesper-room', { autoplay: true, controls: true, interval: 9, loop: true })
  const privateDining = part('CARD4', { title: 'Private dining', text: 'Gather eight guests for a seasonal menu in our private room. Tell us the occasion when you inquire.',
    media: diningArtwork.privateRoom, cardWipe: true, transitionMs: 820, action: 'Ask about private dining', url: reserveLink }, [], 'vesper-private', fade)
  const reservation = part('FORM5', { title: 'Request a reservation', text: 'Share your preferred evening and seating. Your table is confirmed only after you hear back.',
    action: 'Send reservation request', success: 'Your inquiry was sent. We’ll reply about availability.',
    bookingFutureOnly: true, hoursTimeZone: 'America/New_York', stepEffect: 'rise', transitionMs: 540, stepEasing: 'ease-out',
    fields: [
      { ...makeBookingField('guests', 'select', 'How many guests?'), options: ['1', '2', '3', '4', '5', '6', '7', '8'] },
      makeBookingField('date', 'date', 'Which date would you prefer?'),
      { ...makeBookingField('seating', 'radio', 'Where would you like to sit?'), options: ['Main dining room', 'Private dining room', 'No preference'] },
      makeBookingField('name', 'text', 'What is your name?'),
      makeBookingField('email', 'email', 'Where can we email you?'),
      { ...makeBookingField('note', 'textarea', 'Anything you’d like us to know?'), required: false, limit: 1000 },
    ],
  }, [], 'vesper-reserve')
  const mobile = part('BTN7', { title: 'Reserve', url: reserveLink, icon: '↗', shared: true, mobileOnly: true, floatingSide: 'left', floatingReveal: 'always' }, [], 'vesper-mobile-reserve')
  const footer = part('FOOT2', { useStudioName: true, shared: true, footerDividerGlow: true,
    text: 'Sample address · 12 Lantern Lane, New York\n\nSample hours · Wednesday–Sunday, 5:30–10 pm\n\nDress · Smart casual',
  }, [
    link('Tasting menu', menuLink), link('The room', roomLink), link('Reservations', reserveLink),
    part('GROUP', { footerSocial: true }, [
      part('BTN5', { title: 'Call the restaurant', icon: '☎', useSitePhone: true }, [], 'vesper-footer-phone'),
      part('BTN5', { title: 'Back to top', icon: '↑', url: '#top' }, [], 'vesper-footer-top'),
    ], 'vesper-footer-icons', { layout: { arrangement: 'row', contentHorizontal: 'center', gap: 10 } }),
  ], 'vesper-footer')

  return {
    ...base, name: 'Vesper House', title: 'Vesper House | Seasonal fine dining',
    description: 'Explore the seasonal tasting menu, dining room and reservation inquiry at fictional restaurant Vesper House.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home: [nav, hero, philosophy, line(), ...(multi ? [
          pageSection('The season, in four courses', 'Read the tasting menu and pairing notes.', [link('Explore the menu', menuLink)]),
          chef,
          pageSection('An evening in the dining room', 'See the room and inquire about a private table.', [link('See the room', roomLink)]),
        ] : [menu, line(), chef, room, privateDining, line(), reservation]), mobile, footer],
        ...(multi ? {
          'vesper-menu-page': [pageHero('Dinner at Vesper House', 'A seasonal tasting menu served at an unhurried pace.'), line(), menu,
            pageSection('Join us for dinner', 'Tell us when you would like to visit.', [primary('Request a table', reserveLink)])],
          'vesper-room-page': [pageHero('An evening in our rooms', 'Explore the main dining room and private table.'), line(), room, privateDining],
          'vesper-reserve-page': [pageHero('Plan your evening', 'Share your preferences and we’ll be in touch about your request.'), line(), reservation],
        } : {}),
      }),
      template: 'fine-dining', sitePhone: '+1 212-555-0142',
      appearance: { palette: 'fine-dining', motion: 'subtle', radius: 'sharp', buttons: 'solid' },
    },
  }
}
