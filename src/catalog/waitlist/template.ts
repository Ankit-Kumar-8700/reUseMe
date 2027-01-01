import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { waitlistArtwork } from './assets'
import { makeBookingField } from '../photography/model'

const join = '#lumen-join'
const teasers = '#lumen-teasers'
const roadmap = '#lumen-roadmap'
const faq = '#lumen-faq'
const design = { ambient: 'none', scroll: 'smooth', pageTransition: 'fade' } as const
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const social = (placement: 'nav' | 'footer') => [
  part('BTN5', { title: 'Instagram', icon: '◎' }, [], placement === 'nav' ? 'lumen-instagram' : 'lumen-footer-instagram'),
  part('BTN5', { title: 'Bluesky', icon: '✦' }, [], placement === 'nav' ? 'lumen-bluesky' : 'lumen-footer-bluesky'),
]
const copy = (text: string) => part('TEXT1', { text })
const columns = { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } } as const

export function waitlistDesign(base: Project, multipage: boolean): Project {
  const launch = new Date()
  launch.setUTCDate(launch.getUTCDate() + 30)
  launch.setUTCHours(16, 0, 0, 0)
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], title: 'Join', design }]
  if (multipage) pages.push(
    { id: 'lumen-roadmap-page', slug: 'roadmap', title: 'Roadmap', description: 'See the sample milestones planned for Lumenfold.', inNavigation: true, design: { ...design, ambient: 'aurora' } },
    { id: 'lumen-faq-page', slug: 'faq', title: 'FAQ', description: 'Learn how launch invitations and early updates work in this waitlist example.', inNavigation: true, design: { ...design, ambient: 'aurora' } },
  )
  const nav = part('NAV2', { title: 'Lumenfold navigation', shared: true, autoNavigation: false, navHairline: true, brandGap: 185 }, [
    part('GROUP', {}, [link('Teasers', teasers, true), link('Roadmap', roadmap, true)]),
    part('GROUP', {}, [
      link('FAQ', faq, true),
      ...social('nav'),
    ]),
  ], 'lumen-nav', { navbar: { sticky: true, tablet: 'expanded', phone: 'sidebar' } })
  const hero = part('HERO10', {}, [
    part('BG1', { auroraMotion: true, motionDuration: 24, intensity: 70 }, [], 'lumen-aurora'),
    part('UTL5', { title: 'Coming soon · A workspace for your ideas' }),
    part('HEAD1', { title: 'Find the thread in your ideas.', pageHeading: true }),
    copy('Lumenfold brings saved references, rough notes, and your next brief into one quiet workspace. Explore the preview and sign up for launch updates.'),
    part('INFO8', { title: 'Launch countdown', countdownEnd: launch.toISOString(), countdownFlip: true,
      success: 'The countdown is over. Check the roadmap for updates.', transitionMs: 340 }, [], 'lumen-countdown'),
    part('FORM6', {
      title: 'Join the waitlist', text: 'Get launch news and early-access invitations by email.',
      action: 'Join waitlist', inlineValidation: false, newsletterCapsule: true, formConfetti: true, confettiDuration: 720,
      success: 'You’re on the list. Watch your inbox for updates.',
      error: 'We couldn’t add your email. Please try again.',
      fields: [{ ...makeBookingField('email', 'email', 'Email address'), placeholder: 'you@example.com' }],
    }, [], 'lumen-join'),
  ], 'lumen-hero')
  const previewCards = part('GRID1', { title: 'A first look at Lumenfold', text: 'Illustrative product screens from the sample workspace.', stagger: true, staggerInterval: 80 }, [
    ['inbox', 'Capture in one place', 'Gather links, workshop notes, and useful bits in one inbox.'],
    ['board', 'Make connections', 'Arrange ideas by theme while the details are still fresh.'],
    ['brief', 'Turn ideas into a brief', 'Bring context, insights, and next steps together before you start writing.'],
  ].map(([key, title, text]) => part('CARD12', {
    title, text, teaserBlur: 6, teaserReveal: true, spotlight: true, tilt: false, glassSurface: true,
    media: { image: { data: waitlistArtwork[key as keyof typeof waitlistArtwork], width: 800, height: 480 }, alt: title + ' sample interface', position: 50 },
  })), 'lumen-teasers', columns)
  const why = part('TEXT3', { title: 'Why join early?', details: [
    'Hear when invitations open.',
    'See new workspace previews as they’re ready.',
    'Find out how to share feedback during early access.',
  ], stagger: true, staggerInterval: 100 }, [], 'lumen-why')
  const phases = part('INFO18', { title: 'What’s taking shape', text: 'Illustrative milestones for the Lumenfold launch.', roadmapDrag: true, roadmapControls: true }, [
    part('STEP', { title: 'Design the workspace', location: 'Phase 01', roadmapStatus: 'complete', text: 'Define how references, ideas, and drafts fit together.' }),
    part('STEP', { title: 'Refine the inbox', location: 'Phase 02', roadmapStatus: 'active', text: 'Test a simpler way to capture and sort new material.' }),
    part('STEP', { title: 'Invite early members', location: 'Phase 03', roadmapStatus: 'planned', text: 'Open the workspace to the first group and collect feedback.' }),
    part('STEP', { title: 'Open the workspace', location: 'Phase 04', roadmapStatus: 'planned', text: 'Use early feedback to plan the wider release.' }),
  ], 'lumen-roadmap')
  const questions = part('INFO1', { title: 'Common questions', accordionSingle: true, accordionMotion: true, transitionMs: 260 }, [
    part('FAQ', { title: 'What is Lumenfold?', text: 'Lumenfold is the fictional research and writing workspace featured in this starter.' }),
    part('FAQ', { title: 'Does joining guarantee early access?', text: 'The example waitlist is for announcements. Replace this answer with your own invitation policy.' }),
    part('FAQ', { title: 'Where does my email go?', text: 'The signup form is inactive until the site owner connects an HTTPS endpoint. That service handles signup requests on the published site.' }),
    part('FAQ', { title: 'What happens when the countdown ends?', text: 'The timer switches to an editable status message. Check the roadmap for release updates.' }),
  ], 'lumen-faq')
  const footer = part('FOOT2', { title: 'Lumenfold', useStudioName: true, shared: true, text: 'An illustrative product launch and waitlist.' }, [
    link('Join', join), link('Roadmap', roadmap), link('FAQ', faq), ...social('footer'), part('UTL2'),
  ], 'lumen-footer')
  const home = [nav, hero, previewCards, why, ...(multipage ? [
    pageSection('Follow the launch', 'See what’s ready, what’s in progress, and what comes next.', [link('Read the roadmap', roadmap)]),
    pageSection('Have a question before joining?', 'Read how invitations and launch updates work.', [link('Open the FAQ', faq)]),
  ] : [phases, questions]), footer]

  return {
    ...base, name: 'Lumenfold', title: 'Lumenfold | Coming soon',
    description: 'Explore the Lumenfold sample workspace, follow the roadmap, and join the launch waitlist when it is configured.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home,
        ...(multipage ? {
          'lumen-roadmap-page': [
            pageHero('From first sketch to launch', 'See the sample milestones and the work behind each phase.', { actions: [link('Jump to phases', roadmap)] }),
            phases,
            pageSection('What we’re refining', 'The inbox is the first test of whether the workspace feels useful every day.'),
            pageSection('How early feedback is used', 'Early members can help prioritize changes before the wider release.'),
            pageSection('See the workspace previews', 'Get a closer look at capture, organizing, and drafting.', [link('See teasers', teasers)]),
            pageSection('Hear when invitations open', 'Join the list to hear about milestones and availability.', [link('Go to the waitlist', join)]),
          ],
          'lumen-faq-page': [
            pageHero('Before you join', 'Find answers about the workspace, launch updates, and the sample waitlist.', { actions: [link('Jump to questions', faq)] }),
            questions,
            pageSection('See how the workspace is organized', 'The previews show how notes can move from an inbox to a brief.', [link('Explore the teasers', teasers)]),
            pageSection('Track the milestones', 'The roadmap lays out the phases behind the sample launch.', [link('Open the roadmap', roadmap)]),
            pageSection('About the signup form', 'Signup messages come from the configured site workflow. Replace this section with the privacy details for your own waitlist.'),
            pageSection('Get the launch updates', 'Return to the signup form when you’re ready.', [link('Go to the waitlist', join)]),
          ],
        } : {}),
      }),
      template: 'waitlist', appearance: { palette: 'waitlist', motion: 'subtle', radius: 'rounded', buttons: 'gradient' },
    },
  }
}
