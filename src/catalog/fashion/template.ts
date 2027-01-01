import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { pageHero } from '../builder/page-sections'
import type { BuilderContent } from '../builder/model'
import { fashionImage } from './assets'

const pieces = [
  { slug: 'linen', name: 'Dune Linen Blazer', price: 12800, category: 'Daylight', badge: 'New season',
    description: 'Relaxed linen tailoring with an easy shoulder and a clean, unlined finish.',
    alt: 'Ivory linen blazer and trousers against a warm plaster wall', detail: 'Close view of the ivory blazer lapel and stitching',
    options: ['XS','S','M','L','XL'], notes: ['Relaxed fit', 'Single-button front', 'Spot clean or dry clean'] },
  { slug: 'dress', name: 'Afterlight Slip Dress', price: 9600, category: 'After hours', badge: 'Editorial pick',
    description: 'A long black slip dress that moves softly, with a clean neckline and narrow straps.',
    alt: 'Black full-length slip dress in a stone passage', detail: 'Black slip dress fabric and strap detail',
    options: ['XS','S','M','L'], notes: ['Ankle-length cut', 'Adjustable straps', 'Hand wash cold'] },
  { slug: 'bag', name: 'Crescent Shoulder Bag', price: 7800, category: 'After hours', badge: 'Studio favorite',
    description: 'A curved shoulder bag in warm brown with topstitching and a compact profile.',
    alt: 'Warm brown crescent shoulder bag on a sandstone plinth', detail: 'Close view of the brown shoulder bag stitching and handle',
    options: ['Chestnut'], notes: ['Zip closure', 'Interior slip pocket', 'Wipe with a soft dry cloth'] },
  { slug: 'flats', name: 'Serein Leather Flats', price: 7400, category: 'Daylight', badge: 'New season',
    description: 'Low-cut tan flats with a soft leather upper and a simple, rounded toe.',
    alt: 'Pair of tan leather flats on a plaster stair', detail: 'Tan flats viewed close up to show the toe stitching',
    options: ['36','37','38','39','40','41'], notes: ['EU sizing', 'Leather upper', 'Low stacked heel'] },
]

type Piece = typeof pieces[number]
const product = ({ slug }: Piece) => 'fashion-product-' + slug
const detail = ({ slug }: Piece) => 'fashion-item-' + slug
const collections = '#fashion-collections'
const shop = '#fashion-shop'
const lookbook = '#fashion-lookbook'
const cart = '#fashion-cart'
const checkout = '#fashion-checkout'
const design = { scroll: 'smooth', pageTransition: 'fade' } as const
const photo = (name: string, alt: string, position = 50) => ({ image: fashionImage(name), alt, position })
const piecePhoto = (item: Piece, alternate = false) => photo(item.slug + (alternate ? '-detail' : ''), alternate ? item.detail : item.alt)
const title = (text: string, pageHeading = false, productRef?: string) => part('HEAD1', { title: text, pageHeading, productRef })
const copy = (text: string) => part('TEXT1', { text })
const link = (label: string, url: string, extras: BuilderContent = {}) => part('BTN4', { title: label, url, ...extras })
const action = (label: string, url: string, extras: BuilderContent = {}) => part('BTN1', { title: label, url, ...extras })
const section = (name: string, text: string, children: SectionSpec[] = []) => part('SECTION', { title: name, text }, children)
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)

const collectionPanels = [
  { name: 'Daylight', image: 'look-linen', alt: 'Ivory tailoring and a brown bag in dappled daylight',
    body: 'Quiet tailoring and light layers for the hours in between.' },
  { name: 'After hours', image: 'look-dress', alt: 'A flowing black dress outside a city cafe',
    body: 'Fluid silhouettes and warm leather as the city lights come on.' },
]
const looks = [
  { name: 'Soft structure', image: 'look-linen', alt: 'Ivory linen tailoring with a brown shoulder bag in patchy sun' },
  { name: 'After the light', image: 'look-dress', alt: 'A black slip dress outside a cafe' },
  { name: 'A slower step', image: 'look-flats', alt: 'Ivory trousers and tan flats next to a concrete wall' },
]

export function fashionDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'fashion-collections-page', title: 'Collections', slug: 'collections', description: 'Browse the Daylight and After hours fashion edits.', inNavigation: true, design },
    ...pieces.map((item) => ({ id: detail(item), title: item.name, slug: 'item-' + item.slug, description: item.description, inNavigation: false, useProductSeo: true, design })),
    { id: 'fashion-lookbook-page', title: 'Lookbook', slug: 'lookbook', description: 'Explore editorial styling and build the looks piece by piece.', inNavigation: true, design },
    { id: 'fashion-cart-page', title: 'Cart', slug: 'cart', description: 'Review your sample selections and try the demo checkout.', inNavigation: true, design },
  )

  const card = (item: Piece) => part('CARD5', {
    title: item.name, category: item.category, text: item.description, priceCents: item.price, productBadge: item.badge,
    media: piecePhoto(item), compareMedia: piecePhoto(item, true), usePlaceholder: false, skeleton: true, imageSwap: true,
    productOptionGroups: [{ title: item.slug === 'bag' ? 'Color' : 'Size', choices: item.options.map((label) =>
      ({ label, ...(item.slug === 'bag' ? { color: '#875334' } : {}), ...(label === 'XL' ? { unavailable: true } : {}) })) }],
    quickAddMotion: true, action: 'View item', glassSurface: true,
    ...(multipage ? { destinationPage: detail(item), url: '#content' } : { dialogTarget: detail(item) }),
  }, [], product(item))
  const cardCopy = (item: Piece) => part('CARD5', { productRef: product(item), action: 'View item', imageSwap: true, skeleton: true, quickAddMotion: true, glassSurface: true })
  const gallery = (item: Piece) => part('CAR4', { title: 'Product photos', imageSwap: true }, [false, true].map((alternate) =>
    part('IMG5', { media: piecePhoto(item, alternate), productRef: product(item), productImage: alternate ? 'alternate' : 'primary', eager: !alternate })))
  const itemDetail = (item: Piece) => part('CARD5', { productRef: product(item), productDetail: true, productModal: !multipage, glassSurface: true }, [
    gallery(item), part('TEXT3', { details: [...item.notes] }), part('BROWSE8', { title: item.slug === 'bag' ? 'Choose a color' : 'Choose a size' }),
  ], detail(item))
  const drawer = part('SIDE7', { title: 'Shopping bag', url: checkout, action: 'Demo checkout', cartMotion: true, shared: false },
    [link('View bag', cart)])
  const nav = part('NAV2', { title: 'Boutique navigation', shared: true, autoNavigation: false, transparentNav: true, navHairline: true, navUnderline: true }, [
    part('GROUP', {}, [
      link('Collections', collections, { activeLink: true, activeOnPages: multipage ? pieces.map(detail) : [] }),
      link('Lookbook', lookbook, { activeLink: true }),
    ]),
    part('GROUP', {}, [link('Studio', '#fashion-story'), drawer]),
  ], 'fashion-navigation', { navbar: { sticky: true, phone: 'dropdown', tablet: 'expanded' } })

  const campaign = part('HERO5', {
    media: photo('campaign', 'A model in ivory tailoring beside a sandstone colonnade', 42),
    campaignFilm: true, campaignAutoplay: true, heroImageMotion: true, heroZoomSeconds: 22, heroHeight: 88, overlayShade: 66,
    campaignFocalX: 55, campaignTabletFocalX: 76, campaignPhoneFocalX: 87,
  }, [
    part('UTL5', { title: 'Autumn / Winter 2026' }),
    title('Between seasons.', true),
    copy('Soft layers, clean lines, and pieces to wear from the first light to the last.'),
    action('Shop the collection', collections),
  ], 'fashion-campaign', { loop: true })

  const panels = part('GRID8', { title: 'Two ways to dress', text: 'Move between the Daylight and After hours edits.', panelExpand: 2, panelHeight: 532 }, collectionPanels.map((panel) =>
    part('GROUP', { curtainReveal: true }, [
      part('IMG5', { media: photo(panel.image, panel.alt) }),
      title(panel.name), copy(panel.body), link('Shop ' + panel.name, shop, { shopCategory: panel.name }),
    ])), 'fashion-collections')

  const arrivals = part('CAR3', { title: 'New pieces', transitionMs: 800, centerScale: 85, centerOpacity: 70 }, pieces.map(cardCopy),
    'fashion-new', { autoplay: true, interval: 5, loop: true, controls: true })
  const browse = part('GRID5', { title: 'Shop the edits', text: 'Filter the edit by collection or sort by price.',
    search: true, filters: true, shopFilters: true, shopControls: 'elements', emptyMessage: 'No pieces match your filters.',
  }, [part('BROWSE3', { title: 'Filters', location: 'Collections' }), part('BROWSE4', { title: 'Sort pieces' }),
    part('BROWSE9'), ...pieces.map(card)], 'fashion-shop', { ...columns(4, 2, 1), pageSize: 3 })

  const shoppable = part('IMG10', { title: 'Shop the look', text: 'Select a marker to see the piece and choose an option.',
    media: photo('look-linen', 'Ivory blazer styled with a chestnut shoulder bag'), curtainReveal: true,
  }, [
    part('HOTSPOT', { title: '', productRef: product(pieces[0]), figure: 1, hotspotX: 51, hotspotY: 41, hotspotPhone: { x: 54, y: 38 } }),
    part('HOTSPOT', { title: '', productRef: product(pieces[2]), figure: 2, hotspotX: 42, hotspotY: 62, hotspotPhone: { x: 42, y: 62 } }),
  ], 'fashion-shop-look')

  const lookGallery = part('GRID9', { title: 'The lookbook', gallerySize: 525, scrollEffect: true }, looks.map(({ name, image, alt }) =>
    part('IMG5', { title: name, media: photo(image, alt), lightbox: true, curtainReveal: true, curtainDirection: 'left' })), 'fashion-lookbook')

  const story = part('GRID4', { title: 'From the studio', storyLayout: 'alternating', stagger: true }, [
    part('GROUP', {}, [
      part('IMG5', { media: photo('studio', 'Soft daylight over fabrics and a garment worktable'), curtainReveal: true }),
      part('GROUP', {}, [title('Considered from the first cut'), copy('Hem & Vale is a fictional boutique built around simple shapes, tactile cloth, and layers designed to work together.')]),
    ]),
    part('GROUP', {}, [
      part('IMG5', { media: piecePhoto(pieces[0], true), curtainReveal: true, curtainDirection: 'left' }),
      part('GROUP', {}, [title('Useful details'), copy('Natural textures, generous seams, and everyday colors make it easy to combine the pieces in each edit.')]),
    ]),
  ], 'fashion-story')

  const customers = part('GRID6', { title: 'Styled by customers', text: 'Sample gallery. Replace these editorial images with customer photos you have permission to publish.',
    galleryRowHeight: 235 }, looks.map(({ name, image, alt }) => part('IMG5', { title: name, media: photo(image, alt), lightbox: true })), 'fashion-customers')
  const footer = part('FOOT4', { useStudioName: true, shared: true, text: 'Hem & Vale is a sample fashion storefront.' }, [
    part('FORM6', { title: 'Notes from the studio', text: 'An occasional note on new pieces and seasonal edits.', action: 'Join the list' }, undefined, 'fashion-newsletter'),
    part('GROUP', { title: 'Explore' }, [link('Collections', collections), link('Lookbook', lookbook), link('Studio', '#fashion-story')]),
    part('GROUP', { title: 'Shop' }, [link('New pieces', '#fashion-new'), link('Shopping bag', cart), part('UTL2')]),
  ], 'fashion-footer')

  const cartContents = () => [
    part('SIDE7', { shared: false, cartInline: true, title: 'Shopping bag', url: checkout, action: 'Continue to demo checkout' }, [], 'fashion-cart'),
    part('CHECKOUT', { title: 'Demo checkout', text: 'This demonstration does not charge, collect payment details, or place an order.' }, [], 'fashion-checkout'),
    section('Choose your fit', 'Use the size options on each product page. Check the product details for sizing and fabric notes.'),
    section('Delivery and returns', 'Add your own shipping regions, lead times, and return policy before publishing.'),
    section('See the pieces together', 'Explore the editorial combinations in the lookbook.', [link('Browse the lookbook', lookbook)]),
    section('Check fabric and care', 'Open a product page to see its specific fabric and care notes.', [link('Browse fabric details', collections)]),
    section('Continue exploring', 'Return to the edits to find another piece.', [action('Back to collections', collections)]),
  ]

  const content = {
    home: [nav, campaign, panels, arrivals, ...(!multipage ? [browse] : []), shoppable, lookGallery, story, customers,
      ...(!multipage ? [...pieces.map(itemDetail), ...cartContents().slice(0, -1)] : []),
      section('A note from Hem & Vale', 'Discover seasonal edits and styling notes from the studio.', [action('Find the newsletter', '#fashion-newsletter')]),
      footer],
    ...(multipage ? {
      'fashion-collections-page': [
        pageHero('The collections', 'Two edits, one wardrobe. Find the pieces that work together.', {
          label: 'The seasonal edit', image: piecePhoto(pieces[0]), actions: [action('Explore both edits', shop)],
        }),
        panels, browse, section('Style the day', 'Start with an easy shape or a natural texture, then choose an accessory for contrast.'),
        section('See the whole outfit', 'The lookbook shows the sample pieces together.', [link('Open the lookbook', lookbook)]),
        section('Find your fit', 'Every product includes available sizes or colors and individual care notes.'),
        section('Studio notes', 'Read how the collection was put together.', [link('Meet the studio', '#fashion-story')]),
        section('New this season', 'Return to the campaign for a first look at the latest pieces.', [action('Watch the campaign', '#fashion-campaign')]),
      ],
      ...Object.fromEntries(pieces.map((item) => [detail(item), [
        pageHero(item.name, item.description, { label: item.category, productRef: product(item), image: piecePhoto(item),
          breadcrumb: part('UTL1', {}, [link('Home', '#top', { destinationPage: defaultLayout.home }), link('Collections', collections)]),
          actions: [action('Find your fit', '#' + detail(item))],
        }),
        itemDetail(item),
        section('Fit and sizing', 'Select an available size or color before adding this piece to your bag.'),
        section('Care notes', 'Review the sample care notes above and replace them with details for your product before publishing.'),
        section('Style this piece', 'Browse the editorial looks for ideas on how to combine the pieces.', [link('View the lookbook', lookbook)]),
        section('Delivery and returns', 'Review the sample policy information in the shopping bag.', [link('Open the shopping bag', cart)]),
        section('See it in detail', 'Use the gallery thumbnails to look more closely at the fabric or finish.'),
        section('More from the edit', 'Explore the remaining pieces in this collection.', [action('Browse ' + item.category, shop, { shopCategory: item.category })]),
      ]])),
      'fashion-lookbook-page': [
        pageHero('The lookbook', 'An editorial guide to the Daylight and After hours edits.', {
          label: 'Style notes', image: photo(looks[0].image, looks[0].alt), actions: [action('Shop the looks', '#fashion-shop-look')],
        }),
        shoppable, lookGallery, customers,
        section('In the studio', 'See how palette and fabric inform the edit.', [link('Read the studio story', '#fashion-story')]),
        section('Build a look', 'Open the image markers to choose the pieces that suit your wardrobe.'),
        section('Shop by edit', 'See the Daylight and After hours pieces side by side.', [link('View both collections', collections)]),
        section('Explore the collection', 'Browse all the pieces by edit or price.', [action('Shop both edits', collections)]),
      ],
      'fashion-cart-page': [pageHero('Your shopping bag', 'Review your selected pieces and sizes.', {
        label: 'Hem & Vale', actions: [action('Review selected pieces', cart)],
      }), ...cartContents()],
    } : {}),
  }
  if (multipage) {
    content.home = content.home.map((part) => part.key === 'fashion-collections' || part.key === 'fashion-lookbook' || part.key === 'fashion-shop-look' || part.key === 'fashion-customers'
      ? { ...part, key: part.key + '-home', children: part.children } : part)
  }
  return {
    ...base, name: 'Hem & Vale', title: 'Hem & Vale | Between seasons',
    description: 'Explore a fictional boutique’s Daylight and After hours collections, campaign, and shoppable lookbook.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'fashion', currency: 'USD', appearance: { palette: 'fashion', radius: 'sharp', motion: 'subtle', buttons: 'gradient' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
