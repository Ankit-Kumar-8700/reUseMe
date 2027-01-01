import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import type { Artwork } from '../../project/assets'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { corporateClients, corporatePortraits, corporateTeam } from './assets'

const design = { scroll: 'smooth' } as const
const services = [
  { id: 'strategy', title: 'Strategy & advisory', icon: '◇', description: 'Set a clear direction and turn your priorities into a practical road map.' },
  { id: 'operations', title: 'Operations improvement', icon: '↗', description: 'Make everyday work simpler with better processes, systems, and handoffs.' },
  { id: 'change', title: 'Change enablement', icon: '✦', description: 'Give your teams the tools and confidence to make new ways of working stick.' },
]
const team = [
  { name: 'Maya Brooks', role: 'Managing Partner', intro: 'Works with leadership teams to turn strategic priorities into practical action.' },
  { name: 'Arjun Patel', role: 'Strategy Director', intro: 'Builds road maps that connect a clear direction to measurable outcomes.' },
  { name: 'Elena Park', role: 'Operations Lead', intro: 'Helps teams make everyday work clearer, simpler, and easier to improve.' },
  { name: 'Oliver Reed', role: 'Change Lead', intro: 'Designs training and practical support for teams adopting new ways of working.' },
]
const photo = (image: Artwork, alt: string, eager = false) => part('IMG5', { usePlaceholder: false, media: { image, alt, position: 48 }, eager })
const heading = (title: string, pageHeading = false) => part('HEAD1', { title, pageHeading })
const paragraph = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const primary = (title: string, url: string, activeLink = false) => part('BTN1', { title, url, activeLink })
const section = (id: string, children: SectionSpec[]) => part('SECTION', {}, children, id)
const closing = () => part('FOOT3', { title: 'Let’s move your business forward.',
  text: 'Tell us what you’re working on and we’ll find a practical place to start.' }, [part('BTN2', { title: 'Talk to us', url: '#contact' })])

function metrics(id = 'numbers') {
  return part('GRID1', { title: 'Results at a glance', text: 'Illustrative figures for this demo.', stagger: true, staggerInterval: 95 }, [
    ...[[24, '%', 'Faster onboarding'], [18, '+', 'Example engagements'], [4, '', 'Practice areas'], [92, '%', 'Sample satisfaction']].map(([figure, figureSuffix, title]) =>
      part('INFO3', { title: String(title), figure: Number(figure), figureSuffix: String(figureSuffix) }, undefined, undefined,
        { background: '#19324f', color: '#f5f9ff', border: '#344f71' })),
  ], id, { padding: 24, background: '#0f1e33', color: '#f5f9ff',
    layout: { columns: 4 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 2, padding: 14 } } })
}

export function corporateDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = defaultLayout.pages.map((page) => ({ ...page, design }))
  if (multipage) pages.push(
    { id: 'business-services', slug: 'services', title: 'Services', description: 'Strategy, operations, and change services from Northline Advisory.', inNavigation: true, design },
    { id: 'business-about', slug: 'about', title: 'About', description: 'Meet the Northline Advisory team and see how we work.', inNavigation: true, design },
    { id: 'business-contact', slug: 'contact', title: 'Contact', description: 'Talk to Northline Advisory about your project.', inNavigation: true, design },
  )
  if (multipage) for (const service of services) pages.push({
    id: 'business-' + service.id, slug: service.id, title: service.title, description: service.description, inNavigation: false, design,
  })
  const servicesAnchor = multipage ? '#service-directory' : '#services'
  const aboutAnchor = multipage ? '#business-about-lead' : '#about'
  const announcement = part('OVR9', { text: 'New from Northline', action: 'Explore our advisory services', url: servicesAnchor }, undefined, 'business-announcement')
  const navigation = part('NAV4', { title: 'Main navigation', autoNavigation: false }, [
    part('NAVGROUP', { title: 'Services' }, [
      part('GROUP', { title: 'Advisory' }, services.slice(0, 2).map((item) =>
        part('CARD2', { title: item.title, icon: item.icon, text: item.description, action: 'Explore ' + item.title, url: '#' + item.id, activeLink: true }))),
      part('GROUP', { title: 'Transformation' }, [
        part('CARD2', { title: services[2].title, icon: services[2].icon, text: services[2].description, action: 'Explore change enablement', url: '#change', activeLink: true }),
      ]),
      part('GROUP', {}, [photo(corporateTeam, 'Northline team in a planning session'), paragraph('A practical partner for your next step.'), link('View all services', servicesAnchor, true)]),
    ], 'business-mega-menu'),
    link('About', aboutAnchor, true), link('Our process', '#process'), primary('Talk to us', '#contact', true),
  ], 'business-navigation', { navbar: { phone: 'sidebar', tablet: 'dropdown', sticky: true } })
  const hero = part('HERO1', {}, [
    part('BG2', { gradientStart: '#dbe8ff', gradientEnd: '#c4f5ed', intensity: 58, motionDuration: 24, stagger: true }),
    part('GROUP', {}, [part('UTL5', { title: 'Strategy · Operations · Change' }),
      heading('Make the next move count.', true),
      paragraph('Northline Advisory helps growing organizations make clearer decisions, build better operations, and deliver change with confidence.'),
      part('GROUP', {}, [primary('Talk to us', '#contact'), part('BTN2', { title: 'Explore services', url: servicesAnchor })],
        undefined, { layout: { arrangement: 'row', wrap: true, gap: 12 } }),
    ], undefined, { animation: 'rise', trigger: 'load', duration: 620 }),
    part('GROUP', { overlay: true }, [photo(corporateTeam, 'Consultants meeting around a conference table', true),
      part('INFO3', { title: 'Faster onboarding', figure: 24, figureSuffix: '%', text: 'Illustrative result' })],
    undefined, { animation: 'rise', trigger: 'load', duration: 760, delay: 110 }),
  ], 'business-hero')
  const clients = part('CAR6', { title: 'Example client brands', example: true, labels: ['ATLAS', 'FIELDLINE', 'EVERNORTH', 'PARKSIDE', 'VERDANT', 'MERIDIAN'] },
    undefined, 'business-clients', { interval: 25, autoplay: true, controls: true })
  const offerings = part('GRID1', { title: 'What we can help with', stagger: true, staggerInterval: 90 }, services.map((item) =>
    part('CARD2', { title: item.title, text: item.description, icon: item.icon, action: multipage ? 'Explore service' : 'See how we work',
      url: multipage ? '#' + item.id : '#process' }, undefined, multipage ? undefined : item.id,
    { hover: { effect: 'lift', duration: 260 } })), 'services')
  const why = part('GRID4', { title: 'Built for the work ahead', stagger: true }, [
    part('GROUP', {}, [photo(corporateTeam, 'Team exploring options during a workshop'), part('GROUP', { title: 'Clear thinking, practical delivery' },
      [part('TEXT3', { details: ['A shared understanding of the problem', 'A plan with owners and measurable milestones', 'Hands-on support through delivery'] })])]),
    part('GROUP', {}, [photo(corporateTeam, 'Advisors discussing a delivery plan'), part('GROUP', { title: 'Change your team can sustain' },
      [part('TEXT3', { details: ['Tools your people can use from day one', 'Training shaped around real workflows', 'A simple way to track what improves'] })])]),
  ], 'about')
  const process = part('INFO5', { title: 'How we work', text: 'Four straightforward stages, shaped around your organization.' }, [
    part('STEP', { title: 'Discover', text: 'Listen, map the work, and agree on the problem worth solving.' }),
    part('STEP', { title: 'Plan', text: 'Set priorities, define success, and make a realistic road map.' }),
    part('STEP', { title: 'Deliver', text: 'Work alongside your team, test improvements, and measure progress.' }),
    part('STEP', { title: 'Support', text: 'Hand over the tools and knowledge to keep progress going.' }),
  ], 'process')
  const people = part('GRID1', { title: 'Meet the team', text: 'Fictional profiles shown as editable examples.', stagger: true }, team.map(({ name, role, intro }, index) =>
    part('CARD6', { title: name, location: role, text: intro, usePlaceholder: false, stagger: true, media: {
      image: corporatePortraits[index], alt: 'Sample portrait of ' + name, position: 40 } }, [
      part('BTN5', { title: name + ' on LinkedIn', icon: 'in', url: '' }),
      part('BTN5', { title: name + ' website', icon: '↗', url: '' }),
    ])), 'team',
    { layout: { columns: 4 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 2 } } })
  const testimonials = part('TST2', { title: 'What working together can look like', transitionMs: 800 }, [
    part('TST1', { title: 'Jordan Wells', location: 'Example operations leader', example: true,
      media: { image: corporateClients[0], alt: '', position: 50 },
      text: 'The team helped us see the whole system and agree on the first three steps we could actually deliver.' }),
    part('TST1', { title: 'Priya Desai', location: 'Example practice director', example: true,
      media: { image: corporateClients[1], alt: '', position: 50 },
      text: 'We finished with a practical road map and a team that understood how to carry the work forward.' }),
    part('TST1', { title: 'Morgan Ellis', location: 'Example client lead', example: true,
      media: { image: corporateClients[2], alt: '', position: 50 },
      text: 'Every workshop led to a decision. We always knew what was happening, why, and who owned the next step.' }),
  ], 'testimonials', { interval: 5, autoplay: true, controls: true })
  const contact = part('FORM1', { title: 'Tell us about your project', text: 'Share a little about your organization and what you would like to improve.', formLayout: 'columns' },
    undefined, 'contact')
  const footer = part('FOOT1', { text: 'Practical advice for organizations making their next move.',
    location: '© Northline Advisory. Fictional sample company.' }, [
    part('GROUP', { title: 'Services' }, services.map((item) => link(item.title, '#' + item.id))),
    part('GROUP', { title: 'Company' }, [link('About us', aboutAnchor), link('Our team', '#team'), link('Our process', '#process')]),
    part('GROUP', { title: 'Connect' }, [link('Talk to us', '#contact'), part('UTL2'),
      part('GROUP', {}, [part('BTN5', { title: 'Company LinkedIn', icon: 'in', url: '' }),
        part('BTN5', { title: 'Company Instagram', icon: '◎', url: '' })], undefined, { layout: { arrangement: 'row', gap: 8 } }),
    ]),
  ], 'business-footer')
  const intro = (id: string, headline: string, description: string, back?: string) => part('HERO1', {}, [
    part('BG2', { gradientStart: '#dbe8ff', gradientEnd: '#c4f5ed', intensity: 43 }),
    part('GROUP', {}, [
      ...(back ? [part('UTL1', { title: 'Breadcrumb', text: headline }, [part('BTN4', { title: 'Home', url: '#top', destinationPage: defaultLayout.home }), link('Services', back)])] : []),
      heading(headline, true), paragraph(description),
    ]),
  ], id)
  const copySection = (id: string, title: string, text: string, ...children: SectionSpec[]) =>
    section(id, [heading(title), paragraph(text), ...children])
  const checklist = (...details: string[]) => part('TEXT3', { details })
  const faq = (id: string, title: string, text: string) => part('FAQ', { title, text }, undefined, id)
  const outcomes = [
    ['Leadership alignment', 'Operating priorities', 'A measurable road map'],
    ['Workflow analysis', 'Clearer handoffs', 'Tools your team can maintain'],
    ['Change communications', 'Practical training', 'Adoption and follow-through'],
  ]
  const servicesPage = [
    intro('service-directory', 'Services that move work forward.', 'Explore how we help teams set a direction, improve delivery, and make change stick.'),
    ...services.map((item, index) => copySection(item.id + '-preview', item.title, item.description,
      checklist(...outcomes[index]), primary('Explore ' + item.title, '#' + item.id))),
    copySection('service-fit', 'Which service fits?', 'Start with the decision, workflow, or change your team needs help moving forward.'),
    copySection('service-delivery', 'What delivery looks like', 'We agree on priorities, who owns each action, and how to measure the outcome before work begins.',
      link('See our four-stage process', '#process')),
    faq('service-faq', 'Can we combine services?', 'Yes. We can scope strategy and delivery support together when the same team owns both.'),
  ]
  const servicePages = Object.fromEntries(services.map((item, index) => ['business-' + item.id, [
    intro(item.id, item.title, item.description, servicesAnchor),
    copySection(item.id + '-fit', 'When to start', ['When priorities compete and leaders need to agree on the next move.',
      'When handoffs or repeat work slow your team down.', 'When a new process needs to become part of everyday work.'][index]),
    copySection(item.id + '-delivery', 'What we work on', 'We choose the right activities together.', checklist(...outcomes[index])),
    copySection(item.id + '-outputs', 'What your team takes away', 'Expect a short set of decisions, practical tools, and named owners for next steps.'),
    copySection(item.id + '-measure', 'How we measure progress', 'We establish a baseline with your team and review what changed at agreed milestones.'),
    copySection(item.id + '-process', 'How the work starts', 'We begin with a discovery conversation and agree on the project scope together.',
      link('See the four stages', '#process')),
    faq(item.id + '-faq', 'What should we bring to discovery?', 'A description of what needs to change, the teams involved, and constraints on timing.'),
    closing(),
  ]]))
  const contents = {
    home: [announcement, navigation, hero, clients, offerings, why, metrics(), process,
      ...(multipage ? [copySection('people-preview', 'Meet your advisory team', 'Our strategy, operations, and change leads work together from discovery through delivery.',
        link('Meet the team', '#team'))] : [people, testimonials, contact]), closing(), footer],
    ...(multipage ? {
      'business-services': [...servicesPage, closing()],
      'business-about': [
        intro('business-about-lead', 'People who make progress practical.', 'Northline brings strategy, operations and change expertise together in one team.'),
        copySection('business-about-values', 'What guides our work', 'Clarity, ownership, and practical delivery shape how we work.',
          checklist('Use evidence to choose priorities', 'Give each step an owner', 'Build tools teams can maintain')),
        metrics('business-about-numbers'), people,
        copySection('business-about-collaboration', 'Working alongside your team', 'Your team brings the operating context. We bring facilitation and delivery support.',
          link('See how we work', '#process')),
        testimonials,
        copySection('business-about-next', 'Explore our practice areas', 'See what we do across strategy, operations, and change.',
          link('Find a service', servicesAnchor)), closing(),
      ],
      'business-contact': [
        intro('business-contact-lead', 'Let’s talk.', 'Tell us where your team is today and what you want to change.'),
        contact,
        copySection('business-contact-brief', 'What to include', 'A short description is enough to start.',
          checklist('Your priorities', 'Teams involved', 'Timing and practical constraints')),
        copySection('business-contact-next', 'What happens next', 'An introductory conversation helps us agree on the problem, the people involved, and the best next step.'),
        copySection('business-contact-prep', 'Prepare for a discovery conversation', 'Bring examples of the work you want to improve and any measures your team tracks.'),
        faq('business-contact-faq', 'Do I need a project brief?', 'A short description of the problem and the change you want is enough.'),
        copySection('business-contact-explore', 'Still exploring options?', 'See what each practice covers and how delivery is organized.', link('Compare services', servicesAnchor)),
        closing(),
      ],
      ...servicePages,
    } : {}),
  }
  return { ...base, name: 'Northline Advisory', title: 'Northline Advisory | Corporate Business',
    description: 'Strategy, operations, and change advisory for growing organizations.',
    layout: { ...defaultLayout, pages }, builder: { ...flatten(contents), template: 'corporate', appearance: { palette: 'corporate', motion: 'subtle' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined }
}
