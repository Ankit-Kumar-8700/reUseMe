import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import { flatten, part, type SectionSpec } from '../builder/blueprint'
import { pageHero, pageSection } from '../builder/page-sections'
import { docsThumbnails } from './assets'

const design = { ambient: 'dots', scroll: 'smooth', pageTransition: 'fade' } as const
const install = '#kite-install'
const features = '#kite-features'
const docs = '#kite-docs'
const release = '#kite-changelog'
const example = '#kite-examples'
const link = (title: string, url: string, activeLink = false) => part('BTN4', { title, url, activeLink })
const text = (text: string) => part('TEXT1', { text })
const code = (title: string, docsCode: string, docsLanguage: 'shell' | 'javascript' | 'typescript' | 'json' = 'shell') =>
  part('CODE', { title, docsCode, docsLanguage })
const header = (title: string, key: string) => part('HEAD1', { title, heading: 2, pageHeading: false }, [], key)
const actions = (children: SectionSpec[]) => part('GROUP', {}, children, undefined, { layout: { arrangement: 'row', gap: 8 } })
const columns = { layout: { columns: 3 }, responsive: { linked: false, tablet: { columns: 2 }, phone: { columns: 1 } } } as const
const installExample = 'npm install --save-dev ./kiteframe.tgz'

export function developerToolDesign(base: Project, multipage: boolean): Project {
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], title: 'Home', design }]
  if (multipage) pages.push(
    { id: 'kite-docs-page', slug: 'docs', title: 'Docs', description: 'Explore installation, configuration, and report examples for the Kiteframe CLI demo.', inNavigation: true, design },
    { id: 'kite-changelog-page', slug: 'changelog', title: 'Changelog', description: 'Browse illustrative Kiteframe releases and changes.', inNavigation: true, design },
  )
  const nav = part('NAV1', { title: 'Kiteframe navigation', shared: true, autoNavigation: false, glassOnScroll: true }, [
    ...(multipage ? [part('BTN4', { title: 'Home', url: '#top', destinationPage: 'home', activeLink: true })]
      : [link('Install', install, true), link('Features', features, true)]),
    link('Docs', docs, true), link('Changelog', release, true),
    part('BROWSE7', { title: 'Search Kiteframe', action: 'Search', location: 'Try install, config, or releases', docsPalettePages: true }, [
      link('Install from a local tarball', install), link('Read configuration', '#kite-configuration'),
      link('Code examples', example), link('Release notes', release),
    ], 'kite-search'),
    part('BTN1', { title: 'Get started', url: multipage ? install : '#kite-quick-start', labelSize: 'compact' },
      [], 'kite-nav-start', { button: 'gradient' }),
  ], 'kite-nav', { navbar: { sticky: true, tablet: 'dropdown', phone: 'sidebar' } })
  const hero = part('HERO3', { docsLayout: true, usePlaceholder: false }, [
    part('UTL5', { title: 'Example developer tool · CLI and docs' }),
    part('HEAD1', { title: 'Make your build steps visible.', pageHeading: true }),
    text('Kiteframe is a fictional CLI that turns a build configuration into a plan your whole team can read.'),
    actions([part('BTN1', { title: 'Read the docs', url: docs }), link('View changelog', release)]),
    part('CODE', { title: 'Example install from a local package', docsCode: installExample, docsLanguage: 'shell', docsType: true }, [], 'kite-hero-command',
      { duration: 1200, delay: 200 }),
    text('The command expects a local tarball supplied by your team. This demo does not distribute a package.'),
  ], 'kite-hero')

  const examples = part('INFO2', { title: 'Start with a small configuration', text: 'Compare an example command and two configuration formats.', transitionMs: 260 }, [
    part('TAB', { title: 'Shell', text: 'Print a task plan, then generate a plain-text report.' }, [code('Preview the steps', 'kiteframe plan --config kiteframe.json\nkiteframe report --format text')]),
    part('TAB', { title: 'JavaScript', text: 'Define the workspace and task list in a JavaScript module.' }, [code('kiteframe.config.js', 'export const config = {\n  name: "web",\n  tasks: ["test", "build"]\n}', 'javascript')]),
    part('TAB', { title: 'JSON', text: 'Use the same workspace and task list in a JSON file.' }, [code('kiteframe.json', '{\n  "name": "web",\n  "tasks": ["test", "build"]\n}', 'json')]),
  ], 'kite-examples')
  const featureGrid = part('GRID3', { title: 'A clear view of the steps before you run them', stagger: true, staggerInterval: 70 }, [
    ['Readable plans', 'See the order of tasks before running a build.', '↗'],
    ['Small configurations', 'Keep a short task list alongside the code it describes.', '◇'],
    ['Local previews', 'Inspect a plan during development with your own CLI package.', '▣'],
    ['Shareable reports', 'Copy a plain-text report into a review or handoff.', '✦'],
    ['Consistent names', 'Use the same task names on a laptop and in CI.', '◎'],
    ['Clear changes', 'Use version notes to explain what changed and what to update.', '↺'],
  ].map(([title, text, icon]) => part('CARD2', { title, text, icon })), 'kite-features', columns)
  const quickStart = part('INFO16', { title: 'Quick start', text: 'Three example steps for a team that already has its local package.', accordionSingle: true, accordionMotion: true }, [
    part('FAQ', { title: 'Install the local tarball', text: 'Place your trusted release tarball in the project folder and install it as a development dependency.', accordionOpen: true }),
    part('FAQ', { title: 'Write a small configuration', text: 'Name the project and list the tasks you want to describe.' }),
    part('FAQ', { title: 'Preview the plan', text: 'Ask the installed CLI to print its task list, then confirm the names and ordering.' }),
  ], 'kite-quick-start')

  const topicLinks = () => [
    link('Installation', install), link('Configuration', '#kite-configuration'), link('Reports', '#kite-reports'),
  ]
  const docTree = part('SIDE9', { title: 'Docs navigation', docsDrawer: true, docsBreakpoint: 899 }, [
    part('GROUP', { title: 'Getting started', docsBranch: true }, topicLinks().slice(0, 2)),
    part('GROUP', { title: 'Reference', docsBranch: true }, [link('Reports', '#kite-reports'), link('Release notes', release)]),
  ], 'kite-tree')
  const contents = part('SIDE5', { title: 'On this page', docsBreakpoint: 899, scrollEffect: true, transitionMs: 240 }, topicLinks(), 'kite-contents')
  const article = part('GROUP', { docsArticle: true }, [
    header('Installation', 'kite-install'),
    text('For this documentation demo, the package should be a tarball you already have. If you are adapting the template, replace the sample command with your supported installation method.'),
    code('Install a local development package', installExample),
    part('GROUP', { docsCallout: 'important', title: 'Before running a command', text: 'Verify the source of the tarball and its contents. The example site provides documentation and copy controls.' }),
    header('Configuration', 'kite-configuration'),
    text('A configuration describes the workspace and the order of its tasks. Keep the first plan short so a reviewer can check it at a glance.'),
    code('kiteframe.json', '{\n  "name": "web",\n  "tasks": ["test", "build"]\n}', 'json'),
    part('GROUP', { docsCallout: 'tip', title: 'Keep configuration in version control', text: 'Team members can review changes to the task list in a regular pull request.' }),
    header('Reports', 'kite-reports'),
    text('A short report gives the next person a record of which tasks are planned and where to look if a step changes.'),
    code('Ask for a plain-text report', 'kiteframe report --format text'),
  ], 'kite-article')
  const docsSection = part('SECTION', { title: 'Documentation guide' }, [
    part('GROUP', { docsLayout: true }, [docTree, article, contents]),
  ], 'kite-docs')
  const versions = part('GRID1', { title: 'Changelog', text: 'Illustrative release history for the fictional CLI.' }, [
    part('INFO4', { title: '0.3.0 · Plain-text reports', location: 'June 2026', docsRelease: 'added', text: 'Added a compact text report format for sharing the planned steps in a review.' }),
    part('INFO4', { title: '0.2.0 · Configuration names', location: 'May 2026', docsRelease: 'changed', text: 'Standardized the configuration examples around a single workspace name.' }),
    part('INFO4', { title: '0.1.1 · Empty plans', location: 'April 2026', docsRelease: 'fixed', text: 'Documented how the example should describe an empty task list.' }),
  ], 'kite-changelog', { layout: { columns: 1 } })
  const destinations = {
    [install]: { art: 'docs', description: 'Set up the CLI from a local release tarball.' },
    [docs]: { art: 'docs', description: 'Read the installation, configuration, and reporting guides.' },
    [features]: { art: 'features', description: 'Compare the tasks the CLI is designed to support.' },
    [release]: { art: 'changelog', description: 'Browse additions, changes, and fixes by release.' },
    '#top': { art: 'home', description: 'Return to the introduction and command examples.' },
  } as const
  type Neighbor = [string, keyof typeof destinations]
  const neighbors = (before: Neighbor, after: Neighbor) => part('PAGE2', { title: 'Keep reading' },
    ([before, after] as const).map(([title, url], index) => {
      const { art, description } = destinations[url]
      return part('CARD4', { title, url, text: description, category: index ? 'Next' : 'Previous',
        action: index ? 'Read next' : 'Read previous', destinationPage: url === '#top' ? 'home' : undefined,
        media: { image: { data: docsThumbnails[art], width: 840, height: 475 }, alt: '', position: 50 },
        cardImageZoom: false })
    }))
  const footer = part('FOOT1', { shared: true, useStudioName: true, text: 'Kiteframe is a fictional command-line tool and documentation demo.', location: 'Kiteframe · Example product' }, [
    part('GROUP', { title: 'Get started' }, [link('Installation', install), link('Features', features)]),
    part('GROUP', { title: 'Documentation' }, [link('Configuration', '#kite-configuration'), link('Reports', '#kite-reports')]),
    part('GROUP', { title: 'Updates' }, [link('Changelog', release), part('UTL2')]),
  ], 'kite-footer')

  return {
    ...base, name: 'Kiteframe', title: 'Kiteframe | CLI and documentation demo',
    description: 'Explore a fictional developer CLI with code samples, installation steps, and a readable changelog.',
    portfolio: undefined, resume: undefined, photography: undefined, developer: undefined, creator: undefined,
    layout: { ...defaultLayout, pages },
    builder: {
      ...flatten({
        home: [nav, hero, examples, featureGrid, quickStart, ...(multipage ? [
          pageSection('Explore the documentation', 'Read installation, configuration, and reporting guides together.', [link('Open the docs', docs)]),
          pageSection('Follow the releases', 'See how features, refinements, and fixes are documented.', [link('Read the changelog', release)]),
          neighbors(['Features', features], ['Documentation', docs]),
        ] : [docsSection, neighbors(['Installation', install], ['Changelog', release]), versions]), footer],
        ...(multipage ? {
          'kite-docs-page': [
            pageHero('Kiteframe docs', 'Walk through the fictional CLI from installation to the first report.', { actions: [link('Start with installation', install)] }),
            docsSection,
            pageSection('Try a small task list', 'Start with two familiar tasks and check the plan before adding more.'),
            pageSection('Use the examples', 'The Home page includes editable shell, JavaScript, and JSON examples.', [link('Open code tabs', example)]),
            pageSection('Review a change with the team', 'Describe changed tasks in the configuration and record the change in your release notes.'),
            pageSection('Check your installed version', 'Compare your own installed version with the guidance for that release.', [link('Explore the releases', release)]),
            neighbors(['Home', '#top'], ['Changelog', release]),
          ],
          'kite-changelog-page': [
            pageHero('Kiteframe changelog', 'Find example additions, changes, and fixes by version.', { actions: [link('Jump to releases', release)] }),
            versions, pageSection('Read by release type', 'Added entries introduce capabilities. Changed entries explain adjustments. Fixed entries describe corrected behavior.'),
            pageSection('Compare your configuration', 'Keep a small configuration example handy when reviewing a release.', [link('See configuration', '#kite-configuration')]),
            pageSection('Update with a plan', 'After replacing the sample details with your own tool, document the steps that teams should review before upgrading.'),
            pageSection('Put changes in context', 'The documentation shows how to go from installation to a sample report.', [link('Read the docs', docs)]),
            neighbors(['Documentation', docs], ['Features', features]),
          ],
        } : {}),
      }),
      template: 'developer-tool', appearance: { palette: 'developer-tool', motion: 'subtle', radius: 'soft', buttons: 'solid' },
    },
  }
}
