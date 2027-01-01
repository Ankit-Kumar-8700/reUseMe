import { useEffect, useRef, useState } from 'react'
import { useStudioText } from './studio-language'
import { ArrowLeft, ChevronRight, Folder, X } from 'lucide-react'
import type { SavedTemplate } from '../project/project'
import { stackNames } from '../exports/export-stacks'

export type BuiltInTemplate = 'blank' | 'portfolio-single' | 'portfolio-multipage' | 'resume-single' | 'resume-multipage'
  | 'photography-single' | 'photography-multipage' | 'photography-empty' | 'developer-single' | 'developer-multipage' | 'developer-empty'
  | 'creator-single' | 'creator-multipage' | 'creator-empty' | 'corporate-single' | 'corporate-multipage' | 'agency-single' | 'agency-multipage' | 'consultant-single' | 'consultant-multipage'
  | 'construction-single' | 'construction-multipage'
  | 'firm-single' | 'firm-multipage'
  | 'store-single' | 'store-multipage' | 'downloads-single' | 'downloads-multipage' | 'fashion-single' | 'fashion-multipage'
  | 'electronics-single' | 'electronics-multipage'
  | 'grocery-single' | 'grocery-multipage' | 'saas-single' | 'saas-multipage' | 'launch-single' | 'launch-multipage' | 'app-single' | 'app-multipage' | 'tool-single' | 'tool-multipage'

  | 'waitlist-single' | 'waitlist-multipage' | 'restaurant-single' | 'restaurant-multipage'
  | 'bakery-single' | 'bakery-multipage' | 'fine-dining-single' | 'fine-dining-multipage' | 'resort-single' | 'resort-multipage'
  | 'food-truck-single' | 'food-truck-multipage'

const categories = [
  'Portfolio and personal', 'Business and services', 'Store and commerce', 'Technology and apps', 'Food and hospitality',
  'Health and wellness', 'Education', 'Events, booking and travel', 'Media and community', 'Platforms and listings',
] as const
type Category = typeof categories[number]
type Template = {
  category: Category; name: string; description: string; layoutLabel: string; multi: string; empty?: string
  choices: [BuiltInTemplate, BuiltInTemplate, BuiltInTemplate?]
}
const catalog: Record<string, Template> = {
  restaurant: { category: 'Food and hospitality', name: 'Restaurant / Café', description: 'Seasonal menu, dining-room gallery, hours, and reservation requests.',
    layoutLabel: 'Restaurant layout', multi: 'Separate Home, Menu, About, and Visit and reserve pages', choices: ['restaurant-single','restaurant-multipage'] },
  bakery: { category: 'Food and hospitality', name: 'Bakery', description: 'Fresh bakes, a filterable shop, and custom cake requests.',
    layoutLabel: 'Bakery layout', multi: 'Separate Home, Shop, Custom cakes, and Visit pages', choices: ['bakery-single','bakery-multipage'] },
  'fine-dining': { category: 'Food and hospitality', name: 'Fine Dining', description: 'Candlelit hero, tasting menu, dining rooms, and reservation requests.',
    layoutLabel: 'Fine Dining layout', multi: 'Separate Home, Tasting menu, The room, and Reservations pages', choices: ['fine-dining-single','fine-dining-multipage'] },
  resort: { category: 'Food and hospitality', name: 'Hotel and Resort', description: 'Scenery, room listings, amenities, and a date-and-guest stay planner.',
    layoutLabel: 'Hotel and Resort layout', multi: 'Separate Home, Rooms, Experiences, and Location pages', choices: ['resort-single','resort-multipage'] },
  'food-truck': { category: 'Food and hospitality', name: 'Food Truck / Cloud Kitchen', description: 'Filterable food menu, combos, weekly stops, and delivery links.',
    layoutLabel: 'Food Truck layout', multi: 'Separate Home, Menu, Find us, and Order pages', choices: ['food-truck-single','food-truck-multipage'] },
  waitlist: { category: 'Technology and apps', name: 'Waitlist / Coming Soon', description: 'Launch countdown, email signup, product teasers, and an interactive roadmap.',
    layoutLabel: 'Waitlist layout', multi: 'Separate Join, Roadmap, and FAQ pages', choices: ['waitlist-single','waitlist-multipage'] },
  tool: { category: 'Technology and apps', name: 'Developer Tool and Docs', description: 'Command palette, copyable code, documentation navigation, and changelog.',
    layoutLabel: 'Developer Tool layout', multi: 'Separate Home, Docs, and Changelog pages', choices: ['tool-single','tool-multipage'] },
  app: { category: 'Technology and apps', name: 'Mobile App', description: 'Editable phone screens, feature explorer, pricing, and app store links.',
    layoutLabel: 'Mobile App layout', multi: 'Separate Home, Features, and Support and FAQ pages', choices: ['app-single','app-multipage'] },
  launch: { category: 'Technology and apps', name: 'Product Launch', description: 'A cinematic product reveal, pinned story, finish previews, and a purchase demo.',
    layoutLabel: 'Product Launch layout', multi: 'Separate Overview, Specifications, and Buy and support pages', choices: ['launch-single','launch-multipage'] },
  saas: { category: 'Technology and apps', name: 'SaaS Landing', description: 'Dashboard preview, workflow tabs, charts, pricing, and a sample contact form.',
    layoutLabel: 'SaaS layout', multi: 'Separate Features, Pricing and FAQ, and Contact pages', choices: ['saas-single','saas-multipage'] },
  store: { category: 'Store and commerce', name: 'Online Store', description: 'Product galleries, shop filters, cart, and demo checkout.',
    layoutLabel: 'Store layout', multi: 'Separate Shop, Product, Cart, and Demo Checkout pages', choices: ['store-single','store-multipage'] },
  downloads: { category: 'Store and commerce', name: 'Digital Downloads', description: 'Searchable resource library, pack previews, licenses, and demo checkout.',
    layoutLabel: 'Downloads layout', multi: 'Separate Library, Item, and Cart pages', choices: ['downloads-single','downloads-multipage'] },
  fashion: { category: 'Store and commerce', name: 'Fashion Boutique', description: 'Seasonal campaign, expanding collections, shoppable lookbook, and a shopping bag.',
    layoutLabel: 'Boutique layout', multi: 'Separate Collections, Product, Lookbook, and Cart pages', choices: ['fashion-single','fashion-multipage'] },
  electronics: { category: 'Store and commerce', name: 'Electronics and Gadgets', description: 'Product stage, launch countdown, specs comparison, and a shopping bag.',
    layoutLabel: 'Electronics layout', multi: 'Separate Shop, Product, Compare, and Cart pages', choices: ['electronics-single','electronics-multipage'] },
  grocery: { category: 'Store and commerce', name: 'Grocery and Organic', description: 'Produce aisles, pack sizes, a weekly box, and a sample delivery check.',
    layoutLabel: 'Grocery layout', multi: 'Separate Shop, Offers, and Cart pages', choices: ['grocery-single','grocery-multipage'] },
  portfolio: { category: 'Portfolio and personal', name: 'Personal Portfolio', description: 'Selected work, timeline, and contact.',
    layoutLabel: 'Portfolio layout', multi: 'Separate Work, About, and Contact pages', choices: ['portfolio-single','portfolio-multipage'] },
  resume: { category: 'Portfolio and personal', name: 'Résumé / CV', description: 'Experience, credentials, and a printable résumé.',
    layoutLabel: 'Résumé layout', multi: 'Separate Experience, Credentials, and Contact pages', choices: ['resume-single','resume-multipage'] },
  photography: { category: 'Portfolio and personal', name: 'Photography Studio', description: 'Galleries, stories, packages, and booking.',
    layoutLabel: 'Photography layout', multi: 'Separate Work, Studio, and Booking pages', empty: 'Empty canvas with Photography elements',
    choices: ['photography-single','photography-multipage','photography-empty'] },
  developer: { category: 'Portfolio and personal', name: 'Developer Portfolio', description: 'Terminal, projects, notes, and contact.',
    layoutLabel: 'Developer layout', multi: 'Separate Work, Notes, and Contact pages', empty: 'Empty canvas with Developer elements',
    choices: ['developer-single','developer-multipage','developer-empty'] },
  creator: { category: 'Portfolio and personal', name: 'Creator Link Page', description: 'Creator links, video, posts, and a newsletter.',
    layoutLabel: 'Creator layout', multi: 'Separate Links, Posts, and About pages', empty: 'Empty canvas with Creator elements',
    choices: ['creator-single','creator-multipage','creator-empty'] },
  consultant: { category: 'Business and services', name: 'Consultant / Coach', description: 'Coaching services, sample stories, a downloadable guide, and booking.',
    layoutLabel: 'Consultant layout', multi: 'Separate Services, Resources, and Book pages', choices: ['consultant-single','consultant-multipage'] },
  construction: { category: 'Business and services', name: 'Construction and Home Services', description: 'Local services, project photos, before and after, and a quote form.',
    layoutLabel: 'Construction layout', multi: 'Separate Services, Projects, and Quote pages', choices: ['construction-single','construction-multipage'] },
  firm: { category: 'Business and services', name: 'Law and Accounting Firm', description: 'Practice areas, firm profiles, dated insights, and consultation enquiries.',
    layoutLabel: 'Firm layout', multi: 'Firm, Insights, Consultation, and article pages', choices: ['firm-single','firm-multipage'] },
  agency: { category: 'Business and services', name: 'Creative Agency', description: 'Bold editorial hero, selected work, studio gallery, and an enquiry form.',
    layoutLabel: 'Agency layout', multi: 'Work, case studies, Studio, and Contact pages', choices: ['agency-single','agency-multipage'] },
  corporate: { category: 'Business and services', name: 'Corporate Business', description: 'Services, process, team, testimonials, and contact.',
    layoutLabel: 'Corporate layout', multi: 'Separate Services, About, and Contact pages', choices: ['corporate-single','corporate-multipage'] },
}

export default function TemplatePicker({ templates, apply, editDraft, remove, close }: {
  templates: SavedTemplate[]
  apply: (template: BuiltInTemplate | SavedTemplate) => void
  editDraft: (source: 'current' | BuiltInTemplate | SavedTemplate) => void
  remove: (id: string) => void
  close: () => void
}) {
  const t = useStudioText()
  const dialog = useRef<HTMLDialogElement>(null)
  const [savedTab, setSavedTab] = useState(false)
  const [choice, setChoice] = useState(templates[0]?.id)
  const [category, setCategory] = useState<Category>()
  const [builtIn, setBuiltIn] = useState<string>()
  const [layout, setLayout] = useState<'single' | 'multi' | 'empty'>('single')
  const template = builtIn && catalog[builtIn]
  const builtInChoice = template ? template.choices[layout === 'multi' ? 1 : layout === 'empty' ? 2 : 0] : category ? undefined : 'blank'
  const selected = templates.find(({ id }) => id === choice) ?? templates[0]
  const ready = savedTab ? selected : builtInChoice
  const matching = Object.entries(catalog).filter(([, item]) => item.category === category)
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal() }, [])

  return <dialog ref={dialog} className="export-dialog template-picker" aria-labelledby="template-heading" onClose={close}>
    <div className="dialog-heading">
      <h2 id="template-heading">{t('Start with a template')}</h2>
      <button className="icon-button" aria-label={t('Close templates')} onClick={() => dialog.current?.close()}><X size={19} /></button>
    </div>
    <div className="view-tabs">
      <button aria-pressed={!savedTab} onClick={() => setSavedTab(false)}>Built-in templates</button>
      <button aria-pressed={savedTab} onClick={() => setSavedTab(true)}>Saved templates</button>
    </div>
    {savedTab ? (
      templates.length ? <label className="structure-field">Saved template<select value={selected?.id} onChange={(event) => setChoice(event.target.value)}>
        {templates.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label> : <p>Save a project as a template to reuse its page structure and settings.</p>
    ) : category ? <>
      <div className="template-category-heading">
        <button type="button" className="button secondary-button" onClick={() => { setCategory(undefined); setBuiltIn(undefined) }}><ArrowLeft size={15} /> Categories</button>
        <h3>{t(category)}</h3>
      </div>
      {!!matching.length && <div className="template-options" aria-label="Templates in this category">
        {matching.map(([id, item]) => <button key={id} type="button" className={`template-card ${id}-template-card`}
          aria-pressed={builtIn === id} onClick={() => { setBuiltIn(id); setLayout('single') }}>
          <strong>{item.name}</strong><span>{item.description}</span>
        </button>)}
      </div>}
      {!matching.length && <p>No templates in this category yet.</p>}
      {template && <label className="structure-field">{template.layoutLabel}
        <select value={layout} onChange={(event) => setLayout(event.target.value as typeof layout)}>
          <option value="single">{t('Single page')}</option><option value="multi">{t(template.multi)}</option>
          {template.empty && <option value="empty">{template.empty}</option>}
        </select>
      </label>}
    </> : <>
      <button type="button" className="template-card template-blank" onClick={() => apply('blank')}>
        <strong>{t('Blank site')}</strong><span>{t('Start with an empty page.')}</span><ChevronRight size={16} />
      </button>
      <div className="template-category-grid" aria-label={t('Template categories')}>
        {categories.map((name) => <button type="button" key={name} className="button secondary-button"
          onClick={() => { setCategory(name); setBuiltIn(undefined); setLayout('single') }}>
          <Folder size={16} /><span>{t(name)}</span><ChevronRight size={14} />
        </button>)}
      </div>
    </>}
    {savedTab && selected && <p>Recommended stack {stackNames[selected.design.stack]}</p>}
    <div className="template-actions">
      <button className="inline-action" onClick={() => editDraft('current')}>Save project as template</button>
      {savedTab && selected && <button className="inline-action" onClick={() => remove(selected.id)}>Remove template</button>}
    </div>
    <div className="dialog-actions">
      <button className="button secondary-button" onClick={() => dialog.current?.close()}>{t('Cancel')}</button>
      <button className="button secondary-button" disabled={!ready}
        onClick={() => { if (ready) editDraft(ready) }}>{savedTab ? 'Edit saved template' : 'Edit as template'}</button>
      <button className="button primary-button" disabled={!ready}
        onClick={() => { if (ready) apply(ready) }}>{t('Use template')}</button>
    </div>
  </dialog>
}
