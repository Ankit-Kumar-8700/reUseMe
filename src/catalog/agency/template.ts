import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { agencyArtwork } from './assets'

const design = { scroll: 'smooth', pageTransition: 'wipe' } as const
const photos = {
  coffee: 'Cobalt coffee packaging with a silver pouch and cream cup',
  festival: 'Chartreuse festival poster and ticket on a dark surface',
  team: 'Designers pinning print proofs to the studio wall',
  worktable: 'Studio worktable with print samples and an orange lamp',
}
type Picture = keyof typeof photos
const projects = [
  { id: 'agency-case-counter', slug: 'counter-culture', title: 'Counter Culture', category: 'Brand identity & packaging', client: 'Fictional coffee brand', picture: 'coffee',
    intro: 'A bold identity for a coffee brand that makes everyday rituals feel worth noticing.',
    brief: 'Make the shelf easier to navigate while keeping the brand as informal as the people behind the counter.',
    idea: 'One strong color, a simple dot system, and tactile foils create a graphic language that works from cups to shipping boxes.',
    delivery: 'Packaging, a brand toolkit, and templates for café signage.' },
  { id: 'agency-case-offbeat', slug: 'offbeat', title: 'Offbeat', category: 'Campaign & art direction', client: 'Fictional arts festival', picture: 'festival',
    intro: 'A flexible visual campaign for a festival built around unexpected ideas.',
    brief: 'Help audiences find their way across a mix of performance, exhibition, and late-night programs.',
    idea: 'High-contrast type and changing geometric shapes let every event have its own rhythm while sharing a recognizable visual system.',
    delivery: 'Posters, tickets, program layouts, and social announcements.' },
] as const
const services = [
  { title: 'Brand identity', picture: 'coffee', text: 'Positioning, visual identity, type, and packaging for brands finding their next shape.' },
  { title: 'Campaigns', picture: 'festival', text: 'Art direction and systems for launches, events, and ideas that need to move.' },
  { title: 'Digital design', picture: 'worktable', text: 'Editorial websites and flexible design systems built around how people use them.' },
] as const
const process = [
  { name: 'Find the question', text: 'We start by listening, collecting what exists, and agreeing on the problem worth solving.', fill: '#c6f432', ink: '#111111' },
  { name: 'Set the direction', text: 'We show distinct routes so you can decide what feels right before we build out the system.', fill: '#ff6329', ink: '#111111' },
  { name: 'Build the system', text: 'We make the chosen direction tangible across the formats and situations it needs to handle.', fill: '#2b1bd1', ink: '#ffffff' },
  { name: 'Hand it over', text: 'We deliver practical files and walk your team through how to use and extend the work.', fill: '#ff9dcb', ink: '#111111' },
]
const image = (picture: Picture, label = '', eager = false) =>
  part('IMG5', { title: label, usePlaceholder: false, media: { image: agencyArtwork[picture], alt: photos[picture], position: 50 }, eager })
const heading = (title: string, pageHeading = false) => part('HEAD1', { title, pageHeading })
const copy = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const magnetic = (title: string, url: string) => part('BTN8', { title, url, magneticStrength: 8 })
const textBlock = (title: string, text: string, ...children: SectionSpec[]) => part('SECTION', {}, [heading(title), copy(text), ...children])
const faq = (title: string, text: string) => part('FAQ', { title, text })
const closing = () => part('FOOT3', { title: 'Start a project.', text: 'Tell us what you have in mind.' },
  [magnetic('Project enquiry', '#agency-enquiry')])

export function agencyDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = defaultLayout.pages.map((page) => ({ ...page, design }))
  if (multipage) pages.push(
    { id: 'agency-work-page', slug: 'work', title: 'Work', description: 'Selected brand identities and campaigns by Margin Studio.', inNavigation: true, design },
    { id: 'agency-studio-page', slug: 'studio', title: 'Studio', description: 'Meet Margin Studio and see our creative services and process.', inNavigation: true, design },
    { id: 'agency-contact-page', slug: 'contact', title: 'Contact', description: 'Start a project with Margin Studio.', inNavigation: true, design },
    ...projects.map(({ id, slug, title, intro }) => ({ id, slug, title, description: intro, inNavigation: false, design })),
  )
  const work = multipage ? '#agency-work-lead' : '#agency-work'
  const studio = multipage ? '#agency-studio-lead' : '#agency-studio'
  const navigation = part('NAV5', { title: 'Main navigation', autoNavigation: false }, [
    part('BTN4', { title: 'Work', url: work, activeLink: true, ...(multipage ? { activeOnPages: projects.map(({ id }) => id) } : {}) }), link('Services', '#agency-services', true),
    link('Process', '#agency-process'), link('Studio', studio), link('Contact', '#agency-enquiry', true),
    part('GROUP', { title: 'Project enquiries', text: 'Margin Studio ? Brooklyn, New York', menuFooter: true }, [
      link('Start a project', '#agency-enquiry'),
    ]),
  ], 'agency-navigation', { navbar: { desktop: 'sidebar', tablet: 'sidebar', phone: 'sidebar', sticky: true } })
  const footer = part('FOOT1', { text: 'Independent design and art direction.', location: '© Margin Studio. Fictional sample studio.' }, [
    part('GROUP', { title: 'Explore' }, [link('Work', work), link('Studio', studio)]),
    part('GROUP', { title: 'Enquiries' }, [link('Start a project', '#agency-enquiry')]),
    part('GROUP', { title: 'Navigate' }, [part('UTL2')]),
  ], 'agency-footer')
  const hero = part('HERO4', { heroLetters: true, heroImageMotion: true, letterInterval: 25 }, [
    heading('Make it\nmean\nsomething.', true), image('festival', '', true),
    copy('Margin Studio · Brooklyn, New York\nIndependent design and art direction for ideas with something to say.'),
    part('GROUP', {}, [magnetic('See our work', work), link('Start a project', '#agency-enquiry')], undefined,
      { layout: { arrangement: 'row', wrap: true, gap: 12 } }),
  ], 'agency-hero')
  const marquee = part('CAR6', { title: 'Creative services', labels: ['Brand identity', 'Art direction', 'Campaigns', 'Digital design', 'Packaging', 'Editorial'],
    fadeEdges: true, secondMarqueeRow: true }, undefined, 'agency-marquee', { autoplay: true, controls: true, interval: 25 })
  const cards = (id: string) => part('GRID1', { title: 'Selected work', offsetGrid: true, equalHeight: false, stagger: true, staggerInterval: 85 },
    projects.map((item) => part('CARD3', {
      title: item.title, category: item.category, location: item.client, text: item.intro, action: 'View case study',
      overlayReveal: true, overlayShade: 84, workCursor: true, hoverLabel: 'View', usePlaceholder: false, media: { image: agencyArtwork[item.picture], alt: photos[item.picture], position: 50 },
      ...(multipage ? { url: '#' + item.id } : { body: item.brief + '\n\n' + item.idea + '\n\n' + item.delivery }),
    })), id, { layout: { columns: 2 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const accordion = part('INFO13', { title: 'What we do' }, services.map((item, index) =>
    part('INFO13ITEM', { title: item.title, text: item.text, accordionOpen: index === 0 }, [image(item.picture)])), 'agency-services')
  const stack = part('GRID10', { title: 'How we work', scrollEffect: true, stackOverlap: 20 }, process.map(({ name, text, fill, ink }, index) =>
    part('GROUP', {}, [part('UTL5', { title: '0' + (index + 1) }), heading(name), copy(text)], undefined, { background: fill, color: ink })), 'agency-process')
  const gallery = part('GRID9', { title: 'Inside the studio', scrollEffect: true, gallerySize: 420 }, [
    image('team', 'Print review'), image('worktable', 'The worktable'), image('coffee', 'Packaging proof'), image('festival', 'Campaign materials'),
  ], 'agency-studio')
  const quote = () => part('TST4', { wordReveal: true, title: 'Riley Chen', location: 'Fictional project partner', example: true,
    text: 'Every decision made the idea clearer. The final work felt like us from the first day we used it.' })
  const enquiry = part('FORM5', { title: 'Tell us about your project', text: 'A few questions help us understand what you need and where to begin.' }, undefined, 'agency-enquiry')
  const intro = (id: string, title: string, text: string, breadcrumb = false) => part('HERO1', {}, [
    part('GROUP', {}, [
      ...(breadcrumb ? [part('UTL1', { title: 'Breadcrumb', text: title }, [link('Work', work)])] : []),
      heading(title, true), copy(text),
    ]),
  ], id)
  const details = Object.fromEntries(projects.map((item) => [item.id, [
    intro(item.id, item.title, item.intro, true),
    image(item.picture, item.category, true),
    textBlock('The brief', item.brief),
    textBlock('The idea', item.idea),
    textBlock('What we made', item.delivery),
    textBlock('Project context', item.client + '. This is an editable sample from the template.'),
    textBlock('More work', 'Browse another visual system from the studio.', link('Selected work', work)),
    closing(),
  ]]))
  const content = {
    home: [navigation, hero, marquee, cards('agency-work'),
      ...(multipage ? [
        textBlock('Brand, campaign, and digital', 'We work across identity, campaigns, and editorial websites.', link('Explore our services', '#agency-services')),
        textBlock('A process you can follow', 'See four stages from the initial brief to a handoff your team can use.', link('How we work', '#agency-process')),
        textBlock('An independent design studio', 'See the people, place, and materials behind the work.', link('Visit the studio', studio)),
        quote(),
      ] : [accordion, stack, gallery, quote(), enquiry]), closing(), footer],
    ...(multipage ? {
      'agency-work-page': [
        intro('agency-work-lead', 'Work with a point of view.', 'Selected examples in identity, campaigns, and art direction.'),
        cards('agency-work-all'),
        textBlock('Identity in use', 'A visual identity has to hold up just as well on a small label as it does on a headline.'),
        textBlock('Campaign systems', 'Campaign languages give every format a role while keeping the central idea recognizable.'),
        textBlock('Materials matter', 'Paper, texture, and production constraints are part of the design from the beginning.'),
        textBlock('From pitch to handoff', 'See the stages we use to move from an idea to a finished production system.', link('See the process', '#agency-process')),
        faq('Are these live client projects?', 'These cases show fictional work and can be replaced with your own projects.'), closing(),
      ],
      'agency-studio-page': [
        intro('agency-studio-lead', 'Inside Margin Studio.', 'A small independent team working across strategy, design, and art direction.'),
        accordion, stack, gallery, quote(),
        textBlock('Working together', 'We work closely with the people who will use the design. That makes decisions faster and the result easier to maintain.'),
        faq('Can we work remotely?', 'Yes. Discovery, reviews, and handoff can all take place remotely.'), closing(),
      ],
      'agency-contact-page': [
        intro('agency-contact-lead', 'Let’s make something.', 'Tell us about the work, the people involved, and what a good result would look like.'),
        enquiry,
        textBlock('What to share', 'A short brief is welcome. Mention the audience, the project goal, and any constraints.'),
        textBlock('A useful first conversation', 'We clarify the brief, timing, and who needs to be involved in decisions.'),
        textBlock('Flexible scope', 'Early projects can start with direction and strategy before committing to a bigger design program.'),
        faq('Can I enquire without a set budget?', 'Yes. Use “Still deciding” in the budget question and tell us what you need.'),
        textBlock('Need to narrow down the scope?', 'The studio page explains the types of work we take on.', link('See our services', '#agency-services')),
        closing(),
      ],
      ...details,
    } : {}),
  }
  return {
    ...base, name: 'Margin Studio', title: 'Margin Studio | Creative Agency',
    description: 'Independent design and art direction for ideas with something to say.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'agency', appearance: { palette: 'agency', motion: 'expressive', radius: 'sharp' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
