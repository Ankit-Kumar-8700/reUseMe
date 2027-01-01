import type { Project } from '../../project/project'
import { defaultLayout, type SitePage } from '../../project/layout'
import { defaultFields } from '../builder/model'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { consultantCover, consultantPortrait } from './assets'

const guide = {
  name: 'clarity-first-field-guide.txt',
  text: `CLARITY FIRST
A ten-minute worksheet from Cedar Path Coaching

1. Name the decision.
What choice is taking up the most space right now? Write it as one question.

2. Sort the things you can change.
List three actions you can take and three conditions you need to work around.
Pick one action small enough to finish this week.

3. Put it on the calendar.
Choose a specific day and time. Write down how you'll know you took the step.

4. Check what you learned.
At the end of the week, ask what changed, what stayed difficult, and what to try next.

This worksheet is included as editable example material in the website template.`,
}
const plans = [
  { title: 'Clarity session', price: '$180', text: 'One 60-minute conversation for a decision that needs your attention now.',
    details: ['A short preparation prompt', 'One private session', 'A written next-step summary'] },
  { title: 'Coaching programme', price: '$960', text: 'Six sessions of ongoing support for a transition, a new role, or a change in how you work.',
    details: ['Six private sessions', 'A goal and action plan', 'Between-session reflection prompts'], featuredPlan: true, featuredLabel: 'Most support' },
  { title: 'Team workshop', price: 'From $1,200', text: 'A facilitated half-day session to help a team agree on a priority and who will take the next step.',
    details: ['Short discovery call', 'Facilitated working session', 'A shared record of decisions'] },
]
const method = [
  { title: 'Listen', text: 'Name what feels stuck and make space for the details that matter.' },
  { title: 'Clarify', text: 'Choose the decision or outcome that would make the biggest difference.' },
  { title: 'Try', text: 'Pick a small action you can complete and learn from this week.' },
  { title: 'Review', text: 'Look at what changed, what you learned, and what to carry forward.' },
]
const stories = [
  { title: 'Stepping into a new role', caseChallenge: 'A first-time manager was trying to respond to every request herself.',
    caseApproach: 'We practised sorting requests by urgency and handing off decisions the team could make.',
    caseResult: 'She left with a weekly reset and clear ownership for several recurring requests.', caseMetric: '3 responsibilities delegated' },
  { title: 'Choosing a direction', caseChallenge: 'An independent professional was considering several offers without a clear way to compare them.',
    caseApproach: 'We wrote down financial constraints, preferred work, and a trial each choice would allow.',
    caseResult: 'They picked a direction and planned a small test before making a bigger commitment.', caseMetric: '1 small pilot' },
]
const questions = [
  ['What happens on the introductory call?', 'We discuss what you would like to change, what kind of support would fit, and whether it makes sense to work together.'],
  ['Are the sessions online?', 'Yes. We agree on a meeting link when a session is confirmed.'],
  ['Do I have to choose a programme up front?', 'You can start with one session and decide what makes sense afterwards.'],
  ['Does submitting the form reserve a time?', 'The form sends a request when the site owner configures a submission endpoint. A time is only confirmed after you receive a reply.'],
] as const

const pageDesign = { scroll: 'smooth', pageTransition: 'fade' } as const
const heading = (title: string, pageHeading = false) => part('HEAD1', { title, pageHeading })
const body = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const action = (title: string, url: string, activeLink = false) => part('BTN1', { title, url, activeLink })
const section = (title: string, text: string, ...children: SectionSpec[]) => part('SECTION', {}, [heading(title), body(text), ...children])
const waves = (strength = 55) => part('BG5', { stagger: true, motionDuration: 24, intensity: strength })
const closing = () => part('FOOT3', { title: 'Start with a conversation.', text: 'Tell me what you would like to work on.' }, [action('Book a call', '#consultant-book')])
const banner = (id: string, title: string, description: string) => part('HERO1', {}, [
  waves(37), part('GROUP', {}, [heading(title, true), body(description)]),
], id)

export function consultantDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [
    { ...defaultLayout.pages[0], design: pageDesign },
    ...(multipage ? [
      { id: 'consultant-services-page', slug: 'services', title: 'Services', description: 'Explore coaching sessions, the six-session programme, and team workshops.', inNavigation: true, design: pageDesign },
      { id: 'consultant-resources-page', slug: 'resources', title: 'Resources', description: 'Get the Clarity First field guide and learn about Cedar Path Coaching.', inNavigation: true, design: pageDesign },
      { id: 'consultant-book-page', slug: 'book', title: 'Book', description: 'Request a preferred time and read answers to common coaching questions.', inNavigation: true, design: pageDesign },
    ] : []),
  ]
  const resourcesAnchor = multipage ? '#consultant-resources-lead' : '#consultant-guide'
  const servicesAnchor = multipage ? '#consultant-services-lead' : '#consultant-services'
  const nav = part('NAV1', { title: 'Main navigation', autoNavigation: false, glassOnScroll: true }, [
    link('Services', servicesAnchor, true), link('Method', '#consultant-method'),
    link('Resources', resourcesAnchor, true),
    part('BTN1', { title: 'Book a call', url: '#consultant-book', activeLink: true }, undefined, undefined, { button: 'gradient' }),
  ], 'consultant-navigation', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar', phoneMax: 639 } })
  const floating = part('BTN7', { title: 'Book a call', url: '#consultant-book', mobileOnly: true, floatingOffset: 16, floatingReveal: 'intro', shared: true }, undefined, 'consultant-mobile-book')
  const hero = part('HERO9', { leadOpacity: 88, leadBlur: 14, leadGlow: 58 }, [
    waves(),
    part('GROUP', {}, [
      part('UTL5', { title: 'Independent leadership coaching' }),
      heading('Make your next move with clarity.', true),
      body('Practical coaching for people making a career change, taking on leadership, or deciding what comes next.'),
      part('TEXT3', { details: ['Name what is holding you back', 'Choose a direction that fits', 'Leave with a step you can take this week'] }),
      part('GROUP', {}, [
        part('IMG3', { media: { image: consultantPortrait, alt: 'Sample portrait of Morgan Hale, coach', position: 32 }, usePlaceholder: false, eager: true },
          undefined, undefined, { width: 22, ratio: '4/5' }),
        part('GROUP', {}, [part('HEAD1', { title: 'Morgan Hale', heading: 3, pageHeading: false }), body('Coach and facilitator · online sessions')]),
      ], undefined, { layout: { arrangement: 'row', gap: 16, vertical: 'middle' } }),
    ], undefined, { animation: 'rise', trigger: 'load', duration: 650 }),
    part('FORM1', { title: 'Tell me what is on your mind', text: 'Start with a short note about what you want to change.',
      action: 'Send an enquiry', inlineValidation: true,
      fields: defaultFields('FORM1').map((field) => field.id === 'message' ? { ...field, label: 'What would you like to work on?' } : field),
    }, undefined, 'consultant-enquiry', { animation: 'rise', trigger: 'load', duration: 740, delay: 90 }),
  ], 'consultant-hero')
  const struggles = part('SECTION', {}, [heading('Is this where you are?'), part('TEXT3', { details: [
    'You have several options and keep circling back to the same decision.',
    'A new role has changed what people expect from you.',
    'Work keeps filling the calendar before your priorities get a place in it.',
    'You know what you want to change and need a practical way to begin.',
  ] })], 'consultant-fit')
  const offers = part('GRID1', { title: 'Ways to work', text: 'Illustrative prices for this sample site.', stagger: true, staggerInterval: 80, emptyMessage: 'Please get in touch for coaching options.' },
    plans.map((plan) => part('CARD7', { ...plan, priceGlow: true }, [
      action('Request a time', '#consultant-book'),
    ])), 'consultant-services', { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const process = part('INFO5', { title: 'A repeatable method', text: 'Four steps to turn a conversation into something you can try.',
    stagger: true, staggerInterval: 80 }, method.map((item) => part('STEP', item)), 'consultant-method')
  const cases = part('GRID1', { title: 'What change can look like', text: 'Illustrative cases for this sample site.', stagger: true },
    stories.map((story) => part('TST9', { ...story, example: true })), 'consultant-stories',
    { layout: { columns: 2 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } })
  const about = part('GRID4', { title: 'About the coach', storyLayout: 'alternating', stagger: true }, [
    part('GROUP', {}, [
      part('IMG3', { media: { image: consultantPortrait, alt: 'Sample portrait of Morgan Hale by a studio window', position: 32 }, usePlaceholder: false }),
      part('GROUP', {}, [heading('Meet Morgan Hale'), body('Morgan is a fictional coach for this template. Replace this story and the credentials with your own before sharing your site.'),
        part('TEXT3', { details: ['Example credential in coaching practice', 'Example experience facilitating team workshops', 'Example professional development in leadership'] })]),
    ]),
  ], 'consultant-about')
  const guideCard = part('CARD4', { title: 'Clarity First', category: 'Free field guide', cardWipe: true, text: 'A ten-minute worksheet for naming a decision and finding a useful next action.',
    media: { image: consultantCover, alt: 'Green linen notebook, pencil, and cream worksheet', position: 45 }, usePlaceholder: false,
  }, [part('UTL8', { title: 'Download the field guide', downloadFile: guide }, undefined, 'consultant-download')], 'consultant-guide')
  const faq = part('INFO9', { title: 'Questions before you book?', text: 'If you have something else in mind, tell me about it in your enquiry.',
    action: 'Go to booking', url: '#consultant-book',
  }, questions.map(([title, text]) => part('FAQ', { title, text })), 'consultant-faq')
  const booking = part('FORM7', { title: 'Request a booking', text: 'Choose a service, date, and preferred time. Times are sample slots in Eastern time. Please wait for a reply before treating your request as confirmed.',
    action: 'Send booking request', bookingFutureOnly: true,
    fields: defaultFields('FORM7').map((field) => field.id === 'service'
      ? { ...field, options: ['Introductory call', ...field.options] } : field),
    success: 'Your request was sent. Your booking is confirmed separately.',
  }, undefined, 'consultant-book')
  const footer = part('FOOT1', { text: 'Practical coaching for work in transition.', location: 'Cedar Path Coaching · Fictional sample site' }, [
    part('GROUP', { title: 'Coaching' }, [link('Ways to work', servicesAnchor), link('Method', '#consultant-method')]),
    part('GROUP', { title: 'Resources' }, [link('Free guide', '#consultant-guide'), link('About', '#consultant-about')]),
    part('GROUP', { title: 'Contact' }, [link('Book an introductory call', '#consultant-book'), part('UTL2')]),
  ], 'consultant-footer')
  const content = {
    home: [nav, hero, struggles, ...(multipage ? [
      section('Support that fits your next step', 'Choose a focused conversation, ongoing coaching, or a workshop for your team.', link('Explore services', servicesAnchor)),
      section('From a question to a practical next step', 'Our method gives you a way to clarify what matters and try a small action.', link('See the method', '#consultant-method')),
      section('Get to know your coach', 'Read about the approach and take away a worksheet for your next decision.', link('Meet the coach', '#consultant-about')),
      section('Start with the free worksheet', 'Set aside ten minutes to decide what to tackle this week.', link('See the free guide', '#consultant-guide')),
      section('What to expect before booking', 'Read common questions or request a time for an introductory call.', link('See booking questions', '#consultant-faq')),
    ] : [offers, process, cases, about, guideCard, faq, booking]), closing(), floating, footer],
    ...(multipage ? {
      'consultant-services-page': [
        banner('consultant-services-lead', 'Ways we can work together.', 'Choose the level of support that matches the decision or transition in front of you.'),
        offers, process, cases,
        section('For new leaders', 'Make a plan for the conversations, decisions, and routines that come with the role.'),
        section('For people in transition', 'Compare directions in terms of your priorities, options, and what you can test now.'),
        section('For teams', 'Agree on a practical shared priority and give the next steps clear owners.'), closing(),
      ],
      'consultant-resources-page': [
        banner('consultant-resources-lead', 'Useful starting points.', 'Get to know the coaching approach and download a worksheet to try on your own.'),
        about, guideCard,
        section('Before a session', 'Write down the choice you want to explore and one thing that would make the conversation worthwhile.'),
        section('A weekly reflection', 'Review one action, one lesson, and the next adjustment before the week starts.'),
        section('Plan a check-in', 'Pick a time to revisit your decision. A short check-in is enough when you know what to look for.'),
        section('More structured support', 'See the services page for one-to-one and team options.', link('Explore services', servicesAnchor)), closing(),
      ],
      'consultant-book-page': [
        banner('consultant-book-lead', 'Book an introductory call.', 'Choose a preferred time and share a little about what you would like to work on.'),
        faq, booking,
        section('What to bring', 'A short summary of the situation is enough. We can work out the starting point together.'),
        section('After you send a request', 'Look for a separate reply to confirm the date and meeting details.'),
        section('Making time for the conversation', 'Choose somewhere you can speak comfortably. Have your key question to hand.'),
        section('Want to explore first?', 'Try the field guide or compare the different ways we can work.', link('See resources', resourcesAnchor)), closing(),
      ],
    } : {}),
  }
  return {
    ...base, name: 'Cedar Path Coaching', title: 'Cedar Path Coaching | Consultant & Coach',
    description: 'Practical, approachable coaching for career decisions, leadership, and work in transition.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'consultant', appearance: { palette: 'consultant', motion: 'subtle', radius: 'soft' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
