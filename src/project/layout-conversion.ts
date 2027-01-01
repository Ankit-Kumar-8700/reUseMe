import { branch, builderLimit, emptyBuilder, kindIn, navKinds, newElementId, ownerId, starterValue, type Builder } from '../catalog/builder/model'
import { newId, uniqueSlug } from './layout'
import type { Project } from './project'

export function flattenPages(project: Project): Project {
  const home = project.layout.pages.find(({ id }) => id === project.layout.home)!
  const other = project.layout.pages.filter(({ id }) => id !== home.id)
  const builder = project.builder ?? emptyBuilder
  if (!other.length || builder.insertedElements.length + other.length > builderLimit) return project
  const containers = new Map(other.map((page) => [page.id, newElementId()]))
  const content: Builder['content'] = { ...builder.content }
  const edits: Builder['elementEdits'] = { ...builder.elementEdits }
  const usedAnchors = new Set(['top','content', ...builder.insertedElements.map(({ id }) => id)])
  function reserve(base: string) {
    let next = base
    for (let suffix = 2; usedAnchors.has(next); suffix++) next = base.slice(0, 48) + '-' + suffix
    usedAnchors.add(next)
    return next
  }
  const relocated = new Map<string, string>()
  for (const page of [home, ...other]) {
    for (const node of builder.insertedElements.filter((entry) => entry.page === page.id && !edits[entry.id]?.removed)) {
      const anchor = edits[node.id]?.anchor
      if (!anchor || anchor === node.id) continue
      const replacement = reserve(anchor)
      const key = page.id + '#' + anchor
      if (!relocated.has(key)) relocated.set(key, replacement)
      if (replacement !== anchor) {
        edits[node.id] = { ...edits[node.id], anchor: replacement }
      }
    }
  }
  const insertedElements = builder.insertedElements.map((node) => {
    const container = containers.get(node.page)
    return container ? { ...node, page: home.id, parent: ownerId(node) || content[node.id]?.shared ? node.parent : container } : node
  })
  for (const page of other) {
    const id = containers.get(page.id)!
    insertedElements.push({ id, kind: 'SECTION', page: home.id })
    content[id] = { title: page.title }
    edits[id] = { anchor: reserve('page-' + page.slug.slice(0, 48)) }
  }
  const originalPages = new Map(builder.insertedElements.map((node) => [node.id, node.page]))
  function address(page: string, hash?: string) {
    if (hash && !['top','content'].includes(hash)) return relocated.get(page + '#' + hash) ?? hash
    return containers.has(page) ? edits[containers.get(page)!].anchor : hash || 'content'
  }
  for (const node of insertedElements) {
    const value = content[node.id]
    if (value?.destinationPage && containers.has(value.destinationPage)) {
      content[node.id] = { ...value, destinationPage: undefined, url: '#' + address(value.destinationPage, value.url?.startsWith('#') ? value.url.slice(1) : undefined) }
    } else if (value?.url?.startsWith('#') && !value.destinationPage) {
      content[node.id] = { ...value, url: '#' + address(originalPages.get(node.id) ?? home.id, value.url.slice(1)) }
    }
    const config = edits[node.id]
    const click = config?.click
    if (click?.action === 'page' && click.page && containers.has(click.page)) {
      edits[node.id] = { ...config, click: { ...click, action: 'scroll', page: undefined, target: address(click.page, click.target) } }
    } else if (click?.action === 'scroll' && click.target) {
      edits[node.id] = { ...config, click: { ...click, target: address(originalPages.get(node.id) ?? home.id, click.target) } }
    }
  }
  for (const nav of builder.insertedElements.filter(({ kind, id }) => kindIn(navKinds, kind) && !edits[id]?.removed &&
    (content[id]?.autoNavigation ?? starterValue(kind).autoNavigation))) {
    const descendants = branch(builder.insertedElements, nav.id)
    const manualPages = new Set(builder.insertedElements.filter(({ id, kind }) =>
      kind.startsWith('BTN') && descendants.has(id) && !edits[id]?.removed && !edits[id]?.hidden)
      .map(({ id }) => builder.content[id]?.destinationPage))
    for (const page of other.filter(({ id, inNavigation }) => inNavigation && !manualPages.has(id))) {
      if (insertedElements.length >= builderLimit) return project
      const id = newElementId()
      insertedElements.push({ id, kind: 'BTN2', parent: nav.id, page: home.id })
      content[id] = { title: page.title, url: '#' + address(page.id) }
    }
  }
  return { ...project, layout: { home: home.id, pages: [home] }, builder: { ...builder, insertedElements, content, elementEdits: edits } }
}

export function sectionPages(project: Project, sections: string[]): Project {
  const builder = project.builder ?? emptyBuilder
  if (!sections.length || project.layout.pages.length + sections.length > 20) return project
  const layout = { ...project.layout, pages: [...project.layout.pages] }
  const moved = new Map<string,string>()
  const anchors = new Map<string,string>()
  for (const section of sections) {
    const node = builder.insertedElements.find(({ id }) => id === section)
    if (!node || ownerId(node) || builder.content[section]?.shared || moved.has(section)) continue
    const title = builder.content[section]?.title?.trim().slice(0, 80) || 'New page'
    const page = newId('page')
    layout.pages.push({ id: page, title, slug: uniqueSlug(layout, title), description: '', inNavigation: true })
    for (const id of branch(builder.insertedElements, section)) {
      moved.set(id, page)
      anchors.set(id, page)
      const anchor = builder.elementEdits[id]?.anchor
      if (anchor) anchors.set(anchor, page)
    }
  }
  if (!moved.size) return project
  const content = { ...builder.content }
  const edits = { ...builder.elementEdits }
  const insertedElements = builder.insertedElements.map((node) => {
    const value = content[node.id]
    const targetPage = value?.url?.startsWith('#') ? anchors.get(value.url.slice(1)) : undefined
    if (targetPage) content[node.id] = { ...value, destinationPage: targetPage }
    const config = edits[node.id]
    const click = config?.click
    const clickPage = click?.target ? anchors.get(click.target) : undefined
    if (clickPage && (click?.action === 'scroll' || click?.action === 'page')) {
      edits[node.id] = { ...config, click: { ...click, action: 'page', page: clickPage } }
    }
    return moved.has(node.id) ? { ...node, page: moved.get(node.id)! } : node
  })
  return { ...project, layout, builder: { ...builder, insertedElements, content, elementEdits: edits } }
}
