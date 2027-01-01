import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { exampleReviewPhotos } from '../construction/assets'
import { makeBookingField } from '../photography/model'
import { bakeryArtwork } from './assets'

const today = '#crumb-today'
const shop = '#crumb-shop'
const pickup = '#crumb-pickup'
const cakes = '#crumb-cakes'
const visit = '#crumb-visit'
const footerId = 'crumb-visit'
const design = { ambient: 'shapes', scroll: 'smooth', pageTransition: 'fade' } as const
const row = { layout: { arrangement: 'row', wrap: true, gap: 10 } } as const
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const action = (title: string, url: string) => part('BTN1', { title, url })
const copy = (text: string) => part('TEXT1', { text })
const heroPhotos = ['sourdough', 'pastry', 'cake', 'celebration'] as const
const products = [
  { id: 'loaf', title: 'Country sourdough', category: 'Bread', cents: 850, photo: 'sourdough', text: 'Slow-fermented, with a crisp crust.', baked: 'Sample bake · 7:30 am' },
  { id: 'half', title: 'Half country loaf', category: 'Bread', cents: 475, photo: 'sourdough', text: 'A smaller portion of our country loaf.' },
  { id: 'croissant', title: 'Butter croissant', category: 'Pastry', cents: 400, photo: 'pastry', text: 'Golden layers with a tender center.', baked: 'Sample bake · 8:00 am' },
  { id: 'pair', title: 'Croissant pair', category: 'Pastry', cents: 750, photo: 'pastry', text: 'Two butter croissants to share.' },
  { id: 'berry', title: 'Strawberry layer cake', category: 'Cake', cents: 4200, photo: 'cake', text: 'Vanilla layers, blush buttercream and berries.', baked: 'Sample bake · 9:30 am' },
  { id: 'chocolate', title: 'Chocolate celebration cake', category: 'Cake', cents: 4600, photo: 'celebration', text: 'Cocoa layers with piped chocolate buttercream.' },
] as const

export function bakeryDesign(base: Project, multi: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multi) pages.push(
    { id: 'crumb-shop-page', slug: 'shop', title: 'Shop', description: 'Browse bread, pastry and cakes, then request a pickup.', inNavigation: true, design },
    { id: 'crumb-cakes-page', slug: 'custom-cakes', title: 'Custom cakes', description: 'Share the occasion, cake size, flavor and pickup date for a custom request.', inNavigation: true, design },
    { id: 'crumb-visit-page', slug: 'visit', title: 'Visit', description: 'See the sample bakery hours, map and pickup details.', inNavigation: true, design },
  )
  const nav = part('NAV2', { title: 'Honey & Crumb navigation', shared: true, autoNavigation: false, brandGap: 205 }, [
    part('GROUP', {}, [link('Today', today, true), link('Shop', shop, true)]),
    part('GROUP', {}, [link('Cakes', cakes, true),
      part('BTN4', { title: 'Visit', url: visit, activeLink: true, ...(multi ? { destinationPage: 'crumb-visit-page' } : {}) }),
      action('Order for pickup', pickup)]),
  ], 'crumb-nav', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar' } })
  const hero = part('HERO8', { collageAngle: 7, collageDrift: true, collagePointer: 8, motionDuration: 24 }, [
    part('UTL5', { title: 'Mixed, rested, baked' }, [], 'crumb-sticker', { animation: 'wobble', trigger: 'load', duration: 740, repeat: 2, intensity: 65 }),
    part('HEAD1', { title: 'A good day starts with bread.', pageHeading: true }),
    copy('Country loaves, golden pastries and cakes for the days worth celebrating.'),
    part('GROUP', {}, [action('Order for pickup', pickup), link('Browse the bakery', shop)], undefined, row),
    ...heroPhotos.map((key) => part('IMG5', { media: bakeryArtwork[key], usePlaceholder: false })),
  ], 'crumb-hero')
  const fresh = part('CAR2', { title: 'Fresh today', text: 'Illustrative bake times. Ask the bakery about today’s availability.',
    desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2, arrows: true, dots: true, transitionMs: 380 },
  products.filter((item) => 'baked' in item).map((item) => part('CARD1', {
    productRef: 'crumb-product-' + item.id, title: item.title, text: item.text, media: bakeryArtwork[item.photo], usePlaceholder: false,
  }, [
    part('UTL5', { title: item.baked }),
  ], 'crumb-fresh-' + item.id)), 'crumb-today', { autoplay: false, loop: false })
  const catalog = part('GRID5', { title: 'The bakery counter', text: 'Browse the sample menu. Prices are illustrative and in USD.',
    search: false, filters: true, filterMotion: true, transitionMs: 320 }, [
    part('BROWSE2', { title: 'Bakery categories', searchAllLabel: 'All bakes', browseCounts: true, browseGlow: 42 }, [], 'crumb-categories'),
    ...products.map((item, index) => part('CARD5', {
      title: item.title, category: item.category, text: item.text, priceCents: item.cents, media: bakeryArtwork[item.photo], usePlaceholder: false,
      action: 'Request pickup', url: pickup, requestOnly: true, requestField: 'items',
    }, [], 'crumb-product-' + item.id, { animation: 'pop', trigger: 'scroll', duration: 420, delay: (index % 3) * 70, intensity: 60 })),
  ], 'crumb-shop', { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 2 } } })
  const pickupForm = part('FORM7', { title: 'Request a pickup', text: 'Tell us what you’d like and when you plan to visit. The bakery confirms availability and the final total.',
    action: 'Send pickup request', success: 'Your pickup request was sent. Please wait for confirmation.', bookingFutureOnly: true, hoursSource: footerId,
    fields: [
      { ...makeBookingField('items', 'textarea', 'Items and quantities'), placeholder: 'For example, one country loaf and two croissants', limit: 1000 },
      makeBookingField('date', 'date', 'Pickup date'), makeBookingField('name', 'text', 'Name'), makeBookingField('email', 'email', 'Email address'),
    ],
  }, [], 'crumb-pickup')
  const cakeRequest = part('FORM4', { title: 'Plan a custom cake',
    text: 'Tell us about your celebration. The bakery confirms the design, price and pickup date after reviewing the request.',
    action: 'Send cake request', success: 'Your cake request was sent. The bakery will reply with availability and pricing.',
    reviewLabel: 'Review your cake request', formSteps: ['Cake details', 'Date and note', 'Contact'],
    stepEffect: 'rise', transitionMs: 280, stepEasing: 'ease-out', bookingFutureOnly: true, hoursSource: footerId,
    fields: [
      { ...makeBookingField('occasion', 'select', 'Occasion'), options: ['Birthday', 'Anniversary', 'Gathering', 'Other'], formStep: 1 },
      { ...makeBookingField('size', 'select', 'Cake size'), options: ['6 inch', '8 inch', '10 inch'], formStep: 1 },
      { ...makeBookingField('flavor', 'radio', 'Flavor'), options: ['Vanilla and strawberry', 'Chocolate', 'Lemon'], presentation: 'service', formStep: 1 },
      { ...makeBookingField('date', 'date', 'Requested pickup date'), formStep: 2 },
      { ...makeBookingField('note', 'textarea', 'Decoration or flavor notes'), required: false, limit: 1200, formStep: 2 },
      { ...makeBookingField('name', 'text', 'Name'), formStep: 3 },
      { ...makeBookingField('email', 'email', 'Email address'), formStep: 3 },
    ],
  }, [], 'crumb-cakes')
  const gallery = part('GRID2', { title: 'Celebrations', text: 'Explore sample finishes to help you describe the cake you have in mind.' }, [
    part('IMG8', { title: 'Blush strawberry cake', media: bakeryArtwork.cake, usePlaceholder: false, hoverCaption: true }, [], 'crumb-gallery-berry', { ratio: '4/5' }),
    part('IMG8', { title: 'Chocolate rosette cake', media: bakeryArtwork.celebration, usePlaceholder: false, hoverCaption: true }, [], 'crumb-gallery-chocolate', { ratio: '1/1' }),
    part('IMG8', { title: 'Lemon buttercream cake', media: bakeryArtwork.lemon, usePlaceholder: false, hoverCaption: true }, [], 'crumb-gallery-lemon', { ratio: '4/3' }),
  ], 'crumb-celebrations', { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const process = part('INFO5', { title: 'A little time makes all the difference', stagger: true, staggerInterval: 90 }, [
    part('STEP', { title: 'Mix', text: 'Bring flour, water and starter together.' }),
    part('STEP', { title: 'Rest', text: 'Give the dough time to ferment and develop flavor.' }),
    part('STEP', { title: 'Bake', text: 'Bake until the crust is deeply golden.' }),
    part('STEP', { title: 'Share', text: 'Cool, slice and bring it to the table.' }),
  ], 'crumb-process')
  const reviews = part('GRID1', { title: 'From the neighborhood', text: 'Fictional reviews for this bakery starter.' }, [
    part('TST1', { title: 'Morgan L.', location: 'Neighborhood regular', text: 'We brought home a loaf for dinner and ate the first slice on the walk back.',
      figure: 5, example: true, reviewGlass: true, reviewRaised: false, media: { image: exampleReviewPhotos[0], alt: '', position: 50 } }),
    part('TST1', { title: 'Avery K.', location: 'Birthday host', text: 'The chocolate cake was the first thing everyone asked about.',
      figure: 5, example: true, reviewGlass: true, reviewRaised: true, media: { image: exampleReviewPhotos[1], alt: '', position: 50 } }),
    part('TST1', { title: 'Jordan R.', location: 'Weekend customer', text: 'The croissants made our Saturday breakfast feel like an occasion.',
      figure: 5, example: true, reviewGlass: true, reviewRaised: false, media: { image: exampleReviewPhotos[2], alt: '', position: 50 } }),
  ], 'crumb-reviews')
  const footer = part('FOOT6', { title: 'Honey & Crumb', useStudioName: true, useSitePhone: true, shared: true,
    text: 'Fictional bakery details for this starter. Replace them with your own before publishing.',
    location: 'Northeast Portland, Oregon · sample location', coordinates: { lat: 45.5565, lng: -122.6345 },
    hoursTimeZone: 'America/Los_Angeles', hours: ['Closed','8 am–3 pm','8 am–3 pm','8 am–3 pm','8 am–3 pm','8 am–4 pm','8 am–2 pm'],
  }, [link('Shop', shop), link('Custom cakes', cakes), part('UTL2')], footerId)

  return {
    ...base, name: 'Honey & Crumb', title: 'Honey & Crumb | Neighborhood bakery',
    description: 'Browse a fictional bakery’s bread, pastries and cakes, then explore its pickup and custom-cake request forms.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home: [nav, hero, fresh, ...(multi ? [
          pageSection('Find something for the table', 'Browse all three categories and request a pickup.', [link('Visit the shop', shop)]),
          pageSection('A cake for the occasion', 'Pick a size and flavor, then tell us about your plans.', [link('Explore custom cakes', cakes)]),
          process, reviews,
        ] : [catalog, pickupForm, cakeRequest, gallery, process, reviews]), footer],
        ...(multi ? {
          'crumb-shop-page': [
            pageHero('Bread, pastry and cakes', 'See the sample menu and request the bakes you would like to pick up.', { actions: [link('Browse the counter', shop)] }),
            catalog, pickupForm, pageSection('Looking for a custom design?', 'Tell us about the occasion and when you need your cake.', [link('Request a custom cake', cakes)]),
          ],
          'crumb-cakes-page': [
            pageHero('A cake for your kind of celebration', 'Tell us the occasion, size and flavor. Review the request before sending.', { actions: [link('Start a cake request', cakes)] }),
            cakeRequest, gallery,
            pageSection('Prefer something from the counter?', 'See the cakes in the sample shop.', [link('Browse ready-to-order cakes', shop)]),
          ],
          'crumb-visit-page': [
            pageHero('Come by the bakery', 'Use the map and hours below to plan a pickup once your request is confirmed.', { actions: [link('See hours and map', visit)] }),
            pageSection('Picking up a request', 'Wait for the bakery to confirm the details before you make the trip.', [link('Request a pickup', pickup)]),
            pageSection('Looking for a celebration cake?', 'Include the date and the approximate number of servings in your inquiry.', [link('Plan a cake', cakes)]),
          ],
        } : {}),
      }),
      template: 'bakery', sitePhone: '+1 503-555-0142',
      appearance: { palette: 'bakery', motion: 'subtle', radius: 'rounded', buttons: 'solid' },
    },
  }
}
