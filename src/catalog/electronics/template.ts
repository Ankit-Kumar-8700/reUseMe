import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { pageHero } from '../builder/page-sections'
import type { BuilderContent } from '../builder/model'
import { electronicsImage } from './assets'

const art = (name: string, alt: string, width: number, height: number) =>
  ({ image: electronicsImage(name, width, height), alt, position: 50 })
const products = [
  {
    slug: 'arc-one', name: 'Arc One', category: 'Phones', price: 64900,
    description: 'An edge-to-edge OLED phone with a versatile main camera and a matte aluminum frame.',
    photo: art('phone', 'Front and rear views of the slate blue Arc One smartphone', 1050, 700),
    specs: [{ label: 'Battery', value: '5,000 mAh', group: 'Power' }, { label: 'Display', value: '6.4-inch OLED', group: 'Display and imaging' },
      { label: 'Camera', value: '50 MP main', group: 'Display and imaging' }, { label: 'Connectivity', value: 'Wi-Fi 6E', group: 'Connectivity' }],
    options: ['128 GB', '256 GB'],
  },
  {
    slug: 'relay-studio', name: 'Relay Studio', category: 'Audio', price: 21900,
    description: 'Closed-back wireless headphones with soft cushions and adjustable noise control.',
    photo: art('headphones', 'Graphite Relay Studio over-ear headphones', 720, 658),
    detail: art('headphones-detail', 'Close-up of the Relay Studio ear cushion and brushed-metal housing', 389, 368),
    specs: [{ label: 'Battery', value: '40 hours', group: 'Power' }, { label: 'Audio', value: '40 mm drivers', group: 'Sound' },
      { label: 'Noise cancellation', value: 'Yes', group: 'Sound' }, { label: 'Connectivity', value: 'Bluetooth 5.3', group: 'Connectivity' }],
    options: ['Graphite'],
  },
  {
    slug: 'pulse-watch', name: 'Pulse Watch', category: 'Wearables', price: 17900,
    description: 'A light everyday watch with a bright display and configurable activity summaries.',
    photo: art('watch', 'Graphite Pulse Watch with a blue dial and woven strap', 720, 665),
    detail: art('watch-detail', 'Close-up of the Pulse Watch blue dial, crown and woven strap', 432, 432),
    specs: [{ label: 'Battery', value: 'Up to 7 days', group: 'Power' }, { label: 'Display', value: '1.6-inch OLED', group: 'Display and imaging' },
      { label: 'Connectivity', value: 'Bluetooth 5.3', group: 'Connectivity' }],
    options: ['Small strap', 'Large strap'],
  },
  {
    slug: 'drift-buds', name: 'Drift Buds', category: 'Audio', price: 9900,
    description: 'Compact wireless earbuds with a pocket-sized charging case.',
    photo: art('earbuds', 'Graphite Drift Buds floating above their open charging case', 720, 658),
    detail: art('earbuds-detail', 'Close-up of the Drift Buds and the inside of their charging case', 540, 447),
    specs: [{ label: 'Battery', value: '28 hours with case', group: 'Power' }, { label: 'Audio', value: '10 mm drivers', group: 'Sound' },
      { label: 'Noise cancellation', value: 'No', group: 'Sound' }, { label: 'Connectivity', value: 'Bluetooth 5.3', group: 'Connectivity' }],
    options: ['Graphite'],
  },
]
type Product = typeof products[number]
const insidePhoto = art('inside', 'Exploded view showing the screen, camera, circuit board and battery of Arc One', 1050, 525)
const catalogId = (item: Product) => 'electronics-product-' + item.slug
const detailId = (item: Product) => 'electronics-item-' + item.slug
const shop = '#electronics-shop'
const compare = '#electronics-compare'
const cart = '#electronics-cart'
const checkout = '#electronics-checkout'
const design = { scroll: 'smooth', pageTransition: 'fade' } as const
const link = (title: string, url: string, options: BuilderContent = {}) => part('BTN4', { title, url, ...options })
const action = (title: string, url: string, options: BuilderContent = {}) => part('BTN1', { title, url, ...options })
const copy = (text: string) => part('TEXT1', { text })
const title = (title: string, pageHeading = false, productRef?: string) => part('HEAD1', { title, pageHeading, productRef })
const section = (title: string, text: string, children: SectionSpec[] = []) => part('SECTION', { title, text }, children)
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)

export function electronicsDesign(base: Project, multipage: boolean): Project {
  const [phone, headphones, watch, earbuds] = products
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'electronics-shop-page', title: 'Shop', slug: 'shop', description: 'Shop Signal Foundry phones, audio and wearables.', inNavigation: true, design },
    ...products.map((product) => ({ id: detailId(product), title: product.name, slug: 'item-' + product.slug,
      description: product.description, inNavigation: false, useProductSeo: true, design })),
    { id: 'electronics-compare-page', title: 'Compare', slug: 'compare', description: 'Compare the prices and specifications of up to three devices.', inNavigation: true, design },
    { id: 'electronics-cart-page', title: 'Cart', slug: 'cart', description: 'Review your selected devices and try the sample checkout.', inNavigation: true, design },
  )
  const destination = (item: Product): BuilderContent => multipage
    ? { destinationPage: detailId(item), url: '#content' } : { dialogTarget: detailId(item) }
  const itemLink = (item: Product, label: string) => link(label, multipage ? '#content' : '#' + catalogId(item),
    multipage ? { destinationPage: detailId(item) } : {})
  const menuItem = (item: Product, icon: string, menuDescription: string) =>
    link(item.name, multipage ? '#content' : '#' + catalogId(item),
      { icon, menuDescription, ...(multipage ? { destinationPage: detailId(item) } : {}) })
  const comparisonLink = (label = 'Compare products') => link(label, compare, { compareLink: true, activeLink: true })
  const card = (item: Product) => part('CARD5', {
    title: item.name, category: item.category, text: item.description, priceCents: item.price, media: item.photo,
    compareMedia: 'detail' in item ? item.detail : insidePhoto, imageSwap: true, quickAddMotion: true,
    productSpecs: item.specs, comparable: true, productOptionGroups: [
      { title: item === phone ? 'Storage' : item === watch ? 'Strap size' : 'Finish', choices: item.options.map((label) => ({ label })) },
    ], action: 'View product', skeleton: true, glassSurface: true, ...destination(item),
  }, [], catalogId(item))
  const detail = (item: Product) => part('CARD5', {
    productRef: catalogId(item), productDetail: true, productModal: !multipage, glassSurface: true,
  }, [
    part('CAR4', { title: 'Product images', imageSwap: true }, [
      part('IMG5', { title: item.name, productRef: catalogId(item), productImage: 'primary', eager: multipage, lightbox: true }),
      part('IMG5', { title: item === phone ? 'Exploded view' : 'Close-up', productRef: catalogId(item), productImage: 'alternate', lightbox: true }),
    ]),
    part('BROWSE8', { title: 'Choose an option' }),
  ], detailId(item))
  const drawer = part('SIDE7', { title: 'Shopping bag', url: checkout, action: 'Demo checkout', shared: false, cartMotion: true },
    [link('View bag', cart)])
  const nav = part('NAV4', { title: 'Signal Foundry navigation', shared: true, autoNavigation: false }, [
    part('NAVGROUP', { title: 'Products', text: 'Explore the Signal Foundry collection.' }, [
      part('GROUP', {}, [title('Phones'), menuItem(phone, '▯', 'A bright OLED and versatile 50 MP camera.')]),
      part('GROUP', {}, [title('Audio'), menuItem(headphones, '♫', 'Wireless over-ear headphones with noise control.'),
        menuItem(earbuds, '♪', 'Pocket-sized earbuds with a charging case.')]),
      part('GROUP', {}, [title('Wearables'), menuItem(watch, '◉', 'A bright display with a light woven strap.')]),
      part('IMG5', { title: 'Featured · Arc One', media: phone.photo, usePlaceholder: false }, [link('Browse all products', shop)]),
    ]),
    link('Deals', '#electronics-deals', { activeLink: true }), comparisonLink('Compare'), drawer,
  ], 'electronics-navigation', { navbar: { sticky: true, phone: 'dropdown', tablet: 'dropdown' } })

  const hero = part('HERO3', {
    productRef: catalogId(phone), usePlaceholder: false, stageFloat: true, stageScroll: true,
    stageGlow: 35, stageTilt: 12, stageScale: 80, stageFloatSeconds: 4, stageFloatDistance: 8, eager: true,
  }, [
    part('UTL5', { title: 'Signal Foundry / 01' }),
    title('Meet Arc One.', true),
    copy('A bright display, a sharper camera, and power for the day ahead. Designed for the things you use most.'),
    action('Shop Arc One', multipage ? '#content' : '#' + catalogId(phone), multipage ? { destinationPage: detailId(phone) } : {}),
  ], 'electronics-hero')
  const tile = (name: string, figure: number, figureSuffix: string, text: string) =>
    part('INFO3', { title: name, figure, figureSuffix, text, countMotion: true, countDuration: 1200 })
  const features = part('GRID3', { title: 'Four reasons to go Arc', text: 'Core specifications for the fictional Arc One.' }, [
    tile('Camera', 50, ' MP', 'Capture wide scenes and sharper detail with the main camera.'),
    tile('Battery', 5000, ' mAh', 'Capacity for day-to-day use. Actual runtime varies by activity.'),
    tile('Sound', 2, ' ch', 'Stereo speakers for clearer separation.'),
    tile('Display', 120, ' Hz', 'A smoother refresh rate for motion and scrolling.'),
  ], 'electronics-features', columns(3, 2, 1))
  const deadline = part('INFO8', { title: 'Demo launch countdown', text: 'Sample event. Set your own end time before publishing.',
    countdownEnd: '2027-06-30T23:59:00.000Z', success: 'The sample launch event has ended.', countdownFlip: true,
  }, [], 'electronics-deals')
  const deals = part('CAR2', { title: 'Featured offers', desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2, transitionMs: 800 }, [phone, headphones, earbuds, watch].map((item) =>
    part('CARD5', { productRef: catalogId(item), comparable: false, glassSurface: true, action: 'View product' })),
    'electronics-offers', { autoplay: true, interval: 5, controls: true, loop: true })
  const catalog = part('GRID5', { title: 'Shop the range', text: 'Search, filter by category, or select products to compare.',
    search: true, filters: true, shopFilters: true, shopControls: 'elements', emptyMessage: 'No products match these filters.',
  }, [part('BROWSE3', { title: 'Filters', location: 'Categories' }), part('BROWSE4', { title: 'Sort products' }),
    part('BROWSE9'), ...products.map(card)], 'electronics-shop', { ...columns(4, 2, 1), pageSize: 3 })
  const comparison = part('PRC2', { title: 'Compare specifications', text: 'Select up to three devices to see prices and specs side by side.',
    comparisonMode: 'products', comparisonSticky: true, comparisonProduct: catalogId(phone), location: 'Specification',
  }, [link('Back to the shop', shop)], 'electronics-compare')
  const point = (name: string, text: string, figure: number, hotspotX: number, hotspotY: number) =>
    part('HOTSPOT', { title: name, text, figure, hotspotX, hotspotY })
  const inside = part('IMG10', { title: 'Inside Arc One', text: 'Open a numbered marker for a closer look.', media: insidePhoto, usePlaceholder: false }, [
    point('OLED display', 'A high-refresh panel with deep contrast.', 1, 16, 42),
    point('Camera module', 'The main lens pairs a 50 MP sensor with image stabilization.', 2, 36, 28),
    point('Circuit board', 'The main board connects the camera, screen and radio.', 3, 49, 58),
    point('Battery', 'A 5,000 mAh battery sits behind the board assembly.', 4, 61, 60),
  ], 'electronics-inside')
  const warranty = part('CARD2', { title: 'Sample limited warranty', text: 'Publish your own coverage period, service regions and exclusions before using this storefront.',
    icon: '◇', spotlight: true, spotlightSize: 260, tilt: true, tiltDegrees: 4, glassSurface: true,
  }, [link('Read the warranty FAQ', '#electronics-faq')], 'electronics-warranty')
  const faq = part('INFO1', { title: 'Before you order', accordionSingle: true, accordionMotion: true }, [
    part('FAQ', { title: 'Can I place an order here?', text: 'The demo bag and checkout show the flow. They do not submit orders or take payment.' }),
    part('FAQ', { title: 'How does comparison work?', text: 'Select up to three products. The table uses the same prices and specifications as the product cards.' }),
    part('FAQ', { title: 'Where can I find warranty terms?', text: 'Warranty and returns copy on this sample site is a placeholder for your own policies.' }),
  ], 'electronics-faq')
  const footer = part('FOOT1', { useStudioName: true, shared: true, text: 'A fictional electronics storefront. Product specs and policies are sample content.',
    location: 'Signal Foundry · Electronics and Gadgets template.',
  }, [
    part('GROUP', { title: 'Explore' }, [link('Shop', shop), link('Deals', '#electronics-deals'), comparisonLink()]),
    part('GROUP', { title: 'Support' }, [link('Warranty', '#electronics-warranty'), link('FAQ', '#electronics-faq'), part('UTL2')]),
    part('GROUP', { title: 'Your visit' }, [link('Shopping bag', cart), link('Demo checkout', checkout)]),
  ], 'electronics-footer')
  const closing = (heading: string, message: string) => section(heading, message, [action('Explore the range', shop)])
  const cartContents = [
    part('SIDE7', { shared: false, cartInline: true, title: 'Shopping bag', url: checkout, action: 'Go to demo checkout' }, [], 'electronics-cart'),
    part('CHECKOUT', { title: 'Demo checkout', text: 'This example does not charge, collect payment details, or place an order.' }, [], 'electronics-checkout'),
    section('Check your options', 'The bag lists the selected model and device options. Review these before continuing.'),
    section('Delivery and returns', 'Add your own delivery regions, estimated shipping times and return policy before launch.'),
    section('Compare before deciding', 'See popular specifications side by side.', [comparisonLink()]),
    section('Check the sample warranty', 'Review the example coverage information before using the demo checkout.', [link('Read warranty details', '#electronics-warranty')]),
    closing('Keep exploring', 'Find the device that suits your everyday routine.'),
  ]

  const content = {
    home: [nav, hero, features, deadline, deals, ...(multipage ? [] : [catalog, comparison]), inside, warranty, faq,
      ...(multipage ? [] : [...products.map(detail), ...cartContents]),
      closing('Choose what fits', 'Browse the range and compare the features that matter to you.'), footer],
    ...(multipage ? {
      'electronics-shop-page': [
        pageHero('Shop Signal Foundry', 'Find phones, audio and wearables by feature or price.', {
          label: 'Signal Foundry catalog', image: phone.photo, actions: [action('Browse the range', shop), comparisonLink()],
        }),
        catalog, section('Phones', 'Start with the Arc One camera, display and storage options.', [itemLink(phone, 'Explore Arc One')]),
        section('Audio', 'Find a full-size headset or an everyday pair of earbuds.', [itemLink(headphones, 'Explore Relay Studio'), itemLink(earbuds, 'Explore Drift Buds')]),
        section('Wearables', 'See the display and strap choices for Pulse Watch.', [itemLink(watch, 'Explore Pulse Watch')]),
        section('Featured offers', 'See the current sample event and featured products.', [link('See deals', '#electronics-deals')]),
        section('Warranty information', 'Check the sample coverage before choosing a product.', [link('Warranty details', '#electronics-warranty')]),
        section('Make a shortlist', 'Compare up to three products before you decide.', [action('Open comparison', compare, { compareLink: true })]),
      ],
      ...Object.fromEntries(products.map((item) => [detailId(item), [
        pageHero(item.name, item.description, { label: item.category, productRef: catalogId(item), image: item.photo,
          breadcrumb: part('UTL1', {}, [link('Home', '#top', { destinationPage: defaultLayout.home }), link('Shop', shop)]),
          actions: [action('Choose an option', '#' + detailId(item))],
        }),
        detail(item),
        section('Options and fit', 'Choose an available option on the product card before adding it to your bag.'),
        section('Compare specifications', 'See how this device fits alongside the rest of the collection.', [comparisonLink()]),
        section('Warranty', 'Review the sample coverage information.', [link('Warranty details', '#electronics-warranty')]),
        section('Questions', 'Find answers about the demo shop and product comparison.', [link('Open FAQ', '#electronics-faq')]),
        section('See more from this category', 'Browse related products in the shop.', [link('Browse ' + item.category.toLowerCase(), shop, { shopCategory: item.category })]),
        closing('Find another device', 'Continue exploring the Signal Foundry collection.'),
      ]])),
      'electronics-compare-page': [
        pageHero('Compare devices', 'Check the differences before choosing a product.', {
          label: 'Compare specifications', image: insidePhoto, actions: [action('Open comparison table', compare)],
        }),
        comparison, section('Display and camera', 'Screen and camera specifications appear when a product has those features.'),
        section('Battery figures', 'Hours and mAh measure different things. Read each product’s unit before comparing.'),
        section('Audio and connection', 'Check driver size and connectivity alongside the product category.'),
        section('See it up close', 'Open the exploded view of Arc One.', [link('Inside Arc One', '#electronics-inside')]),
        section('Check prices and options', 'Open a device in the shop to see available finishes, sizes or storage.', [link('Find a device', shop)]),
        closing('Ready to choose?', 'Return to the catalog for product options and details.'),
      ],
      'electronics-cart-page': [pageHero('Your shopping bag', 'Review your selection and try the checkout demo.', {
        label: 'Sample order', actions: [action('Review selected devices', cart)],
      }), ...cartContents],
    } : {}),
  }
  return {
    ...base, name: 'Signal Foundry', title: 'Signal Foundry | Electronics and Gadgets',
    description: 'Explore the fictional Signal Foundry range of phones, audio and wearables, and compare the specs side by side.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'electronics', currency: 'USD',
      appearance: { palette: 'electronics', radius: 'soft', shadow: 'raised', motion: 'subtle', buttons: 'gradient' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
