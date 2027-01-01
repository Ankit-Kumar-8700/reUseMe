import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { pageHero } from '../builder/page-sections'
import type { BuilderContent } from '../builder/model'

const images = import.meta.glob<string>('./assets/*.webp', { eager: true, query: '?inline', import: 'default' })
const packs = [
  { slug: 'orbit', title: 'Orbit UI Kit', category: 'UI kits', formats: ['FIG', 'PDF'], size: '84 MB', price: 3200, badge: 'Featured',
    text: 'A flexible interface kit for dashboards and tools, with light and dark components.',
    details: ['42 component families', '12 example screens', 'Variables and layout guides'],
    cover: 'Dashboard kit showing navigation, a workspace banner, and cards', detail: 'Alternate dashboard arrangement with expanded cards' },
  { slug: 'signal', title: 'Signal Icons', category: 'Icons', formats: ['SVG', 'PNG'], size: '18 MB', price: 1800, badge: 'Bestseller',
    text: 'A family of geometric icons for menus, settings, and interface actions.',
    details: ['180 icons', '24 px and 32 px grids', 'Stroke and solid variants'],
    cover: 'A grid of geometric outline icons', detail: 'Additional Signal icon shapes on a dark grid' },
  { slug: 'prism', title: 'Prism Textures', category: 'Textures', formats: ['PNG', 'JPG'], size: '126 MB', price: 2400, badge: 'New',
    text: 'Colorful gradient and line textures for editorial layouts, posters, and social graphics.',
    details: ['24 high-resolution textures', 'Three color families', 'Print and screen examples'],
    cover: 'Three overlapping gradient textures with curved lines', detail: 'Alternate perspective on the three gradient textures' },
  { slug: 'field', title: 'Field Notes', category: 'Templates', formats: ['PDF', 'TXT'], size: '2 MB', price: 0, badge: 'Free',
    text: 'A compact project-planning worksheet for briefs, work in progress, and handoff.',
    details: ['Printable planning layouts', 'Brief and handoff prompts', 'A bundled plain-text sample'],
    cover: 'Three worksheet layouts with ruled sections', detail: 'Worksheet variation with checklist marks' },
  { slug: 'frame', title: 'Frame Mockups', category: 'Templates', formats: ['PNG', 'FIG'], size: '62 MB', price: 2600, badge: 'Updated',
    text: 'Presentation frames for sharing web and app concepts with a clear visual hierarchy.',
    details: ['12 presentation layouts', 'Editable frames', 'Export size guide'],
    cover: 'Presentation mockup with a blue title band and three frames', detail: 'Alternate presentation layout showing taller project frames' },
  { slug: 'mono', title: 'Mono Blocks', category: 'UI kits', formats: ['FIG', 'SVG'], size: '35 MB', price: 2200, badge: 'Popular',
    text: 'Modular building blocks for product pages, with simple type and layout patterns.',
    details: ['36 page blocks', 'Three layout examples', 'Spacing and typography guide'],
    cover: 'Component library with a pale pink header and four reusable blocks', detail: 'Alternate arrangement of component library blocks' },
]
type Pack = typeof packs[number]

const design = { scroll: 'smooth', pageTransition: 'fade', ambient: 'beams' } as const
const library = '#downloads-library'
const licenses = '#downloads-licenses'
const cart = '#downloads-cart'
const checkout = '#downloads-checkout'
const packId = ({ slug }: Pack) => 'downloads-pack-' + slug
const pageId = ({ slug }: Pack) => 'downloads-item-' + slug
const previewId = ({ slug }: Pack) => 'downloads-preview-' + slug
const media = (pack: Pack, alternate = false) => ({
  image: { data: images[`./assets/${pack.slug}${alternate ? '-detail' : ''}.webp`], width: 960, height: 600 },
  alt: alternate ? pack.detail : pack.cover, position: 50,
})
const heading = (title: string, pageHeading = false, productRef?: string) => part('HEAD1', { title, pageHeading, productRef })
const paragraph = (text: string) => part('TEXT1', { text })
const route = (title: string, url: string, value: BuilderContent = {}) => part('BTN4', { title, url, ...value })
const section = (title: string, text: string, children: SectionSpec[] = []) =>
  part('SECTION', { title, text }, children)
const closing = (title: string, text: string, label: string, url: string) =>
  part('SECTION', { title, text, glassSurface: true }, [part('BTN1', { title: label, url })])
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)
const sample = () => part('UTL8', { title: 'Download free worksheet sample',
  downloadFile: { name: 'field-notes-sample.txt', text: 'FIELD NOTES — FREE SAMPLE\n\nProject name:\nGoal:\nAudience:\n\nThree deliverables:\n1.\n2.\n3.\n\nReview date:\nHandoff checklist:\n\nThis bundled worksheet is free to edit and reuse.\n' },
})

export function downloadDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'downloads-library-page', slug: 'library', title: 'Library', description: 'Browse UI kits, icon sets, textures, and templates.', inNavigation: true, design },
    ...packs.map((pack) => ({ id: pageId(pack), slug: pack.slug, title: pack.title, description: pack.text, inNavigation: false, useProductSeo: true, design })),
    { id: 'downloads-cart-page', slug: 'cart', title: 'Cart', description: 'Review your selections and try the demo checkout.', inNavigation: true, design },
  )

  const preview = (pack: Pack, itemPage = false) => part('OVR1', {
    title: pack.title, productRef: packId(pack), action: itemPage ? 'Open pack preview' : 'Preview', backLabel: 'Close preview',
    mobileSheet: true, scaleIn: true, transitionMs: 300,
  }, [
    part('CAR4', { title: 'Preview images', imageSwap: true }, [false, true].map((alternate) => part('IMG5', {
      media: media(pack, alternate), productRef: packId(pack), productImage: alternate ? 'alternate' : 'primary',
    }))),
    ...(pack.price === 0 ? [sample()] : []),
  ], itemPage ? previewId(pack) + '-item' : previewId(pack))

  const packCard = (pack: Pack) => part('CARD12', {
    digitalProduct: true, title: pack.title, text: pack.text, category: pack.category, details: pack.details,
    media: media(pack), compareMedia: media(pack, true), usePlaceholder: false, priceCents: pack.price, productBadge: pack.badge,
    formats: pack.formats, fileSizeLabel: pack.size, spotlight: true, action: 'Item details', quickAddMotion: true, wishlisting: true,
    productOptionGroups: pack.price ? [{ title: 'Sample license', choices: ['Personal','Commercial','Team'].map((label) => ({ label })) }] : [],
    ...(multipage ? { destinationPage: pageId(pack), url: '#content' } : { dialogTarget: previewId(pack) }),
  }, [preview(pack)], packId(pack))

  const navigation = part('NAV6', {
    title: 'Main navigation', shared: true, autoNavigation: false, wishlisting: true, search: true, hideCategoriesOnScroll: true, activeLink: true,
  }, [
    part('BROWSE1', { title: 'Search packs in navigation', location: 'Search packs', emptyMessage: 'No matching packs.' }),
    route('Library', library, { activeLink: true, activeOnPages: multipage ? packs.map(pageId) : [] }),
    route('Licenses', licenses), route('How it works', '#downloads-process'), route('FAQ', '#downloads-faq'),
    route('Cart page', cart, { activeLink: true }),
    ...[...new Set(packs.map(({ category }) => category))].map((category) => route(category, library, { shopCategory: category })),
    part('OVR1', { title: 'Account demo', action: 'Account', backLabel: 'Close account demo', menuFooter: true,
      text: 'Demo only. Sign-in and signup are disabled.' }, [
      part('GROUP', {}, [part('BTN2', { title: 'Sign in' }), part('BTN2', { title: 'Create an account' })]),
    ], 'downloads-account'),
    part('SIDE7', { title: 'Cart', url: checkout, action: 'Demo checkout', cartMotion: true, shared: false }, [route('View cart', cart)]),
  ], 'downloads-navigation', { navbar: { sticky: true, tablet: 'expanded', phone: 'dropdown' } })

  const hero = part('HERO7', { title: '' }, [
    part('UTL5', { title: 'Independent design resources' }),
    heading('Make your next project with better parts.', true),
    paragraph('Browse UI kits, icons, textures, and templates. See what’s inside each pack before adding it to your cart.'),
    part('BROWSE1', { title: 'Search the library', location: 'Search packs or SVG', searchCategories: true,
      action: 'File category', searchAllLabel: 'All categories', emptyMessage: 'No matching packs.' }),
    part('GROUP', {}, ['FIG', 'SVG', 'PNG', 'PDF'].map((format) =>
      part('BTN2', { title: format, labelSize: 'compact', buttonShape: 'pill', url: library, shopFormat: format }))),
  ], 'downloads-hero')

  const featured = part('GRID3', { title: 'Featured pack' }, [
    part('IMG5', { media: media(packs[0]), productRef: packId(packs[0]), productImage: 'primary', eager: true, bentoSpan: 2, glassSurface: true }),
    part('GROUP', { glassSurface: true }, [
      part('UTL5', { title: 'UI kit' }), heading(packs[0].title, false, packId(packs[0])),
      paragraph('A starter set for responsive dashboard designs with ready-to-use components.'),
      part('TEXT3', { productRef: packId(packs[0]), downloadSummary: 'overview' }),
      ...(multipage ? [part('BTN1', { title: 'Explore the pack', url: '#content', destinationPage: pageId(packs[0]) })]
        : [part('BTN1', { title: 'Preview the pack', dialogTarget: previewId(packs[0]) })]),
      route('Browse the library', library),
    ]),
  ], 'downloads-featured', columns(3, 3, 1))

  const browse = part('GRID5', { title: 'Resource library', text: 'Explore the sample collection by category or price.',
    search: true, filters: true, shopFilters: true, shopControls: 'elements', filterMotion: true, transitionMs: 260,
    emptyMessage: 'No packs match those filters.',
  }, [part('BROWSE3', { title: 'Filters', location: 'Resource types' }), part('BROWSE4', { title: 'Sort packs' }),
    part('BROWSE9'), ...packs.map(packCard)], 'downloads-library', { ...columns(3, 2, 1), pageSize: 3 })

  const comparison = part('PRC2', { title: 'Compare licenses', text: 'Sample terms for different ways to use a resource. Replace these examples with your own terms before publishing.',
    labels: ['Personal', 'Commercial', 'Team'], location: 'Usage rights', comparisonHighlight: 1, comparisonSticky: true,
    comparisonRows: [
      { group: 'Projects', title: 'Personal and learning projects', values: ['Yes', 'Yes', 'Yes'] },
      { group: 'Projects', title: 'Client and paid work', values: ['No', 'Yes', 'Yes'] },
      { group: 'Projects', title: 'Redistribute source files', values: ['No', 'No', 'No'] },
      { group: 'Seats', title: 'People who can use each pack', values: ['1 creator', '1 creator', 'Up to 5 creators'] },
    ],
  }, [route('Read the license FAQ', '#downloads-faq')], 'downloads-licenses')

  const process = part('INFO5', { title: 'How it works', stagger: true, text: 'Explore the workflow with the sample catalog.' }, [
    part('STEP', { title: 'Choose a pack', text: 'Filter the library and preview the assets.' }),
    part('STEP', { title: 'Review the license', text: 'Compare the sample terms for your project.' }),
    part('STEP', { title: 'Try the demo checkout', text: 'Review your cart. Try the free worksheet sample for a real download.' }),
  ], 'downloads-process', columns(3, 3, 1))

  const faq = part('INFO10', { title: 'Frequently asked questions', location: 'Search questions and answers',
    emptyMessage: 'No questions match your search.', accordionSingle: true }, [
    part('FAQ', { title: 'Can I use these files for client work?', text: 'The sample Commercial and Team licenses include client work. Check the published license on a real store before buying.' }),
    part('FAQ', { title: 'How do I receive paid files?', text: 'This demo has no payment or file delivery. A real store needs a protected delivery service that verifies an order before sharing a download.' }),
    part('FAQ', { title: 'Can I download a free sample?', text: 'Yes. The Field Notes worksheet sample is bundled with this site.' }, [sample()]),
    part('FAQ', { title: 'Which formats are available?', text: 'Each item lists its formats and estimated file size. Sample formats include FIG, SVG, PNG, JPG, PDF, and TXT.' }),
  ], 'downloads-faq')

  const cartContents = () => [
    part('SIDE7', { shared: false, cartInline: true, title: 'Shopping cart', url: checkout, action: 'Continue to demo checkout' }, [], 'downloads-cart'),
    part('CHECKOUT', { title: 'Demo checkout', text: 'This demo does not charge, record orders, or unlock paid files.', action: 'Complete demo' }, [], 'downloads-checkout'),
    section('What happens at checkout?', 'This storefront shows a sample order summary. No payment details are collected and no paid assets are unlocked.'),
    section('Check your license', 'Review the sample rights for personal, client, or team work before choosing a license.', [
      route('Compare sample licenses', licenses),
    ]),
    section('Try the free worksheet', 'Download the plain-text sample and try it on your next brief.', [sample()]),
    section('Check file compatibility', 'Use the file formats shown on each item page to check compatibility with your tools.', [route('Browse file formats', library)]),
    closing('Keep exploring', 'Find another resource and preview it before adding it to the cart.', 'Back to the library', library),
  ]
  const footer = part('FOOT1', { useStudioName: true, shared: true, text: 'A sample library for digital design resources.', location: 'Layer Supply · Sample storefront' }, [
    part('GROUP', { title: 'Explore' }, [route('Library', library), route('Featured pack', '#downloads-featured')]),
    part('GROUP', { title: 'Resources' }, [route('Licenses', licenses), route('How it works', '#downloads-process')]),
    part('GROUP', { title: 'Help' }, [route('FAQ', '#downloads-faq'), route('Cart', cart)]),
    part('GROUP', { title: 'Socials', footerSocial: true }, [part('GROUP', {}, [
      part('BTN5', { title: 'Instagram', icon: '◎' }), part('BTN5', { title: 'Dribbble', icon: '◇' }),
    ], undefined, { layout: { columns: 2 } })]),
  ], 'downloads-footer')

  const homeLibrary = part('GRID1', { title: 'Find the right kind of resource' }, [
    part('CARD2', { title: 'Design interfaces', text: 'Compare reusable interface kits and page blocks.', action: 'Browse UI kits', url: library, shopCategory: 'UI kits', icon: '◇' }),
    part('CARD2', { title: 'Add the details', text: 'Find icon sets and texture packs for the final layer.', action: 'Browse icons', url: library, shopCategory: 'Icons', icon: '✦' }),
    part('CARD2', { title: 'Start with a template', text: 'Find worksheets and presentation layouts.', action: 'Browse templates', url: library, shopCategory: 'Templates', icon: '↗' }),
  ], undefined, columns(3, 2, 1))

  const related = (pack: Pack) => part('GRID1', { title: 'Explore related packs' }, packs
    .filter((other) => other.slug !== pack.slug).sort((a, b) => Number(b.category === pack.category) - Number(a.category === pack.category))
    .slice(0, 2).map((other) => part('GROUP', { glassSurface: true }, [
      part('IMG5', { media: media(other), productRef: packId(other), productImage: 'primary' }),
      heading(other.title, false, packId(other)),
      route('View ' + other.title, '#content', { destinationPage: pageId(other) }),
    ])), undefined, columns(2, 2, 1))

  const content = {
    home: [navigation, hero, featured, multipage ? homeLibrary : browse, comparison, process, faq,
      section('Start with a free sample', 'Try the editable brief worksheet before choosing a larger pack.', [sample()]),
      ...(!multipage ? cartContents().slice(0, -1) : []),
      closing('Find your next resource', 'Start with a format or browse every pack in the sample library.', 'Explore the library', library), footer],
    ...(multipage ? {
      'downloads-library-page': [
        pageHero('Browse the library', 'Find the assets that fit your next project.', {
          label: 'Digital resources', image: media(packs[0]), actions: [route('Browse packs', library)],
        }), browse,
        section('Find the file type you need', 'Use the format filters to narrow the library by editing tool or output format. Each card shows the formats included.'),
        section('Preview before you choose', 'Open any pack preview to inspect its covers. Item pages list the complete contents and sample licensing options.'),
        section('Pick the right license', 'Compare how personal, commercial, and team use differ in this sample catalog.', [route('View license comparison', licenses)]),
        section('See how the storefront works', 'Read about the sample workflow and how a real shop would deliver digital files.', [route('Read the FAQ', '#downloads-faq')]),
        section('Review the featured pack', 'See the full contents, file size, and formats of the featured dashboard kit.', [route('See the featured pack', '#downloads-featured')]),
        closing('Start with a free worksheet', 'Try the Field Notes sample on a project brief.', 'View Field Notes', '#downloads-pack-field'),
      ],
      ...Object.fromEntries(packs.map((pack) => [pageId(pack), [
        pageHero(pack.title, pack.text, { label: pack.category, productRef: packId(pack), image: media(pack),
          breadcrumb: part('UTL1', {}, [route('Home', '#top', { destinationPage: defaultLayout.home }), route('Library', library)]),
        }),
        part('CARD12', { digitalProduct: true, productRef: packId(pack), productDetail: true, usePlaceholder: false, wishlisting: true },
          [preview(pack, true), ...(pack.price ? [part('BROWSE8', { title: 'Choose a sample license' })] : [sample()])]),
        section('Inside the pack', 'Use this list to check what comes with the sample pack.', [
          part('TEXT3', { productRef: packId(pack), downloadSummary: 'contents' }),
        ]),
        section('Formats and size', 'Check that your tools support the listed formats before selecting this pack.', [
          part('TEXT3', { productRef: packId(pack), downloadSummary: 'overview' }),
        ]),
        section('Usage and delivery', 'Review the sample usage terms. Paid files in a live storefront would be delivered after a verified purchase.', [
          route('Compare licenses', licenses), route('Read delivery FAQ', '#downloads-faq'),
        ]),
        related(pack),
        section('Try the public sample', 'Use the worksheet to test the download experience.', [sample()]),
        closing('Find more resources', 'Browse more packs by file format, category, or price.', 'Return to the library', library),
      ]])),
      'downloads-cart-page': [pageHero('Your cart', 'Review your packs and sample licenses before continuing to demo checkout.', {
        label: 'Sample order', actions: [route('Review selected packs', cart)],
      }), ...cartContents()],
    } : {}),
  }

  return {
    ...base, name: 'Layer Supply', title: 'Layer Supply | Digital design resources',
    description: 'Browse and preview UI kits, icons, textures, and templates in this editable digital storefront.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'downloads', currency: 'USD', appearance: { palette: 'downloads', radius: 'soft', motion: 'subtle' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
