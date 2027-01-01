import { useRef, useState } from 'react'
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { builderLimit, ownerId } from '../catalog/builder/model'
import { flattenPages, sectionPages } from '../project/layout-conversion'
import { convertPersonalLayout, personalLayer, personalLayoutChanges } from '../project/personal-layout'
import type { Project } from '../project/project'
import { useStudioText } from './studio-language'
import { renderSite, siteAssets } from '../exports/export'
import { pageFile } from '../project/layout'

function linksByLabel(project: Project) {
  const links = new Map<string, Set<string>>()
  const assets = siteAssets(project)
  for (const page of project.layout.pages) {
    const file = pageFile(project.layout, page)
    function visit(node: Tree.Node) {
      if ('tagName' in node && node.tagName === 'a') {
        const href = node.attrs.find(({ name }) => name === 'href')?.value
        if (href && !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href) && node.attrs.every(({ name }) => name !== 'download')) {
          const label = node.attrs.find(({ name }) => name === 'aria-label')?.value ?? readText(node).trim()
          if (label && label !== 'Skip to content') {
            const url = new URL(href, 'https://preview.invalid/' + file)
            const paths = links.get(label) ?? new Set<string>()
            paths.add(url.pathname.slice(1) + url.hash)
            links.set(label, paths)
          }
        }
      }
      if ('childNodes' in node) node.childNodes.forEach(visit)
    }
    visit(parse(renderSite(project, { pageId: page.id, assets })))
  }
  return links
}

function readText(node: Tree.Node): string {
  if ('value' in node) return node.value
  return 'childNodes' in node ? node.childNodes.map(readText).join(' ') : ''
}

function changedLinks(before: Project, after: Project) {
  const prior = linksByLabel(before)
  const next = linksByLabel(after)
  return [...new Set([...prior.keys(), ...next.keys()])].flatMap((label) => {
    const old = [...prior.get(label) ?? []].sort().join(', ')
    const target = [...next.get(label) ?? []].sort().join(', ')
    return old === target ? [] : [{ label, old, target }]
  })
}

export function LayoutConversion({ project, apply }: { project: Project; apply: (model: Project) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const t = useStudioText()
  const [selected, setSelected] = useState<string[]>([])
  const [blocked, setBlocked] = useState(false)
  const [proposal, setProposal] = useState<Project>()
  const [links, setLinks] = useState<ReturnType<typeof changedLinks>>([])
  const multiple = project.layout.pages.length > 1
  const nodes = project.builder?.insertedElements ?? []
  const options = nodes.filter((node) => ['SECTION','GROUP'].includes(node.kind) && !ownerId(node) &&
    !project.builder?.content[node.id]?.shared && !project.builder?.elementEdits[node.id]?.removed &&
    !project.builder?.elementEdits[node.id]?.locked)
  const native = personalLayer(project)
  const changes = proposal && personalLayoutChanges(project, proposal)
  const optionsAvailable = native || (multiple ? nodes.length + project.layout.pages.length - 1 <= builderLimit : options.length > 0)
  const chosen = selected.filter((id) => options.some((node) => node.id === id))
  return <>
    <button type="button" className="inline-action" disabled={!optionsAvailable} onClick={() => {
      setSelected([])
      setBlocked(false)
      const next = native ? convertPersonalLayout(project) : undefined
      setProposal(next)
      setLinks(next ? changedLinks(project, next) : [])
      dialog.current?.showModal()
    }}>{t(multiple ? 'Combine into one page' : native ? 'Add template pages' : 'Split sections into pages')}</button>
    <dialog ref={dialog} className="export-dialog" aria-labelledby="layout-conversion-name">
      <h2 id="layout-conversion-name">{t(multiple ? 'Combine pages' : 'Create pages from sections')}</h2>
      {native && changes ? <>
        <p>{multiple ? 'Template sections and added content move to the home page. Page links follow their sections when a destination is available.'
          : 'Template sections move to their own routes. New page and anchor links will use the destinations below.'}</p>
        {changes.added.length > 0 && <ul>{changes.added.map((path) => <li key={path}>Add <code>{path}</code></li>)}</ul>}
        {changes.removed.length > 0 && <ul>{changes.removed.map((path) => <li key={path}>Remove <code>{path}</code></li>)}</ul>}
        {changes.moved.length > 0 && <ul>{changes.moved.map(({ id, page }) => <li key={id}><code>{id}</code> → {page}</li>)}</ul>}
        {links.length > 0 && <details className="portfolio-group"><summary>Changed links ({links.length})</summary>
          <ul>{links.map(({ label, old, target }) => <li key={label}>{label.replace(/\s+/g, ' ')}{' '}
            <code>{old || 'New link'}</code> → <code>{target || 'Removed'}</code></li>)}</ul>
        </details>}
        {project.sourceOverrides.length > 0 && <p>Review source overrides after conversion. Overrides are kept for manual review if their routes change.</p>}
      </> : multiple ? <>
        <p>Each page below becomes a section on the home page. Page links become section links. The merged page uses the home page’s design and metadata.</p>
        <ul>{project.layout.pages.filter(({ id }) => id !== project.layout.home).map((page) => <li key={page.id}>{page.title} <code>{page.slug}</code></li>)}</ul>
        <p>Duplicate anchors get unique names and compatible navigation links follow their destinations.</p>
      </> : <>
        <p>Selected sections move to separate pages. Links that point to their anchors follow them.</p>
        {options.map(({ id, kind }) => <label key={id} className="check-control">
          <input type="checkbox" checked={chosen.includes(id)} onChange={(event) =>
            setSelected(event.target.checked ? [...chosen, id] : chosen.filter((value) => value !== id))} />
          {project.builder?.content[id]?.title || kind + ' ' + (options.findIndex((node) => node.id === id) + 1)}
        </label>)}
      </>}
      {blocked && <p role="alert">The current project exceeds its element or page limit after conversion.</p>}
      <div className="dialog-actions">
        <button type="button" className="button secondary-button" onClick={() => dialog.current?.close()}>{t('Cancel')}</button>
        <button type="button" className="button primary-button" disabled={!native && !multiple && (!chosen.length || chosen.length > 19)}
          onClick={() => {
            const converted = native ? proposal ?? project : multiple ? flattenPages(project) : sectionPages(project, chosen)
            if (converted === project) { setBlocked(true); return }
            apply(converted)
            dialog.current?.close()
          }}>{t('Apply conversion')}</button>
      </div>
    </dialog>
  </>
}
