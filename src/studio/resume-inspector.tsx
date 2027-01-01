import type { ComponentProps } from 'react'
import { ElementInspector } from './element-inspector'
import { Input, ImageFields, Lines, PortfolioEditor } from './portfolio-editor'
import { Numeric } from './layout-editor'
import { portfolioDefaults } from '../catalog/portfolio/model'
import { resumeBlock, resumeBlockFields, resumeSectionNames, resumeSections, type Resume, type ResumeBlockContent, type ResumeSection } from '../catalog/resume/model'
import { resumeInsertableKinds, type ElementEntry, type ElementOptions, type InsertableKind } from '../catalog/elements/model'
import { reorder } from '../project/layout'

const blockGroups: Partial<Record<InsertableKind, string>> = {
  SIDE1: 'profile', UTL8: 'downloadLabel', INFO4: 'experience', GRID1: 'projects', TST1: 'references', FORM1: 'fields', FOOT2: 'footer',
}
const individualFields = ['role', 'email', 'location', 'phone', 'downloadLabel', 'summary', 'footer', 'invitation', 'submitLabel'] as const
const collections = ['facts', 'experience', 'skills', 'education', 'projects', 'references', 'links'] as const
type Collection = typeof collections[number]
const groupFor = { summary: 'facts', experience: 'experience', skills: 'skills', education: 'education', projects: 'projects', references: 'references', profile: 'links' } as const
const groups = { facts: 'Headline fact', experience: 'Role', skills: 'Skill', education: 'Credential', projects: 'Project', references: 'Reference', links: 'Profile link' }

type Props = Omit<ComponentProps<typeof ElementInspector>, 'portfolio' | 'commit' | 'customContent' | 'kinds'>
export function ResumeInspector({ resume, update, ...props }: Props & { resume: Resume; update: (change: (current: Resume) => Resume) => void }) {
  const profile = { ...portfolioDefaults, elementEdits: resume.elementEdits, insertedElements: resume.insertedElements }
  function content(entry: ElementEntry) {
    const addition = resume.insertedElements?.find(({ id }) => id === entry.id)
    const block = blockGroups[entry.kind as InsertableKind]
    const owner = entry.owner && resume.insertedElements?.some(({ id }) => id === entry.owner)
      ? entry.owner : addition && block ? entry.id : undefined
    const model = owner ? resumeBlock(resume, owner, props.siteName) : { ...resume, name: props.siteName }
    const binding = entry.binding ?? (addition ? block ?? '' : '')
    const updateModel: (change: (current: typeof model) => typeof model) => void = (change) => {
      if (!owner) {
        update((current) => {
          const { name: _name, ...next } = change({ ...current, name: props.siteName })
          return next
        })
        return
      }
      update((current) => {
        const previous = resumeBlock(current, owner, props.siteName)
        const next = change(previous)
        const changed = Object.fromEntries(resumeBlockFields.filter((key) => next[key] !== previous[key]).map((key) => [key, next[key]]))
        return { ...current, blockContent: { ...current.blockContent, [owner]: { ...current.blockContent?.[owner], ...changed } } }
      })
    }
    const patch = <K extends keyof typeof model>(key: K, value: typeof model[K]) => updateModel((current) => ({ ...current, [key]: value }))
    function text(key: typeof individualFields[number] | 'downloadUrl' | 'endpoint', label: string) {
      const long = ['summary', 'invitation'].includes(key)
      return <Input key={key} label={label} value={model[key]} lines={long} limit={long ? 1600 : key === 'downloadUrl' || key === 'endpoint' ? 1200 : 240}
        change={(value) => patch(key, value)} />
    }
    const editElement = (changes: Partial<ElementOptions>) => update((current) => ({ ...current, elementEdits: {
      ...current.elementEdits, [entry.id]: { ...current.elementEdits?.[entry.id], ...changes },
    } }))
    if (addition && ['CARD1', 'CARD4', 'INFO7'].includes(entry.kind)) {
      const options = resume.elementEdits?.[entry.id]
      const catalog = options?.catalog ?? {}
      return <>
        <Input label="Title" value={options?.text ?? ''} change={(text) => editElement({ text })} />
        {entry.kind === 'INFO7' ? <Numeric label="Level (%)" min={0} max={100} value={catalog.value ?? 50}
          change={(value) => editElement({ catalog: { ...catalog, value } })} /> : <>
          <Input label="Description" value={catalog.detail ?? ''} limit={1200} lines change={(detail) => editElement({ catalog: { ...catalog, detail } })} />
          <Input label="HTTPS link" value={options?.link ?? ''} limit={1200} change={(link) => editElement({ link })} />
          {entry.kind === 'CARD4' ? <Input label="Year" value={catalog.date ?? ''} change={(date) => editElement({ catalog: { ...catalog, date } })} /> :
            <Lines label="Tags" value={catalog.tags ?? []} limit={8} change={(tags) => editElement({ catalog: { ...catalog, tags } })} />
          }
          <ImageFields label={entry.kind === 'CARD4' ? 'Credential image' : 'Project image'} value={options?.image ?? { alt: '', position: 50 }} error={props.notice}
            change={(image) => editElement({ image: { alt: '', position: 50, ...options?.image, ...image } })} />
        </>}
      </>
    }
    if (entry.kind === 'IMG2') {
      const catalog = resume.elementEdits?.[entry.id]?.catalog
      return <>
        {binding === 'portrait' && <ImageFields label="Profile photo" value={model.portrait} error={props.notice}
          change={(value) => updateModel((current) => ({ ...current, portrait: { ...current.portrait, ...value } }))} />}
        <label className="check-control"><input type="checkbox" checked={catalog?.spin !== false}
          onChange={(event) => editElement({ catalog: { ...catalog, spin: event.target.checked } })} /> Animate portrait ring</label>
        <label className="check-control"><input type="checkbox" checked={!!catalog?.status}
          onChange={(event) => editElement({ catalog: { ...catalog, status: event.target.checked } })} /> Show availability dot</label>
      </>
    }
    if (entry.id === 'section-summary') return <>{text('summary', 'Summary')}
      <CollectionEditor resume={resume} update={update} kind="facts" notice={props.notice} /></>
    const nameInput = () => <Input label="Name" value={model.name} change={owner ? (name) => patch('name', name) : props.rename} limit={100} />
    if (binding === 'site-name') return nameInput()
    const collectionEditor = (kind: Collection, id?: string) => <CollectionEditor resume={model}
      update={(change) => updateModel((current) => ({ ...current, ...change(current) }))} kind={kind} id={id} notice={props.notice} />
    if (entry.kind === 'GRID1' && binding === 'projects') return <>
      <Numeric label="Columns" min={2} max={4} value={resume.elementEdits?.[entry.id]?.columns ?? 2}
        change={(columns) => editElement({ columns })} />
      {collectionEditor('projects')}
    </>
    if (binding === 'footer') return <>{nameInput()}{text('footer', 'Footer text')}{collectionEditor('links')}</>
    const [type, id] = binding.split(':')
    if (type === 'label' && id && Object.hasOwn(resumeSectionNames, id)) {
      const key = id as ResumeSection
      return <Input label="Section heading" value={resume.labels[key]} limit={240}
        change={(value) => update((current) => ({ ...current, labels: { ...current.labels, [key]: value } }))} />
    }
    const textKey = individualFields.find((key) => key === binding)
    if (textKey) {
      const labels = { role: 'Professional title', email: 'Email', location: 'Location', phone: 'Phone', downloadLabel: 'Download label',
        summary: 'Summary', footer: 'Footer text', invitation: 'Invitation', submitLabel: 'Submit label' }
      return <>{text(textKey, labels[textKey])}{textKey === 'downloadLabel' && text('downloadUrl', 'Custom résumé HTTPS link')}</>
    }
    if (['contact', 'fields'].includes(binding) || type === 'field') {
      return <PortfolioEditor value={{ ...profile, contactTitle: model.labels.contact, invitation: model.invitation, email: model.email,
        fields: model.fields, endpoint: model.endpoint, success: model.success, error: model.error, submitLabel: model.submitLabel }}
        commit={(edit) => updateModel((current) => {
          const next = edit({ ...profile, contactTitle: current.labels.contact, invitation: current.invitation, email: current.email,
            fields: current.fields, endpoint: current.endpoint, success: current.success, error: current.error, submitLabel: current.submitLabel })
          return { ...current, labels: { ...current.labels, contact: next.contactTitle }, invitation: next.invitation, email: next.email,
            fields: next.fields, endpoint: next.endpoint, success: next.success, error: next.error, submitLabel: next.submitLabel }
        })} error={props.notice} focus="contact" row={id} formOnly={binding !== 'contact'} />
    }
    const collection = collections.find((key) => key === type) ?? groupFor[binding as keyof typeof groupFor]
    if (binding === 'profile') return <>
      {nameInput()}
      {text('role', 'Professional title')}{text('location', 'Location')}{text('email', 'Email')}{text('phone', 'Phone')}
      {!owner && <label className="check-control"><input type="checkbox" checked={resume.showReferences} onChange={(event) => patch('showReferences', event.target.checked)} /> Show sample references</label>}
      <ImageFields label="Profile photo" value={model.portrait} error={props.notice} change={(value) => patch('portrait', { ...model.portrait, ...value })} />
      {text('downloadLabel', 'Download label')}{text('downloadUrl', 'Custom résumé HTTPS link')}
      {collectionEditor('links')}
    </>
    if (collection) return collectionEditor(collection, id)
    return null
  }

  return <ElementInspector {...props} portfolio={profile} kinds={resumeInsertableKinds} customContent={content}
    moveSection={(entry, direction) => update((current) => {
      const order = [...(current.sectionOrder ?? resumeSections)]
      const siblings = order.filter((key) => props.entries.some(({ id }) => id === 'section-' + key))
      const key = entry.binding as ResumeSection
      const neighbor = siblings[siblings.indexOf(key) + direction]
      if (!neighbor || current.elementEdits?.['section-' + neighbor]?.locked) return current
      return { ...current, sectionOrder: reorder(order, order.indexOf(key), order.indexOf(neighbor)) }
    })}
    prepareDuplicate={(entry) => {
      const model = entry.owner && resume.insertedElements?.some(({ id }) => id === entry.owner) ? resumeBlock(resume, entry.owner, props.siteName) : resume
      const binding = individualFields.find((key) => key === entry.binding)
      const section = entry.binding?.startsWith('label:') ? entry.binding.slice(6) as ResumeSection : undefined
      if (binding) return { text: model[binding] }
      if (section) return { text: resume.labels[section] }
      if (entry.binding === 'site-name') return { text: props.siteName }
      if (entry.binding === 'portrait') return { image: model.portrait }
      const [type, id] = (entry.binding ?? '').split(':')
      if (type === 'skills') {
        const row = model.skills.find((item) => item.id === id)
        if (row) return { text: row.label, catalog: { value: row.level } }
      }
      if (type === 'education') {
        const row = model.education.find((item) => item.id === id)
        if (row) return { text: row.title, link: row.url || undefined, image: row.media, catalog: { detail: row.detail, date: row.date } }
      }
      if (type === 'projects') {
        const row = model.projects.find((item) => item.id === id)
        if (row) return { text: row.name, link: row.url || undefined, image: row.media, catalog: { detail: row.description, tags: row.tags } }
      }
      return {}
    }}
    commit={(change, operation) => update((current) => {
      const next = change({ ...portfolioDefaults, elementEdits: current.elementEdits, insertedElements: current.insertedElements })
      let blockContent = current.blockContent
      if (operation?.action === 'remove' && blockContent?.[operation.id]) {
        blockContent = { ...blockContent }
        delete blockContent[operation.id]
      }
      if (operation?.action === 'insert' && operation.duplicate && blockGroups[operation.kind]) {
        const content = duplicateBlock(current, operation.kind, operation.duplicate, props.siteName)
        blockContent = { ...blockContent, [operation.id]: content }
      }
      return { ...current, elementEdits: next.elementEdits, insertedElements: next.insertedElements, blockContent }
    })} />
}

function duplicateBlock(resume: Resume, kind: InsertableKind, entry: ElementEntry, name: string): ResumeBlockContent {
  const owner = entry.owner ?? entry.id
  const source = resume.insertedElements?.some(({ id }) => id === owner) ? resumeBlock(resume, owner, name) : { ...resume, name }
  const { role, location, email, phone, portrait, downloadLabel, downloadUrl, links, footer, fields, endpoint, success, error, submitLabel } = source
  const [, row] = (entry.binding ?? '').split(':')
  switch (kind) {
    case 'SIDE1': return { name: source.name, role, location, email, phone, portrait, downloadLabel, downloadUrl, links }
    case 'UTL8': return { downloadLabel, downloadUrl }
    case 'INFO4': return { experience: source.experience.filter(({ id }) => !row || id === row) }
    case 'GRID1': return { projects: source.projects }
    case 'TST1': return { references: source.references.filter(({ id }) => !row || id === row) }
    case 'FORM1': return { fields, endpoint, success, error, submitLabel }
    case 'FOOT2': return { name: source.name, footer, links, email }
    default: return {}
  }
}

type Row = Resume[Collection][number]
const labels: Record<string, string> = {
  label: 'Label', value: 'Value', role: 'Role', company: 'Company', dates: 'Dates', bullets: 'Result bullets',
  group: 'Skill group', level: 'Level (%)', title: 'Credential title', detail: 'Institution or issuer', date: 'Year',
  url: 'HTTPS link', name: 'Name', description: 'Description', tags: 'Tags', quote: 'Sample quote',
}
const example = {
  facts: { label: 'New fact', value: '' },
  experience: { role: 'New role', company: '', dates: '', bullets: [], collapsed: false },
  skills: { group: 'Tools', label: 'New skill', level: 50 },
  education: { title: 'New credential', detail: '', date: '', url: '' },
  projects: { name: 'New project', description: '', tags: [], url: '', media: { alt: '', position: 50 } },
  references: { name: 'New reference', role: '', quote: '' },
  links: { label: 'New link', url: '' },
} satisfies Record<Collection, Omit<Row, 'id'>>

function CollectionEditor({ resume, update, kind, id, notice }: {
  resume: Resume; update: (change: (current: Resume) => Resume) => void; kind: Collection; id?: string; notice: (message: string) => void
}) {
  const rows = resume[kind] as Row[]
  const change = (edit: (current: Row[]) => Row[]) => update((current) => ({ ...current, [kind]: edit(current[kind]) }))
  const title = (row: Row) => 'name' in row ? row.name : 'label' in row ? row.label : 'title' in row ? row.title : row.role
  return <div className="portfolio-rows">
    {rows.map((row, index) => {
      const set = (key: string, value: unknown) => change((current) => current.map((entry) => entry.id === row.id ? { ...entry, [key]: value } : entry))
      return <details className="portfolio-group" key={row.id} open={row.id === id ? true : undefined}>
        <summary>{title(row) || groups[kind]}</summary>
        {Object.entries(row).map(([key, value]) => {
          if (key === 'id' || key === 'media') return null
          if (Array.isArray(value)) return <Lines key={key} label={labels[key]} value={value} limit={8} change={(next) => set(key, next)} />
          if (typeof value === 'number') return <Numeric key={key} label={labels[key]} value={value} min={0} max={100} change={(next) => set(key, next ?? 0)} />
          if (typeof value === 'boolean') return <label className="check-control" key={key}><input type="checkbox" checked={value} onChange={(event) => set(key, event.target.checked)} /> Collapse initially</label>
          if (typeof value !== 'string') return null
          const long = key === 'quote' || key === 'description'
          return <Input key={key} label={labels[key] ?? key} value={value} lines={long} limit={long ? 1600 : key === 'url' ? 1200 : 240} change={(next) => set(key, next)} />
        })}
        {(['projects', 'education', 'references'] as Collection[]).includes(kind) &&
          <ImageFields label={kind === 'references' ? 'Reference photo' : kind === 'education' ? 'Credential image' : 'Project image'}
            value={('media' in row && row.media) || { alt: '', position: 50 }} error={notice}
            change={(next) => set('media', { alt: '', position: 50, ...('media' in row ? row.media : undefined), ...next })} />}
        <div className="element-commands">
          <button type="button" className="inline-action" disabled={!index} onClick={() => change((items) => reorder(items, index, index - 1))}>Move up</button>
          <button type="button" className="inline-action" disabled={index === rows.length - 1} onClick={() => change((items) => reorder(items, index, index + 1))}>Move down</button>
          <button type="button" className="inline-action danger" onClick={() => change((items) => items.filter((item) => item.id !== row.id))}>Remove {groups[kind].toLowerCase()}</button>
        </div>
      </details>
    })}
    <button type="button" className="button secondary-button" disabled={rows.length >= 16} onClick={() =>
      change((items) => [...items, { ...structuredClone(example[kind]), id: 'item-' + crypto.randomUUID() } as Row])}>Add {groups[kind].toLowerCase()}</button>
  </div>
}
