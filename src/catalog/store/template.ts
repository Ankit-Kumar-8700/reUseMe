import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import type { BuilderContent } from '../builder/model'
import { storeArt, storeHeroes } from './assets'
import { storeExamples as catalog, type StoreExample as Product } from './examples'

const design = { scroll: 'smooth', pageTransition: 'fade', ambient: 'aurora' } as const
const shop = '#store-shop'
const cart = '#store-cart'
const checkout = '#store-checkout'
const productId = (product: Product) => 'store-product-' + product.slug
const detailId = (product: Product) => 'store-detail-' + product.slug
const photo = (item: Product, alternate = false) => ({
  image: storeArt[item.slug][alternate ? 1 : 0],
  alt: item.name + (alternate ? ', detail view' : ''),
  position: 50,
})
const head = (title: string, pageHeading = false, productRef?: string) => part('HEAD1', { title, pageHeading, productRef })
const copy = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, fields: BuilderContent = {}) => part('BTN4', { title, url, ...fields })
const action = (title: string, url: string) => part('BTN1', { title, url })
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)

export function storeDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'store-shop-page', slug: 'shop', title: 'Shop', description: 'Browse and filter the sample assortment.', inNavigation: true, design },
    ...catalog.map((item) => ({ id: detailId(item), slug: 'product-' + item.slug, title: item.name, description: item.description, inNavigation: false, useProductSeo: true, design })),
    { id: 'store-cart-page', slug: 'cart', title: 'Cart', description: 'Review the items in your same-tab sample cart.', inNavigation: true, design },
    { id: 'store-checkout-page', slug: 'checkout', title: 'Demo checkout', description: 'Preview a checkout flow with no payments or orders.', inNavigation: false, design },
  )
  const card = (item: Product) => part('CARD5', {
    title: item.name, text: item.description, category: item.category, priceCents: item.price,
    oldPriceCents: 'old' in item ? item.old : undefined,
    media: photo(item), compareMedia: photo(item, true), usePlaceholder: false, productBadge: item.badge,
    productOptions: [{ label: item.option, color: item.color }, { label: 'Limited finish', unavailable: true }],
    ...(item.slug === 'tote' ? { productOptionGroups: [
      { title: 'Color', choices: [{ label: item.option, color: item.color }, { label: 'Indigo', color: '#334a80' }] },
      { title: 'Size', choices: [{ label: 'Standard' }, { label: 'Large' }] },
    ] } : {}),
    action: 'View details', wishlisting: true, imageSwap: true, quickAddMotion: true, skeleton: true,
    ...(multipage ? { destinationPage: detailId(item), url: '#content' } : { dialogTarget: detailId(item) }),
  }, undefined, productId(item))
  const cardCopy = (item: Product) => part('CARD5', {
    productRef: productId(item), action: 'View details', wishlisting: true, imageSwap: true, quickAddMotion: true, skeleton: true,
  })
  const breadcrumb = () => part('UTL1', {}, [
    link('Home', '#top', { destinationPage: defaultLayout.home }), link('Shop', shop),
  ])
  const productDetail = (item: Product) => part('CARD5', {
    productRef: productId(item), productDetail: true, productModal: !multipage, wishlisting: true,
  }, [
    part('CAR4', { title: 'Product gallery', imageSwap: true }, [
      part('IMG5', { media: photo(item), productRef: productId(item), productImage: 'primary', eager: true, skeleton: true }),
      part('IMG5', { media: photo(item, true), productRef: productId(item), productImage: 'alternate' }),
    ]),
    part('TEXT3', { details: item.detail.split(' · ') }),
    part('BROWSE8', { title: 'Finish' }),
  ], detailId(item))
  const cartDrawer = () => part('SIDE7', { title: 'Shopping cart', url: checkout, action: 'Demo checkout', cartMotion: true, shared: false },
    [link('View cart', cart)])
  const navigation = part('NAV6', { title: 'Store navigation', shared: true, autoNavigation: false, search: true, hideCategoriesOnScroll: true }, [
    part('BROWSE1', { title: 'Search products', location: 'Search the store' }),
    link('Deals', '#store-deals', { activeLink: true }),
    link('Shop', shop, { activeLink: true, activeOnPages: multipage ? catalog.map(detailId) : [] }),
    ...catalog.map(({ category }) => link(category, shop, { shopCategory: category })),
    link('Account demo', '#store-account', { menuFooter: true }), cartDrawer(),
  ], 'store-navigation', { navbar: { sticky: true } })
  const offer = part('OVR9', { text: 'Sample offer · Free shipping over $60', action: 'See the deals', url: '#store-deals', shared: true }, undefined, 'store-offer')
  const promotions = part('HERO6', {}, [
    head('Everyday goods, thoughtfully made.', true),
    part('CAR5', { title: 'Featured offers', promotionSlides: true, carouselMotion: 'smooth', transitionMs: 800 }, [
      ...([
        [catalog[0], 'Make space to focus', 'Late-night reading and early starts, in a better light.', '#dce4ff', '#18285f'],
        [catalog[1], 'Take the long way home', 'Keep water close from the first train to the last trail.', '#e5eed9', '#243822'],
        [catalog[2], 'A slower start', 'Warm stoneware for your morning ritual.', '#fae4d8', '#542823'],
      ] as const).map(([item, title, description, background, color], index) => part('GROUP', {}, [
        part('GROUP', {}, [part('UTL5', { title: index === 0 ? 'Bestseller' : 'Featured pick' }), head(title), copy(description),
          part('BTN1', { title: 'Explore ' + item.category.toLowerCase(), url: shop, shopCategory: item.category })]),
        part('IMG5', { media: { ...photo(item), image: { data: storeHeroes[item.slug], width: 450, height: 450 } }, eager: index === 0, skeleton: true }),
      ], undefined, { background, color, layout: { columns: 2, gap: 24 }, responsive: { linked: false, phone: { columns: 1 } } })),
    ], 'store-promotions', { autoplay: true, interval: 5, loop: true, controls: true }),
  ], 'store-deals')
  const categories = part('GRID1', { title: 'Shop by category', categoryRail: true }, catalog.map((item) =>
    part('IMG2', { title: item.category, media: photo(item), action: 'Browse ' + item.category.toLowerCase(), url: shop, shopCategory: item.category })),
  'store-categories', columns(6, 3, 2))
  const bestsellers = part('CAR2', { title: 'Bestsellers', desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2 },
    [catalog[0], catalog[2], catalog[4], catalog[5]].map(cardCopy), 'store-bestsellers', { autoplay: true, interval: 5, controls: true })
  const mosaic = part('GRID7', { title: 'Find a new favorite' }, [
    ...[catalog[0], catalog[1], catalog[2], catalog[3]].map((item) => part('CARD1', {
      title: item.category, text: item.description, media: photo(item), action: 'Shop ' + item.category.toLowerCase(), url: shop, shopCategory: item.category,
    })),
    part('CARD3', { title: 'Explore all goods', media: photo(catalog[5]), text: 'See the full sample collection.',
      action: 'View all', url: shop, overlayReveal: false, overlayShade: 88 }),
  ], 'store-mosaic')
  const shopControls = () => [part('BROWSE3'), part('BROWSE4'), part('BROWSE9')]
  const arrivals = part('GRID1', { title: 'New arrivals', loadInBatches: true, shopFilters: !multipage, filters: !multipage,
    shopControls: multipage ? undefined : 'elements' }, [...(!multipage ? shopControls() : []), ...catalog.map(multipage ? cardCopy : card)],
    multipage ? 'store-arrivals' : 'store-shop', { ...columns(4, 3, 2), pageSize: 4 })
  const benefits = part('GRID1', { title: 'Good to know' }, [
    part('CARD2', { title: 'Delivery', icon: '↗', text: 'Replace this sample with your shipping areas, times, and fees.' }),
    part('CARD2', { title: 'Returns', icon: '↶', text: 'State how customers can return an item and the window that applies.' }),
    part('CARD2', { title: 'Support', icon: '✦', text: 'Add your store’s contact details and typical response hours.' }),
  ], 'store-benefits', columns(3, 3, 1))
  const reviews = part('TST10', { title: 'What shoppers say', ratingBars: [0, 1, 2, 9, 38], example: true, countMotion: true }, [
    part('TST1', { title: 'Jules R.', figure: 5, text: 'The lamp fits my little desk and the shade adjusts easily.', example: true }),
    part('TST1', { title: 'Mina L.', figure: 4, text: 'The tote feels sturdy enough for a full market trip.', example: true }),
  ], 'store-ratings')
  const account = part('SECTION', { title: 'Account demo', text: 'Demo only. Sign-in and registration are disabled.' }, [
    part('BTN2', { title: 'Sign in' }), part('BTN2', { title: 'Create account' }),
  ], 'store-account')
  const cartPage = part('SIDE7', { shared: false, cartInline: true, title: 'Shopping cart', url: checkout, action: 'Continue to demo checkout' }, undefined, 'store-cart')
  const checkoutPage = part('CHECKOUT', { title: 'Demo checkout', text: 'Review your sample cart. This demo accepts no payment and creates no order.', action: 'Complete demo' }, undefined, 'store-checkout')
  const dock = part('NAV7', { title: 'Store shortcuts', shared: true, dockHighlight: true }, [
    link('Deals', '#store-deals', { icon: '✦', activeLink: true }),
    link('Shop', shop, { icon: '▤', activeLink: true, activeOnPages: multipage ? catalog.map(detailId) : [] }),
    link('Account', '#store-account', { icon: '◉' }),
    link('Cart', cart, { icon: '▱', activeLink: true }),
  ], 'store-dock')
  const footer = part('FOOT5', { title: 'Small goods. Good days.', text: 'A fictional sample shop. Replace the product information and store policies with your own.', shared: true }, [
    part('FORM6', { title: 'News from the shop', text: 'Get occasional updates on new arrivals and collections.', action: 'Subscribe' }),
    part('GROUP', { title: 'Explore' }, [link('Shop', shop), link('Deals', '#store-deals'), link('Cart', cart)]),
    part('GROUP', { title: 'Help' }, [link('Delivery and returns', '#store-benefits'), link('Account demo', '#store-account'), part('UTL2')]),
  ], 'store-footer')
  const closing = (title: string, text: string, label = 'Browse the shop', url = shop) => pageSection(title, text, [action(label, url)])
  const home = [offer, navigation, promotions, categories, bestsellers, mosaic, arrivals, benefits, reviews, account,
    ...(!multipage ? [cartPage, checkoutPage, ...catalog.map(productDetail)] : []),
    closing('Find your everyday favorites', 'Start with a category or explore the full assortment.'), dock, footer]
  const content = { home, ...(multipage ? {
    'store-shop-page': [
      pageHero('Shop everyday goods', 'Find useful pieces for your desk, kitchen, or bag.', {
        label: 'Common Goods catalog', image: photo(catalog[0]), actions: [action('Browse products', shop)],
      }),
      part('GRID5', { title: 'Shop products', shopFilters: true, filters: true, search: true, shopControls: 'elements', emptyMessage: 'No products match your filters.' },
        [...shopControls(), ...catalog.map(card)], 'store-shop', { ...columns(3, 2, 2), pageSize: 4 }),
      pageSection('Shop by category', 'Jump straight to the kind of goods you’re looking for.', catalog.map(({ category }) => link(category, shop, { shopCategory: category }))),
      pageSection('Compare finishes', 'Open a product to see its second photo and finish or size options.'),
      pageSection('Discover new arrivals', 'Take a look at the newest additions to the assortment.', [link('See new arrivals', '#store-arrivals')]),
      pageSection('Delivery and returns', 'Review the sample benefits before opening checkout.', [link('Read about store benefits', '#store-benefits')]),
      pageSection('Shoppers’ notes', 'See how customer reviews appear on this storefront.', [link('Read sample reviews', '#store-ratings')]),
      closing('Ready to review your picks?', 'The cart keeps your selections while you browse this tab.', 'View cart', cart),
    ],
    ...Object.fromEntries(catalog.map((item) => [detailId(item), [
      pageHero(item.name, item.description, { label: item.category, productRef: productId(item), breadcrumb: breadcrumb(),
        image: photo(item), actions: [action('Choose options', '#' + detailId(item))] }),
      productDetail(item),
      pageSection('Choose your finish', 'Use the available choices above. Unavailable finishes remain visible for reference.'),
      pageSection('Delivery and returns', 'Review the sample shop policies.', [link('Store policies', '#store-benefits')]),
      pageSection('More in ' + item.category.toLowerCase(), 'Return to the catalog with this category selected.', [link('Shop ' + item.category.toLowerCase(), shop, { shopCategory: item.category })]),
      pageSection('New arrivals', 'See other products from the current collection.', [link('See new arrivals', '#store-arrivals')]),
      pageSection('Product questions', 'Find the sample support information.', [link('See support information', '#store-benefits')]),
      closing('Review your selection', 'Open the cart to confirm the finish and quantity you chose.', 'View cart', cart),
    ]])),
    'store-cart-page': [
      pageHero('Your cart', 'Review your selections before opening the demo checkout.', { label: 'Shopping cart', actions: [action('Review items', cart)] }),
      cartPage,
      pageSection('Check quantities', 'Change a quantity to update the subtotal. Remove a line to take it out of the cart.'),
      pageSection('Check your choices', 'The cart shows the selected finish and size on each line.'),
      pageSection('Delivery and returns', 'Read the sample policies before trying checkout.', [link('See store benefits', '#store-benefits')]),
      pageSection('Stay in this tab', 'The exported site carries the cart between pages in the current tab.'),
      pageSection('About the demo', 'The checkout shows a sample flow without taking payment.'),
      closing('Keep exploring', 'Return to the catalog to add another item.', 'Continue shopping'),
    ],
    'store-checkout-page': [
      pageHero('Checkout demo', 'Review how an order summary would look before connecting a checkout service.', { label: 'Demo only', actions: [action('Open demo checkout', checkout)] }),
      checkoutPage,
      pageSection('Review your selections', 'The summary reflects the products, quantities, and options chosen in the catalog.'),
      pageSection('Make a change', 'Return to the cart to remove a line or adjust quantities.', [link('Back to cart', cart)]),
      pageSection('Delivery information', 'Delivery details can be collected by a configured checkout service.', [link('Read sample policies', '#store-benefits')]),
      pageSection('Payments', 'This sample checkout does not ask for payment details.'),
      pageSection('Order confirmation', 'Completing the flow shows a sample confirmation message.'),
      closing('Explore the catalog again', 'Find another product or see the current promotions.'),
    ],
  } : {}) }
  return {
    ...base, name: 'Common Goods', title: 'Common Goods | Online Store',
    description: 'An editable sample storefront for useful everyday goods.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'store', currency: 'USD', appearance: { palette: 'store', radius: 'soft', motion: 'subtle' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
