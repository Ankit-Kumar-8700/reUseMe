import { useId, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Copy, MousePointer2, Palette, Plus, SquareDashed, Trash2, Type, Wand2 } from 'lucide-react'
import {
  defaultElementText, elementSlots, inlineKinds, navbarPhoneBreakpoint, portfolioInsertableKinds,
  type ElementEntry, type ElementOptions, type ElementPlacement, type InsertableKind, type LayoutDevice,
} from '../catalog/elements/model'
import { portfolioContentSchema, type Portfolio, type PortfolioContent } from '../catalog/portfolio/model'
import { reorder, type SitePage } from '../project/layout'
import { ImageFields, Input, Lines, PortfolioEditor } from './portfolio-editor'
import { InteractionEditor } from './interaction-editor'
import { LayoutEditor, NavbarModes, Numeric } from './layout-editor'
import { ElementLibrary, elementName } from './element-library'
import { AnimationEditor, type MotionSettings } from './animation-editor'
import { useStudioText } from './studio-language'

const styleKeys = ['padding','margin','radius','opacity','fontSize','weight','lineHeight','letterSpacing','font','textCase',
  'backdrop','align','color','background','border','shadow','borderWidth','borderStyle','hover','stateStyles','imageLook','fit','ratio','button'] as const
type CopiedStyle = Pick<ElementOptions, typeof styleKeys[number]>

type Commit = (update: (value: Portfolio) => Portfolio, operation?:
  { action: 'insert'; id: string; kind: InsertableKind; duplicate?: ElementEntry } | { action: 'remove'; id: string }) => void
const editableText = [
  'heroLead', 'pitch', 'available', 'experience', 'workLabel', 'cvLabel', 'navWork', 'navAbout', 'navContact', 'hireLabel',
  'workTitle', 'workIntro', 'aboutTitle', 'story', 'interests', 'praiseTitle', 'contactTitle', 'invitation', 'email', 'submitLabel',
] as const
const bindingGroup: Record<string, string> = {
  navigation: 'navigation', socials: 'socials', roles: 'hero', skills: 'skills', projects: 'work', timeline: 'about',
  quotes: 'praise', fields: 'contact', hero: 'hero',
}
const variantNames: Partial<Record<InsertableKind, string>> = {
  NAV3: 'navigation', HERO1: 'hero', FOOT4: 'footer',
  TEXT5: 'hero', CAR6: 'skills', GRID3: 'work', CARD3: 'work', INFO4: 'about', TST1: 'praise', FORM3: 'contact',
}
const independentKinds = new Set(Object.keys(variantNames))
const inspectorTabs = [
  { id: 'content', label: 'Content', icon: Type },
  { id: 'layout', label: 'Layout', icon: SquareDashed },
  { id: 'style', label: 'Style', icon: Palette },
  { id: 'animation', label: 'Animation', icon: Wand2 },
  { id: 'actions', label: 'Actions', icon: MousePointer2 },
] as const

function ElementAppearance({ options, patch, notice, creator }: {
  creator?: boolean
  options: ElementOptions; patch: (next: Partial<ElementOptions>) => void; notice: (message: string) => void
}) {
  const gradient = options.backdrop?.mode === 'gradient' ? options.backdrop : { mode: 'gradient' as const, start: '#ff8a65', end: '#7e57c2', angle: 120 }
  const image = options.backdrop?.mode === 'image' ? options.backdrop : { mode: 'image' as const, media: { alt: '', position: 50 }, fit: 'cover' as const }
  return <>
    <div className="element-two-columns">
      <label className="structure-field">Element font<select value={options.font ?? ''} onChange={(event) =>
        patch({ font: (event.target.value || undefined) as ElementOptions['font'] })}>
        <option value="">Use page font</option>{creator && <option value="poppins">Poppins</option>}<option value="system">System sans serif</option>
        <option value="serif">Georgia</option><option value="mono">Monospace</option>
      </select></label>
      <label className="structure-field">Text case<select value={options.textCase ?? ''} onChange={(event) =>
        patch({ textCase: (event.target.value || undefined) as ElementOptions['textCase'] })}>
        <option value="">Default</option><option value="none">As typed</option><option value="uppercase">Uppercase</option>
        <option value="lowercase">Lowercase</option><option value="capitalize">Capitalize each word</option>
      </select></label>
      <label className="structure-field">Background layer<select value={options.backdrop?.mode ?? ''} onChange={(event) =>
        patch({ backdrop: event.target.value === 'gradient' ? gradient : event.target.value === 'image' ? image : undefined })}>
        <option value="">Default or solid color</option><option value="gradient">Gradient</option><option value="image">Image</option>
      </select></label>
    </div>
    {options.backdrop?.mode === 'gradient' && <div className="element-two-columns">
      {(['start', 'end'] as const).map((key) => <label className="structure-field" key={key}>Gradient {key}
        <input type="color" value={gradient[key]} onChange={(event) => patch({ backdrop: { ...gradient, [key]: event.target.value } })} />
      </label>)}
      <Numeric label="Gradient angle (degrees)" value={gradient.angle} min={0} max={360}
        change={(angle) => patch({ backdrop: { ...gradient, angle: angle ?? 120 } })} />
    </div>}
    {options.backdrop?.mode === 'image' && <>
      <ImageFields label="Background image" decorative value={image.media} error={notice}
        change={(media) => patch({ backdrop: { ...image, media: { ...image.media, ...media } } })} />
      <label className="structure-field">Background image fit<select value={image.fit} onChange={(event) =>
        patch({ backdrop: { ...image, fit: event.target.value as typeof image.fit } })}>
        <option value="cover">Fill area</option><option value="contain">Keep whole image visible</option><option value="auto">Original size</option>
      </select></label>
    </>}
  </>
}

export function ElementInspector({ portfolio, entries, selected, choose, page, pages, commit, notice, siteName, rename, device, chooseDevice,
  customContent, customLayout, customAnimation, addCombination, kinds = portfolioInsertableKinds, prepareDuplicate, moveSection, approveRemove, customOnly, creator, blank = false, limit = 100 }: {
  portfolio: Portfolio; entries: ElementEntry[]; selected?: string; choose: (id: string, scroll?: boolean) => void
  page: SitePage; pages: SitePage[]; commit: Commit; notice: (text: string) => void; siteName: string; rename: (value: string) => void
  device: LayoutDevice; chooseDevice: (device: LayoutDevice) => void
  customContent?: (entry: ElementEntry) => ReactNode
  customLayout?: (entry: ElementEntry) => ReactNode
  customAnimation?: (entry: ElementEntry) => ReactNode
  addCombination?: () => void
  kinds?: readonly InsertableKind[]
  prepareDuplicate?: (entry: ElementEntry) => Partial<ElementOptions>
  moveSection?: (entry: ElementEntry, direction: number) => void
  approveRemove?: (id: string) => boolean
  customOnly?: boolean
  creator?: boolean
  blank?: boolean
  limit?: number
}) {
  const [libraryOpen, setLibraryOpen] = useState(false)
  const t = useStudioText()
  const [tab, setTab] = useState<{ owner: string; id: typeof inspectorTabs[number]['id'] }>()
  const tabsId = useId()
  const item = entries.find(({ id }) => id === selected)
  const edits = portfolio.elementEdits ?? {}
  const options = item ? edits[item.id] ?? {} : {}
  const [motionClipboard, setMotionClipboard] = useState<MotionSettings>()
  const [styleClipboard, setStyleClipboard] = useState<CopiedStyle>()
  const added = portfolio.insertedElements ?? []
  const addition = item && added.find(({ id }) => id === item.id)
  const owner = item?.owner ?? addition?.id
  const binding = item?.binding
  const model = owner ? portfolio.elementContent?.[owner] ?? portfolio : portfolio
  const section = portfolio.sections.find(({ key }) => key === item?.group)
  const locked = !!options.locked || !!section?.locked || ancestorLocked(item?.parent)
  const ownLockOnly = !!options.locked && !section?.locked && !ancestorLocked(item?.parent)
  const ancestors: ElementEntry[] = []
  for (let entry = item; entry && !ancestors.includes(entry); entry = entries.find(({ id }) => id === entry?.parent)) ancestors.push(entry)
  const shared = ancestors.some(({ id }) => ['nav', 'footer', 'cv-profile', 'photo-navigation', 'photo-footer', 'developer-navigation', 'developer-footer', 'creator-navigation', 'creator-footer'].includes(id))
  function slotsFor(kind: InsertableKind) {
    return locked ? [] : ancestors.flatMap(({ id }) => elementSlots[id] ?? [])
      .filter((slot) => !slot.inline || inlineKinds.has(kind))
  }
  function nestedForm(next: InsertableKind, inside: boolean) {
    if (blank) return next.startsWith('FORM') && (inside ? ancestors : ancestors.slice(1)).some(({ kind }) => kind.startsWith('FORM'))
    return (inside ? ancestors : ancestors.slice(1)).some((entry) =>
      (next === 'FORM1' && (entry.binding === 'fields' || entry.kind === 'FORM1')) || (next === 'FORM7' && entry.kind === 'FORM7') ||
      (next === 'FORM6' && entry.kind === 'FORM6'))
  }
  function placementsFor(kind: InsertableKind) {
    const locations: { value: string; label: string }[] = [{ value: 'page', label: 'On this page' }]
    if (!item || locked) return locations
    const compatible = !shared || inlineKinds.has(kind) || !!customContent
    if (compatible && item.canContain && !nestedForm(kind, true)) locations.push({ value: 'inside', label: 'Inside selection' })
    if (compatible && item.canPlaceBeside && !nestedForm(kind, false)) locations.push(
      { value: 'above', label: 'Above selection' }, { value: 'below', label: 'Below selection' },
      { value: 'left', label: 'Left of selection' }, { value: 'right', label: 'Right of selection' },
    )
    if (item.group && !customContent && !nestedForm(kind, true)) locations.push({ value: 'section', label: 'Inside selected section' })
    for (const { id, label } of slotsFor(kind)) if (!nestedForm(kind, true)) locations.push({ value: id, label })
    return locations
  }

  function ancestorLocked(parent?: string) {
    const seen = new Set<string>()
    for (let ancestor = parent; ancestor; ancestor = entries.find(({ id }) => id === ancestor)?.parent) {
      if (seen.has(ancestor)) break
      seen.add(ancestor)
      if (edits[ancestor]?.locked) return true
    }
    return false
  }

  function patch(update: Partial<ElementOptions>) {
    if (!item) return
    commit((current) => ({ ...current, elementEdits: {
      ...current.elementEdits, [item.id]: { ...current.elementEdits?.[item.id], ...update },
    } }))
  }

  function editContent(update: (value: PortfolioContent) => PortfolioContent) {
    if (!owner) {
      commit((current) => ({ ...current, ...update(current) }))
      return
    }
    commit((current) => {
      const source = current.elementContent?.[owner] ?? portfolioContentSchema.parse(portfolioContentOnly(current))
      return { ...current, elementContent: { ...current.elementContent, [owner]: update(source) } }
    })
  }

  function insert(next: InsertableKind, clone = false, requested = 'page') {
    if (added.length >= limit) return
    const id = 'element-' + crypto.randomUUID().replaceAll('-', '').slice(0, 16)
    const desired = clone && item?.canPlaceBeside ? 'below' : requested
    const position = placementsFor(next).some(({ value }) => value === desired) ? desired : 'page'
    const insideSlot = slotsFor(next).find((slot) => slot.id === position)
    const target: ElementPlacement | undefined = insideSlot && !clone
      ? { target: insideSlot.id, position: 'inside', shared }
      : item && ['left', 'right', 'above', 'below', 'inside'].includes(position)
        ? { target: item.id, position: position as ElementPlacement['position'], shared } : undefined
    const parent = !target && (position === 'section' || clone) && item?.group && !locked ? item.group : undefined
    const settings: ElementOptions = clone ? { ...options, locked: undefined, hidden: undefined, removed: undefined, anchor: undefined } : {}
    if (clone && customContent && item) Object.assign(settings, prepareDuplicate?.(item))
    if (clone && !customContent && binding && editableText.some((key) => key === binding)) {
      settings.text = model[binding as typeof editableText[number]]
    }
    if (clone && !customContent && (binding === 'portrait' || binding === 'aboutPhoto')) settings.image = model[binding]
    const source = !customContent && independentKinds.has(next) ? structuredClone(portfolioContentOnly(model)) : undefined
    if (source && clone && next === 'CARD3' && binding?.startsWith('project:')) {
      source.projects = source.projects.filter(({ id }) => id === binding.slice(8))
    }
    if (source && clone && next === 'INFO4' && binding?.startsWith('step:')) source.timeline = source.timeline.slice(Number(binding.slice(5)), Number(binding.slice(5)) + 1)
    if (source && clone && next === 'TST1' && binding?.startsWith('quote:')) source.quotes = source.quotes.slice(Number(binding.slice(6)), Number(binding.slice(6)) + 1)
    commit((current) => ({
      ...current,
      insertedElements: [...(current.insertedElements ?? []), { id, kind: next, page: page.id, parent, placement: target }],
      elementEdits: { ...current.elementEdits, [id]: settings },
      ...(source ? { elementContent: { ...current.elementContent, [id]: source } } : {}),
    }), { action: 'insert', id, kind: next, duplicate: clone ? item : undefined })
    choose(id, true)
  }

  function remove() {
    if (!item || locked || approveRemove?.(item.id) === false) return
    if (!addition) {
      patch({ removed: true })
    } else {
      commit((current) => {
        const content = { ...current.elementContent }
        delete content[addition.id]
        const nextEdits = Object.fromEntries(Object.entries(current.elementEdits ?? {})
          .filter(([id]) => id !== addition.id && !id.startsWith(addition.id + '-')))
        return {
          ...current, insertedElements: (current.insertedElements ?? []).filter(({ id }) => id !== addition.id),
          elementContent: content, elementEdits: nextEdits,
        }
      }, { action: 'remove', id: addition.id })
    }
    choose(item.parent ?? '')
  }

  function move(direction: number) {
    if (!item || locked) return
    if (addition) {
      const adjacent = added.filter(({ page: id, parent, placement }) =>
        (id === addition.page || (placement?.shared && addition.placement?.shared)) && parent === addition.parent &&
        placement?.target === addition.placement?.target && placement?.position === addition.placement?.position)
      const neighbor = adjacent[adjacent.indexOf(addition) + direction]
      if (neighbor && !edits[neighbor.id]?.locked) commit((current) => ({
        ...current, insertedElements: reorder(added, added.indexOf(addition), added.indexOf(neighbor)),
      }))
    } else if (item.id.startsWith('section-') && moveSection) {
      moveSection(item, direction)
    } else if (item.id.startsWith('section-') && section) {
      const index = portfolio.sections.indexOf(section)
      const to = index + direction
      const neighbor = portfolio.sections[to]
      if (neighbor && !neighbor.locked && !edits['section-' + neighbor.key]?.locked) {
        commit((current) => ({ ...current, sections: reorder(current.sections, index, to) }))
      }
    }
  }

  const focus = item && (bindingGroup[binding ?? ''] ?? (
    binding?.startsWith('field:') ? 'contact' : binding?.startsWith('project:') ? 'work' : item.group ?? (addition ? variantNames[addition.kind] : undefined)
  ))
  const textKey = editableText.find((key) => key === binding)
  const directImage = binding === 'portrait' || binding === 'aboutPhoto'
  const coverId = binding?.startsWith('cover:') ? binding.slice(6) : undefined
  const cover = coverId ? model.projects.find(({ id }) => id === coverId) : undefined
  const simpleText = addition && Object.hasOwn(defaultElementText, addition.kind)
    ? defaultElementText[addition.kind as keyof typeof defaultElementText] : undefined
  const stepIndex = binding?.startsWith('step:') ? Number(binding.slice(5)) : -1
  const quoteIndex = binding?.startsWith('quote:') ? Number(binding.slice(6)) : -1
  const step = model.timeline[stepIndex]
  const quote = model.quotes[quoteIndex]
  const button = item?.kind.startsWith('BTN') || item?.kind === 'UTL2' || (blank && item?.kind === 'UTL8')
  const picture = item?.kind.startsWith('IMG') || ['HERO2', 'HERO3', 'CARD1', 'CARD3', 'CARD4', 'CARD5', 'CARD6', 'CARD7', 'CARD9', 'CARD12', 'TST1', 'TST5'].includes(item?.kind ?? '')
  const duplicateKind = item && kinds.find((value) => value === item.kind)
  const removed = Object.entries(edits).filter(([, value]) => value.removed)
  const activeTab = tab && tab.owner === item?.id ? tab.id : 'content'
  const pane = (id: typeof inspectorTabs[number]['id']) => ({
    className: 'inspector-pane',
    id: `${tabsId}-panel-${id}`,
    role: 'tabpanel',
    'aria-labelledby': `${tabsId}-tab-${id}`,
    hidden: activeTab !== id,
  })

  return <div className="element-inspector">
    <div className="element-add-actions">
      <button className="button primary-button" aria-haspopup="dialog" disabled={added.length >= limit} type="button"
        onClick={() => setLibraryOpen(true)}><Plus size={17} /> {t('Add element')}</button>
      {addCombination && <button type="button" className="button secondary-button" aria-haspopup="dialog" onClick={addCombination}>{t('Use a combination')}</button>}
    </div>
    {libraryOpen && <ElementLibrary kinds={kinds} selection={item?.label} placements={placementsFor}
      close={() => setLibraryOpen(false)} add={(kind, position) => insert(kind, false, position)} />}
    {entries.length > 0 && <label className="structure-field">{t('Selected element')}<select aria-label={t('Selected element')} value={item?.id ?? ''} onChange={(event) => choose(event.target.value, true)}>
      <option value="">{t('Choose an element')}</option>
      {entries.map((entry) => <option key={entry.id} value={entry.id}>
        {entry.parent ? '↳ ' : ''}{entry.label === entry.kind ? elementName(entry.kind) : entry.label}
      </option>)}
    </select></label>}
    {!item && <p className="panel-help inspector-empty">{t(entries.length ? 'Select an element on the page to edit it.' : 'Add your first element to start building this page.')}</p>}
    {item && <section className="element-properties" key={item.id}>
      {locked && <label className="check-control"><input type="checkbox" checked={options.locked ?? false} disabled={!ownLockOnly}
        onChange={(event) => patch({ locked: event.target.checked })} /> {ownLockOnly ? 'Locked. Uncheck to edit.' : 'This element is locked by its parent.'}</label>}
      <fieldset disabled={locked} className="element-edit-fields">
        <div className="element-commands">
          <div className="manager-actions">
            <button type="button" aria-label="Move element up" className="icon-button" disabled={!addition && !item.id.startsWith('section-')} onClick={() => move(-1)}><ArrowUp size={15} /></button>
            <button type="button" aria-label="Move element down" className="icon-button" disabled={!addition && !item.id.startsWith('section-')} onClick={() => move(1)}><ArrowDown size={15} /></button>
            <button type="button" aria-label="Duplicate element" className="icon-button" disabled={!duplicateKind} onClick={() => duplicateKind && insert(duplicateKind, true)}><Copy size={15} /></button>
            <button type="button" aria-label="Delete element" className="icon-button danger" onClick={remove}><Trash2 size={15} /></button>
          </div>
        </div>
        <div className="inspector-tabs" role="tablist" aria-label="Element settings">
          {inspectorTabs.map(({ id, label, icon: Icon }, index) =>
            <button key={id} type="button" role="tab" id={`${tabsId}-tab-${id}`} aria-controls={`${tabsId}-panel-${id}`}
              aria-selected={activeTab === id} tabIndex={activeTab === id ? 0 : -1} onClick={() => setTab({ owner: item.id, id })}
              onKeyDown={(event) => {
                const next = ({ ArrowRight: (index + 1) % inspectorTabs.length,
                  ArrowLeft: (index + inspectorTabs.length - 1) % inspectorTabs.length, Home: 0, End: inspectorTabs.length - 1 })[event.key]
                if (next === undefined) return
                event.preventDefault()
                const nextId = inspectorTabs[next].id
                setTab({ owner: item.id, id: nextId })
                document.getElementById(`${tabsId}-tab-${nextId}`)?.focus()
              }}><Icon size={16} />{t(label)}</button>)}
        </div>
        <div {...pane('content')}>
        {customContent?.(item)}
        {!customContent && <>
        {textKey && <Input label={(button ? 'Button label' : textKey === 'email' ? 'Email' : 'Text')} value={model[textKey]} limit={textKey === 'email' ? 150 : ['pitch', 'workIntro', 'story', 'invitation'].includes(textKey) ? 1200 : 120}
          lines={['pitch', 'workIntro', 'story', 'invitation'].includes(textKey)} change={(value) => editContent((source) => ({ ...source, [textKey]: value }))} />}
        {binding === 'site-name' && <Input label="Site name" value={siteName} change={rename} limit={100} />}
        {binding === 'cvLabel' && <Input label="CV HTTPS URL" value={model.cvUrl} limit={1200} change={(cvUrl) => editContent((source) => ({ ...source, cvUrl }))} />}
        {(binding === 'roles' || binding === 'skills') && <Lines label={binding === 'roles' ? 'Roles' : 'Skills'} value={model[binding]}
          limit={binding === 'roles' ? 8 : 16} change={(list) => editContent((source) => ({ ...source, [binding]: list }))} />}
        {directImage && <ImageFields label={binding === 'portrait' ? 'Hero portrait' : 'About photo'} value={model[binding]} error={notice}
          change={(next) => editContent((source) => ({ ...source, [binding]: { ...source[binding], ...next } }))} />}
        {cover && <ImageFields label="Project cover" value={cover.media} error={notice} change={(next) => editContent((source) => ({
          ...source, projects: source.projects.map((project) => project.id === cover.id ? { ...project, media: { ...project.media, ...next } } : project),
        }))} />}
        {simpleText && <Input label={button ? 'Button label' : 'Text'} value={options.text ?? simpleText} limit={1200}
          lines={addition?.kind === 'TEXT1'} change={(text) => patch({ text })} />}
        {step && (['date', 'title', 'description'] as const).map((key) => <Input key={key}
          label={key[0].toUpperCase() + key.slice(1)} value={step[key]} lines={key === 'description'} limit={key === 'description' ? 1200 : 120}
          change={(value) => editContent((source) => ({ ...source, timeline: source.timeline.map((entry, index) =>
            index === stepIndex ? { ...entry, [key]: value } : entry) }))} />)}
        {quote && (['quote', 'name', 'role'] as const).map((key) => <Input key={key}
          label={key[0].toUpperCase() + key.slice(1)} value={quote[key]} lines={key === 'quote'} limit={key === 'quote' ? 1200 : 120}
          change={(value) => editContent((source) => ({ ...source, quotes: source.quotes.map((entry, index) =>
            index === quoteIndex ? { ...entry, [key]: value } : entry) }))} />)}
        </>}
        {customContent && !customOnly && simpleText && <Input label={button ? 'Button label' : 'Text'} value={options.text ?? simpleText} limit={1200}
          lines={addition?.kind === 'TEXT1'} change={(value) => patch({ text: value })} />}
        {addition && picture && !customOnly && <ImageFields label="Image" value={options.image ?? { alt: 'Sample portrait', position: 50 }} error={notice}
          change={(next) => patch({ image: { alt: 'Sample portrait', position: 50, ...options.image, ...next } })} />}
        {!customContent && !textKey && !directImage && !cover && !simpleText && !step && !quote && !['site-name', 'roles', 'skills', 'back-to-top'].includes(binding ?? '') && focus &&
          <PortfolioEditor key={item.id} value={model} commit={editContent} error={notice} focus={focus}
            row={binding?.includes(':') ? binding.split(':')[1] : undefined} />}
        </div>
        <div {...pane('style')}>
        {button && <label className="structure-field">Button style<select value={options.button ?? ''} onChange={(event) => patch({ button: (event.target.value || undefined) as ElementOptions['button'] })}>
          <option value="">Catalog default</option><option value="gradient">Gradient glow</option><option value="outline">Outline trace</option><option value="arrow">Arrow link</option>
        </select></label>}
        {button && <label className="check-control"><input type="checkbox" checked={options.mobileWidth ?? false} onChange={(event) => patch({ mobileWidth: event.target.checked })} /> Full width on mobile</label>}
        {picture && <div className="element-two-columns">
          <label className="structure-field">Image fit<select value={options.fit ?? ''} onChange={(event) => patch({ fit: (event.target.value || undefined) as ElementOptions['fit'] })}>
            <option value="">Default</option><option value="cover">Cover</option><option value="contain">Contain</option><option value="fill">Fill</option></select></label>
          {item?.kind !== 'HERO2' && <label className="structure-field">Aspect ratio<select value={options.ratio ?? ''} onChange={(event) => patch({ ratio: (event.target.value || undefined) as ElementOptions['ratio'] })}>
            <option value="">Default</option>{['4/5', '4/3', '1/1', '16/9'].map((ratio) => <option key={ratio}>{ratio}</option>)}</select></label>}
        </div>}
        {picture && <details className="portfolio-group"><summary>Image appearance</summary>
          <Numeric label="Horizontal focus (%)" value={options.imageLook?.focalX} min={0} max={100}
            change={(focalX) => patch({ imageLook: { ...options.imageLook, focalX } })} />
          <Numeric label="Crop zoom (%)" value={options.imageLook?.zoom ?? 100} min={100} max={300}
            change={(zoom) => patch({ imageLook: { ...options.imageLook, zoom } })} />
          <Numeric label="Image rotation (degrees)" value={options.imageLook?.rotation ?? 0} min={-180} max={180}
            change={(rotation) => patch({ imageLook: { ...options.imageLook, rotation } })} />
          <label className="structure-field">Image mask<select value={options.imageLook?.mask ?? ''} onChange={(event) =>
            patch({ imageLook: { ...options.imageLook, mask: (event.target.value || undefined) as NonNullable<ElementOptions['imageLook']>['mask'] } })}>
            <option value="">Catalog default</option><option value="none">Rectangle</option><option value="soft">Rounded</option>
            <option value="circle">Circle</option><option value="arch">Arch</option>
          </select></label>
          <label className="structure-field">Image filter<select value={options.imageLook?.filter ?? ''} onChange={(event) =>
            patch({ imageLook: { ...options.imageLook, filter: (event.target.value || undefined) as NonNullable<ElementOptions['imageLook']>['filter'] } })}>
            <option value="">Default</option><option value="none">None</option><option value="grayscale">Grayscale</option><option value="warm">Warm</option><option value="vivid">Vivid</option>
          </select></label>
          <label className="check-control"><input type="checkbox" checked={!!options.imageLook?.tint} onChange={(event) =>
            patch({ imageLook: { ...options.imageLook, tint: event.target.checked ? '#251738' : undefined } })}/> Image overlay</label>
          {options.imageLook?.tint && <>
            <label className="structure-field">Overlay color<input type="color" value={options.imageLook.tint} onChange={(event) =>
              patch({ imageLook: { ...options.imageLook, tint: event.target.value } })}/></label>
            <Numeric label="Overlay opacity (%)" value={options.imageLook.opacity ?? 25} min={0} max={100}
              change={(opacity) => patch({ imageLook: { ...options.imageLook, opacity } })} />
          </>}
        </details>}
        <div className="element-settings-actions">
          <button type="button" className="button secondary-button" onClick={() =>
            setStyleClipboard(Object.fromEntries(styleKeys.map((key) => [key, options[key]])) as CopiedStyle)}>Copy style</button>
          <button type="button" className="button secondary-button" disabled={!styleClipboard} onClick={() =>
            styleClipboard && patch(styleClipboard)}>Paste style</button>
          <button type="button" className="inline-action" onClick={() =>
            patch(Object.fromEntries(styleKeys.map((key) => [key, undefined])))}>Reset style</button>
        </div>
        <details className="portfolio-group" open><summary>Colors & typography</summary>
          <div className="portfolio-colors">{(['color', 'background', 'border'] as const).map((key) => <label key={key} className="structure-field">
            {key === 'color' ? 'Text color' : key === 'background' ? 'Background color' : 'Border color'}
            <input type="color" value={options[key] ?? '#1c1b1a'} onChange={(event) => patch({ [key]: event.target.value })} />
          </label>)}</div>
          <button className="inline-action" type="button" onClick={() => patch({ color: undefined, background: undefined, border: undefined })}>Reset colors</button>
          <ElementAppearance creator={creator} options={options} patch={patch} notice={notice} />
        </details>
        <details className="portfolio-group"><summary>Borders & text details</summary>
          <div className="element-two-columns">
            {([
              ['layer', 'Layer order', -10, 20], ['radius', 'Corner radius (px)', 0, 120], ['opacity', 'Opacity (%)', 10, 100], ['borderWidth', 'Border thickness (px)', 0, 16],
            ] as const).map(([key, label, min, max]) => <Numeric key={key} label={label} min={min} max={max} value={options[key]} change={(value) => patch({ [key]: value })} />)}
            <label className="structure-field">Text alignment<select value={options.align ?? ''} onChange={(event) => patch({ align: (event.target.value || undefined) as ElementOptions['align'] })}>
              <option value="">Default</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
            </select></label>
            <label className="structure-field">Font weight<select value={options.weight ?? ''} onChange={(event) => patch({ weight: (event.target.value || undefined) as ElementOptions['weight'] })}>
              <option value="">Default</option>{['400', '500', '600', '700'].map((weight) => <option key={weight}>{weight}</option>)}
            </select></label>
            <Numeric label="Line height (×)" value={options.lineHeight} min={0.8} max={3} step={0.1} change={(lineHeight) => patch({ lineHeight })} />
            <Numeric label="Letter spacing (px)" value={options.letterSpacing} min={-3} max={12} step={0.1} change={(letterSpacing) => patch({ letterSpacing })} />
            <label className="structure-field">Border style<select value={options.borderStyle ?? ''} onChange={(event) => patch({ borderStyle: (event.target.value || undefined) as ElementOptions['borderStyle'] })}>
              <option value="">Default</option>{['none', 'solid', 'dashed', 'dotted'].map((style) => <option key={style}>{style}</option>)}
            </select></label>
            <label className="structure-field">Shadow<select value={options.shadow ?? ''} onChange={(event) => patch({ shadow: (event.target.value || undefined) as ElementOptions['shadow'] })}>
              <option value="">Default</option><option value="none">None</option><option value="soft">Soft</option><option value="raised">Raised</option>
            </select></label>
          </div>
        </details>
        </div>
        <div {...pane('animation')}>
          <AnimationEditor key={item.id} options={options} patch={patch} clipboard={motionClipboard} copy={setMotionClipboard}
            canContain={item.canContain} textMotion={/^(HEAD|TEXT)/.test(item.kind)} />
          {customAnimation?.(item)}
        {['CAR6', 'CAR5', 'CAR3', 'CAR2', 'CAR1', 'CAR7', 'CAR8', 'CAR9', 'CAR10', 'TST2', 'TST8'].includes(item.kind) && <>
          <label className="check-control"><input type="checkbox" checked={options.autoplay ?? (blank ? ['CAR6','CAR3','CAR1','CAR8','CAR10','TST2'].includes(item.kind) : item.kind !== 'CAR2')} onChange={(event) => patch({ autoplay: event.target.checked })} /> Autoplay</label>
          <label className="check-control"><input type="checkbox" checked={options.loop ?? true} onChange={(event) => patch({ loop: event.target.checked })} /> Loop</label>
          {item.kind === 'CAR6' ? (options.autoplay !== false
            ? <p className="panel-help">Autoplay includes a Pause button.</p>
            : <label className="check-control"><input type="checkbox" checked={options.controls ?? true}
              onChange={(event) => patch({ controls: event.target.checked })} /> Let visitors start playback</label>)
            : (blank || item.kind !== 'CAR2') && <label className="check-control"><input type="checkbox" checked={options.controls ?? true}
              onChange={(event) => patch({ controls: event.target.checked })} /> Manual play control</label>}
          <Numeric label="Cycle duration (seconds)" value={options.interval} placeholder={['CAR3','TST2'].includes(item.kind) ? '5' : 'Default'} min={3} max={120} change={(interval) => patch({ interval })} />
        </>}
        </div>
        <div {...pane('layout')}>
        {customLayout?.(item)}
        {!blank && ['CAR2', 'GRID1', 'GRID2', 'GRID3', 'GRID5'].includes(item.kind) && <Numeric
          label="Items per page or batch" value={options.pageSize} min={2} max={24} change={(pageSize) => patch({ pageSize })} />}
        {item.kind === 'GRID3' && <div className="element-two-columns">
          <Numeric label="Columns" value={options.columns} min={1} max={4} change={(columns) => patch({ columns })} />
        </div>}
        {(item.kind === 'NAV3' || item.kind === 'NAV1' || (blank && ['NAV2', 'NAV4', 'NAV5', 'NAV6', 'NAV8','NAV9','SIDE1'].includes(item.kind))) && <NavbarModes options={item.kind === 'NAV6' ? { ...options, navbar: { tablet: 'expanded', phone: 'expanded', ...options.navbar } } : options} patch={patch} developer={item.kind === 'NAV1'} customBreakpoints={blank} phoneDefault={navbarPhoneBreakpoint(item.kind)} fullscreen={blank && item.kind === 'NAV5'} />}
        {item.kind === 'NAV7' && <details className="portfolio-group"><summary>Mobile dock</summary>
          <Numeric label="Show at widths up to (px)" min={320} max={1023} value={options.navbar?.phoneMax}
            placeholder="639" change={(phoneMax) => patch({ navbar: { ...options.navbar, phoneMax } })} />
          <label className="structure-field">Dock position
            <select aria-label="Dock position" value={options.navbar?.sticky === false ? 'inline' : 'fixed'} onChange={(event) =>
              patch({ navbar: { ...options.navbar, sticky: event.target.value === 'fixed' } })}>
              <option value="fixed">Fixed at bottom</option><option value="inline">In page</option>
            </select>
          </label>
          <label className="structure-field">Dock surface
            <select aria-label="Dock surface" value={options.navbar?.transparent ? 'glass' : 'solid'} onChange={(event) =>
              patch({ navbar: { ...options.navbar, transparent: event.target.value === 'glass' } })}>
              <option value="solid">Solid</option><option value="glass">Frosted glass</option>
            </select>
          </label>
        </details>}
        {((item.kind.startsWith('NAV') && item.kind !== 'NAV7') || item.id === 'creator-navigation' || (blank && item.kind === 'SIDE1')) && <details className="portfolio-group"><summary>Navigation appearance</summary>
          {(['sticky', 'transparent'] as const).map((key) => <label key={key} className="structure-field">
            {key === 'sticky' ? 'Navigation position' : 'Navigation surface'}
            <select value={String(options.navbar?.[key] ?? '')} onChange={(event) =>
              patch({ navbar: { ...options.navbar, [key]: event.target.value === '' ? undefined : event.target.value === 'true' } })}>
              <option value="">Template default</option>
              <option value="true">{key === 'sticky' ? 'Stick to top' : 'Transparent'}</option>
              <option value="false">{key === 'sticky' ? 'Scroll with page' : 'Solid'}</option>
            </select>
          </label>)}
        </details>}
        <LayoutEditor options={options} canContain={!!item.canContain} patch={patch} device={device} chooseDevice={chooseDevice}
          editableOrder={item.parent !== undefined || !['nav','footer','cv-profile','photo-navigation','photo-footer','developer-navigation','developer-footer','creator-navigation','creator-footer'].includes(item.id)} />
        </div>
        <div {...pane('actions')}>
        <InteractionEditor options={options} patch={patch} pages={pages} actions={button && binding !== 'email' && binding !== 'submitLabel'}
          arrowControl={button} morphControl={button || /^NAV[1-689]$/.test(item.kind)}
          targets={blank ? entries.filter(({ id }) => id !== item.id && added.some((node) => node.id === id))
            .map(({ id, label }) => ({ id: edits[id]?.anchor || id, label })) : undefined} />
        <details className="portfolio-group"><summary>Visibility & advanced</summary>
          <label className="check-control"><input type="checkbox" checked={!options.hidden}
            onChange={(event) => patch({ hidden: !event.target.checked })} /> Show element</label>
          <label className="check-control"><input type="checkbox" checked={options.locked ?? false}
            onChange={(event) => patch({ locked: event.target.checked })} /> Lock element</label>
          <Input label="Anchor ID" value={options.anchor ?? ''} limit={65} change={(anchor) => patch({
            anchor: anchor.toLowerCase().replace(/^[^a-z]+/, '').replace(/[^a-z0-9-]/g, '') || undefined,
          })} />
          {(['desktop', 'tablet', 'mobile'] as const).map((key) => <label className="check-control" key={key}>
            <input type="checkbox" checked={options[key] !== false} onChange={(event) => patch({ [key]: event.target.checked })} /> Show on {key}
          </label>)}
        </details>
        </div>
      </fieldset>
    </section>}
    {removed.length > 0 && <details className="portfolio-group"><summary>Deleted template elements</summary>
      {removed.map(([id]) => <button key={id} type="button" className="inline-action" onClick={() => commit((current) => ({
        ...current, elementEdits: { ...current.elementEdits, [id]: { ...current.elementEdits?.[id], removed: undefined } },
      }))}>Restore {id.replaceAll('-', ' ')}</button>)}
    </details>}
  </div>
}

function portfolioContentOnly(portfolio: Portfolio) {
  const { insertedElements: _inserted, elementEdits: _edits, elementContent: _content, ...value } = portfolio
  return value
}

