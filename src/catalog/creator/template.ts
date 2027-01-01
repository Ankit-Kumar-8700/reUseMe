import { defaultLayout, type SitePage } from '../../project/layout'
import type { Project } from '../../project/project'
import type { ElementOptions, InsertedElement } from '../elements/model'
import type { PhotoContent } from '../photography/model'
import { creatorFooter, creatorHeader, type CreatorKind } from './model'

const posts = [
  { key: 'desk-reset', title: 'A little desk reset', category: 'Studio notes', sample: 'creator-desk',
    date: 'June 12', readingTime: '2 min read', alt: 'Hands arranging yellow and lilac paper beside a notebook',
    text: 'Three small rituals that make my desk feel like a place I want to spend time.',
    body: 'First, I put away everything from the last project. Scraps I want to keep go in one envelope so they are easy to find again.\n\nNext, I set out a sheet of paper and two colors. I leave the first page blank until I sit down to make something.\n\nLast, I end the reset by writing down one thing I want to try tomorrow.' },
  { key: 'paper-journal', title: 'The pocket journal', category: 'Paper goods', sample: 'creator-journal',
    date: 'June 5', readingTime: '3 min read', alt: 'A green spiral notebook beside an orange pencil',
    text: 'A tiny notebook for ideas that arrive between places.',
    body: 'I wanted a notebook that would fit beside a wallet and open flat on a small table. The first version is sized around a quick sketch and a line about where I was when I made it.\n\nBookmark an unfinished page with a loose slip of paper. That lets you come back to it without turning the whole notebook into a to-do list.' },
  { key: 'color-pairing', title: 'Two colors to try', category: 'Process', sample: 'creator-desk',
    date: 'May 28', readingTime: '2 min read', alt: 'Yellow and lavender stationery on a sunlit desk',
    text: 'A simple paper exercise with lavender, yellow, and a little negative space.',
    body: 'Start with two sheets you already have. Cut a small shape from the brighter sheet, then place it on the quieter one.\n\nTry three positions before you glue anything. Leave enough blank space for the next mark to have somewhere to go.' },
] as const

export function creatorDesign(base: Project, multi: boolean, empty = false): Project {
  const home = defaultLayout.home
  const postsPage = multi ? 'creator-posts-page' : home
  const aboutPage = multi ? 'creator-about-page' : home
  const pages: SitePage[] = [{ ...defaultLayout.pages[0], title: 'Links', description: 'Mika Chen’s links, latest video, and notes from a small paper studio.' }]
  const insertedElements: InsertedElement[] = []
  const content: Record<string, PhotoContent> = {}
  const elementEdits: Record<string, ElementOptions> = {}
  function add(id: string, kind: CreatorKind, value: PhotoContent = {}, page = home, parent?: string, options?: ElementOptions) {
    insertedElements.push({ id, kind, page, parent })
    content[id] = value
    if (options) elementEdits[id] = options
  }

  if (multi && !empty) pages.push(
    { id: postsPage, title: 'Posts', slug: 'posts', inNavigation: true, description: 'Read Mika Chen’s latest studio notes, paper goods experiments, and journaling ideas.' },
    { id: aboutPage, title: 'About and newsletter', slug: 'about', inNavigation: true, description: 'About Mika Chen, collaborations, and the Notes from my desk newsletter.' },
  )
  if (empty) return { ...base, portfolio: undefined, resume: undefined, photography: undefined, developer: undefined,
    creator: { insertedElements, content }, layout: { ...defaultLayout, pages: defaultLayout.pages } }

  add(creatorHeader, 'GROUP', { title: 'Creator navigation', tier: true })
  for (const [key, title, page, target] of [
    ['links', 'Links', home, 'creator-links'], ['posts', 'Latest', postsPage, 'creator-latest'], ['about', 'About', aboutPage, 'creator-about'],
  ]) add('creator-nav-' + key, 'BTN9', {
    title, destinationPage: multi ? page : undefined, url: multi ? '' : '#' + target, activeLink: true, liquid: false,
  }, home, creatorHeader)

  add('creator-profile', 'GROUP', { title: 'Profile', category: 'profile' })
  add('creator-portrait', 'IMG2', { title: 'Mika’s portrait', sample: 'creator-avatar', statusDot: true,
    media: { alt: 'Mika Chen in a blue sweater', position: 42 } }, home, 'creator-profile')
  add('creator-name', 'HEAD1', {
    useStudioName: true, title: 'Mika Chen', category: 'Paper artist & journal maker',
    text: 'Small things made slowly, from my desk to yours.', pageHeading: true,
  }, home, 'creator-profile')
  add('creator-socials', 'GROUP', { title: 'Social profiles', category: 'social' }, home, 'creator-profile')
  add('creator-social-video', 'BTN5', { title: 'Latest video', icon: 'play', url: '#creator-highlight' }, home, 'creator-socials')
  add('creator-social-photos', 'BTN5', { title: 'Instagram profile', icon: 'camera' }, home, 'creator-socials')
  add('creator-social-mail', 'BTN5', { title: 'Newsletter', icon: 'mail', url: '#creator-newsletter' }, home, 'creator-socials')

  add('creator-highlight', 'TST5', { category: 'Latest video', title: 'A little desk reset', sample: 'creator-desk',
    media: { alt: 'Hands at a desk folding lavender and yellow paper', position: 58 },
    sampleVideo: true, action: 'Play A little desk reset',
    body: 'Silent studio preview. Mika’s hands arrange yellow and lavender paper on a desk beside a notebook and scissors.',
    captions: 'WEBVTT\n\n00:00:00.000 --> 00:00:05.000\n[Hands arrange lavender and yellow paper on a desk.]\n',
  })
  add('creator-links', 'GROUP', { title: 'Explore Mika’s links', tier: true, stagger: true })
  for (const [id, title, icon, hash, destinationPage] of [
    ['watch', 'Watch my latest video', 'play', '#creator-highlight', undefined],
    ['notes', 'Read the studio notes', 'book', '#creator-latest', multi ? postsPage : undefined],
    ['journal', 'Explore my pocket journal', 'spark', multi ? '' : '#creator-latest', multi ? 'creator-post-paper-journal' : undefined],
    ['newsletter', 'Join the newsletter', 'mail', '#creator-newsletter', multi ? aboutPage : undefined],
    ['support', 'Support my work', 'heart', '#creator-support', multi ? aboutPage : undefined],
    ['about', 'More about me', 'arrow', '#creator-about', multi ? aboutPage : undefined],
  ] as const) add('creator-link-' + id, 'BTN9', {
    title, icon, url: hash, destinationPage, featured: id === 'watch',
    dialogTarget: !multi && id === 'journal' ? 'creator-card-paper-journal' : undefined,
  }, home, 'creator-links')

  const overview = { title: 'Latest from the studio' }
  if (multi) {
    add('creator-posts-heading', 'HEAD1', { title: 'Studio notes', text: 'Paper experiments and small ideas from the studio.', pageHeading: true }, postsPage)
    add('creator-latest-preview', 'CAR2', { ...overview, text: 'Recent posts' }, home, undefined, { autoplay: false })
  }
  add('creator-latest', 'CAR2', overview, postsPage, undefined, { autoplay: false, loop: true })
  for (const [index, post] of posts.entries()) {
    const detail = 'creator-post-' + post.key
    const { title, category, sample, date, readingTime, alt, text, body } = post
    const card = { title, category, sample, location: date, readingTime, text, media: { alt, position: 54 },
      destinationPage: multi ? detail : undefined, body: multi ? undefined : body }
    add('creator-card-' + post.key, 'CARD9', card, postsPage, 'creator-latest')
    if (multi) {
      if (index < 2) add('creator-preview-' + post.key, 'CARD9', card, home, 'creator-latest-preview')
      pages.push({ id: detail, title, slug: post.key, description: text, inNavigation: false })
      add(detail + '-crumb', 'UTL1', { destinationPage: postsPage, action: 'Studio notes', text: title }, detail)
      add(detail + '-heading', 'HEAD1', { title, category, text, pageHeading: true }, detail)
      add(detail + '-text', 'TEXT1', { text: date + ' · ' + readingTime + '\n\n' + body }, detail)
    }
  }
  if (multi) add('creator-all-posts', 'BTN9', { title: 'View all posts', destinationPage: postsPage, icon: 'arrow' })
  add('creator-about', 'HEAD1', { title: 'Hello from my desk', category: 'About Mika',
    text: 'I’m a paper artist and journal maker who likes simple tools, good light, and a little room to play.', pageHeading: multi }, aboutPage)
  add('creator-support', 'CARD2', { title: 'Support my work',
    text: 'Help me keep making small things, or get in touch about your next creative collaboration.' }, aboutPage)
  add('creator-tip', 'BTN9', { title: 'Leave a tip', icon: 'heart' }, aboutPage, 'creator-support')
  add('creator-collaborate', 'BTN9', { title: 'Collaborate', icon: 'mail' }, aboutPage, 'creator-support')
  add('creator-newsletter', 'FORM6', { title: 'Notes from my desk',
    text: 'Occasional studio updates, paper projects, and things worth the space in your inbox.' }, aboutPage)
  if (multi) add('creator-newsletter-preview', 'BTN9', {
    title: 'Get notes from my desk', icon: 'mail', destinationPage: aboutPage, url: '#creator-newsletter',
  })
  for (const { id } of pages) add('creator-mesh-' + (id === home ? 'home' : id), 'BG2', {}, id)
  add(creatorFooter, 'FOOT2', { text: 'Made with care by Mika Chen.' })
  add('creator-share', 'UTL4', { title: 'Share this page' }, home, creatorFooter)
  add('creator-top', 'BTN9', { title: 'Back to top', url: '#content', liquid: false }, home, creatorFooter)

  return {
    ...base, portfolio: undefined, resume: undefined, photography: undefined, developer: undefined,
    title: 'Mika Chen | Creator links', name: 'Mika Chen',
    description: 'Mika Chen’s latest videos, paper projects, studio notes, and newsletter.',
    creator: { insertedElements, elementEdits, content }, layout: { ...defaultLayout, pages },
  }
}

