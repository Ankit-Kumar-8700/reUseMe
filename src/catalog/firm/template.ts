import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import type { ElementOptions } from '../elements/model'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { firmPhotos } from './assets'

const pageDesign = { scroll: 'smooth', pageTransition: 'fade' } as const
const headings = { layout: { columns: 2 }, responsive: { linked: false, phone: { columns: 1 } } } satisfies ElementOptions
const three = { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } } satisfies ElementOptions
const fade = { animation: 'fade', trigger: 'scroll', duration: 420 } as const
const phone = '+1 (202) 555-0142'
const consultation = '#firm-consultation'
const practicePage = 'firm-practice-page'
const heading = (title: string, pageHeading = false, level: 2 | 3 = 2) => part('HEAD1', { title, pageHeading, heading: level })
const paragraph = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const cta = () => part('BTN1', { title: 'Request a consultation', url: consultation }, undefined, undefined, { click: { feedback: 'none' } })
const lead = (title: string, text: string, breadcrumb?: SectionSpec) =>
  part('SECTION', {}, [...(breadcrumb ? [breadcrumb] : []), heading(title, true), paragraph(text)], undefined, fade)
const breadcrumb = (section?: [string, string]) => part('UTL1', {}, [
  part('BTN4', { title: 'Home', url: '#top', destinationPage: defaultLayout.home }),
  ...(section ? [link(...section)] : []),
])

function media(key: keyof typeof firmPhotos, alt: string, position = 50) {
  return { image: firmPhotos[key], alt, position }
}

const practiceAreas = [
  { slug: 'business-law', title: 'Business law', summary: 'Support for business agreements, ownership changes, and ongoing governance.',
    scope: 'Discuss an agreement, a change in ownership, or an upcoming board decision. We can help define the work and identify which advisers need to be involved.',
    checklist: ['The decision or agreement you want to discuss', 'The parties involved and any upcoming deadlines', 'A list of relevant agreements or governing documents'] },
  { slug: 'tax-planning', title: 'Tax planning', summary: 'Time to organize your questions and coordinate filing and planning work.',
    scope: 'An initial conversation can cover an upcoming filing or a business change. We agree on the reporting periods, jurisdictions, and professionals involved before work begins.',
    checklist: ['The periods and jurisdictions involved', 'Expected changes in ownership, income, or business activity', 'Questions you want to discuss with your adviser'] },
  { slug: 'private-client-matters', title: 'Private client matters', summary: 'A place to discuss planning, family transitions, and the records involved.',
    scope: 'Start with the decision or life event you want to plan for. We can discuss a suitable way to coordinate with your other advisers and obtain any records securely.',
    checklist: ['Your priorities for the conversation', 'People who may need to take part', 'Important dates without sending confidential records'] },
  { slug: 'accounting-and-reporting', title: 'Accounting and reporting', summary: 'Support with financial records, reporting, and preparing for review.',
    scope: 'Discuss which records you maintain, who uses the reports, and what you need to understand about the next reporting period.',
    checklist: ['The accounting tools and records you already use', 'Which reports or periods need attention', 'Known gaps, deadlines, and review requirements'] },
] as const
const practiceId = (slug: string) => 'firm-practice-' + slug
const people = [
  { name: 'Eleanor Harbor', role: 'Founding partner · Business law', photo: 'harbor', bio: 'Eleanor helps owners organize the decisions, agreements, and relationships involved in running a business.' },
  { name: 'Daniel Finch', role: 'Partner · Accounting and tax', photo: 'finch', bio: 'Daniel works with organizations that want a clearer view of their records and upcoming obligations.' },
  { name: 'Nadia Mora', role: 'Director · Private client services', photo: 'mora', bio: 'Nadia coordinates initial enquiries and helps clients understand what to expect from their first meeting.' },
] as const
const articles = [
  {
    slug: 'organize-business-records', title: 'Organizing records for a first meeting', category: 'Business',
    date: '2026-09-22', minutes: '3 min read', author: people[0], photo: 'folders', alt: 'Closed document folders on an oak desk',
    excerpt: 'A simple way to gather context and write down the questions you want to bring.',
    article: [
      ['Start with a short overview', 'Write a few sentences about the business or matter you want to discuss. Include the people involved, any important dates, and what you would like to clarify.'],
      ['Make a list before sharing documents', 'List the documents you already have and anything you still need to find. Ask the firm how it accepts records securely before attaching any documents.'],
    ],
  }, {
    slug: 'prepare-financial-review', title: 'Preparing for a financial review', category: 'Accounting',
    date: '2026-10-14', minutes: '4 min read', author: people[1], photo: 'ledger', alt: 'Closed ledger, calculator, and fountain pen',
    excerpt: 'What to bring up when you want to understand the state of your financial records.',
    article: [
      ['Note where the records live', 'Make a short inventory of bookkeeping tools, bank statements, and reports. Record the statement periods and mention any known gaps.'],
      ['Identify decisions you are planning', 'If you are preparing for a budget discussion, a business change, or a review, share that context. It helps the conversation stay focused on the information you need.'],
    ],
  }, {
    slug: 'first-consultation', title: 'What to expect at a consultation', category: 'Firm notes',
    date: '2026-11-03', minutes: '2 min read', author: people[2], photo: 'meeting', alt: 'Empty chairs around a conference table',
    excerpt: 'How to prepare an initial question and what happens after a first conversation.',
    article: [
      ['Bring the question you want to ask first', 'An initial conversation can start with a broad question. Bring any relevant dates and tell us what would make the meeting useful.'],
      ['Agree the next step', 'Before the meeting ends, ask what happens next, who will follow up, and how to share any requested information.'],
    ],
  },
] as const
const sampleNotice = 'Illustrative article from a fictional firm. Replace this content before publishing.'

export function firmDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [
    { ...defaultLayout.pages[0], design: pageDesign },
    ...(multipage ? [
      { id: practicePage, slug: 'practice', title: 'Practice areas', description: 'Explore the law and accounting services of the sample firm.', inNavigation: true, design: pageDesign },
      ...practiceAreas.map(({ slug, title, summary }) => ({ id: practiceId(slug), slug, title, description: summary, inNavigation: false, design: pageDesign })),
      { id: 'firm-about-page', slug: 'firm', title: 'The firm', description: 'Meet the sample team and see how the firm handles initial enquiries.', inNavigation: true, design: pageDesign },
      { id: 'firm-insights-page', slug: 'insights', title: 'Insights', description: 'Three sample articles about preparing for a meeting.', inNavigation: true, design: pageDesign },
      { id: 'firm-contact-page', slug: 'consultation', title: 'Consultation', description: 'Find the office, read common questions, and request a consultation.', inNavigation: true, design: pageDesign },
      ...articles.map((article) => ({ id: 'firm-article-' + article.slug, slug: article.slug, title: article.title,
        description: article.excerpt, design: pageDesign, inNavigation: false, articlePage: true })),
    ] : []),
  ]
  const nav = part('NAV2', { title: 'Main navigation', autoNavigation: false }, [
    part('GROUP', {}, [part('BTN4', { title: 'Practice areas', url: '#firm-practice', activeLink: true,
      activeOnPages: multipage ? practiceAreas.map(({ slug }) => practiceId(slug)) : undefined }),
      link('The firm', '#firm-history', multipage)]),
    part('GROUP', {}, [link('Insights', '#firm-insights', multipage), link('Consultation', consultation, multipage)]),
  ], 'firm-navigation', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar', phoneMax: 639 } })
  const hero = part('HERO4', { restrainedHero: true, heroLetters: false, heroImageMotion: false }, [
    heading('Clear advice for important decisions.', true),
    part('IMG5', { media: media('architecture', 'Pale limestone facade and classical columns'), eager: true }, undefined, 'firm-hero-photo', fade),
    paragraph('Harbor & Finch brings legal and accounting work together for business owners, organizations, and families.'),
    part('GROUP', {}, [cta(), link('Explore our practice', '#firm-practice')]),
  ], 'firm-hero', fade)
  const practice = part('GRID1', { title: 'Practice areas', linedGrid: true },
    practiceAreas.map(({ slug, title, summary }) => part('GROUP', {}, [
      heading(title, false, 3), paragraph(summary),
      ...(multipage ? [link('Explore ' + title.toLowerCase(), '#' + practiceId(slug))] : []),
    ])), 'firm-practice', headings)
  const practicePreview = part('SECTION', {}, [
    heading('Legal and accounting services'),
    paragraph('Our teams help clients with business agreements, tax planning, private matters, and financial reporting.'),
    link('View all practice areas', '#firm-practice'),
  ], undefined, fade)
  const practiceDetails = practiceAreas.map(({ slug, title, summary, scope, checklist }): [string, SectionSpec[]] => [practiceId(slug), [
    { ...lead(title, summary, breadcrumb(['Practice areas', '#firm-practice'])), key: practiceId(slug) },
    part('SECTION', {}, [heading('What we can discuss'), paragraph(scope)], undefined, fade),
    part('SECTION', {}, [heading('Prepare for a first conversation'), part('TEXT3', { details: [...checklist] })], undefined, fade),
    part('SECTION', {}, [heading('Ask about this practice area'), paragraph('Use the form for a general enquiry. Ask us how to share any sensitive records securely.'), cta()], undefined, fade),
  ]])
  const history = part('GRID4', { title: 'The firm', storyLayout: 'alternating', stagger: false }, [
    part('GROUP', {}, [
      part('IMG5', { media: media('office', 'Quiet, wood-paneled meeting room with chairs and a round table') }),
      part('GROUP', {}, [heading('A coordinated approach', false, 3),
        paragraph('The Harbor & Finch sample firm began as a collaboration between a lawyer and an accountant. Today its fictional team shows how the two disciplines can work together while keeping responsibilities clear.')]),
    ], undefined, fade),
    part('GROUP', {}, [
      part('IMG5', { media: media('stair', 'Stone stair with a brass rail') }, undefined, undefined, { ratio: '4/3' }),
      part('GROUP', {}, [heading('One place to start', false, 3),
        paragraph('We begin by listening, identify who needs to be involved, and agree how to proceed. Replace this introduction with your own firm’s history and working style.')]),
    ], undefined, fade),
  ], 'firm-history')
  const figures = part('GRID1', { title: 'The firm at a glance', linedGrid: true }, [
    ['Practice areas', 4], ['Sample professionals', 3], ['Disciplines', 2], ['First point of contact', 1],
  ].map(([title, figure]) => part('INFO3', { title: String(title), figure: Number(figure), countMotion: false }, undefined, undefined, fade)), 'firm-figures',
  { layout: { columns: 4 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const team = part('GRID1', { title: 'People', text: 'Meet the fictional team behind this example firm.' },
    people.map((person) => part('CARD6', { title: person.name, location: person.role, text: person.bio,
      media: media(person.photo, 'Illustrative portrait of ' + person.name, 24),
      portraitColor: true, ring: false, stagger: false }, [link('Contact the firm', consultation)], undefined, fade)), 'firm-people', three)
  const approach = part('INFO16', { title: 'How we work', accordionSingle: true, transitionMs: 260 }, [
    ['Listen first', 'Tell us what you are trying to accomplish and what is making the next step difficult.'],
    ['Agree the scope', 'We identify the right people, the work to cover, and what information is needed.'],
    ['Keep you informed', 'We agree how to stay in touch and explain decisions as the work progresses.'],
    ['Close the loop', 'At the end of the work, we summarize what was done and discuss any follow-up.'],
  ].map(([title, text], index) => part('FAQ', { title, text, accordionOpen: index === 0 })), 'firm-approach')
  const insights = part('GRID1', { title: 'Insights', text: 'Practical sample articles to help you prepare for a conversation.' },
    articles.map((article) => part('CARD9', {
      title: article.title, text: article.excerpt, category: article.category, publishedOn: article.date,
      readingTime: article.minutes, author: article.author.name, avatar: media(article.author.photo, ''),
      media: media(article.photo, article.alt), articlePan: false, action: 'Read article',
      ...(multipage ? { destinationPage: 'firm-article-' + article.slug } : { body: article.article.map(([title, body]) => title + '\n' + body).join('\n\n') + '\n\n' + sampleNotice }),
    }, undefined, undefined, fade)), 'firm-insights', three)
  const questions = part('INFO1', { title: 'Questions before you contact us', accordionSingle: false }, [
    ['Can I speak to both teams?', 'Tell us which areas you want to discuss. We can explain who should join the initial conversation.'],
    ['What should I bring?', 'Start with a short outline and any important dates. Ask us for a secure way to share supporting documents.'],
    ['Can I use the form to send records?', 'Use the form for a brief, general enquiry. Contact the office to arrange a secure way to send records.'],
  ].map(([title, text]) => part('FAQ', { title, text })), 'firm-questions')
  const form = part('FORM2', { title: 'Request a consultation', text: 'Tell us the type of work you would like to discuss.',
    confidentialityNote: 'Use this form for a general enquiry. Please do not send confidential information, account numbers, or documents.',
    inlineValidation: true, action: 'Send consultation request',
    success: 'Your enquiry was sent.', error: 'Your enquiry could not be sent. Please try again.',
  }, undefined, 'firm-consultation', fade)
  const footer = part('FOOT6', { text: 'Harbor & Finch is a fictional law and accounting firm.', location: 'Washington, DC · Example office',
    useSitePhone: true, coordinates: { lat: 38.9072, lng: -77.0369 },
    hours: ['9 am–5 pm','9 am–5 pm','9 am–5 pm','9 am–5 pm','9 am–5 pm','Closed','Closed'],
  }, [part('GROUP', {}, [link('Practice areas', '#firm-practice'), link('Consultation', consultation), part('UTL2')])], 'firm-office')
  const sample = (article: typeof articles[number]) => [
    lead(article.title, article.excerpt, breadcrumb(['Insights', '#firm-insights'])),
    part('IMG5', { media: media(article.photo, article.alt), eager: true }, undefined, undefined, { ratio: '16/9' }),
    part('SECTION', {}, [paragraph(sampleNotice), ...article.article.flatMap(([title, text]) => [heading(title), paragraph(text)]),
      link('Back to insights', '#firm-insights'), cta()], undefined, fade),
  ]
  const home = [nav, hero, multipage ? practicePreview : practice,
    ...(multipage ? [part('SECTION', {}, [heading('Get to know the firm'), paragraph('Meet the team and see how an initial enquiry works.'), link('About the firm', '#firm-history')], undefined, fade)]
      : [history, figures, team, approach, insights, questions, form]), footer]
  const content = { home, ...(multipage ? {
    [practicePage]: [lead('Find the right practice area', 'Explore the work we handle and prepare for a first conversation.', breadcrumb()), practice,
      part('SECTION', {}, [heading('Unsure where to start?'), paragraph('Tell us what you would like to discuss and we can identify who should join the conversation.'), cta()], undefined, fade)],
    ...Object.fromEntries(practiceDetails),
    'firm-about-page': [lead('Meet Harbor & Finch', 'A sample practice spanning legal and accounting work.'), history, figures, team, approach, part('SECTION', {}, [cta()])],
    'firm-insights-page': [lead('Ideas for a better first conversation', 'Read sample articles from both sides of the practice.'), insights],
    'firm-contact-page': [lead('Start a conversation', 'Ask a general question or request a consultation.'), questions, form],
    ...Object.fromEntries(articles.map((article) => ['firm-article-' + article.slug, sample(article)])),
  } : {}) }
  return {
    ...base, name: 'Harbor & Finch', title: 'Harbor & Finch | Law and Accounting',
    description: 'An example firm with legal and accounting practice areas, sample professionals, and a consultation enquiry.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'firm', sitePhone: phone, appearance: { palette: 'firm', radius: 'sharp', motion: 'subtle', shadow: 'none', buttons: 'solid' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
