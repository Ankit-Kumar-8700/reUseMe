import { ArrowDown, ArrowUp, ChevronRight, Copy, PanelTop, Plus, Trash2 } from 'lucide-react'
import { itemPages, newId, pageFile, reorder, uniqueSlug, type SitePage } from '../project/layout'
import { updatePage, type Project } from '../project/project'
import { PageDesignEditor, SiteAppearanceControls } from './page-design'
import type { ElementOptions, InsertedElement } from '../catalog/elements/model'
import { duplicateBuilderPage } from '../catalog/builder/combinations'
import { currencies, emptyBuilder, type Builder } from '../catalog/builder/model'
import { articlePageDetails, linkedArticlePage } from '../catalog/builder/article-page'
import { isStoreProduct, storePageProduct } from '../catalog/builder/store-model'
import { LayoutConversion } from './layout-conversion'
import { useStudioText } from './studio-language'

export function PageEditor({ project, page, edit, select }: {
  project: Project
  page: SitePage
  edit: (update: (project: Project) => Project) => void
  select: (pageId: string) => void
}) {
  const t = useStudioText()
  const { layout } = project
  const usesBuilder = !project.portfolio && !project.resume && !project.photography && !project.developer && !project.creator
  const index = layout.pages.indexOf(page)
  const article = linkedArticlePage(project.builder, page)
  const pageDetails = articlePageDetails(project.builder, page)
  const product = storePageProduct(project.builder, page)
  const productTitle = product?.linkTitle ? product.product.title?.trim() || pageDetails.title : pageDetails.title
  const productDescription = product?.linkDescription ? product.product.text ?? '' : pageDetails.description
  const withProjectPages = project.portfolio && layout.pages.some(({ id }) => id === 'portfolio-work')
    ? itemPages(layout, 'portfolio-case-', project.portfolio.projects.map((entry) => ({ ...entry, description: entry.problem })))
    : project.resume && layout.pages.some(({ id }) => id === 'cv-credentials')
      ? itemPages(layout, 'cv-project-detail-', project.resume.projects) : layout

  function addPage(duplicate = false) {
    const title = duplicate ? `${page.title.slice(0, 74)} copy` : 'New page'
    const id = newId('page')
    const next = { id, title, slug: uniqueSlug(layout, title), description: duplicate ? page.description : '', inNavigation: true, design: duplicate ? page.design : undefined }
    const builder = duplicate && project.builder ? duplicateBuilderPage(project.builder, page.id, id) : project.builder
    edit((item) => ({ ...item, builder, layout: { ...item.layout, pages: [...item.layout.pages, next] } }))
    select(id)
  }

  function move(to: number) {
    edit((item) => ({ ...item, layout: { ...item.layout, pages: reorder(item.layout.pages, index, to) } }))
  }

  function patch(change: Partial<SitePage>) {
    edit((item) => updatePage(item, page.id, (current) => ({ ...current, ...change })))
  }
  function relocateBuilder(builder: Builder, removed: string, home: string): Builder {
    return {
      ...builder,
      insertedElements: builder.insertedElements.map((node) => node.page === removed ? { ...node, page: home } : node),
      elementEdits: Object.fromEntries(Object.entries(builder.elementEdits).map(([id, options]) => [id,
        options.click?.action === 'page' && options.click.page === removed ? { ...options, click: { ...options.click, page: home, target: undefined } } : options])),
      content: Object.fromEntries(Object.entries(builder.content).map(([id, value]) =>
        [id, value.destinationPage === removed ? { ...value, destinationPage: home } : value])),
    }
  }

  function remove() {
    if (!window.confirm(`Remove ?${page.title}?? You can undo this change.`)) return
    const pages = layout.pages.filter(({ id }) => id !== page.id)
    const home = page.id === layout.home ? pages[0].id : layout.home
    function relocate<T extends { insertedElements?: InsertedElement[]; elementEdits?: Record<string, ElementOptions> }>(design: T) {
      return {
        ...design, insertedElements: design.insertedElements?.map((element) =>
          element.page === page.id ? { ...element, page: home, parent: undefined } : element),
        elementEdits: design.elementEdits && Object.fromEntries(Object.entries(design.elementEdits)
          .map(([id, options]) => [id, options.click?.action === 'page' && options.click.page === page.id
            ? { ...options, click: { ...options.click, page: home, target: undefined } } : options])),
      }
    }
    edit((item) => ({
      ...item, layout: { home, pages },
      ...(item.builder ? { builder: relocateBuilder(item.builder, page.id, home) } : {}),
      ...(item.portfolio ? { portfolio: relocate(item.portfolio) } : {}),
      ...(item.resume ? { resume: relocate(item.resume) } : {}),
      ...(item.developer ? { developer: {
        ...relocate(item.developer),
        insertedElements: item.developer.insertedElements.map((node) => node.page === page.id ? { ...node, page: home } : node),
      } } : {}),
      ...(item.creator ? { creator: {
        ...relocate(item.creator),
        insertedElements: item.creator.insertedElements
          .filter(({ page: owner, kind }) => owner !== page.id || kind !== 'BG2' || !item.creator?.insertedElements.some((node) => node.page === home && node.kind === 'BG2'))
          .map((node) => node.page === page.id ? { ...node, page: home } : node),
      } } : {}),
      ...(item.photography ? { photography: {
        ...relocate(item.photography),
        insertedElements: item.photography.insertedElements.map((node) => node.page === page.id ? { ...node, page: home } : node),
      } } : {}),
    }))
    select(home)
  }

  return <>
    <div className="control-heading"><h2>{t('Pages')}</h2><button className="inline-action" disabled={layout.pages.length >= 20}
      onClick={() => addPage()}><Plus size={14} /> {t('Add page')}</button></div>
    <LayoutConversion project={project} apply={(model) => { edit(() => model); select(model.layout.home) }} />
    {withProjectPages !== layout && <button type="button" className="inline-action" onClick={() =>
      edit((item) => ({ ...item, layout: withProjectPages }))}>Add missing project detail pages</button>}
    <div className="section-list">{layout.pages.map((item) => <button key={item.id} aria-pressed={item.id === page.id} onClick={() => select(item.id)}>
      <PanelTop size={14} /><span>{item.title || 'Untitled page'}</span>{item.id === layout.home && <small>Home</small>}
      <ChevronRight size={13} className="section-arrow" />
    </button>)}</div>
    <div className="panel-rule" />
    {project.builder?.insertedElements.some(({ kind, id }) => isStoreProduct(kind, project.builder?.content[id])) && <label className="structure-field">Store currency
      <select value={project.builder.currency ?? 'USD'} onChange={(event) => {
        const currency = currencies.find((value) => value === event.target.value)
        if (currency) edit((item) => ({ ...item, builder: { ...(item.builder ?? emptyBuilder), currency } }))
      }}>{currencies.map((iso) => <option key={iso}>{iso}</option>)}</select>
    </label>}
    <div className="control-heading"><h2>{t('Page settings')}</h2><code>{pageFile(layout, page)}</code></div>
    {product && <label className="check-control"><input type="checkbox" checked={product.linkTitle || product.linkDescription}
      onChange={(event) => patch(event.target.checked ? { useProductSeo: true }
        : { useProductSeo: false, title: productTitle.slice(0, 80), description: productDescription.slice(0, 240) })} /> Follow the product title and description for SEO</label>}
    <label className="structure-field">{t('Page title')}<input value={productTitle} readOnly={article?.linkTitle || product?.linkTitle} maxLength={80} onChange={(event) => patch({ title: event.target.value })} /></label>
    <label className="structure-field">{t('Page slug')}<input value={page.slug} maxLength={60} onChange={(event) => patch({ slug: event.target.value })} /></label>
    <label className="structure-field">{t('SEO description')}<textarea value={productDescription} readOnly={article?.linkExcerpt || product?.linkDescription} rows={2} maxLength={240} onChange={(event) => patch({ description: event.target.value })} /></label>
    {(article?.linkTitle || article?.linkExcerpt) && <p className="panel-help">Linked fields follow the article card. Edit the title or introduction in the preview to update both places.</p>}
    <label className="check-control"><input type="checkbox" checked={page.inNavigation} onChange={(event) => patch({ inNavigation: event.target.checked })} /> {t('Show in site navigation')}</label>
    <div className="manager-actions">
      <button className="icon-button" title="Move page up" aria-label="Move page up" disabled={index === 0} onClick={() => move(index - 1)}><ArrowUp size={15} /></button>
      <button className="icon-button" title="Move page down" aria-label="Move page down" disabled={index === layout.pages.length - 1} onClick={() => move(index + 1)}><ArrowDown size={15} /></button>
      <button className="icon-button" title="Duplicate page" aria-label="Duplicate page" disabled={layout.pages.length >= 20} onClick={() => addPage(true)}><Copy size={15} /></button>
      <button className="icon-button danger" title="Remove page" aria-label="Remove page" disabled={layout.pages.length === 1} onClick={remove}><Trash2 size={15} /></button>
    </div>
    {page.id !== layout.home && <button className="inline-action" onClick={() => edit((item) => ({
      ...item, layout: { ...item.layout, home: page.id },
    }))}>Set as home</button>}
    <div className="panel-rule" />
    {usesBuilder && <SiteAppearanceControls value={project.builder?.appearance}
      change={(patch) => edit((item) => ({ ...item, builder: { ...(item.builder ?? emptyBuilder),
        appearance: { ...item.builder?.appearance, ...patch } } }))} />}
    <PageDesignEditor appearance={project.builder?.appearance} value={page.design ?? {}} inherited={project.creator ? { ...creatorPalettes.sunset, theme: 'ink', motion: 'subtle' } : project.developer ? { ...developerColors, theme: 'ink', motion: 'subtle' }
      : project.photography ? { ...photoColors, theme: 'ink', motion: 'subtle' }
      : project.resume ? { ...project.resume, theme: 'paper', motion: 'subtle' } : project.portfolio ?? { ...pagePresets.paper, theme: 'paper', motion: 'subtle' }}
      resume={!!project.resume} photography={!!project.photography} developer={!!project.developer} creator={!!project.creator}
      blank={usesBuilder}
      change={(change) => edit((item) => {
        const next = updatePage(item, page.id, (entry) => ({ ...entry, design: { ...entry.design, ...change } }))
        return item.portfolio || item.resume || item.photography || item.developer || item.creator ? next : { ...next, builder: next.builder ?? emptyBuilder }
      })} />
  </>
}
import { photoColors } from '../catalog/photography/model'
import { developerColors } from '../catalog/developer/model'
import { creatorPalettes } from '../catalog/creator/model'
import { pagePresets } from '../catalog/elements/model'
