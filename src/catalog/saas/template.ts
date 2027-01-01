import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import type { BuilderContent } from '../builder/model'
import { pageHero, pageSection } from '../builder/page-sections'
import { saasArtwork } from './assets'

const features = '#saas-features'
const workflows = '#saas-workflows'
const pricing = '#saas-pricing'
const faq = '#saas-faq'
const contact = '#saas-contact'
const demo = 'saas-start'
const design = { ambient: 'mesh', scroll: 'smooth', pageTransition: 'fade' } as const
const heading = (title: string) => part('HEAD1', { title, pageHeading: true })
const copy = (text: string) => part('TEXT1', { text })
const link = (title: string, url: string, options: BuilderContent = {}) => part('BTN4', { title, url, ...options })
const outline = (title: string, url: string) => part('BTN2', { title, url })
const primary = (title: string, url: string) => part('BTN1', { title, url })
const start = (title = 'Start free') => part('BTN1', { title, dialogTarget: demo })
const art = (kind: keyof typeof saasArtwork, alt: string) => ({ image: saasArtwork[kind], alt, position: 50 })
const dashboard = art('saas-dashboard', 'Relayboard dashboard showing work in progress, completion rate, and weekly activity')
const plan = art('saas-plan', 'Planning view with milestones, owners and task statuses')
const build = art('saas-build', 'Team board with work grouped into Ready, In progress, and Done')
const report = art('saas-report', 'Weekly report with project totals, milestone completion and activity')
const columns = (desktop: number, tablet: number, phone: number) => ({
  layout: { columns: desktop }, responsive: { linked: false, tablet: { columns: tablet }, phone: { columns: phone } },
} as const)

export function saasDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], design }]
  if (multipage) pages.push(
    { id: 'saas-features-page', slug: 'features', title: 'Features', description: 'Plan projects, coordinate work, and share results in Relayboard.', inNavigation: true, design },
    { id: 'saas-pricing-page', slug: 'pricing', title: 'Pricing and FAQ', description: 'Compare sample Relayboard plans and explore common questions.', inNavigation: true, design },
    { id: 'saas-contact-page', slug: 'contact', title: 'Contact', description: 'Explore ways to contact the sample Relayboard team.', inNavigation: true, design },
  )

  const navigation = part('NAV3', { title: 'Relayboard navigation', shared: true, autoNavigation: false }, [
    link('Features', features, { activeLink: true }), link('Pricing', pricing, { activeLink: true }),
    link('Contact', contact, { activeLink: true }), start(),
  ], 'saas-navigation', { navbar: { sticky: true, phone: 'dropdown', tablet: 'expanded' } })
  const hero = part('HERO3', { stageBrowser: true, browserLabel: 'Relayboard · Launch workspace', stageScroll: true,
    stageTilt: 12, stageScale: 84, stageFloat: false, stageGlow: 34, media: dashboard, eager: true, usePlaceholder: false }, [
    part('UTL5', { title: 'Project planning for small teams' }),
    part('HEAD4', { title: 'Give every project a clear path to done.', pageHeading: true, motionDuration: 8 }),
    copy('Bring plans, tasks, and progress into one shared workspace. See what changed, who owns the next step, and what needs attention.'),
    part('GROUP', {}, [start('Start free'), outline('Explore features', features)], undefined, {
      ...columns(2, 2, 1), layout: { arrangement: 'grid', columns: 2, gap: 12 },
    }),
  ], 'saas-hero')
  const trust = part('CAR6', { title: 'Example team workspaces', labels: ['◈ Northstar', '◉ Studio Vale', '◆ Fieldwork', '✦ Openlane', '▦ Form & Focus', '✳ Alder'],
    fadeEdges: true, secondMarqueeRow: false, example: true }, [], 'saas-trust', { autoplay: true, controls: true, interval: 24 })
  const feature = (title: string, text: string, icon: string) => part('CARD2', {
    title, text, icon, glassSurface: true, spotlight: true, tiltDegrees: 4, glowIntensity: 19, bentoSpan: 1,
  })
  const chartTile = (title: string, text: string, type: 'bars' | 'line', values: number[]) =>
    part('GROUP', { bentoSpan: 2, glassSurface: true }, [
      part('INFO20', { title, text, chartType: type, chartPoints: values.map((value, index) =>
        ({ label: ['Mon','Tue','Wed','Thu','Fri'][index], value })), stagger: true, transitionMs: 680, figureSuffix: type === 'line' ? '%' : '' }),
    ])
  const bento = part('GRID3', { title: 'A workspace that makes progress visible', text: 'Start with one project and grow into the tools your team needs.',
    stagger: true, staggerInterval: 80 }, [
    chartTile('Weekly activity', 'Sample tasks completed over five days.', 'bars', [18, 24, 20, 32, 38]),
    feature('One clear owner', 'Assign an owner and a due date so the next step is easy to find.', '◎'),
    feature('Reusable plans', 'Give repeat projects a shared starting point with templates.', '▦'),
    feature('Fewer status meetings', 'Share a progress view so teammates can catch up between meetings.', '↗'),
    feature('Connected work', 'Keep briefs, feedback, and handoffs with the task that needs them.', '◇'),
    chartTile('Milestones on track', 'Example milestone coverage, expressed as a percentage.', 'line', [42, 53, 51, 67, 82]),
  ], 'saas-features', columns(4, 2, 1))

  const workflowTab = (title: string, text: string, media: BuilderContent['media'], points: string[]) => part('TAB', { title, text }, [
    part('GROUP', {}, [part('IMG5', { media, usePlaceholder: false, lightbox: true, title: title + ' workspace' }),
      part('TEXT3', { title: 'What you can do', details: points, stagger: true })]),
  ])
  const workflow = part('INFO14', { title: 'Plan, build, and report', text: 'Use the sample screens to follow one project from kickoff to review.',
    workflowAutoplay: true, workflowInterval: 8, transitionMs: 300 }, [
    workflowTab('Plan', 'Turn an idea into a plan the whole team can follow.', plan, ['Set an outcome', 'Build a milestone list', 'Assign owners and dates']),
    workflowTab('Build', 'Move work through a shared board as decisions are made.', build, ['Organize tasks by status', 'Capture feedback beside the work', 'See blocked items before handoff']),
    workflowTab('Report', 'Summarize decisions, delivery, and what comes next.', report, ['Check milestones against the plan', 'Share an update with stakeholders', 'Record lessons for the next project']),
  ], 'saas-workflows')
  const row = (title: string, text: string, media: BuilderContent['media'], details: string[]) => part('GROUP', {}, [
    part('IMG5', { media, usePlaceholder: false }), part('GROUP', { title, text }, [part('TEXT3', { details, stagger: true })]),
  ])
  const detail = part('GRID4', { title: 'Built around the way teams work', storyLayout: 'alternating', stagger: true, staggerInterval: 80 }, [
    row('Integrations', 'Give related work a single home by linking the tools you already use.', plan,
      ['Reference project briefs and files', 'Keep handoff links beside each milestone', 'Replace these examples with your supported integrations']),
    row('Teamwork', 'Keep decisions with the people and tasks they affect.', build,
      ['Make ownership visible', 'Keep feedback in context', 'Give everyone the latest view of progress']),
    row('Security and access', 'Use this section to describe how your product handles project permissions.', report,
      ['Explain which roles can view or edit work', 'Publish your real security practices', 'Point customers to your privacy and access policies']),
  ], 'saas-details')
  const figures = part('GRID1', { title: 'A sample workspace by the numbers', text: 'Illustrative metrics from the Relayboard demo.',
    stagger: true, staggerInterval: 80 }, [
    part('INFO3', { title: 'Open tasks', figure: 24, countMotion: true }),
    part('INFO3', { title: 'Tasks completed', figure: 81, figureSuffix: '%', countMotion: true }),
    part('INFO3', { title: 'Projects on track', figure: 9, countMotion: true }),
    part('INFO3', { title: 'Team spaces', figure: 3, countMotion: true }),
  ], 'saas-figures', columns(4, 2, 2))

  const prices = part('PRC3', { title: 'Choose room to grow', text: 'Sample pricing in USD. Annual prices show a monthly equivalent and are billed yearly.',
    labels: ['Monthly', 'Yearly'], transitionMs: 340, featuredPlan: true }, [
    part('PRC1', { title: 'Starter', text: 'For a small team planning its first projects.', price: '$0 / month', alternatePrice: '$0 / month, yearly',
      details: ['One workspace', 'Up to three projects', 'Planning and board views'] }, [start('Try Starter')]),
    part('PRC1', { title: 'Team', text: 'For teams coordinating work across projects.', price: '$20 / month', alternatePrice: '$16 / month, yearly',
      periodSavings: 'Save 20%', featuredPlan: true, featuredLabel: 'Most popular', details: ['Unlimited projects', 'Shared reporting', 'Reusable plans'] }, [start('Try Team')]),
    part('PRC1', { title: 'Studio', text: 'For groups that need more ways to organize their work.', price: '$36 / month', alternatePrice: '$30 / month, yearly',
      periodSavings: 'Save $72 per year', details: ['Everything in Team', 'Multiple workspaces', 'Custom access roles'] }, [outline('Contact us', contact)]),
  ], 'saas-pricing')
  const quote = (name: string, role: string, text: string) =>
    part('TST1', { title: name, location: role, text, figure: 5, example: true, reviewGlass: true })
  const praise = part('TST3', { title: 'What a clearer workflow looks like', text: 'Fictional testimonials for this demo.',
    motionDuration: 24, wallDistance: 32, stagger: true }, [
    part('GROUP', {}, [quote('Maya R.', 'Product lead', 'I can see which milestones need help before our weekly check-in.'),
      quote('Luis P.', 'Design manager', 'Handoff decisions finally have a home beside the work.')]),
    part('GROUP', {}, [quote('Priya K.', 'Operations lead', 'Starting a repeat project feels familiar without locking us into the old plan.'),
      quote('Jon E.', 'Engineering lead', 'It is much easier to see which reviews are holding up a release.')]),
    part('GROUP', {}, [quote('Alex D.', 'Studio director', 'Our small team can give clients a clear picture of what comes next.'),
      quote('Sam T.', 'Project coordinator', 'A short weekly report gives everyone a shared starting point.')]),
  ], 'saas-praise')
  const questions = part('INFO9', { title: 'Questions before you start?', text: 'Ask us about plan differences, rollout, or support.',
    action: 'Contact the team', url: contact, accordionSingle: true, accordionMotion: true }, [
    part('FAQ', { title: 'Does Start free create an account?', text: 'It opens a local product walkthrough. The sample website does not create accounts or start subscriptions.' }),
    part('FAQ', { title: 'What changes when I choose yearly billing?', text: 'Plans display a monthly equivalent billed annually. In this sample, the price switch is a preview and does not take payment.' }),
    part('FAQ', { title: 'Can I use the project with my own team?', text: 'Replace the sample workspace screens and plan copy with your own product information before publishing.' }),
    part('FAQ', { title: 'Where are contact requests sent?', text: 'The contact form needs an HTTPS endpoint configured by the site owner before it can submit messages.' }),
    part('FAQ', { title: 'Can I see the workflow without signing in?', text: 'Yes. The Features section contains sample Plan, Build, and Report screens.' }),
  ], 'saas-faq')
  const form = part('FORM1', { title: 'Tell us what you’re planning', text: 'Sample contact form. Submissions become available when the owner configures an endpoint.',
    action: 'Send message', inlineValidation: true }, [], 'saas-contact')
  const closing = part('FOOT3', { title: 'Make the next step obvious.', text: 'Explore a sample project and see how the workspace fits the way you work.', shared: true },
    [part('OVR1', { title: 'Free workspace demo', action: 'Open the demo', text: 'Preview a sample workspace with fictional tasks. This demo does not create an account or start a subscription.',
      backLabel: 'Close demo', transitionMs: 300, mobileSheet: true, scaleIn: true }, [
      part('IMG5', { media: dashboard, usePlaceholder: false }), link('See the workflow', workflows),
    ], demo), link('Compare plans', pricing)], 'saas-closing')
  const footer = part('FOOT1', { shared: true, useStudioName: true, text: 'A project workspace for planning, building, and reporting.',
    location: '© Relayboard · Sample product site' }, [
    part('GROUP', { title: 'Product' }, [link('Features', features), link('Workflow', workflows)]),
    part('GROUP', { title: 'Plans' }, [link('Pricing', pricing), link('FAQ', faq)]),
    part('GROUP', { title: 'Company' }, [link('Contact', contact), part('UTL2')]),
  ], 'saas-footer')
  const home = [navigation, hero, trust, ...(multipage ? [
    pageSection('Turn good plans into visible progress', 'See how the dashboard brings work, owners, and results together.', [link('Explore the features', features)]),
    pageSection('Follow a project from start to finish', 'Walk through three sample screens with milestones, tasks, and weekly results.', [link('See the workflow', workflows)]),
    figures, praise,
    pageSection('Pick a starting point', 'Compare three sample plans with monthly and yearly billing.', [link('Browse plans', pricing)]),
    pageSection('Work through the details', 'Read about the free demo, pricing, and contact options.', [link('Read common questions', faq)]),
  ] : [bento, workflow, detail, figures, prices, praise, questions, form]), closing, footer]

  const content: Record<string, SectionSpec[]> = { home, ...(multipage ? {
    'saas-features-page': [
      pageHero('See the full path to done', 'Plan projects, coordinate work, and share results from one workspace.', {
        label: 'Product features', image: plan, actions: [primary('Explore workflows', workflows)],
      }),
      bento, workflow, detail,
      pageSection('Choose how you plan', 'Start with a short milestone list, then break it into tasks as the work becomes clearer.'),
      pageSection('Keep teammates in context', 'Share a status view and record the next decisions in the project.'),
      pageSection('Use reports to plan the next cycle', 'Compare progress with the original goal before moving on to the next project.'),
    ],
    'saas-pricing-page': [
      pageHero('A plan for each stage', 'Compare the sample Starter, Team, and Studio plans and see how monthly and yearly pricing works.', {
        label: 'Pricing and FAQ', actions: [primary('Review sample plans', pricing)],
      }),
      prices, questions,
      pageSection('Start with one workspace', 'Use Starter to explore the task board and milestone view.'),
      pageSection('Coordinate across projects', 'Use Team as an example of a plan for groups that need shared reporting.'),
      pageSection('Organize several groups', 'See how Studio presents multiple workspaces and access options.', [link('Discuss your team', contact)]),
      pageSection('Try the sample workspace', 'See the product screens before deciding which set of features suits your team.', [link('Explore workflows', workflows)]),
    ],
    'saas-contact-page': [
      pageHero('Tell us about your team', 'Bring a question about getting started, introducing a new workflow, or comparing plans.', {
        label: 'Contact', image: build, actions: [primary('Open contact form', contact)],
      }),
      form,
      pageSection('Getting started', 'Try the free walkthrough to see the example workspace.'),
      pageSection('Discuss team needs', 'Include your current process, team size, and the workflows you want to improve.'),
      pageSection('Ask about pricing', 'Share the plan you are considering or compare the examples first.', [link('Compare pricing', pricing)]),
      pageSection('Explore product capabilities', 'See the planning, teamwork, and reporting examples before asking for a walkthrough.', [link('Review features', features)]),
      pageSection('Find answers to common questions', 'Check the FAQ for details about account setup and sample plans.', [link('Read the FAQ', faq)]),
    ],
  } : {}) }
  return {
    ...base, name: 'Relayboard', title: 'Relayboard | Give every project a clear path to done',
    description: 'Explore an editable SaaS landing page with sample project workflows, dashboard previews, pricing, and contact.',
    layout: { ...defaultLayout, pages },
    builder: { ...flatten(content), template: 'saas', appearance: { palette: 'saas', radius: 'rounded', spacing: 'standard', motion: 'subtle', buttons: 'gradient' } },
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
  }
}
