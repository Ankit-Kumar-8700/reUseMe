import type { ComponentProps } from 'react'
import { ElementInspector } from './element-inspector'
import { FieldControls, ImageFields, Input, Lines, Rows } from './portfolio-editor'
import { Numeric } from './layout-editor'
import { portfolioDefaults } from '../catalog/portfolio/model'
import { creatorInsertableKinds, developerInsertableKinds, photographyInsertableKinds, type ElementEntry, type InsertableKind, type InsertedElement } from '../catalog/elements/model'
import { basicPhotoContent, bookingFields, makeBookingField, photoSamples, type BookingField, type Photography, type PhotoContent, type PhotoKind } from '../catalog/photography/model'
import { basicDeveloperContent } from '../catalog/developer/model'
import { developerSamples } from '../catalog/developer/assets'
import { DeveloperContentControls } from './developer-content-controls'
import { basicCreatorContent, type CreatorKind } from '../catalog/creator/model'
import { CreatorContentControls } from './creator-content-controls'
import { SiteBindingsControls } from './site-bindings'

type Props = Omit<ComponentProps<typeof ElementInspector>, 'portfolio' | 'commit' | 'customContent' | 'kinds'>
const starterChild: Partial<Record<PhotoKind, { kind: PhotoKind; content?: PhotoContent }>> = {
  NAV5: { kind: 'BTN4', content: { title: 'Home', url: '#content' } },
  HERO6: { kind: 'CAR5' },
  CAR5: { kind: 'IMG5', content: { useStudioName: true } },
  GRID5: { kind: 'GRID2' },
  GRID2: { kind: 'IMG8' },
  GRID4: { kind: 'IMG5' },
  PRC1: { kind: 'PRC1', content: { tier: true, title: 'New package' } },
  FOOT8: { kind: 'IMG5', content: { title: '' } },
}
const developerStarter: Partial<Record<InsertableKind, { kind: InsertableKind; content?: PhotoContent }>> = {
  NAV1: { kind: 'BTN4', content: { title: 'Home', url: '#content' } },
  HERO1: { kind: 'TEXT5' },
  GRID1: { kind: 'OVR6' },
  GRID5: { kind: 'CARD12' },
  CARD12: { kind: 'BTN4', content: { title: 'Code ↗' } },
  INFO3: { kind: 'INFO3', content: { title: 'New statistic', figure: 0 } },
  INFO4: { kind: 'INFO4', content: { title: 'New role', tier: true } },
  FOOT2: { kind: 'BTN4', content: { title: 'Back to top', url: '#content' } },
}
const creatorStarter: Partial<Record<CreatorKind, { kind: CreatorKind; content?: PhotoContent }>> = {
  CAR2: { kind: 'CARD9' }, CARD2: { kind: 'BTN9', content: { title: 'Explore', url: '#content' } },
  FOOT2: { kind: 'UTL4' }, GROUP: { kind: 'BTN9', content: { title: 'Back to top', url: '#content' } },
}

function descendants(nodes: InsertedElement[], root: string) {
  const family = new Set([root])
  let size = 0
  while (size !== family.size) {
    size = family.size
    for (const node of nodes) {
      if ((node.parent && family.has(node.parent)) || (node.placement && family.has(node.placement.target))) family.add(node.id)
    }
  }
  return family
}

export function PhotographyInspector({ photography, update, developer = false, creator = false, ...props }: Props & {
  photography: Photography; update: (change: (current: Photography) => Photography) => void; developer?: boolean; creator?: boolean
}) {
  const kinds = creator ? creatorInsertableKinds : developer ? developerInsertableKinds : photographyInsertableKinds
  const defaults: Partial<Record<InsertableKind, PhotoContent>> = creator ? basicCreatorContent : developer ? basicDeveloperContent : basicPhotoContent
  const formDefaults = creator ? basicCreatorContent.FORM6 : developer ? basicDeveloperContent.FORM1 : basicPhotoContent.FORM7
  function patchContent(id: string, change: Partial<PhotoContent>) {
    update((current) => ({ ...current, content: { ...current.content, [id]: { ...current.content[id], ...change } } }))
  }
  function fieldEditor(id: string, active?: string) {
    const value = { ...formDefaults, ...photography.content[id] }
    function edit(change: (fields: BookingField[]) => BookingField[]) {
      update((current) => {
        const entry = current.content[id]
        const fields = change(bookingFields({ ...formDefaults, ...entry }))
        return { ...current, content: { ...current.content, [id]: { ...entry, fields } } }
      })
    }
    return <Rows title={developer || creator ? 'Add form field' : 'Add booking field'} cap={16} items={bookingFields(value)} change={edit}
      fresh={() => ({ ...makeBookingField('field-' + crypto.randomUUID().slice(0, 12), 'text', 'New field'), required: false })}
      active={active} label={(field, index) => field.label || 'Field ' + (index + 1)}>
      {(field, save) => <>
        <FieldControls field={field} labelLimit={160} maxLimit={2000} maxOptions={16} change={(patch) => save((item) => ({ ...item, ...patch }))} />
        {field.type === 'radio' && !creator && <label className="structure-field">Choice layout
          <select value={field.presentation ?? 'standard'} onChange={(event) => {
            const presentation = event.target.value as BookingField['presentation']
            save((item) => ({ ...item, presentation }))
          }}>
            <option value="standard">Radio choices</option><option value="service">Service cards</option><option value="slot">Time chips</option>
          </select>
        </label>}
        {['radio', 'select'].includes(field.type) && <Lines label="Unavailable options" value={field.unavailable ?? []} limit={16}
          change={(unavailable) => save((item) => ({ ...item, unavailable }))} />}
      </>}
    </Rows>
  }
  function content({ id, kind: candidate, binding }: ElementEntry) {
    if (binding?.startsWith('booking-field:')) {
      const [, owner, field] = binding.split(':')
      return fieldEditor(owner, field)
    }
    if (binding?.startsWith('photo-action:')) {
      const owner = binding.slice('photo-action:'.length)
      const value = photography.content[owner]
      return <><Input label="Button label" value={value?.action ?? ''} limit={160} change={(action) => patchContent(owner, { action })} />
        <Input label="HTTPS link or section anchor" value={value?.url ?? ''} limit={1200} change={(url) => patchContent(owner, { url })} /></>
    }
    if (binding?.startsWith('developer-copy:')) {
      const owner = binding.slice('developer-copy:'.length)
      const value = photography.content[owner]
      return <><Input label="Email to copy" value={value?.email ?? ''} limit={150} change={(email) => patchContent(owner, { email })} />
        <Input label="Copy button label" value={value?.category ?? 'Copy email'} limit={160} change={(category) => patchContent(owner, { category })} /></>
    }
    const kind = kinds.find((key) => key === candidate)
    if (!kind) return null
    const node = photography.insertedElements.find((item) => item.id === id)
    const parent = photography.insertedElements.find((item) => item.id === (node?.parent ?? node?.placement?.target))
    const saved = photography.content[id]
    const value = { ...defaults[kind], ...saved }
    const patch = (change: Partial<PhotoContent>) => patchContent(id, change)
    if (creator) return <CreatorContentControls kind={kind as CreatorKind} value={value} patch={patch}
      siteName={props.siteName} rename={props.rename} notice={props.notice} fields={kind === 'FORM6' ? fieldEditor(id) : undefined}
      pages={props.pages} mint={props.page.design?.creatorTheme === 'mint'}
      posts={kind === 'BTN9' ? photography.insertedElements.flatMap((post) => {
        const article = photography.content[post.id]
        return post.page === props.page.id && post.kind === 'CARD9' && article?.body && !article.url && !article.destinationPage &&
          !photography.elementEdits?.[post.id]?.hidden && !photography.elementEdits?.[post.id]?.removed
          ? [{ id: post.id, title: article.title || 'Untitled post' }] : []
      }) : []} />
    if (developer) return <DeveloperContentControls kind={kind} value={value} patch={patch} siteName={props.siteName}
      rename={props.rename} notice={props.notice} fields={kind === 'FORM1' ? fieldEditor(id) : undefined} samples={developerSamples} pages={props.pages} />
    function text(key: keyof Pick<PhotoContent, 'title' | 'text' | 'category' | 'location' | 'action' | 'url' |
      'price' | 'email' | 'endpoint' | 'emptyMessage' | 'success' | 'error'>, label: string, limit = 160, lines = false) {
      return <Input key={key} label={label} value={value[key] ?? ''} change={(next) => patch({ [key]: next })} limit={limit} lines={lines} />
    }
    const photo = kind === 'IMG5' || kind === 'IMG8'
    const tier = value.tier ?? parent?.kind === 'PRC1'
    const linkedName = kind === 'IMG5' && (value.useStudioName ?? value.title === '@studio')
    const switchSetting = (key: keyof Pick<PhotoContent, 'filterMotion' | 'lightboxMotion' | 'magnifier' | 'zoom' | 'captionMotion' | 'revealWords' | 'menuMotion'>, label: string) =>
      <label className="check-control"><input type="checkbox" checked={value[key] !== false}
        onChange={(event) => patch({ [key]: event.target.checked })} /> {label}</label>
    return <>
      {['HERO6', 'NAV5', 'FOOT8'].includes(kind) &&
        <Input label="Studio name" value={props.siteName} change={props.rename} limit={100} />}
      {kind !== 'HERO6' && kind !== 'FOOT8' && kind !== 'TEXT1' && !linkedName && text('title', kind === 'NAV5' ? 'Menu button label' : kind === 'BTN4' ? 'Button label' : 'Title')}
      {['TEXT1', 'GRID4', 'GRID5', 'IMG5', 'PRC1', 'TST4', 'FORM7', 'FOOT8'].includes(kind) &&
        text('text', kind === 'TST4' ? 'Quote' : 'Text', 1200, true)}
      {kind === 'NAV5' && <>{text('action', 'Close button label')}{switchSetting('menuMotion', 'Animate the menu opening')}
        <Numeric label="Menu reveal (ms)" min={100} max={2000} value={value.transitionMs ?? 400} change={(transitionMs) => patch({ transitionMs })} /></>}
      {['NAV5', 'FOOT8'].includes(kind) && text('email', 'Contact email', 150)}
      {kind === 'GRID5' && <>{text('action', 'All photos label')}{text('emptyMessage', 'Empty gallery message')}
        {switchSetting('filterMotion', 'Animate filter changes')}
        <Numeric label="Filter transition (ms)" min={100} max={2000} value={value.transitionMs ?? 250} change={(transitionMs) => patch({ transitionMs })} /></>}
      {kind === 'CAR5' && <>{switchSetting('zoom', 'Slow image zoom')}{switchSetting('captionMotion', 'Animate slide captions')}
        <Numeric label="Slide fade (ms)" min={100} max={2000} value={value.transitionMs ?? 800} change={(transitionMs) => patch({ transitionMs })} /></>}
      {kind === 'BTN4' && text('url', 'HTTPS link or section anchor', 1200)}
      {photo && <>
        {text('category', 'Category')}{text('location', 'Location')}
        {kind === 'IMG5' && <label className="check-control"><input type="checkbox" checked={linkedName}
          onChange={(event) => patch({ useStudioName: event.target.checked, ...(value.title === '@studio' || !value.title ? { title: props.siteName } : {}) })} /> Use studio name as title</label>}
        {kind === 'IMG8' && <>
          <label className="structure-field">Gallery caption<select value={value.captionMode ?? 'on-interaction'} onChange={(event) =>
            patch({ captionMode: event.target.value as PhotoContent['captionMode'] })}>
            <option value="on-interaction">On hover or focus</option><option value="always">Always visible</option><option value="hidden">In lightbox only</option>
          </select></label>
          {switchSetting('magnifier', 'Show enlarge icon')}{switchSetting('captionMotion', 'Fade gallery captions')}
          {switchSetting('lightboxMotion', 'Animate opening the lightbox')}
          <Numeric label="Lightbox opening (ms)" min={100} max={2000} value={value.transitionMs ?? 280} change={(transitionMs) => patch({ transitionMs })} />
        </>}
        <label className="structure-field">Sample image<select value={value.media?.image ? 'upload' : saved?.usePlaceholder ? '' : value.sample ?? ''}
          onChange={(event) => {
            const key = photoSamples.find((sample) => sample === event.target.value)
            patch({ sample: key, usePlaceholder: !key, media: { alt: value.media?.alt || (key ? `Sample ${key} photograph` : ''), position: value.media?.position ?? 50 } })
          }}>
          <option value="">Placeholder</option>
          {value.media?.image && <option value="upload">Uploaded photo</option>}
          {photoSamples.map((sample) => <option value={sample} key={sample}>{sample}</option>)}
        </select></label>
        <ImageFields label="Photograph" value={value.media ?? { alt: '', position: 50 }} error={props.notice}
          external={{ url: value.externalImageUrl, change: (externalImageUrl) => patch({ externalImageUrl }) }}
          change={(media) => patch({ media: { alt: '', position: 50, ...value.media, ...media },
            ...('image' in media && !media.image ? { usePlaceholder: true } : {}) })} />
      </>}
      {kind === 'GRID2' && <Numeric label="Desktop columns" value={photography.elementEdits?.[id]?.columns ?? 3} min={2} max={4}
        change={(columns) => update((current) => ({ ...current, elementEdits: { ...current.elementEdits, [id]: { ...current.elementEdits?.[id], columns } } }))} />}
      {kind === 'PRC1' && <>
        <label className="check-control"><input type="checkbox" checked={!!tier} onChange={(event) => patch({ tier: event.target.checked })} /> Display as a single pricing card</label>
        {tier && <>{text('price', 'Price label')}<Lines label="Package details" value={value.details ?? []} limit={12} change={(details) => patch({ details })} />
          <label className="check-control"><input type="checkbox" checked={!!value.featured} onChange={(event) => patch({ featured: event.target.checked })} /> Highlight this package</label></>}
      </>}
      {kind === 'TST4' && <>{text('location', 'Attribution note')}{switchSetting('revealWords', 'Reveal quote word by word')}
        <Numeric label="Word delay (ms)" min={0} max={200} value={value.revealDelay ?? 48} change={(revealDelay) => patch({ revealDelay })} /></>}
      {kind === 'FORM7' && <>
        {text('endpoint', 'Form HTTPS endpoint', 1200)}{text('action', 'Submit label')}
        {fieldEditor(id)}
        {text('success', 'Success message')}{text('error', 'Error message')}
      </>}
    </>
  }
  return <ElementInspector {...props} customOnly creator={creator} kinds={kinds} customContent={(entry) => {
    const saved = photography.content[entry.id]
    return <>{saved && <SiteBindingsControls value={saved.siteBindings} fields={[
      ...(!saved.useStudioName && ['HEAD1','HERO1','IMG5'].includes(entry.kind) ? ['title' as const] : []),
      ...(['HEAD1','HERO1','TEXT1','FOOT8'].includes(entry.kind) ? ['text' as const] : []),
      ...(entry.kind.startsWith('IMG') || ['CARD9','CARD12'].includes(entry.kind) ? ['media' as const] : []),
      ...(entry.kind.startsWith('BTN') && !saved.destinationPage ? ['url' as const] : []),
      ...(['NAV5','FOOT8'].includes(entry.kind) ? ['email' as const] : []),
      ...(['IMG5','IMG8'].includes(entry.kind) ? ['location' as const] : []),
    ]} change={(siteBindings) => patchContent(entry.id, { siteBindings })} />}{content(entry)}</>
  }}
    portfolio={{ ...portfolioDefaults, insertedElements: photography.insertedElements, elementEdits: photography.elementEdits }}
    commit={(change, operation) => update((current) => {
      const next = change({ ...portfolioDefaults, insertedElements: current.insertedElements, elementEdits: current.elementEdits })
      let nodes = next.insertedElements ?? []
      let edits = next.elementEdits ?? {}
      const values = { ...current.content }
      if (operation?.action === 'remove') {
        const family = descendants(current.insertedElements, operation.id)
        nodes = nodes.filter(({ id }) => !family.has(id))
        edits = Object.fromEntries(Object.entries(edits).filter(([id]) => !family.has(id)))
        for (const id of family) delete values[id]
      }
      if (operation?.action === 'insert' && operation.duplicate) {
        const origin = operation.duplicate.id
        const owner = operation.duplicate.binding?.startsWith('photo-action:') ? operation.duplicate.binding.slice('photo-action:'.length) : undefined
        if (owner) values[operation.id] = { title: values[owner]?.action, url: values[owner]?.url }
        const family = descendants(current.insertedElements, origin)
        if (nodes.length + family.size - 1 > 100) return current
        const ids = new Map([[origin, operation.id]])
        for (const id of family) if (id !== origin) ids.set(id, 'element-' + crypto.randomUUID().slice(0, 18))
        const destination = nodes.find(({ id }) => id === operation.id)
        for (const node of current.insertedElements) {
          const id = ids.get(node.id)
          if (!id) continue
          if (values[node.id]) {
            values[id] = structuredClone(values[node.id])
            const target = values[id].dialogTarget
            if (target && ids.has(target)) values[id].dialogTarget = ids.get(target)
          }
          if (node.id === origin) continue
          const placement = node.placement
          const parent = node.parent && ids.get(node.parent)
          nodes = [...nodes, { ...node, id, page: destination?.page ?? node.page, parent: parent || undefined,
            placement: placement && { ...placement, shared: destination?.placement?.shared, target: ids.get(placement.target) ?? operation.id } }]
          if (edits[node.id]) edits = { ...edits, [id]: { ...edits[node.id], anchor: undefined } }
        }
      }
      if (operation?.action === 'insert' && !operation.duplicate) {
        const root = nodes.find(({ id }) => id === operation.id)
        if (root) {
          const parent = nodes.find(({ id }) => id === (root.parent ?? (root.placement?.position === 'inside' ? root.placement.target : undefined)))
          if (root.kind === 'PRC1' && parent?.kind === 'PRC1') values[root.id] = { tier: true, title: 'New package' }
          if (developer && root.kind === 'INFO3' && parent?.kind === 'INFO3') values[root.id] = { title: 'New statistic', figure: 0 }
          if (developer && root.kind === 'INFO4' && parent?.kind === 'INFO4') values[root.id] = { title: 'New role', tier: true }
          let current = root
          while (nodes.length < 100 && !values[current.id]?.tier && values[current.id]?.figure === undefined) {
            const child = creator ? creatorStarter[current.kind as CreatorKind] : developer ? developerStarter[current.kind] : starterChild[current.kind as PhotoKind]
            if (!child) break
            const id = 'element-' + crypto.randomUUID().slice(0, 18)
            const relation = root.placement?.shared ? { placement: { target: current.id, position: 'inside' as const, shared: true } } : { parent: current.id }
            current = { id, kind: child.kind, page: root.page, ...relation }
            nodes = [...nodes, current]
            if (child.content) values[id] = child.content
          }
        }
      }
      return { ...current, insertedElements: nodes, elementEdits: edits, content: values }
    })} />
}
