import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { defaultFields } from '../builder/model'
import type { ElementOptions } from '../elements/model'
import { constructionPhotos as photos, exampleReviewPhotos } from './assets'

const phone = '+1 (206) 555-0137'
const quoteAnchor = '#construction-quote'
const coordinates = { lat: 47.61, lng: -122.33 }
const pageDesign = { scroll: 'smooth', pageTransition: 'fade' } as const
const columns: ElementOptions = { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } }
const row: ElementOptions = { layout: { arrangement: 'row', horizontal: 'center', gap: 12 } }
const slide = (index: number): ElementOptions => ({ animation: index % 2 ? 'slide-left' : 'slide-right', trigger: 'scroll', duration: 475, delay: index % 3 * 65 })
const heading = (title: string, pageHeading = false) => part('HEAD1', { title, pageHeading })
const paragraph = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const cta = (title = 'Get a quote', activeLink = false) => part('BTN1', { title, url: quoteAnchor, activeLink })
const call = (title = 'Call the office') => part('BTN2', { title, useSitePhone: true, icon: '☎' })
const section = (title: string, ...children: SectionSpec[]) => part('SECTION', {}, [heading(title), ...children])
const lead = (title: string, description: string) => part('SECTION', {}, [heading(title, true), paragraph(description)])

const services = [
  ['Home renovations', 'Make kitchens and living spaces work better for everyday life.', 'kitchen', 'White oak kitchen cabinetry and stone island'],
  ['Home additions', 'Add square footage while keeping the character of the house.', 'addition', 'Cedar addition with a black metal roof'],
  ['Decks and porches', 'Repair an existing deck or plan a more useful outdoor space.', 'deck', 'Timber deck with new structural work underway'],
  ['Commercial fit-outs', 'Adapt small shops and offices to suit the people using them.', 'commercial', 'Commercial interior with open timber beam ceiling'],
  ['Siding and exteriors', 'Renew worn cladding and weather-exposed exterior details.', 'siding', 'Charcoal horizontal exterior siding'],
  ['Repairs and punch lists', 'Finish the items that are holding up a move, sale, or handover.', 'utility', 'Completed utility room with slate floor and fitted cabinets'],
] as const
const projects = [
  ['North End kitchen', 'Home', 'Opened up a tight kitchen with more clear work surface and storage.', 'kitchen', 'Renovated kitchen with oak doors'],
  ['West Seattle addition', 'Home', 'Joined a new lounge to the garden with full-height glazing.', 'addition', 'Completed cedar garden addition'],
  ['Ballard tenant fit-out', 'Commercial', 'Kept the existing beams and added flexible meeting rooms.', 'commercial', 'Exposed beams and glazed commercial meeting rooms'],
  ['Shoreline deck renewal', 'Repair', 'Replaced worn boards and made the edge details easier to maintain.', 'deck', 'Deck boards being replaced alongside new framing'],
  ['Cedar porch repair', 'Repair', 'Replaced damaged decking and refreshed the original entry.', 'after', 'Renovated front porch with painted rail and new wood decking'],
  ['Lake Forest Park worksite', 'Home', 'Example framing and exterior work in progress.', 'worksite', 'Cedar house under construction with scaffolding'],
] as const

function media(key: keyof typeof photos, alt: string, position = 50) {
  return { image: photos[key], alt, position }
}

export function constructionDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [
    { ...defaultLayout.pages[0], design: pageDesign },
    ...(multipage ? [
      { id: 'construction-services-page', slug: 'services', title: 'Services', description: 'Renovation, addition, repair, and small commercial services.', inNavigation: true, design: pageDesign },
      { id: 'construction-projects-page', slug: 'projects', title: 'Projects', description: 'Browse sample home, commercial, and repair work.', inNavigation: true, design: pageDesign },
      { id: 'construction-quote-page', slug: 'quote', title: 'Quote', description: 'Check the service area and prepare a quote request.', inNavigation: true, design: pageDesign },
    ] : []),
  ]
  const contact = part('OVR9', { title: 'Contact bar', text: 'Office hours · Mon–Fri 7:30 am–5 pm', dismissible: false }, [
    part('BTN4', { title: '', useSitePhone: true }),
  ], 'construction-contact-bar')
  const nav = part('NAV1', { autoNavigation: false, title: 'Main navigation', glassOnScroll: true }, [
    link('Services', '#construction-services', multipage),
    link('Projects', '#construction-projects', multipage),
    link('Service area', '#construction-area'),
    part('BTN1', { title: 'Get a quote', url: quoteAnchor, activeLink: multipage }, undefined, undefined, { button: 'gradient' }),
  ], 'construction-nav', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar', phoneMax: 639 } })
  const hero = part('HERO2', { overlayShade: 62, heroHeight: 84, media: media('hero', 'Timber-frame cedar house under construction in the Pacific Northwest', 54) }, [
    part('UTL5', { title: 'Seattle and the North Sound' }),
    heading('Good work starts here.', true),
    paragraph('Home renovations, additions, and repairs from a crew that keeps you in the loop.'),
    part('GROUP', {}, [cta(), part('BTN2', { title: 'See our work', url: '#construction-projects' })], undefined, row),
    part('BTN4', { title: 'Explore services', icon: '↓', url: '#construction-services' }),
  ], 'construction-hero', { animation: 'none' })
  const promises = part('GRID1', { title: 'What you can expect', text: 'Sample commitments. Replace these with terms and credentials from your own business.' }, [
    ['Licensed work', 'Ask for current licensing and insurance details before work starts.', '✓'],
    ['A clear schedule', 'Know what happens each week and when plans need to change.', '◷'],
    ['Upfront pricing', 'Review the written scope and approve changes before work goes ahead.', '$'],
  ].map(([title, text, icon], index) => part('CARD2', { title, text, icon }, undefined, undefined, slide(index))), 'construction-promises', columns)
  const work = part('GRID1', { title: 'Six ways we can help', text: 'From a focused repair to more room for everyday life.' },
    services.map(([title, text, image, alt], index) => part('CARD1', { title, text, media: media(image, alt), usePlaceholder: false },
      [link('Ask about this service', quoteAnchor)], undefined, slide(index))),
    'construction-services', columns)
  const comparison = part('SECTION', {}, [
    heading('A porch with a second life'),
    paragraph('Slide between the original entry and the renovated porch.'),
    part('IMG7', { title: 'Cedar porch restoration', text: 'Illustrative project. New decking, repaired trim, and a refreshed rail keep the original details.', labels: ['Before', 'After'],
      media: media('before', 'Original porch with worn decking and unpainted posts'),
      compareMedia: media('after', 'Renovated porch with new cedar decking and painted posts') }, undefined, 'construction-compare', { ratio: '16/9' }),
  ], 'construction-porch')
  const gallery = part('GRID5', { title: 'Project examples', text: 'Filter by the type of project you are planning.', filterStyle: 'chips', filterMotion: true, search: false, emptyMessage: 'No projects match this filter.' },
    projects.map(([title, category, text, image, alt]) => part('CARD1', { title, category, text, media: media(image, alt), usePlaceholder: false })),
    'construction-projects', columns)
  const process = part('INFO5', { title: 'How a job runs', text: 'Four clear stages, from the first visit to the handover.' }, [
    ['Walk the site', 'Show us what needs to work better and what you want to preserve.'],
    ['Agree the scope', 'Review the materials, schedule, and written estimate.'],
    ['Build and check in', 'Get updates as the work moves forward and review any changes.'],
    ['Walk it together', 'Check the finished work and talk through care and follow-up.'],
  ].map(([title, text]) => part('STEP', { title, text })), 'construction-process')
  const figures = part('GRID1', {}, [
    part('INFO3', { title: 'Service categories', figure: 6 }),
    part('INFO3', { title: 'Steps from visit to handover', figure: 4 }),
    part('INFO3', { title: 'Towns in the sample service area', figure: 4 }),
  ], 'construction-figures', columns)
  const reviews = part('GRID1', { title: 'What clients might say', text: 'Illustrative reviews and portraits for this example site.' }, [
    ['Jamie R.', 'Home renovation', 'We knew what was happening each week and could make decisions before they held up the work.'],
    ['Sam T.', 'Commercial fit-out', 'They worked around the opening date and walked us through every change to the estimate.'],
    ['Lee M.', 'Porch repair', 'The entry feels solid again, and it still looks like it belongs to the house.'],
  ].map(([title, location, text], index) => part('TST1', { title, location, text, figure: 5, example: true,
    media: { image: exampleReviewPhotos[index], alt: '', position: 40 } })), 'construction-reviews', columns)
  const area = part('UTL7', { title: 'Where we work', text: 'A sample service area around Seattle and the North Sound. Ask if your address is outside these towns.',
    details: ['Seattle', 'Shoreline', 'Lake Forest Park', 'Edmonds'], coordinates }, undefined, 'construction-area')
  const quote = part('FORM4', { title: 'Tell us about your job', text: 'Share the basics and review your request before sending.',
    formSteps: ['Project','Photo','Location','Contact'], photoLabel: 'Add a current project photo', photoStep: 2, photoLimit: 5,
    fields: defaultFields('FORM4').map((field) => ({ ...field, formStep: field.formStep === 1 ? 1 : (field.formStep ?? 1) + 1 })),
    success: 'Thanks. Your quote request was sent.', error: 'We could not send your request. Check your connection and try again.',
  }, undefined, 'construction-quote')
  const footer = part('FOOT6', { text: 'A fictional construction and home services business.', location: 'Seattle, Washington · Example office',
    useSitePhone: true, coordinates, hours: ['7:30 am–5 pm','7:30 am–5 pm','7:30 am–5 pm','7:30 am–5 pm','7:30 am–5 pm','By appointment','Closed'],
  }, [part('GROUP', {}, [link('Services', '#construction-services'), link('Projects', '#construction-projects'), part('UTL2')])], 'construction-footer')
  const dock = part('NAV7', { title: 'Contact the crew' }, [
    call('Call'), part('BTN1', { title: 'Get a quote', url: quoteAnchor, icon: '↗', activeLink: multipage }),
  ], 'construction-dock')
  const home = [contact, nav, hero, promises,
    ...(multipage ? [
      section('Plan the right scope', paragraph('Compare renovations, additions, exterior work, and repairs.'), link('Browse services', '#construction-services')),
      section('See how the work comes together', paragraph('Browse residential, commercial, and repair examples.'), link('Browse projects', '#construction-projects')),
      figures, reviews, section('Ready to talk through the job?', link('Check the service area', '#construction-area'), cta()),
    ] : [work, comparison, gallery, process, figures, reviews, area, quote]), dock, footer]
  const content = { home, ...(multipage ? {
    'construction-services-page': [lead('Construction services', 'Plan a repair, a renovation, or a larger change with a clear scope.'), work, process, section('Get a written scope', cta())],
    'construction-projects-page': [lead('Explore the work', 'Illustrative home, commercial, and repair projects.'), comparison, gallery, section('Have something similar in mind?', cta())],
    'construction-quote-page': [lead('Request a quote', 'Check the service area and tell us about the work you have in mind.'), area, quote],
  } : {}) }
  return {
    ...base, name: 'Ridge & Beam', title: 'Ridge & Beam | Construction and Home Services',
    description: 'Seattle area home renovations, additions, small commercial projects, and repairs.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'construction', sitePhone: phone, appearance: { palette: 'construction', radius: 'sharp', motion: 'subtle' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
