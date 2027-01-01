import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import type { BuilderContent } from '../builder/model'
import { pageHero, pageSection } from '../builder/page-sections'

const features = '#app-features'
const screens = '#app-screens'
const explorer = '#app-explorer'
const plans = '#app-plans'
const download = '#app-download'
const faq = '#app-faq'
const design = { ambient: 'shapes', scroll: 'smooth', pageTransition: 'fade' } as const
const text = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, settings: BuilderContent = {}) => part('BTN4', { title, url, ...settings })
const storeButtons = () => part('GROUP', {}, [
  part('BTN1', { title: 'App Store', appStore: 'ios' }),
  part('BTN2', { title: 'Google Play', appStore: 'android' }),
], undefined, { layout: { arrangement: 'row', gap: 8 } })
const columns = { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } } as const

const sampleScreens = [
  { name: 'Today', label: 'Monday · 09:41', headline: 'Make room for today', rows: ['Pick one priority', 'Take a walk at lunch', 'Wrap up with a quick note'] },
  { name: 'Routines', label: 'Your routines', headline: 'Little things add up', rows: ['Morning reset · 5 min', 'Read a few pages', 'Tidy up before bed'] },
  { name: 'Reflection', label: 'This week', headline: 'Notice what felt good', rows: ['Three walks this week', 'A calmer morning', 'Make time for a friend'] },
]
function phone(index: number, options: BuilderContent = {}, settings?: SectionSpec['settings'], key?: string) {
  const screen = sampleScreens[index]
  return part('IMG9', { deviceFrame: 'phone', ...options }, [
    part('GROUP', {}, [
      part('UTL5', { title: screen.label }),
      part('TEXT1', { text: screen.headline }, [], undefined, { weight: '700' }),
      ...screen.rows.map((row) => part('GROUP', {}, [text(row)])),
      text('Today · Routines · Notes'),
    ]),
  ], key, settings)
}

export function mobileAppDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], title: 'Home', design }]
  if (multipage) pages.push(
    { id: 'app-features-page', slug: 'features', title: 'Features', description: 'Explore the Today, Routines, and Reflection screens in Swayday.', inNavigation: true, design },
    { id: 'app-support-page', slug: 'support', title: 'Support and FAQ', description: 'Read common questions, compare example plans, and find the app links.', inNavigation: true, design },
  )
  const nav = part('NAV3', { title: 'Swayday navigation', shared: true, autoNavigation: false }, [
    link('Features', multipage ? explorer : features, { activeLink: true }),
    link('Screens', screens, { activeLink: true }),
    link('Plans', plans, { activeLink: true }),
    part('BTN1', { title: 'Get the app', url: download }),
  ], 'app-nav', { navbar: { sticky: true, phone: 'sidebar', tablet: 'expanded' } })

  const hero = part('HERO1', {}, [
    part('GROUP', {}, [
      part('UTL5', { title: 'A small planner for real life' }),
      part('HEAD1', { title: 'Make space for a better day.', pageHeading: true }),
      text('Give your day a little structure with one priority, a few routines, and a minute to reflect.'),
      storeButtons(),
      link('Explore the screens', screens),
    ]),
    part('GROUP', { devicePair: true, deviceOverlap: 32 }, [
      part('IMG4', { blobMorph: true, motionDuration: 12 }, [], 'app-blob'),
      phone(0, { deviceFloat: true, deviceFloatSeconds: 6, deviceFloatDistance: 9 }, undefined, 'app-hero-phone'),
      phone(1, { deviceFloat: true, deviceFloatSeconds: 8, deviceFloatDistance: 6 }, { mobile: false }),
    ]),
  ], 'app-hero')
  const benefits = part('GRID3', { title: 'A little structure goes a long way', stagger: true, staggerInterval: 80 }, [
    part('CARD2', { title: 'Start with one thing', text: 'Pick a priority and keep the rest of the day flexible.', icon: '✦' }),
    part('CARD2', { title: 'Keep routines small', text: 'Put the habits you care about where you can find them again.', icon: '◌' }),
    part('CARD2', { title: 'Look back without a score', text: 'Leave a note about what helped so it’s easier to spot next time.', icon: '↗' }),
  ], 'app-features', columns)

  const carousel = part('CAR3', { title: 'Take a look around', desktopSlides: 3, tabletSlides: 2, phoneSlides: 1,
    centerScale: 85, centerOpacity: 85, transitionMs: 580 }, sampleScreens.map(({ name }, index) => phone(index, { title: name })),
  'app-screens', { autoplay: false, loop: false })
  const details = part('INFO13', { title: 'See a screen in context', text: 'Open a feature to see the screen it belongs to.',
    explorerDevice: true, accordionMotion: true, transitionMs: 360 }, [
    ['Today', 'Pick one thing you want to finish. Keep time for what changes.'],
    ['Routines', 'Set up a few repeatable actions without turning every part of the day into a task.'],
    ['Reflection', 'Review the week and write down what you’d like to keep doing.'],
  ].map(([title, text], index) => part('INFO13ITEM', { title, text, accordionOpen: index === 0 }, [phone(index, { title })])), 'app-explorer')

  const start = part('INFO5', { title: 'Get started in three small steps', stagger: true, staggerInterval: 120 }, [
    part('STEP', { title: 'Choose your priority', text: 'Write down one thing that would make today feel complete.' }),
    part('STEP', { title: 'Add a routine', text: 'Pick a small action and give it a regular place in the day.' }),
    part('STEP', { title: 'Leave yourself a note', text: 'End the day with one line about what worked.' }),
  ], 'app-start')
  const pricing = part('GRID1', { title: 'Find a plan that fits your pace', text: 'Sample USD pricing. No subscription is sold on this site.' }, [
    part('PRC1', { title: 'Free', price: '$0', text: 'A simple daily reset.', details: ['Daily priority', 'Two routines', 'Recent notes'] }),
    part('PRC1', { title: 'Plus', price: '$4 / month', text: 'More room to build a rhythm.', featuredPlan: true,
      featuredLabel: 'Popular example', details: ['Unlimited routines', 'Weekly reflection', 'Custom categories'] }),
    part('PRC1', { title: 'Yearly', price: '$36 / year', text: 'The Plus features for one year.', details: ['All Plus features', 'One annual price', 'Longer reflection history'] }),
  ], 'app-plans', columns)
  const comments = part('TST7', { title: 'What a gentler day can feel like', text: 'Fictional comments for the sample app.' }, [
    part('TST1', { title: 'Morgan L.', text: 'Picking one clear priority makes the morning feel less scattered.', example: true }),
    part('TST1', { title: 'Avery K.', text: 'I like being able to leave a note at the end of the day without rating it.', example: true }),
    part('TST1', { title: 'Remy D.', text: 'I made one routine for reading. That was enough to start.', example: true }),
  ], 'app-comments')
  const questions = part('INFO1', { title: 'Common questions', accordionSingle: true, accordionMotion: true, transitionMs: 250 }, [
    part('FAQ', { title: 'Can I download Swayday?', text: 'Swayday is the sample app in this template. Store buttons activate when the site owner adds their own listing URLs.' }),
    part('FAQ', { title: 'Does this page create a subscription?', text: 'The plans illustrate pricing and features. No signup or billing is available in the sample.' }),
    part('FAQ', { title: 'Can I see the screens before installing?', text: 'Yes. The swipeable gallery and feature explorer show editable example screens.' }),
    part('FAQ', { title: 'How do I get support?', text: 'Replace this answer with the support channel and hours for your published app.' }),
  ], 'app-faq')
  const footer = part('FOOT10', { title: 'Make tomorrow a little easier.', text: 'Find the app in your store when a listing is available.',
    shared: true, useStudioName: true }, [
    phone(2), storeButtons(),
    part('GROUP', {}, [link('Features', multipage ? explorer : features), link('Support and FAQ', faq), part('UTL2')], undefined,
      { layout: { arrangement: 'row', gap: 8 } }),
  ], 'app-download')
  const home = [nav, hero, benefits, carousel, ...(multipage ? [
    pageSection('See how a day comes together', 'Open the feature explorer to see how the screens fit into a daily routine.', [link('Explore the features', explorer)]),
    start, comments,
    pageSection('Find the right starting point', 'See the sample plans and answers to common questions.', [link('Compare plans', plans)]),
  ] : [details, start, pricing, comments, questions]), footer]

  return {
    ...base, name: 'Swayday', title: 'Swayday | A small planner for real life',
    description: 'Explore a sample mobile planner for priorities, routines, and simple daily reflection.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten({ home, ...(multipage ? {
      'app-features-page': [
        pageHero('A little more space in your day', 'See what happens when your plan starts with one small decision.', { actions: [link('Open the feature explorer', explorer)] }),
        details,
        pageSection('Keep the next task in sight', 'The Today screen leaves the first priority at the top so you can return to it after an interruption.'),
        pageSection('Build around routines', 'A repeatable action works better when it fits the day you already have. Start with one routine and see how it feels.'),
        pageSection('Give yourself a moment to reflect', 'A short note can be enough to remember what helped and what you want to change.'),
        pageSection('Look through all the screens', 'Swipe the gallery, or use its navigation buttons to compare screens.', [link('See the screens', screens)]),
        pageSection('Decide what you need', 'Compare the sample plans and find answers about installation.', [link('Read support and FAQ', faq)]),
      ],
      'app-support-page': [
        pageHero('Support and FAQ', 'Find setup guidance, example plans, and answers before you install.', { actions: [link('Read common questions', faq)] }),
        pricing, questions,
        pageSection('Find the store for your device', 'Open your store from the download section once the app listing is configured.', [link('Go to download options', download)]),
        pageSection('Start with the sample screens', 'The gallery shows Today, Routines, and Reflection. Use it to decide how the app fits your needs.', [link('See the gallery', screens)]),
        pageSection('Check your first routine', 'Choose a reminder that fits your schedule and check your device notification settings if you need alerts.'),
        pageSection('Get in touch', 'Publish your support email and response times here before making the app site public.'),
      ],
    } : {}) }), template: 'mobile-app', appearance: { palette: 'mobile-app', radius: 'rounded', motion: 'subtle', buttons: 'solid' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
