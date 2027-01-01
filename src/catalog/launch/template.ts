import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import type { BuilderContent } from '../builder/model'
import { pageHero, pageSection } from '../builder/page-sections'
import { launchArtwork, launchCaptions } from './assets'
import { corporateClients } from '../corporate/assets'

const design = { ambient: 'beams', scroll: 'smooth', pageTransition: 'fade' } as const
const story = '#launch-story'
const specs = '#launch-specs'
const buy = '#launch-buy'
const support = '#launch-support'
const film = '#launch-film'
const finishes = '#launch-finishes'
const price = '$149'
const speaker = { image: launchArtwork, alt: 'Graphite Stillwave One speaker with a woven grille and three top controls', position: 50 }
const link = (title: string, url: string, options: BuilderContent = {}) => part('BTN4', { title, url, ...options })
const button = (title: string, url: string) => part('BTN1', { title, url })
const shot = (title?: string) => part('IMG5', { title, media: speaker, usePlaceholder: false }, undefined, undefined, { fit: 'contain' })
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)
const reveal = { animation: 'blur', duration: 650, easing: 'ease-out' } as const

export function launchDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], title: 'Overview', design }]
  if (multipage) pages.push(
    { id: 'launch-specs-page', slug: 'specifications', title: 'Specifications', description: 'Explore the sample Stillwave One speaker specifications and controls.', inNavigation: true, design },
    { id: 'launch-buy-page', slug: 'buy', title: 'Buy and support', description: 'Review the Stillwave One demo offer, included accessories, and support information.', inNavigation: true, design },
  )

  const nav = part('NAV1', { title: 'Stillwave navigation', shared: true, autoNavigation: false, glassOnScroll: true }, [
    link('Story', story, { activeLink: true }), link('Specs', specs, { activeLink: true }),
    part('BTN1', { title: 'Buy', url: buy, activeLink: true }),
  ], 'launch-nav', { navbar: { sticky: true, phone: 'sidebar', tablet: 'expanded' } })
  const hero = part('HERO2', { heroCutout: true, heroHeight: 80, heroScrollScale: 114, heroImageMotion: true, heroZoomSeconds: 20,
    scrollEffect: true, overlayShade: 74, media: speaker, usePlaceholder: false, eager: true }, [
    part('UTL5', { title: 'Portable Bluetooth speaker' }),
    part('HEAD1', { title: 'Stillwave One', pageHeading: true }, undefined, undefined, { ...reveal, trigger: 'load' }),
    part('TEXT1', { text: 'Room-filling sound, wherever you set it down.' }),
    part('TEXT1', { text: '', offerRef: 'launch-buy' }, [], 'launch-hero-price', { weight: '700' }),
    part('GROUP', {}, [button('View offer', buy), part('BTN2', { title: 'Discover the design', url: story, icon: '\u2193' })], undefined, {
      ...columns(2, 2, 1), layout: { arrangement: 'grid', columns: 2, gap: 12 },
    }),
  ], 'launch-hero')
  const featureMessage = (number: string, title: string, text: string) => part('GROUP', {}, [
    part('UTL5', { title: number }), part('HEAD1', { title, pageHeading: false }, undefined, undefined, { ...reveal, trigger: 'scroll' }),
    part('TEXT1', { text }),
  ])
  const pinned = part('GRID10', { title: 'Designed to move with you', pinnedStory: true, scrollEffect: true, storyOffset: 106, storyBreakpoint: 980 }, [
    shot(),
    featureMessage('01 · Sound', 'Hear the room open up.', 'Two drivers and passive bass radiators give the sample speaker a full, balanced sound. Place it on a shelf or at the center of a table.'),
    featureMessage('02 · Design', 'Find the controls by feel.', 'Three raised controls sit on the top deck. The woven front grille keeps the face clean and the status light easy to see.'),
    featureMessage('03 · Everyday use', 'Take the sound with you.', 'A compact body and USB-C charging suit rooms, weekends away, and anywhere you need a small speaker.'),
  ], 'launch-story')
  const highlights = part('GRID3', { title: 'Built for everyday listening', text: 'Illustrative product claims for this launch template.', stagger: true, staggerInterval: 80 }, [
    part('CARD2', { title: '18 hours', text: 'Example playback at moderate volume.', icon: '◴', bentoSpan: 2, glassSurface: true }),
    part('CARD2', { title: 'USB-C', text: 'Recharge from a compatible USB-C power source.', icon: '↯', bentoSpan: 2, glassSurface: true }),
    part('CARD2', { title: 'Bluetooth 5.3', text: 'Pair a compatible phone, tablet, or computer.', icon: '◇', bentoSpan: 2, glassSurface: true }),
    part('CARD2', { title: '820 grams', text: 'Sample weight, designed for carrying between rooms.', icon: '◎', bentoSpan: 2, glassSurface: true }),
  ], 'launch-highlights', columns(4, 2, 1))
  const colors = part('BROWSE8', { title: 'Choose a finish', text: 'Preview the sample finishes. Availability is illustrative.',
    finishGallery: true, finishStart: 1, imageSwap: true, transitionMs: 320 }, [
    part('IMG5', { title: 'Graphite', media: speaker, usePlaceholder: false, finishColor: '#333e50' }),
    part('IMG5', { title: 'Frost', media: { ...speaker, alt: 'Stillwave One with a light silver finish' }, usePlaceholder: false,
      finishColor: '#d8dce3', finishFilter: 'silver' }),
    part('IMG5', { title: 'Sand', media: { ...speaker, alt: 'Stillwave One with a warm sand finish' }, usePlaceholder: false,
      finishColor: '#c0a27e', finishFilter: 'warm', finishUnavailable: true }),
  ], 'launch-finishes')
  const parts = part('IMG10', { title: 'A closer look', text: 'Open a numbered marker to see how the speaker is put together.', media: speaker, usePlaceholder: false }, [
    part('HOTSPOT', { title: 'Top controls', text: 'Raised volume and playback controls sit on the satin top deck.', hotspotX: 50, hotspotY: 15, figure: 1 }),
    part('HOTSPOT', { title: 'Woven grille', text: 'The woven front protects the drivers while letting sound pass through.', hotspotX: 38, hotspotY: 55, figure: 2 }),
    part('HOTSPOT', { title: 'Status indicator', text: 'A small pin light indicates power and pairing state.', hotspotX: 64, hotspotY: 19, figure: 3 }),
  ], 'launch-parts')
  const showFilm = part('TST5', { title: 'Stillwave in motion', text: 'A silent close-up of the grille, controls, and casing. Visual descriptions are available as captions.',
    action: 'Play product film', launchFilm: true, captions: launchCaptions, media: speaker, usePlaceholder: false }, [], 'launch-film')
  const table = part('INFO6', { title: 'Stillwave One specifications', labels: ['Specification', 'Value'],
    details: ['Playback | Up to 18 hours', 'Wireless | Bluetooth 5.3', 'Charging | USB-C',
      'Width | 210 mm', 'Height | 95 mm', 'Depth | 82 mm', 'Weight | 820 g', 'Finishes | Graphite and Frost'],
    sortableTable: true, mobileTableCards: true, tableHeight: 420 }, [], 'launch-specs')
  const reviews = part('GRID1', { title: 'First listening notes', text: 'Fictional reviews for the sample launch.' }, [
    part('TST1', { title: 'Avery M.', location: 'Example listener', figure: 5, text: 'The low profile fits easily on my kitchen shelf.',
      media: { image: corporateClients[0], alt: '', position: 50 }, reviewGlass: true, example: true }),
    part('TST1', { title: 'Jordan R.', location: 'Example listener', figure: 5, text: 'The raised controls are handy when I’m not looking at the speaker.',
      media: { image: corporateClients[1], alt: '', position: 50 }, reviewGlass: true, reviewRaised: true, example: true }),
    part('TST1', { title: 'Casey T.', location: 'Example listener', figure: 4, text: 'I can move it between my desk and the patio when it’s dry.',
      media: { image: corporateClients[2], alt: '', position: 50 }, reviewGlass: true, example: true }),
  ], 'launch-reviews', columns(3, 2, 1))
  const faq = part('INFO1', { title: 'Common questions', accordionSingle: true, accordionMotion: true, transitionMs: 260 }, [
    part('FAQ', { title: 'Can I order the speaker here?', text: 'This sample site opens a purchase walkthrough. It does not take payments or place orders.' }),
    part('FAQ', { title: 'Which devices can pair with it?', text: 'The sample specifications describe Bluetooth audio with compatible phones, tablets, and computers.' }),
    part('FAQ', { title: 'What charging cable is included?', text: 'The sample package lists a USB-C cable and a quick setup guide.' }),
    part('FAQ', { title: 'Where can I read the support information?', text: 'The Buy and support section explains the example coverage and how to configure real support details.' }),
  ], 'launch-support')
  const offer = part('PRC5', { title: 'Stillwave One', text: 'Illustrative price for one speaker. This is a demo offer.', price,
    details: ['Stillwave One portable speaker', 'USB-C charging cable', 'Quick setup guide'] }, [
    part('OVR1', { title: 'Purchase demo', action: 'Open purchase demo', text: 'This sample shows the purchase flow. No order is placed and no payment information is collected.', backLabel: 'Close purchase demo' },
      [link('Compare finishes', finishes), link('Review specifications', specs)]),
  ], 'launch-buy')
  const dock = part('NAV7', { title: 'Mobile buy bar', shared: true, dockHighlight: false }, [
    part('TEXT1', { text: 'From ', offerRef: 'launch-buy' }), button('View offer', buy),
  ], 'launch-mobile-buy')
  const footer = part('FOOT2', { title: 'Stillwave One', useStudioName: true, shared: true,
    text: 'A fictional product launch. Specifications, prices, and reviews are provided as examples.' }, [
    link('Story', story), link('Specifications', specs), link('Support', support), part('UTL2'),
  ], 'launch-footer')
  const close = (title: string, text: string) => pageSection(title, text, [button('See the offer', buy)])
  const home = [nav, dock, hero, pinned, highlights, colors, parts, showFilm,
    ...(multipage ? [
      pageSection('Explore the specifications', 'Find size, charging, and playback details in the sortable table.', [link('Read specifications', specs)]),
      reviews, close('Meet Stillwave One', 'Review the demo offer and see what comes in the box.'),
    ] : [table, reviews, faq, offer]), footer]
  const content: Record<string, SectionSpec[]> = { home, ...(multipage ? {
    'launch-specs-page': [
      pageHero('Specifications', 'Compare dimensions, charging, playback, and available finishes.', {
        label: 'Stillwave One', image: speaker, actions: [button('Jump to specifications', specs)],
      }),
      table,
      pageSection('How to read these specifications', 'Sort by the name or value column. On a phone, each row becomes a compact specification card.'),
      pageSection('Power and charging', 'The sample speaker uses USB-C charging. Playback is shown as an estimate at moderate volume.'),
      pageSection('Size and placement', 'Use the size and weight to decide where the speaker would fit in a room.'),
      pageSection('The controls and materials', 'Open the product hotspots to explore the grille, controls, and indicator.', [link('Explore the parts', '#launch-parts')]),
      pageSection('Preview the available finishes', 'Compare Graphite and Frost before moving to the sample offer.', [link('Compare finishes', finishes)]),
      close('See what’s included', 'Review the speaker, cable, and guide in the demo offer.'),
    ],
    'launch-buy-page': [
      pageHero('Buy and support', 'Review the sample offer and find information about setup and support.', {
        label: 'Stillwave One', actions: [button('View the offer', buy)],
      }),
      offer, faq,
      pageSection('Set up the speaker', 'Charge the speaker, then use the Bluetooth settings on a compatible device to pair it.'),
      pageSection('Care and storage', 'Use a soft dry cloth on the outer casing. Store the speaker in a dry place.'),
      pageSection('Shipping and returns', 'Replace this sample section with the actual delivery areas, fees, and return terms.'),
      pageSection('Get to know the product', 'Watch the silent launch film, or read more about the controls and materials.', [link('Watch the film', film), link('See the parts', '#launch-parts')]),
      close('Ready to explore the offer?', 'Open the local purchase demo to see the example flow.'),
    ],
  } : {}) }
  return {
    ...base, name: 'Stillwave One', title: 'Stillwave One | Portable Bluetooth speaker',
    description: 'Explore the fictional Stillwave One speaker, its controls and finishes, and a sample purchase walkthrough.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'launch', appearance: { palette: 'launch', radius: 'rounded', motion: 'subtle', buttons: 'gradient' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
