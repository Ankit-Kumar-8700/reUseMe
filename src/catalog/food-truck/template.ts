import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { truckArtwork } from './assets'

const menuLink = '#riot-menu'
const findLink = '#riot-schedule'
const orderLink = '#riot-order'
const design = { ambient: 'none', scroll: 'smooth', pageTransition: 'fade', pageTransitionDuration: 360, revealSections: true } as const
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const action = (title: string, url: string) => part('BTN1', { title, url })
const items = [
  { id: 'burger', category: 'Burgers', title: 'Double smash', text: 'Two griddled patties, cheddar, pickles and house sauce.', price: 1200, heat: 0 },
  { id: 'wrap', category: 'Wraps', title: 'Chipotle chicken wrap', text: 'Griddled chicken, crunchy slaw and smoky chipotle sauce.', price: 1050, heat: 2 },
  { id: 'fries', category: 'Sides', title: 'Loaded waffle fries', text: 'Waffle fries with queso, roasted chilies and scallions.', price: 650, heat: 3 },
  { id: 'drink', category: 'Drinks', title: 'Sparkling lime soda', text: 'Fresh lime, crushed ice and a splash of soda.', price: 350, heat: 0 },
] as const

export function foodTruckDesign(base: Project, multi: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multi) pages.push(
    { id: 'riot-menu-page', slug: 'menu', title: 'Menu', description: 'Explore burgers, wraps, sides, drinks and sample combos.', inNavigation: true, design },
    { id: 'riot-find-page', slug: 'find-us', title: 'Find us', description: 'See the weekly stops and photos from the truck.', inNavigation: true, design },
    { id: 'riot-order-page', slug: 'order', title: 'Order', description: 'Review your order list and find ordering options.', inNavigation: true, design },
  )
  const nav = part('NAV1', { title: 'Food truck navigation', shared: true, autoNavigation: false, glassOnScroll: true }, [
    link('Menu', menuLink, true), link('Find us', findLink, true),
    part('BTN1', { title: 'Order', url: orderLink }, [], 'riot-nav-order', { button: 'gradient' }),
  ], 'riot-nav', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar' } })
  const hero = part('HERO1', {}, [
    part('GROUP', {}, [
      part('HEAD1', { title: 'Big crunch.\nBigger flavor.', pageHeading: true }),
      part('TEXT1', { text: 'Smash burgers, griddled wraps and loaded fries from Griddle Riot, a fictional Portland food truck.' }),
      part('GROUP', {}, [action('See the menu', menuLink), link('Find the truck', findLink)], undefined, { layout: { arrangement: 'row', wrap: true, gap: 12 } }),
    ]),
    part('GROUP', { photoHalo: true, photoHaloStrength: 58 }, [
      part('IMG5', { media: truckArtwork.burger, mediaTilt: -9, eager: true, usePlaceholder: false }, [], 'riot-hero-burger'),
      part('UTL5', { title: 'Sample special', badgeCorner: 'top-right' }, [], 'riot-offer', { animation: 'spin', trigger: 'load', duration: 1100, repeat: 2, intensity: 100 }),
      part('UTL5', { title: 'Double smash', badgeCorner: 'bottom-left' }, [], 'riot-hero-griddled'),
      part('UTL5', { title: 'House sauce', badgeCorner: 'bottom-right' }, [], 'riot-hero-sauce'),
    ], 'riot-hero-stage'),
  ], 'riot-hero', { animation: 'bounce', trigger: 'load', duration: 720, intensity: 48 })
  const ticker = part('CAR6', { title: 'Food truck specials', labels: ['Double smash + fries', 'Loaded fries, extra heat', 'Fresh lime soda', 'Menu prices are samples'],
    fadeEdges: true }, [], 'riot-ticker')
  const menu = part('GRID5', { title: 'From the griddle', text: 'Sample USD prices. Spice marks describe the heat in this example menu.',
    search: false, filters: true, filterStyle: 'chips', filterMotion: true, transitionMs: 320 }, [
    part('BROWSE2', { title: 'Menu categories', searchAllLabel: 'All items', browseCounts: true, browseGlow: 35 }, [], 'riot-filters'),
    ...items.map(({ id, category, title, text, price, heat }) => part('CARD5', {
      title, text, category, priceCents: price, spiceLevel: heat, media: truckArtwork[id], usePlaceholder: false,
      wishlisting: true, quickAddMotion: true, addMotion: 'tada', transitionMs: 440,
      ...(id === 'burger' ? { compareMedia: truckArtwork.burgerAngle, imageSwap: true, productBadge: 'Sample special', oldPriceCents: 1400 } : {}),
      ...(id === 'drink' ? { productOptionGroups: [{ title: 'Lime', choices: [
        { label: 'Classic lime', color: '#0ead69' }, { label: 'Extra lime', color: '#c7df50', priceCents: 400 },
      ] }] } : {}),
    }, [], 'riot-item-' + id)),
  ], 'riot-menu', { layout: { columns: 4 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 2 } } })
  const combos = part('GRID1', { title: 'Make it a combo', text: 'Sample packages. Ask your ordering provider about current prices and availability.' }, [
    part('PRC1', { title: 'Wrap break', price: '$14', details: ['Chipotle chicken wrap', 'Sparkling lime soda'], action: 'Ordering options', url: orderLink }),
    part('PRC1', { title: 'Smash stack', price: '$19', details: ['Double smash', 'Loaded waffle fries', 'Sparkling lime soda'],
      featuredPlan: true, raisedPlan: true, priceGlow: true, featuredLabel: 'Sample special', action: 'Ordering options', url: orderLink }, [], 'riot-featured-combo'),
    part('PRC1', { title: 'Fries and fizz', price: '$9', details: ['Loaded waffle fries', 'Sparkling lime soda'], action: 'Ordering options', url: orderLink }),
  ], 'riot-combos', { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const schedule = part('INFO19', { title: 'Where we’re parked', text: 'Illustrative stops in Portland, Oregon. Times are local.',
    hoursTimeZone: 'America/Los_Angeles', scheduleToday: true, emptyMessage: 'No sample stop scheduled for this day.',
    schedule: [
      { day: 2, title: 'Riverside lunch', location: 'Riverside market lot · sample location', start: '11:30', end: '14:00', note: '', color: '#0ead69' },
      { day: 4, title: 'Warehouse lunch', location: 'Eastside warehouse court · sample location', start: '11:30', end: '14:00', note: '', color: '#0ead69' },
      { day: 5, title: 'Friday dinner', location: 'North Portland food pod · sample location', start: '17:00', end: '20:00', note: '', color: '#ee4266' },
      { day: 6, title: 'Market lunch', location: 'Neighborhood makers market · sample location', start: '11:00', end: '15:00', note: 'Times may vary with the market.', color: '#b36700' },
    ],
  }, [], 'riot-schedule')
  const gallery = part('GRID2', { title: 'At the window' }, [
    part('IMG8', { title: 'The truck', media: truckArtwork.truck, hoverCaption: true }, [], undefined, { ratio: '4/5' }),
    part('IMG8', { title: 'Loaded fries', media: truckArtwork.fries, hoverCaption: true }, [], undefined, { ratio: '4/3' }),
    part('IMG8', { title: 'Fresh lime soda', media: truckArtwork.drink, hoverCaption: true }, [], undefined, { ratio: '1/1' }),
  ], 'riot-photos', { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const order = part('SECTION', { title: 'Order from the truck', text: 'Use your list as a reference. Confirm ingredients, combo availability and prices with the ordering service.' }, [
    part('SIDE7', { title: 'Your order list', text: 'An estimate for this tab. Items in this list are not sent automatically.',
      cartInline: true, shared: false, url: '#riot-order-links', action: 'Ordering options' }, [], 'riot-cart'),
    part('GROUP', { text: 'Delivery and WhatsApp become available when the site owner adds the ordering links.' }, [
      part('BTN9', { title: 'Delivery', icon: '↗', liquidFill: true }, [], 'riot-delivery'),
      part('BTN9', { title: 'Order on WhatsApp', icon: '◌', liquidFill: true }, [], 'riot-whatsapp'),
    ], 'riot-order-links', { layout: { arrangement: 'row', wrap: true, gap: 12 } }),
  ], 'riot-order')
  const dock = part('NAV7', { title: 'Food truck quick links', shared: true, dockHighlight: true }, [
    part('BTN4', { title: 'Menu', url: menuLink, icon: '☰', activeLink: true }),
    part('BTN4', { title: 'Find', url: findLink, icon: '⌖', activeLink: true }),
    part('BTN4', { title: 'Order', url: orderLink, icon: '↗', activeLink: true }),
  ], 'riot-dock', { navbar: { phoneMax: 639, sticky: true } })
  const footer = part('FOOT4', { useStudioName: true, shared: true, footerFill: true, text: 'Griddle Riot is a fictional food truck.' }, [
    link('Menu', menuLink), link('Find us', findLink), link('Order', orderLink), part('UTL2'),
  ], 'riot-footer')
  return {
    ...base, name: 'Griddle Riot', title: 'Griddle Riot | Food truck and cloud kitchen',
    description: 'Explore the sample menu, weekly stops and ordering options for Griddle Riot, a fictional Portland food truck.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home: [nav, hero, ticker, ...(multi ? [
          pageSection('What’s on the griddle', 'Browse burgers, wraps, sides and drinks.', [link('See the menu', menuLink)]),
          pageSection('Catch the truck', 'Check the weekly schedule before you head out.', [link('Find our next stop', findLink)]),
        ] : [menu, combos, schedule, gallery, order]), dock, footer],
        ...(multi ? {
          'riot-menu-page': [pageHero('The menu', 'Pick a category or add items to your order list.', { actions: [link('View your list', orderLink)] }), menu, combos],
          'riot-find-page': [pageHero('Find Griddle Riot', 'Explore the example route and get a look at the truck.'), schedule, gallery],
          'riot-order-page': [pageHero('Order from Griddle Riot', 'Review your list and choose an available ordering option.'), order],
        } : {}),
      }),
      template: 'food-truck', currency: 'USD',
      appearance: { palette: 'food-truck', buttons: 'solid', radius: 'soft', motion: 'expressive' },
    },
  }
}
