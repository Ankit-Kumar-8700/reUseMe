import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { makeBookingField } from '../photography/model'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { pageHero } from '../builder/page-sections'
import type { BuilderContent } from '../builder/model'
import { groceryImage } from './assets'

const items = [
  { id: 'berries', name: 'Market berries', aisle: 'Fruit', image: 'berries', alt: 'A bowl with strawberries and blueberries',
    aisleDescription: 'Sweet seasonal picks.', description: 'Strawberries and blueberries for breakfast bowls and easy snacks.', price: 550, sizes: [['250 g', 550], ['500 g', 950]] },
  { id: 'carrots', name: 'Rainbow carrots', aisle: 'Vegetables', image: 'roots', alt: 'Orange and purple carrots with leafy tops',
    aisleDescription: 'Hearty roots for roasting.', description: 'Colorful carrots for roasting, slaws and soups.', price: 350, sizes: [['500 g', 350], ['1 kg', 625]] },
  { id: 'greens', name: 'Market greens', aisle: 'Leafy greens', image: 'greens', alt: 'Kale, spinach and chard arranged on a table',
    aisleDescription: 'Tender leaves for salads.', description: 'A mix of tender leaves for salads or a quick sauté.', price: 490, sizes: [['200 g', 490], ['400 g', 850]] },
  { id: 'sourdough', name: 'Country sourdough', aisle: 'Bakery', image: 'bread', alt: 'Sourdough loaf with a few cut slices',
    aisleDescription: 'Country loaves and slices.', description: 'A crisp crust and open crumb for toast or a simple supper.', price: 700, sizes: [['Half loaf', 700], ['Whole loaf', 1200]] },
  { id: 'eggs', name: 'Brown eggs', aisle: 'Eggs', image: 'eggs', alt: 'Brown eggs in a paper carton',
    aisleDescription: 'Brown eggs by the carton.', description: 'An everyday staple for baking, breakfast, and lunch.', price: 550, sizes: [['6 eggs', 550], ['12 eggs', 950]] },
  { id: 'oats', name: 'Rolled oats', aisle: 'Pantry', image: 'pantry', alt: 'Rolled oats and seeds beside a glass jar',
    aisleDescription: 'Oats for breakfast and baking.', description: 'Whole rolled oats for porridge and overnight breakfasts.', price: 425, sizes: [['500 g', 425], ['1 kg', 750]] },
  { id: 'herbs', name: 'Kitchen herbs', aisle: 'Herbs', image: 'herbs', alt: 'Fresh basil, parsley and mint tied in bunches',
    aisleDescription: 'Fresh, fragrant bunches.', description: 'Basil, parsley and mint for finishing meals.', price: 325, sizes: [['1 bunch', 325], ['2 bunches', 550]] },
  { id: 'box', name: 'Seasonal market box', aisle: 'Seasonal boxes', image: 'box', alt: 'A paper produce box filled with vegetables and fruit',
    aisleDescription: 'Mixed produce by the box.', description: 'A one-off assortment of seasonal produce.', price: 1800, sizes: [['Small box', 1800], ['Large box', 2900]] },
] as const

type GroceryItem = typeof items[number]
const productId = (item: GroceryItem) => 'grocery-product-' + item.id
const itemId = (item: GroceryItem) => 'grocery-item-' + item.id
const photo = (name: string, alt: string) => ({ image: groceryImage(name), alt, position: 50 })
const shop = '#grocery-shop'
const offers = '#grocery-offers'
const cart = '#grocery-cart'
const checkout = '#grocery-checkout'
const box = '#grocery-weekly-box'
const delivery = '#grocery-delivery'
const design = { scroll: 'smooth', pageTransition: 'fade' } as const
const heading = (title: string) => part('HEAD1', { title, pageHeading: true })
const copy = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, options: BuilderContent = {}) => part('BTN4', { title, url, ...options })
const action = (title: string, url: string, options: BuilderContent = {}) => part('BTN1', { title, url, ...options })
const section = (title: string, text: string, children: SectionSpec[] = []) => part('SECTION', { title, text }, children)
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)

export function groceryDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'grocery-shop-page', slug: 'shop', title: 'Shop', description: 'Browse eight grocery aisles and choose a pack size.', inNavigation: true, design },
    { id: 'grocery-offers-page', slug: 'offers', title: 'Offers', description: 'Explore the seasonal grocery edit and sample weekly box plans.', inNavigation: true, design },
    { id: 'grocery-cart-page', slug: 'cart', title: 'Cart', description: 'Review your grocery bag and try demo checkout.', inNavigation: true, design },
    ...items.map((item) => ({ id: itemId(item), slug: 'item-' + item.id, title: item.name, description: item.description,
      inNavigation: false, useProductSeo: true, design })),
  )
  const drawer = part('SIDE7', {
    title: 'Basket', url: checkout, action: 'Demo checkout', cartMotion: true, stickyCartTotal: true, shared: false,
  }, [link('View basket', cart)])
  const account = part('OVR1', {
    title: 'Account demo', action: 'Account', menuFooter: true, text: 'A sample account menu. Sign-in and registration are disabled in this demo.',
  }, [
    part('BTN2', { title: 'Sign in' }), part('BTN2', { title: 'Create account' }),
  ], 'grocery-account')
  const nav = part('NAV6', { title: 'Grocery navigation', shared: true, autoNavigation: false, hideCategoriesOnScroll: true, wishlisting: true },
    [part('BROWSE1', { title: 'Search groceries', location: 'Search berries, bread, herbs…', searchCategories: true }),
      link('Aisles', '#grocery-aisles', { activeLink: true }), link('Shop', shop, { activeLink: true, activeOnPages: multipage ? items.map(itemId) : [] }),
      link('Offers', offers, { activeLink: true }), link('Weekly box', box), link('Delivery', delivery), account, drawer],
    'grocery-navigation', { navbar: { sticky: true, phone: 'dropdown', tablet: 'expanded' } })
  const dock = part('NAV7', { title: 'Grocery shortcuts', shared: true, dockHighlight: true }, [
    link('Aisles', '#grocery-aisles', { icon: '▦', activeLink: true }),
    link('Shop', shop, { icon: '▤', activeLink: true, activeOnPages: multipage ? items.map(itemId) : [] }),
    link('Offers', offers, { icon: '✦', activeLink: true }), link('Box', box, { icon: '◇' }),
    link('Basket', cart, { icon: '▱', activeLink: true }),
  ], 'grocery-dock')
  const hero = part('HERO8', { collageAngle: 6, collageDrift: true, collagePointer: 10, motionDuration: 24 }, [
    part('UTL5', { title: 'Seasonal groceries' }), heading('Good food, close to home.'),
    copy('Fill your basket with seasonal produce, bakery favorites and pantry staples. Check a sample postcode to preview the delivery flow.'),
    action('Shop the aisles', '#grocery-aisles'), link('Check delivery', delivery),
    ...[items[0], items[1], items[2], items[3]].map((item) => part('IMG5', { usePlaceholder: false, media: photo(item.image, item.alt) })),
  ], 'grocery-hero')
  const aisles = part('GRID1', { title: 'Shop by aisle', text: 'Eight aisles for an everyday basket.' }, items.map((item) =>
    part('CARD1', { title: item.aisle, text: item.aisleDescription, action: 'Shop ' + item.aisle.toLowerCase(), url: shop,
      usePlaceholder: false, shopCategory: item.aisle, media: photo(item.image, item.alt), cardImageZoom: true, cardZoomPercent: 112 },
    [], 'grocery-aisle-' + item.id, { ratio: '4/3' })),
    'grocery-aisles', columns(4, 3, 2))
  const alternate = (item: GroceryItem) => photo(item.image + '-detail', 'Close-up detail of ' + item.name.toLowerCase())
  const product = (item: GroceryItem) => part('CARD5', {
    title: item.name, category: item.aisle, text: item.description, priceCents: item.price,
    oldPriceCents: item.id === 'berries' ? 650 : item.id === 'carrots' ? 425 : undefined,
    productBadge: item.id === 'berries' || item.id === 'carrots' ? 'Market pick' : undefined,
    media: photo(item.image, item.alt), compareMedia: alternate(item), usePlaceholder: false,
    productOptionGroups: [{ title: 'Pack size', choices: item.sizes.map(([label, priceCents]) => ({ label, priceCents })) }],
    productQuantity: true, wishlisting: true, addBounce: true, quickAddMotion: true, imageSwap: true, transitionMs: 320, glassSurface: true,
    action: 'View details', ...(multipage ? { destinationPage: itemId(item), url: '#content' } : { dialogTarget: itemId(item) }),
  }, [], productId(item))
  const detail = (item: GroceryItem) => part('CARD5', {
    productRef: productId(item), productDetail: true, productModal: !multipage, productQuantity: true, addBounce: true, transitionMs: 320, glassSurface: true,
  }, [
    part('CAR4', { title: 'Product photos', imageSwap: true }, [
      part('IMG5', { title: item.name, productRef: productId(item), productImage: 'primary', lightbox: true }),
      part('IMG5', { title: 'Close-up', productRef: productId(item), productImage: 'alternate', lightbox: true }),
    ]),
    part('BROWSE8', { title: 'Choose a pack' }),
  ], itemId(item))
  const picks = part('GRID1', { title: 'Today’s picks', text: 'Choose a pack size and quantity before adding it to your basket.' },
    items.slice(0, 4).map((item) => part('CARD5', {
      productRef: productId(item), addBounce: true, productQuantity: true, wishlisting: true, transitionMs: 320, glassSurface: true,
    })), 'grocery-picks', columns(4, 2, 2))
  const catalog = part('GRID5', { title: 'Shop the market', text: 'Browse by aisle, search for ingredients, or sort by price.',
    search: true, filters: true, shopFilters: true, shopControls: 'elements', emptyMessage: 'No products in this aisle match your search.',
  }, [part('BROWSE3', { title: 'Filter groceries', location: 'Aisles' }), part('BROWSE4', { title: 'Sort groceries' }), part('BROWSE9'),
    ...items.map(product)], 'grocery-shop', { ...columns(4, 3, 2), pageSize: 6 })
  const promotions = part('CAR1', { title: 'Offers from the market', transitionMs: 800, arrows: true, dots: true }, [
    part('CARD4', { title: 'Berry breakfast', text: 'Pair market berries with rolled oats for a simple breakfast.', media: photo('berries', items[0].alt),
      price: 'From $5.50', cardWipe: true, action: 'Shop fruit', url: shop, shopCategory: 'Fruit' }),
    part('CARD4', { title: 'Fresh from the bakery', text: 'Slice country sourdough for toast, sandwiches, and supper.', media: photo('bread', items[3].alt),
      price: 'From $7.00', cardWipe: true, action: 'Shop bakery', url: shop, shopCategory: 'Bakery' }),
    part('CARD4', { title: 'The seasonal market box', text: 'Build meals around an assortment of fruit and vegetables.', media: photo('box', items[7].alt),
      price: 'From $18.00', cardWipe: true, action: 'Shop one-off boxes', url: shop, shopCategory: 'Seasonal boxes' }),
  ], 'grocery-offers', { autoplay: true, interval: 5, loop: true, controls: true })
  const weekly = part('PRC3', { title: 'The weekly box', text: 'Choose a basket size and compare sample weekly and four-week prices. Demo subscriptions.',
    labels: ['Weekly', 'Four weeks'], transitionMs: 300,
  }, [
    { title: 'Small box', price: '$18 / week', alternatePrice: '$68 / four weeks', periodSavings: 'Save $4',
      details: ['4–5 seasonal items', 'Sample size for one or two'] },
    { title: 'Market box', price: '$28 / week', alternatePrice: '$104 / four weeks', periodSavings: 'Save $8',
      details: ['7–8 seasonal items', 'A mix of produce and herbs'] },
    { title: 'Family box', price: '$38 / week', alternatePrice: '$144 / four weeks', periodSavings: 'Save $8',
      details: ['10–12 seasonal items', 'Larger packs for shared meals'] },
  ].map((tier) => part('PRC1', { ...tier, url: '#grocery-box-demo', action: 'See demo details' })), 'grocery-weekly-box')
  const boxDemo = section('How the box demo works', 'Prices illustrate the two billing periods. This example does not sign anyone up or collect payment.',
    [action('Shop a one-off box', shop, { shopCategory: 'Seasonal boxes' })])
  boxDemo.key = 'grocery-box-demo'
  const farms = part('GRID4', { title: 'Our farms', text: 'These are example grower profiles. Replace them with your own sourcing details.', storyLayout: 'stacked' }, [
    part('CARD4', { title: 'Cloverbank Market Garden', text: 'An illustrative grower profile for small-batch leafy greens and herbs.',
      media: photo('farm', 'Rows of vegetables and a small wooden farmstand in morning light'), cardWipe: true, action: 'Shop leafy greens', url: shop, shopCategory: 'Leafy greens' }),
    part('CARD4', { title: 'Low Meadow Farm', text: 'An illustrative grower profile for roots, carrots and rotating field crops.',
      media: photo('roots', items[1].alt), cardWipe: true, action: 'Shop vegetables', url: shop, shopCategory: 'Vegetables' }),
  ], 'grocery-farms')
  const postcode = part('FORM6', {
    title: 'Check delivery', text: 'Demo only. Try 10001 for a sample match.',
    deliveryDemo: true, deliveryPrefixes: ['100', '101'], newsletterCapsule: true,
    action: 'Check postcode', success: 'This postcode matches the sample area. This is a demo.',
    deliveryUnavailable: 'This postcode is outside the sample area. This is a demo.',
    error: 'Enter a postcode with 2 to 12 letters or numbers.',
    fields: [{ ...makeBookingField('postcode', 'text', 'Postcode'), placeholder: 'e.g. 10001', limit: 12 }],
  }, [], 'grocery-delivery')
  const footer = part('FOOT7', { useStudioName: true, shared: true, waveMotion: true, motionDuration: 24,
    text: 'A fictional grocery market and seasonal produce-box demo.', location: 'Field & Basket · Grocery and Organic template.',
  }, [
    part('GROUP', { title: 'Market' }, [link('Aisles', '#grocery-aisles'), link('Shop', shop), link('Offers', offers)]),
    part('GROUP', { title: 'Good to know' }, [link('Our farms', '#grocery-farms'), link('Delivery check', delivery), link('Weekly box', box)]),
    part('GROUP', { title: 'Your basket' }, [link('View basket', cart), link('Demo checkout', checkout), part('UTL2')]),
  ], 'grocery-footer')
  const closing = (title: string, text: string) => section(title, text, [action('Browse groceries', shop)])
  const cartSections = [
    part('SIDE7', { title: 'Your basket', shared: false, cartInline: true, stickyCartTotal: true, cartMotion: true,
      url: checkout, action: 'Continue to demo checkout' }, [], 'grocery-cart'),
    part('CHECKOUT', { title: 'Demo checkout', text: 'No order is placed and no payment or delivery information is collected.' }, [], 'grocery-checkout'),
    section('Pack sizes and quantities', 'The price shown for each line is for the pack size and quantity you selected.'),
    section('Sample delivery area', 'Try a postcode in the delivery demo.', [link('Open delivery check', delivery)]),
    section('Seasonal substitutions', 'Replace this sample policy with your own guidance before publishing.'),
    section('Check the current offers', 'Find produce and pantry offers for your next basket.', [link('See seasonal offers', offers)]),
    closing('Keep browsing', 'Find another ingredient or check the current offers.'),
  ]
  const content = {
    home: [nav, dock, hero, aisles, picks, ...(multipage ? [] : [catalog, promotions, weekly, boxDemo]), farms, postcode,
      section('This week at the market', 'Browse current seasonal offers and compare the three sample produce boxes.',
        [link('See market offers', offers), link('Compare box sizes', box)]),
      section('Plan your basket', 'Use the sample delivery checker, then choose the pack sizes that fit your shopping list.',
        [link('Check delivery', delivery), link('Review basket', cart)]),
      ...(multipage ? [] : [...items.map(detail), ...cartSections.slice(0, -1)]),
      closing('Fill a seasonal basket', 'Start with an aisle or choose one of the fresh picks.'), footer],
    ...(multipage ? {
      'grocery-shop-page': [
        pageHero('Shop Field & Basket', 'Choose a pack size and add fresh produce or pantry staples.', {
          label: 'Market shop', image: photo(items[0].image, items[0].alt), actions: [action('Explore the aisles', shop)],
        }),
        catalog, section('Explore the aisles', 'Find the department you need.', [link('View aisle tiles', '#grocery-aisles')]),
        section('Seasonal favorites', 'See the edit of market offers and produce boxes.', [link('Browse offers', offers)]),
        section('Where it comes from', 'Read about the sample grower profiles.', [link('Meet our farms', '#grocery-farms')]),
        section('Check a postcode', 'See how a delivery check works with a sample area.', [link('Try the delivery demo', delivery)]),
        section('Plan by pack size', 'Each product page shows the available weights or pack sizes and the price for each option.'),
        section('Review your basket', 'Review pack sizes and quantities before trying the demo checkout.', [action('View basket', cart)]),
      ],
      'grocery-offers-page': [
        pageHero('Seasonal offers', 'Browse produce and pantry picks, or compare the demo produce box sizes.', {
          label: 'From the market', image: photo(items[7].image, items[7].alt), actions: [action('Compare the boxes', box)],
        }),
        promotions, weekly, boxDemo,
        section('From market garden to basket', 'See the fictional grower profiles behind the sample catalog.', [link('Our farms', '#grocery-farms')]),
        section('Check a postcode', 'Try the sample delivery checker.', [link('Check delivery', delivery)]),
        section('Shop individual items', 'Use the grocery catalog to pick your own items and pack sizes.', [link('Open the market shop', shop)]),
        closing('Shop one meal at a time', 'Browse pack sizes from the fresh aisle to the pantry.'),
      ],
      'grocery-cart-page': [pageHero('Review your basket', 'You can change quantities before trying the demo checkout.', {
        label: 'Your market order', actions: [action('Review selected items', cart)],
      }), ...cartSections],
      ...Object.fromEntries(items.map((item) => [itemId(item), [
        pageHero(item.name, item.description, { label: item.aisle, productRef: productId(item), image: photo(item.image, item.alt),
          breadcrumb: part('UTL1', {}, [link('Home', '#top', { destinationPage: defaultLayout.home }), link('Shop', shop)]),
          actions: [action('Choose a pack size', '#' + itemId(item))],
        }),
        detail(item),
        section('Available pack sizes', 'Use the options above to compare pack sizes and see the price for your selection.'),
        section('From the market', item.aisleDescription, [link('Meet the sample growers', '#grocery-farms')]),
        section('Check your delivery area', 'Try a postcode in the local delivery demo.', [link('Try the delivery check', delivery)]),
        section('Shop this aisle', 'Browse the rest of the selection in this aisle.', [link('Shop ' + item.aisle.toLowerCase(), shop, { shopCategory: item.aisle })]),
        section('Seasonal produce boxes', 'Compare the sample box plans if you’re shopping for the week.', [link('See box sizes', box)]),
        closing('Keep filling your basket', 'Find more ingredients in the market shop.'),
      ]])),
    } : {}),
  }
  return {
    ...base, name: 'Field & Basket', title: 'Field & Basket | Grocery and Organic',
    description: 'Browse a fictional grocery market with seasonal produce, eight aisles, and a sample weekly box and delivery check.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'grocery', currency: 'USD',
      appearance: { palette: 'grocery', radius: 'rounded', shadow: 'soft', motion: 'subtle', buttons: 'gradient' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
