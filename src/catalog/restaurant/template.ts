import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { exampleReviewPhotos } from '../construction/assets'
import { makeBookingField } from '../photography/model'
import { restaurantArtwork } from './assets'

const menuAnchor = '#linden-menu'
const storyAnchor = '#linden-story'
const galleryAnchor = '#linden-gallery'
const visitAnchor = '#linden-visit'
const reserveAnchor = '#linden-reserve'
const hoursFooter = 'linden-visit'
const design = { ambient: 'grain', scroll: 'smooth', pageTransition: 'fade' } as const
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const primary = (title: string, url: string) => part('BTN1', { title, url })
const copy = (text: string) => part('TEXT1', { text })
const row = { layout: { arrangement: 'row', gap: 10, wrap: true } } as const
const photoLabels = {
  room: 'The dining room', prep: 'Bread at the worktable', dish: 'Mushroom and sage gnocchi',
  espresso: 'Espresso by the window', table: 'A table for two',
}
const photo = (image: keyof typeof restaurantArtwork, lightbox = true) => part(lightbox ? 'IMG8' : 'IMG5', {
  title: photoLabels[image], media: restaurantArtwork[image], usePlaceholder: false,
})

const dishes = [
  { category: 'Starters', items: [
    { title: 'Warm sourdough', price: '$8', text: 'Cultured butter and olive oil.', details: ['Vegetarian'] },
    { title: 'White bean toast', price: '$12', text: 'Roasted garlic, lemon and parsley on grilled bread.', details: ['Plant-based'] },
    { title: 'Crisp chicory', price: '$13', text: 'Pear, walnuts and cider vinaigrette.', details: ['Plant-based', 'Contains nuts'] },
  ] },
  { category: 'Mains', items: [
    { title: 'Mushroom and sage gnocchi', price: '$24', text: 'Pan-browned mushrooms, lemon butter and crisp sage.', details: ['Vegetarian'] },
    { title: 'Butter beans and greens', price: '$21', text: 'Slow-cooked beans, chard, grilled lemon and sourdough.', details: ['Plant-based'] },
    { title: 'Roast chicken', price: '$28', text: 'Crisp potatoes, mustard greens and pan jus.', details: [] },
  ] },
  { category: 'Desserts', items: [
    { title: 'Olive oil cake', price: '$10', text: 'Orange zest and softly whipped cream.', details: ['Vegetarian'] },
    { title: 'Poached pear', price: '$9', text: 'Vanilla syrup and orange peel.', details: ['Plant-based'] },
  ] },
  { category: 'Drinks', items: [
    { title: 'House lemonade', price: '$6', text: 'Fresh lemon, sparkling water and rosemary.', details: ['Alcohol-free'] },
    { title: 'Batch coffee', price: '$4', text: 'A rotating local roast, served black or with milk.', details: ['Alcohol-free'] },
    { title: 'Ginger spritz', price: '$8', text: 'Ginger, grapefruit and soda.', details: ['Alcohol-free'] },
  ] },
]

export function restaurantDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'linden-menu-page', slug: 'menu', title: 'Menu', description: 'Explore the example starters, mains, desserts, drinks and kitchen specials.', inNavigation: true, design },
    { id: 'linden-about-page', slug: 'about', title: 'About', description: 'Read the fictional restaurant’s story and see its dining room and kitchen.', inNavigation: true, design },
    { id: 'linden-visit-page', slug: 'visit', title: 'Visit and reserve', description: 'See the example opening hours and how reservation requests work.', inNavigation: true, design },
  )
  const navigation = part('NAV2', { title: 'Linden Table navigation', shared: true, autoNavigation: false, navHairline: true, brandGap: 172 }, [
    part('GROUP', {}, [link('Menu', menuAnchor, true), link('Story', storyAnchor, true)]),
    part('GROUP', {}, [link('Gallery', galleryAnchor, true),
      part('BTN4', { title: 'Visit', url: visitAnchor, activeLink: true, ...(multipage ? { destinationPage: 'linden-visit-page' } : {}) }),
      primary('Reserve', reserveAnchor)]),
  ], 'linden-nav', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar' } })
  const dock = part('NAV7', { title: 'Call or reserve', shared: true }, [
    part('BTN2', { title: 'Call', useSitePhone: true }), primary('Reserve', reserveAnchor),
  ], 'linden-dock', { navbar: { sticky: true, phoneMax: 639 } })
  const hero = part('HERO2', { media: restaurantArtwork.dish, eager: true, usePlaceholder: false, heroHeight: 77, overlayShade: 88, heroZoomSeconds: 20 }, [
    part('UTL5', { title: 'Check opening hours', hoursSource: hoursFooter }),
    part('HEAD1', { title: 'Good food. A little closer to home.', pageHeading: true }),
    copy('A neighborhood table for lemon-butter gnocchi, warm bread and an evening worth taking slowly.'),
    part('GROUP', {}, [primary('Explore the menu', menuAnchor), part('BTN2', { title: 'Request a table', url: reserveAnchor })], undefined, row),
    part('BTN4', { title: 'Scroll to explore', icon: '↓', heroScrollCue: true, url: multipage ? '#linden-overview' : storyAnchor }),
  ], 'linden-hero')
  const story = part('GRID4', { title: 'The story of Linden Table', stagger: true }, [
    part('GROUP', {}, [
      part('GROUP', { photoOverlap: 15 }, [photo('prep'), photo('room')]),
      part('GROUP', { title: 'Bread first, always', text: 'Linden Table is a fictional neighborhood restaurant inspired by small dining rooms where the bread comes out warm and the menu changes with the market.' }, [
        copy('Our sample kitchen has a short list of favorites, a chalkboard for the weekend, and time to answer questions about the menu.'),
        link('See the dining room', galleryAnchor),
      ]),
    ]),
  ], 'linden-story')
  const menu = part('INFO2', { title: 'From the kitchen', menuTabs: true, text: 'Sample dishes and prices in USD. Ask staff about ingredients and cross-contact when adapting this menu.' }, dishes.map(({ category, items }) =>
    part('TAB', { title: category }, [part('PRC6', { title: '', stagger: true, staggerInterval: 80 }, items.map((item) => part('PRCITEM', item)))])), 'linden-menu')
  const specials = part('CAR2', { title: 'Kitchen specials', desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2, arrows: true, dots: true, transitionMs: 360 }, [
    part('CARD1', { title: 'Mushroom and sage gnocchi', text: 'Our sample signature dish.', media: restaurantArtwork.dish }),
    part('CARD1', { title: 'Bread for the table', text: 'Warm sourdough with the day’s butter.', media: restaurantArtwork.prep }),
    part('CARD1', { title: 'Sunday supper', text: 'A shorter menu for a slower evening.', media: restaurantArtwork.room }),
  ], 'linden-specials', { autoplay: false, loop: false })
  const gallery = part('GRID7', { title: 'A look around the table', text: 'Illustrative images for this restaurant starter.' }, [
    photo('room'), photo('prep'), photo('dish'), photo('espresso'),
    part('GROUP', { overlay: true }, [
      photo('table'),
      part('OVR1', { title: 'Restaurant gallery', action: 'View all photos', backLabel: 'Close gallery', previewWidth: 900 }, [
        part('GRID1', {}, (Object.keys(photoLabels) as (keyof typeof restaurantArtwork)[]).map((key) => photo(key, false)), undefined,
          { layout: { columns: 2 }, responsive: { linked: false, phone: { columns: 1 } } }),
      ], 'linden-gallery-all'),
    ]),
  ], 'linden-gallery')
  const praise = part('TST2', { title: 'Guest words', text: 'Fictional comments for the sample restaurant.', arrows: true, dots: true }, [
    ...[
      ['Morgan R.', 'We ordered another little round of bread just to stay a bit longer.'],
      ['Jules P.', 'The gnocchi had crisp edges and the room felt easy to settle into.'],
      ['Charlie H.', 'A quiet corner and a menu you can read without asking for directions.'],
    ].map(([title, text], index) => part('TST1', { title, text, example: true,
      media: { image: exampleReviewPhotos[index], alt: '', position: 50 } })),
  ], 'linden-guest-words', { autoplay: true, interval: 6, controls: true, loop: true })
  const reserve = part('FORM7', {
    title: 'Request a table', text: 'Choose your preferred time. A request needs confirmation from the restaurant.',
    action: 'Send reservation request', success: 'Your request was sent. Please wait for confirmation.', bookingFutureOnly: true,
    bookingStaged: true, hoursSource: hoursFooter, formSteps: ['Date and guests', 'Time', 'Your details'],
    fields: [
      { ...makeBookingField('date', 'date', 'Date'), formStep: 1 },
      { ...makeBookingField('guests', 'select', 'Party size'), options: ['1 guest', '2 guests', '3 guests', '4 guests', '5 guests', '6 guests', '7 guests', '8 guests'], formStep: 1 },
      { ...makeBookingField('time', 'radio', 'Preferred time'), options: ['5:00 pm', '6:00 pm', '7:00 pm', '8:00 pm'],
        unavailable: ['7:00 pm'], presentation: 'slot', help: 'Illustrative dinner slots in the restaurant’s local time. Availability is confirmed separately.', formStep: 2 },
      { ...makeBookingField('name', 'text', 'Name'), limit: 100, formStep: 3 },
      { ...makeBookingField('email', 'email', 'Email address'), formStep: 3 },
      { ...makeBookingField('request', 'textarea', 'Anything we should know?'), required: false, limit: 1000, formStep: 3 },
    ],
  }, [], 'linden-reserve')
  const visit = part('FOOT6', { title: 'Linden Table', useStudioName: true, useSitePhone: true, shared: true, highlightToday: true, hoursTimeZone: 'America/Los_Angeles',
    text: 'Sample restaurant details. Replace the location and hours with your own before publishing.',
    location: 'Pioneer Square, Seattle · sample location', coordinates: { lat: 47.6016, lng: -122.3343 },
    hours: ['Closed', '5–9 pm', '5–9 pm', '5–9 pm', '5–10 pm', '5–10 pm', '5–9 pm'],
  }, [link('Menu', menuAnchor), link('Request a table', reserveAnchor), part('UTL2')], hoursFooter)

  return {
    ...base, name: 'Linden Table', title: 'Linden Table | Neighborhood restaurant',
    description: 'Explore a fictional neighborhood restaurant, its seasonal menu, dining room, hours and reservation request form.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home: [navigation, dock, hero, ...(multipage ? [
          { ...pageSection('A short menu, served with care', 'Browse the current example dishes, dietary labels and kitchen specials.', [link('Read the menu', menuAnchor)]), key: 'linden-overview' },
          pageSection('A room made for conversation', 'See the dining room and read how the sample restaurant came together.', [link('Read our story', storyAnchor), link('See the gallery', galleryAnchor)]),
          pageSection('Make an evening of it', 'See the opening hours and request a time for dinner.', [link('Plan a visit', reserveAnchor)]),
        ] : [story, menu, specials, gallery, praise, reserve]), visit],
        ...(multipage ? {
          'linden-menu-page': [
            pageHero('Seasonal dishes for a neighborhood table', 'Begin with bread, find a main, and leave room for something sweet.', { actions: [link('Jump to the menu', menuAnchor)] }),
            menu, specials,
            pageSection('Planning a dinner?', 'Choose a preferred time and tell us the size of your party.', [link('Request a table', reserveAnchor)]),
          ],
          'linden-about-page': [
            pageHero('A small dining room with a long table', 'Warm bread and a good place to spend the evening.', { actions: [link('Read the story', storyAnchor)] }),
            story, gallery, praise,
            pageSection('See what the kitchen is cooking', 'A short list of starters and mains, plus desserts and drinks.', [link('Open the menu', menuAnchor)]),
          ],
          'linden-visit-page': [
            pageHero('Come by for dinner', 'Check the hours, choose a preferred time and learn what to expect.', { actions: [link('Jump to reservations', reserveAnchor)] }),
            reserve,
            pageSection('For parties larger than eight', 'Use the contact number below to ask about seating options.'),
            pageSection('Before you set out', 'The map below shows the sample neighborhood. Replace it with your own location.', [link('See hours and map', visitAnchor)]),
          ],
        } : {}),
      }),
      template: 'restaurant', sitePhone: '+1 206-555-0148',
      appearance: { palette: 'restaurant', motion: 'subtle', radius: 'soft', buttons: 'solid' },
    },
  }
}
