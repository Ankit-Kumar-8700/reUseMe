import { useEffect, useRef, useState } from 'react'
import { AlignLeft, Check, ChevronDown, Columns2, GalleryHorizontal, Grid2X2, Heading, Image, LayoutPanelTop,
  Link2, Menu, MousePointer2, PanelBottom, PanelsTopLeft, Plus, Search, ShoppingBag, TextCursorInput, Video, X } from 'lucide-react'
import { elementLibrary, type ElementKind, type InsertableKind } from '../catalog/elements/model'
import { useStudioText } from './studio-language'

const categories = [
  { label: 'Sections & layout', icon: LayoutPanelTop, match: /^(SECTION|GROUP|HERO|SIDE1|RULE|BG)/ },
  { label: 'Navigation', icon: Menu, match: /^(NAV|FOOT|OVR9$|UTL1$|UTL2$|SIDE[59]$|PAGE2$)/ },
  { label: 'Text & buttons', icon: AlignLeft, match: /^(HEAD|TEXT|BTN|UTL|CODE$)/ },
  { label: 'Images & video', icon: Image, match: /^(IMG|HOTSPOT$|VIDEO|AUDIO|TST5$|CAR[45]$)/ },
  { label: 'Cards & collections', icon: Grid2X2, match: /^(CARD|GRID|CAR|TST)/ },
  { label: 'Forms & interactions', icon: TextCursorInput, match: /^(FORM|FAQ|TAB|OVR)/ },
  { label: 'Data & commerce', icon: ShoppingBag, match: /^(INFO|STEP|PRC|SIDE7$|BROWSE|CHECKOUT$)/ },
  { label: 'Loading & progress', icon: GalleryHorizontal, match: /^LOAD/ },
]

const everydayNames: Partial<Record<ElementKind, string>> = {
  SECTION: 'Section', GROUP: 'Container', HEAD1: 'Heading', TEXT1: 'Paragraph', TEXT5: 'Rotating text',
  NAV3: 'Floating menu', NAV1: 'Glass menu', NAV5: 'Full-screen menu', FOOT4: 'Large footer',
  IMG2: 'Round photo', IMG3: 'Arched photo', IMG5: 'Image with caption', IMG8: 'Expandable image',
  GRID2: 'Photo grid', GRID5: 'Searchable collection', GRID3: 'Featured grid',
  CAR2: 'Card carousel', CAR5: 'Photo carousel', CAR6: 'Scrolling text strip',
  FORM1: 'Contact form', FORM3: 'Floating-label form', FORM6: 'Newsletter signup', FORM7: 'Booking form',
  FAQ: 'Expandable question', INFO7: 'Progress bar', PRC1: 'Pricing card', SIDE7: 'Shopping cart',
}
export const elementName = (kind: ElementKind) => everydayNames[kind] ?? elementLibrary[kind]
type Placement = { value: string; label: string }

function thumbnail(kind: InsertableKind, fallback: typeof Menu) {
  if (kind.startsWith('HEAD')) return Heading
  if (kind.startsWith('BTN')) return MousePointer2
  if (kind.startsWith('FOOT')) return PanelBottom
  if (kind.startsWith('CARD')) return PanelsTopLeft
  if (kind.startsWith('CAR')) return GalleryHorizontal
  if (kind.startsWith('HERO')) return Columns2
  if (kind.startsWith('UTL')) return Link2
  if (kind === 'VIDEO' || kind === 'TST5' || kind === 'AUDIO') return Video
  if (kind === 'FAQ') return ChevronDown
  return fallback
}

export function ElementLibrary({ kinds, selection, placements, close, add }: {
  kinds: readonly InsertableKind[]
  selection?: string
  placements: (kind: InsertableKind) => readonly Placement[]
  close: () => void
  add: (kind: InsertableKind, position: string) => void
}) {
  const t = useStudioText()
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const resultsPanel = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [chosen, setChosen] = useState<InsertableKind>()
  const [place, setPlace] = useState('page')
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    if (matchMedia('(pointer: fine)').matches) search.current?.focus()
  }, [])

  const groups = categories.map((group) => ({
    ...group, kinds: kinds.filter((kind) => categories.find(({ match }) => match.test(kind)) === group),
  }))
  const ungrouped = kinds.filter((kind) => !groups.some((group) => group.kinds.includes(kind)))
  if (ungrouped.length) groups.push({ label: 'More elements', icon: Plus, match: /./, kinds: ungrouped })
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = groups.filter((group) => !category || category === group.label).map((group) => ({
    ...group, kinds: group.kinds.filter((kind) => tokens.every((token) =>
      `${t(elementName(kind))} ${elementName(kind)} ${elementLibrary[kind]} ${t(group.label)} ${group.label} ${kind}`.toLowerCase().includes(token))),
  })).filter((group) => group.kinds.length)
  const locations = chosen ? placements(chosen) : [{ value: 'page', label: 'On this page' }]
  const position = locations.some(({ value }) => value === place) ? place : 'page'

  return <dialog className="element-library" ref={dialog} aria-labelledby="element-library-title" onClose={close}
    onKeyDown={(event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      dialog.current?.close()
    }}>
    <div className="library-header">
      <h2 id="element-library-title">{t('Add element')}</h2>
      <button type="button" className="icon-button" aria-label={t('Close element library')} onClick={() => dialog.current?.close()}><X size={20} /></button>
      <label className="library-search"><Search size={17} />
        <input type="search" ref={search} aria-label={t('Search elements')} placeholder={t('Search elements')} value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setCategory('')
            setChosen(undefined)
            resultsPanel.current?.scrollTo(0, 0)
          }} />
      </label>
    </div>
    <div className="library-body">
      <nav aria-label={t('Element categories')} className="library-categories">
        {['', ...groups.filter((group) => group.kinds.length).map(({ label }) => label)].map((label) =>
          <button key={label} type="button" aria-pressed={category === label}
            onClick={() => {
              setCategory(label)
              setChosen(undefined)
              resultsPanel.current?.scrollTo(0, 0)
            }}>{t(label || 'All elements')}</button>)}
      </nav>
      <div className="library-results" ref={resultsPanel}>
        {results.map(({ label, kinds, icon }) => <section key={label} className="library-group">
          <h3>{t(label)}</h3>
          <div className="library-grid">{kinds.map((kind) => {
            const Icon = thumbnail(kind, icon)
            return <button key={kind} type="button" className="library-card" data-kind={kind} aria-pressed={chosen === kind}
              onClick={() => setChosen(kind)}>
              <span className="library-card-art" aria-hidden="true"><Icon size={24} strokeWidth={1.65} />
                {chosen === kind && <Check size={14} className="library-card-check" />}</span>
              <span>{t(elementName(kind))}</span>
            </button>
          })}</div>
        </section>)}
        {!results.length && <div className="library-empty">
          <strong>{t('No matching elements')}</strong>
          <button className="inline-action" type="button" onClick={() => { setQuery(''); setCategory(''); search.current?.focus() }}>{t('Clear search')}</button>
        </div>}
      </div>
    </div>
    <div className="library-footer">
      <div className="library-destination">
        {selection && <span className="library-selection">Selected on page: <strong>{selection}</strong></span>}
        <label className="structure-field">{t('Place element')}
          <select value={position} disabled={!chosen} onChange={(event) => setPlace(event.target.value)}>
            {locations.map(({ value, label }) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
      </div>
      <button className="button primary-button" type="button" disabled={!chosen} onClick={() => {
        if (!chosen) return
        dialog.current?.close()
        add(chosen, position)
      }}><Plus size={16} /> {t('Add element')}</button>
    </div>
  </dialog>
}
