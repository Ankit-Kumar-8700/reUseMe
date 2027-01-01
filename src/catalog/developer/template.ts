import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import type { InsertedElement } from '../elements/model'
import type { PhotoContent } from '../photography/model'
import { devHeader, devFooter, type DeveloperKind } from './model'

export function developerDesign(base: Project, multi: boolean, empty = false): Project {
  const home = defaultLayout.home
  const work = multi ? 'developer-work-page' : home
  const notes = multi ? 'developer-notes-page' : home
  const contact = multi ? 'developer-contact-page' : home
  const pages: SitePage[] = [...defaultLayout.pages]
  if (multi) pages.push(
    { id: work, slug: 'work', title: 'Work', description: '', inNavigation: true },
    { id: notes, slug: 'notes', title: 'Notes', description: '', inNavigation: true },
    { id: contact, slug: 'contact', title: 'Contact', description: '', inNavigation: true },
  )
  const insertedElements: InsertedElement[] = []
  const content: Record<string, PhotoContent> = {}
  function add(id: string, kind: DeveloperKind, value: PhotoContent, page = home, parent?: string) {
    insertedElements.push({ id, kind, page, parent })
    content[id] = value
  }
  function detail(page: string, slug: string, title: string, description: string, destinationPage: string, backLabel: string) {
    pages.push({ id: page, slug, title, description, inNavigation: false })
    add(page + '-breadcrumb', 'UTL1', { title: 'Breadcrumb', text: title, action: backLabel.includes('projects') ? 'Projects' : 'Notes', destinationPage }, page)
    add(page + '-heading', 'HEAD1', { title, text: description, pageHeading: true }, page)
    add(page + '-back', 'BTN4', { title: backLabel, destinationPage }, page, page + '-body')
  }
  add(devHeader, 'NAV1', {})
  for (const [key, title, url] of [
    ['stack', 'Stack', '#developer-tech'], ['work', 'Projects', '#developer-projects'], ['experience', 'Experience', '#developer-experience'],
    ['notes', 'Notes', '#developer-notes'], ['contact', 'Contact', '#developer-contact'], ['code', 'Code profile ↗', ''],
  ]) add('developer-nav-' + key, 'BTN4', { title, url, activeLink: Boolean(url) }, home, devHeader)
  add('developer-hero', 'HERO1', {
    title: 'Avery Park', category: 'Full-stack developer',
    text: 'I build dependable web applications and tools that make complex work easier to understand.',
  })
  add('developer-see-work', 'BTN4', { title: 'View projects →', url: '#developer-projects' }, home, 'developer-hero')
  add('developer-say-hello', 'BTN4', { title: 'Get in touch', url: '#developer-contact' }, home, 'developer-hero')
  add('developer-terminal', 'TEXT5', {
    title: 'avery@workspace:~', details: ['$ whoami', 'Avery Park · full-stack developer', '',
      '$ focus --current --include frontend,api,tooling', 'Accessible interfaces and reliable APIs', '', '$ status', 'Open to select collaborations'],
  }, home, 'developer-hero')
  add('developer-tech', 'GRID1', { title: 'Tech stack' })
  const groups = [
    ['frontend', 'Front end', [['React', 'Rx', 'Component-based user interfaces'], ['TypeScript', 'TS', 'Typed JavaScript for maintainable projects']]],
    ['backend', 'Back end', [['Node.js', 'JS', 'Server-side JavaScript'], ['PostgreSQL', 'SQL', 'Relational data modeling and queries']]],
    ['tools', 'Tools', [['Git', '↗', 'Version control and collaboration'], ['Docker', '▣', 'Consistent development environments']]],
  ] as const
  for (const [key, title, tools] of groups) {
    add('developer-tech-' + key, 'GRID1', { title, columns: 2, scramble: false }, home, 'developer-tech')
    tools.forEach(([title, icon, text], index) => add('developer-tech-' + key + '-' + index, 'OVR6',
      { title, icon, text }, home, 'developer-tech-' + key))
  }
  add('developer-projects', 'GRID5', { title: 'Selected projects' }, work)
  const projects = [
    ['signal', 'Signal Desk', 'Web apps', 'A status dashboard that brings service health, uptime, and response times together.', ['React', 'TypeScript'],
      'The overview groups checks by service and puts the latest known status next to each service name. The sample data shows slow responses and missing measurements so each case can be reviewed explicitly.\n\nA narrow timeline keeps status history available while leaving the metrics summary readable on a phone.'],
    ['schema', 'Schema Notes', 'Developer tools', 'A small workspace for making data models and schema changes easier to review.', ['TypeScript', 'PostgreSQL'],
      'The model list separates column definitions from revision notes. Reviewers can compare a proposed field with the current schema without scanning unrelated tables.\n\nThe sample preview includes nullable fields and renamed columns to demonstrate the two changes that need the clearest review.'],
    ['workbench', 'Queue Workbench', 'Developer tools', 'A local job viewer for following background tasks as they move through a queue.', ['Node.js', 'Docker'],
      'The workbench groups jobs by lifecycle state and keeps attempts visible on a single detail panel. A job ID ties the queue entry to its sample logs.\n\nThe example uses local fixtures for retry and failure states, so reviewers can examine the interface without running a queue service.'],
  ] as const
  for (const [sample, title, category, text, details, body] of projects) {
    const id = 'developer-project-' + sample
    add(id, 'CARD12', { title, category, text, body: multi ? undefined : body, details: [...details], sample, media: { alt: title + ' sample interface', position: 0 } }, work, 'developer-projects')
    if (multi) {
      const page = id + '-page'
      detail(page, 'project-' + sample, title, text, work, '← All projects')
      add(id + '-details', 'BTN4', { title: 'Project details', destinationPage: page }, work, id)
      add(page + '-overview', 'CARD12', {
        title: 'Interface preview', category, details: [...details], sample, media: { alt: title + ' sample interface', position: 0 }, spotlight: false,
      }, page)
      add(page + '-body', 'TEXT1', { text: body }, page)
    }
    add(id + '-code', 'BTN4', { title: 'Code ↗', url: '' }, work, id)
    add(id + '-live', 'BTN4', { title: 'Live demo ↗', url: '' }, work, id)
  }
  add('developer-open-work', 'INFO3', { title: 'Open work', text: 'Example activity figures.' }, work)
  for (const [id, title, figure] of [['repos', 'Repositories', 12], ['contributions', 'Contributions', 48], ['articles', 'Articles', 7]] as const) {
    add('developer-stat-' + id, 'INFO3', { title, figure }, work, 'developer-open-work')
  }
  add('developer-experience', 'INFO4', { title: 'Experience' }, work)
  for (const [hash, date, title, text] of [
    ['a7c4e21', '2024 – present', 'Full-stack developer', 'Built and maintained internal tools for a small product team.'],
    ['b2d8f06', '2022 – 2024', 'Frontend engineer', 'Introduced an accessible component library and a more consistent release process.'],
    ['e1b6c53', '2020 – 2022', 'Software developer', 'Worked across service integrations, data imports, and user-facing workflows.'],
  ]) add('developer-commit-' + hash, 'INFO4', { title, category: date, icon: hash, text, tier: true }, work, 'developer-experience')
  add('developer-notes', 'GRID1', { title: 'Latest notes' }, notes)
  for (const [id, title, text, date, readingTime, sample, body] of [
    ['empty', 'Designing for empty states', 'What an interface can tell someone before they add their first item.', 'Apr 12', '2 min read', 'schema',
      'An empty list can mean the workspace is new, the current filters exclude every item, or a request failed. Give those states distinct messages so people know what object they are looking at and what they can do next.\n\nFor a new workspace, show the first action next to a brief example of what will appear. For filtered results, keep the filters available and offer a way to reset them. When a request fails, preserve the existing inputs and explain how to retry.'],
    ['api', 'Small decisions in API design', 'How stable errors and predictable pagination make an API easier to use.', 'Mar 21', '2 min read', 'signal',
      'Use a stable machine-readable error code alongside a short explanation for people. A client can react to the code without relying on exact wording. Include the field name when the client can fix an invalid value.\n\nDecide how results are ordered before designing pagination. An explicit sort order and a cursor based on that order make page boundaries easier to reason about when records change between requests.'],
    ['logs', 'Logs that help on call', 'A practical checklist for messages that make recovery faster.', 'Mar 2', '2 min read', 'workbench',
      'Start with what happened, which operation was affected, and whether it is safe to retry. Include a request or job ID so someone can trace the same operation across services.\n\nKeep private request data and credentials out of logs. Record the outcome and relevant timings instead, and use consistent fields so responders can compare failed attempts with successful ones.'],
  ] as const) {
    const page = 'developer-article-' + id
    add('developer-note-' + id, 'CARD9', {
      title, text, location: date, readingTime, author: 'Avery Park', category: 'Engineering', sample,
      media: { alt: '', position: 0 }, destinationPage: multi ? page : undefined, body: multi ? undefined : body,
    }, notes, 'developer-notes')
    if (multi) {
      detail(page, 'article-' + id, title, text, notes, '← All notes')
      add(page + '-body', 'TEXT1', { text: 'Avery Park · ' + date + ' · ' + readingTime + '\n\n' + body }, page)
    }
  }
  add('developer-contact', 'FORM1', { email: 'avery@example.com' }, contact)
  add(devFooter, 'FOOT2', {})
  add('developer-footer-top', 'BTN4', { title: 'Back to top ↑', url: '#content' }, home, devFooter)
  add('developer-footer-notes', 'BTN4', { title: 'Notes', url: '#developer-notes' }, home, devFooter)
  add('developer-footer-code', 'BTN4', { title: 'Code profile ↗', url: '' }, home, devFooter)
  return { ...base, portfolio: undefined, resume: undefined, photography: undefined,
    developer: empty ? { insertedElements: [], content: {} } : { insertedElements, content },
    ...(empty ? {} : { title: 'Avery Park | Developer Portfolio', name: 'avery.dev', description: 'Full-stack developer portfolio, selected projects, and engineering notes.' }),
    layout: { ...defaultLayout, pages },
  }
}
