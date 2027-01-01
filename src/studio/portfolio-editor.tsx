import { useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { fieldNames, fieldTypes, sectionNames, type Portfolio, type PortfolioMedia } from '../catalog/portfolio/model'
import { importArtwork, isExternalImageUrl, readArtwork, transformArtwork, type Artwork } from '../project/assets'
import { reorder } from '../project/layout'
import { useStudioText } from './studio-language'

type Commit = (change: (value: Portfolio) => Portfolio) => void
type Row = { id?: string }

export function Input({ label, value, change, lines = false, limit = 120 }: {
  label: string; value: string; change: (value: string) => void; lines?: boolean; limit?: number
}) {
  const t = useStudioText()
  return <label className="structure-field">{t(label)}
    {lines ? <textarea value={value} maxLength={limit} onChange={(event) => change(event.target.value)} />
      : <input value={value} maxLength={limit} onChange={(event) => change(event.target.value)} />}
  </label>
}

export function Lines({ label, value, change, limit }: { label: string; value: string[]; change: (value: string[]) => void; limit: number }) {
  return <Input label={label + ' (one per line)'} value={value.join('\n')} lines limit={Math.min(limit * 121, 1200)}
    change={(input) => change(input.split('\n').slice(0, limit).map((line) => line.slice(0, 120)))} />
}

function ImageTransform({ image, begin, error }: { image: Artwork; begin: () => (image: Artwork) => void; error: (message: string) => void }) {
  const t = useStudioText()
  const [crop, setCrop] = useState({ x: 0, y: 0, width: image.width, height: image.height, output: Math.min(4096, image.width) })
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0)
  const [busy, setBusy] = useState(false)
  return <details className="portfolio-group"><summary>{t('Crop and resize')}</summary>
    <svg role="img" aria-label="Selected crop area" viewBox={'0 0 ' + image.width + ' ' + image.height}
      style={{ display: 'block', width: '100%', maxHeight: 160 }}>
      <image href={image.data} width={image.width} height={image.height} />
      <rect x={crop.x} y={crop.y} width={Math.max(0, crop.width)} height={Math.max(0, crop.height)} fill="none" stroke="#8462f4"
        strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="element-two-columns">{([
      ['x', 'Crop left'], ['y', 'Crop top'], ['width', 'Crop width'], ['height', 'Crop height'], ['output', 'Output width'],
    ] as const).map(([key, label]) => <label key={key} className="structure-field">{label} (px)
      <input type="number" min={key === 'x' || key === 'y' ? 0 : 1} value={crop[key]}
        onChange={(event) => setCrop({ ...crop, [key]: Number(event.target.value) })} /></label>)}</div>
    <label className="structure-field">{t('Rotate output')}
      <select value={rotation} onChange={(event) => {
        const next = Number(event.target.value)
        if (next === 0 || next === 90 || next === 180 || next === 270) setRotation(next)
      }}>
        <option value={0}>Original orientation</option><option value={90}>90° clockwise</option>
        <option value={180}>180°</option><option value={270}>90° counterclockwise</option>
      </select>
    </label>
    <button type="button" className="button secondary-button" disabled={busy} onClick={async () => {
      const apply = begin()
      setBusy(true)
      try { apply(await transformArtwork(image, { ...crop, rotation })) }
      catch (issue) { error(issue instanceof Error ? issue.message : 'Could not edit this image.') }
      finally { setBusy(false) }
    }}>{t('Apply crop and resize')}</button>
  </details>
}

export function ImageFields({ label, value, change, error, decorative, external, focusControl = true }: {
  label: string; value: PortfolioMedia; change: (value: Partial<PortfolioMedia>) => void; error: (message: string) => void
  decorative?: boolean
  external?: { url?: string; change: (url?: string) => void }
  focusControl?: boolean
}) {
  const t = useStudioText()
  const request = useRef(0)
  const [url, setUrl] = useState('')
  const [importing, setImporting] = useState(false)
  const [blocked, setBlocked] = useState('')
  return <fieldset className="portfolio-fields"><legend>{t(label)}</legend>
    <label className="upload">{t(value.image ? 'Replace image' : 'Upload image')}
      <input className="sr-only" aria-label={'Upload ' + label.toLowerCase()} type="file" accept="image/png,image/jpeg,image/webp" onChange={async (event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        const version = ++request.current
        try {
          const image = await readArtwork(file)
          if (request.current === version) { change({ image }); external?.change(undefined) }
        } catch (issue) { if (request.current === version) error(issue instanceof Error ? issue.message : 'Could not open image.') }
      }} />
    </label>
    <details className="portfolio-group"><summary>{t('Import image from URL')}</summary>
      <Input label="HTTPS image URL" value={url} limit={1200} change={(next) => { setUrl(next); setBlocked('') }} />
      <button type="button" className="button secondary-button" disabled={!url.trim() || importing} onClick={async () => {
        const version = ++request.current
        setImporting(true)
        try {
          const image = await importArtwork(url.trim())
          if (request.current === version) { change({ image }); external?.change(undefined); setUrl(''); setBlocked('') }
        } catch (issue) {
          if (request.current === version) {
            if (external && isExternalImageUrl(url.trim())) setBlocked(url.trim())
            error(issue instanceof Error && issue.name !== 'TypeError' ? issue.message : 'This image host blocks imports. Upload the image from your device.')
          }
        } finally { setImporting(false) }
      }}>{importing ? 'Importing…' : 'Import image'}</button>
      {!!blocked && external && <>
        <p>External references load from their original host in the exported site. The ZIP contains the URL. Studio shows a placeholder.</p>
        <button type="button" className="button secondary-button" onClick={() => { external.change(blocked); setBlocked(''); setUrl('') }}>Use external image URL</button>
      </>}
    </details>
    {external?.url && <button type="button" className="inline-action" onClick={() => external.change(undefined)}>Remove external reference</button>}
    {value.image && <ImageTransform key={value.image.data.slice(-40) + value.image.width + 'x' + value.image.height} image={value.image} error={error}
      begin={() => {
        const version = ++request.current
        return (image) => {
          if (request.current !== version) return
          change({ image })
          external?.change(undefined)
        }
      }} />}
    {value.image && <button type="button" className="inline-action" onClick={() => { request.current++; change({ image: undefined }) }}>{t('Remove custom image')}</button>}
    {!decorative && <Input label="Alternative text" value={value.alt} change={(alt) => change({ alt })} />}
    {focusControl && <><label className="structure-field">{t('Horizontal focus')}
      <input type="range" min={0} max={100} value={value.positionX ?? 50}
        onChange={(event) => change({ positionX: event.target.valueAsNumber })} />
    </label><label className="structure-field">{t('Vertical focus')}
      <input type="range" min={0} max={100} value={value.position} onChange={(event) => change({ position: event.target.valueAsNumber })} />
    </label></>}
  </fieldset>
}

function Actions({ name, at, size, change, remove }: {
  name: string; at: number; size: number; change: (to: number) => void; remove?: () => void
}) {
  return <div className="manager-actions">
    <button type="button" className="icon-button" aria-label={'Move ' + name + ' up'} disabled={at === 0} onClick={() => change(at - 1)}><ArrowUp size={14} /></button>
    <button type="button" className="icon-button" aria-label={'Move ' + name + ' down'} disabled={at === size - 1} onClick={() => change(at + 1)}><ArrowDown size={14} /></button>
    {remove && <button type="button" className="icon-button danger" aria-label={'Remove ' + name} onClick={remove}><Trash2 size={14} /></button>}
  </div>
}

export function Rows<T>({ title, items, cap, fresh, change, label, children, active }: {
  title: string; items: T[]; cap: number; fresh: () => T; change: (update: (rows: T[]) => T[]) => void; label: (item: T, index: number) => string;
  active?: string
  children: (item: T, write: (update: (value: T) => T) => void, index: number) => ReactNode
}) {
  return <div className="portfolio-rows">
    {items.map((item, index) => {
      const id = (item as Row).id
      const name = label(item, index)
      const patch = (update: (value: T) => T) => change((rows) => rows.map((row, at) => (id ? (row as Row).id === id : index === at) ? update(row) : row))
      return <details className="portfolio-group" key={id ?? index} open={active === id && !!id ? true : undefined}><summary>{name}</summary>
        <Actions name={name} at={index} size={items.length} change={(to) => change((rows) => reorder(rows, index, to))}
          remove={() => change((rows) => rows.filter((_, at) => at !== index))} />
        {children(item, patch, index)}
      </details>
    })}
    <button type="button" className="button secondary-button" disabled={items.length >= cap} onClick={() => change((rows) => [...rows, fresh()])}>{title}</button>
  </div>
}

const blankMedia = (): PortfolioMedia => ({ alt: '', position: 50 })

type FormField = Portfolio['fields'][number]
export function FieldControls({ field, change, labelLimit = 120, maxLimit = 1200, maxOptions = 12 }: {
  field: FormField; change: (patch: Partial<FormField>) => void; labelLimit?: number; maxLimit?: number; maxOptions?: number
}) {
  return <>
    <label className="structure-field">Field type<select value={field.type} onChange={(event) => change({ type: event.target.value as FormField['type'] })}>
      {fieldTypes.map((type) => <option key={type} value={type}>{fieldNames[type]}</option>)}
    </select></label>
    <Input label="Field label" value={field.label} limit={labelLimit} change={(label) => change({ label })} />
    {['text', 'email', 'tel', 'textarea', 'select'].includes(field.type) &&
      <Input label="Placeholder" value={field.placeholder} change={(placeholder) => change({ placeholder })} />}
    <Input label="Help text" value={field.help} change={(help) => change({ help })} />
    <label className="check-control"><input type="checkbox" checked={field.required} onChange={(event) => change({ required: event.target.checked })} /> Required</label>
    {['text', 'email', 'tel', 'textarea', 'number'].includes(field.type) &&
      <label className="structure-field">{field.type === 'number' ? 'Maximum value' : 'Maximum length'} (0 for no limit)
        <input type="number" min={0} max={maxLimit} value={field.limit} onChange={(event) =>
          change({ limit: Math.min(maxLimit, Math.max(0, Math.trunc(event.target.valueAsNumber || 0))) })} />
      </label>}
    {(field.type === 'select' || field.type === 'radio') &&
      <Lines label="Options" value={field.options} limit={maxOptions} change={(options) => change({ options })} />}
  </>
}

export function PortfolioEditor({ value, commit, error, focus, row, formOnly }: {
  value: Portfolio; commit: Commit; error: (message: string) => void; focus: string; row?: string; formOnly?: boolean
}) {
  const set = <K extends keyof Portfolio>(key: K, next: Portfolio[K]) => commit((current) => ({ ...current, [key]: next }))
  const text = (label: string, key: {
    [K in keyof Portfolio]-?: Portfolio[K] extends string ? string extends Portfolio[K] ? K : never : never
  }[keyof Portfolio], lines = false, limit = lines ? 1200 : 120) =>
    <Input key={key} label={label} value={value[key]} change={(next) => set(key, next)} lines={lines} limit={limit} />
  const list = <K extends 'projects' | 'timeline' | 'quotes' | 'fields' | 'socials'>(key: K) =>
    (update: (items: Portfolio[K]) => Portfolio[K]) => commit((current) => ({ ...current, [key]: update(current[key]) }))

  return <div className="portfolio-editor">
    {focus === 'navigation' && <details className="portfolio-group" open><summary>Navigation labels</summary>
      {text('Work navigation label', 'navWork')}{text('About navigation label', 'navAbout')}{text('Contact navigation label', 'navContact')}{text('Hire button label', 'hireLabel')}
    </details>}
    {value.sections.map((section, index) => {
      const { key, visible, locked } = section
      if (focus !== key) return null
      const name = sectionNames[key]
      const patch = (change: Partial<typeof section>) => commit((current) => ({ ...current, sections: current.sections.map((row) => row.key === key ? { ...row, ...change } : row) }))
      return <details className="portfolio-group" key={key} open><summary>{name} content</summary>
        {!row && !formOnly && <div className="portfolio-section-controls">
          <label className="check-control"><input type="checkbox" checked={visible} disabled={locked} onChange={(event) => patch({ visible: event.target.checked })} /> Show section</label>
          <label className="check-control"><input type="checkbox" checked={locked} onChange={(event) => patch({ locked: event.target.checked })} /> Lock section</label>
          {!locked && <Actions name={name} at={index} size={value.sections.length} change={(to) => commit((current) => ({
            ...current, sections: current.sections[to]?.locked ? current.sections : reorder(current.sections, index, to),
          }))} />}
        </div>}
        {!locked && <div>
          {key === 'hero' && <>
            {text('Greeting', 'heroLead')}{text('Pitch', 'pitch', true)}
            <Lines label="Rotating roles" value={value.roles} change={(roles) => set('roles', roles)} limit={8} />
            {text('Availability badge', 'available')}{text('Experience badge', 'experience')}{text('Work button label', 'workLabel')}
            {text('Download label', 'cvLabel')}{text('CV HTTPS URL', 'cvUrl', false, 1200)}
            <p className="panel-help">An empty CV URL uses a downloadable text CV generated from your timeline and skills.</p>
            <ImageFields label="Hero portrait" value={value.portrait} error={error} change={(next) => commit((p) => ({ ...p, portrait: { ...p.portrait, ...next } }))} />
          </>}
          {key === 'skills' && <Lines label="Skills" value={value.skills} change={(skills) => set('skills', skills)} limit={16} />}
          {key === 'work' && <>
            {text('Work heading', 'workTitle')}{text('Work introduction', 'workIntro', true)}
            <Rows title="Add project" cap={12} items={value.projects} change={list('projects')} active={row} label={(item, at) => item.name || 'Project ' + (at + 1)}
              fresh={() => ({ id: 'case-' + crypto.randomUUID(), name: 'New project', type: '', year: '', problem: '', process: '', result: '', media: blankMedia(), gallery: [] })}>
              {(item, save) => <>
                {(['name', 'type', 'year', 'problem', 'process', 'result'] as const).map((key) => {
                  const long = ['problem', 'process', 'result'].includes(key)
                  return <Input key={key} label={key[0].toUpperCase() + key.slice(1)} value={item[key]} lines={long} limit={long ? 1200 : 120}
                    change={(next) => save((current) => ({ ...current, [key]: next }))} />
                })}
                <ImageFields label="Project cover" value={item.media} error={error} change={(next) => save((current) => ({ ...current, media: { ...current.media, ...next } }))} />
                <Rows title="Add gallery image" cap={4} items={item.gallery} fresh={blankMedia} label={(_, at) => 'Gallery image ' + (at + 1)}
                  change={(update) => save((current) => ({ ...current, gallery: update(current.gallery) }))}>
                  {(media, update, at) => <ImageFields label={'Gallery image ' + (at + 1)} value={media} error={error} change={(next) => update((current) => ({ ...current, ...next }))} />}
                </Rows>
              </>}
            </Rows>
          </>}
          {key === 'about' && <>
            {text('About heading', 'aboutTitle')}{text('Story', 'story', true)}{text('Interests', 'interests')}
            <ImageFields label="About photo" value={value.aboutPhoto} error={error} change={(next) => commit((p) => ({ ...p, aboutPhoto: { ...p.aboutPhoto, ...next } }))} />
            <Rows title="Add timeline entry" cap={10} items={value.timeline} change={list('timeline')} label={(item, at) => item.title || 'Entry ' + (at + 1)}
              fresh={() => ({ id: 'step-' + crypto.randomUUID().slice(0, 12), date: '', title: 'New entry', description: '' })}>
              {(item, save) => <>{(['date', 'title', 'description'] as const).map((key) => <Input key={key} label={key[0].toUpperCase() + key.slice(1)}
                value={item[key]} limit={key === 'description' ? 1200 : 120} lines={key === 'description'} change={(next) => save((row) => ({ ...row, [key]: next }))} />)}</>}
            </Rows>
          </>}
          {key === 'praise' && <>
            {text('Praise heading', 'praiseTitle')}
            <Rows title="Add testimonial" cap={8} items={value.quotes} change={list('quotes')} label={(item, at) => item.name || 'Testimonial ' + (at + 1)}
              fresh={() => ({ id: 'quote-' + crypto.randomUUID().slice(0, 12), quote: '', name: 'New sample', role: '' })}>
              {(item, save) => <>{(['quote', 'name', 'role'] as const).map((key) => <Input key={key} label={key[0].toUpperCase() + key.slice(1)}
                value={item[key]} limit={key === 'quote' ? 1200 : 120} lines={key === 'quote'} change={(next) => save((row) => ({ ...row, [key]: next }))} />)}</>}
            </Rows>
          </>}
          {key === 'contact' && <>
            {!formOnly && <>{text('Contact heading', 'contactTitle')}{text('Invitation', 'invitation', true)}{text('Email', 'email', false, 150)}</>}
            {text('Form HTTPS endpoint', 'endpoint', false, 1200)}
            <p className="panel-help">Use an endpoint you control that accepts cross-origin POST requests. Preview never submits entries.</p>
            {text('Submit button label', 'submitLabel')}{text('Success message', 'success', true)}{text('Error message', 'error', true)}
            <Rows title="Add form field" cap={16} items={value.fields} change={list('fields')} active={row} label={(item, at) => item.label || 'Field ' + (at + 1)}
              fresh={() => ({ id: 'field-' + crypto.randomUUID(), type: 'text' as const, label: 'New field', placeholder: '', help: '', limit: 0, required: false, options: [] })}>
              {(item, save) => <FieldControls field={item} change={(patch) => save((row) => ({ ...row, ...patch }))} />}
            </Rows>
          </>}
        </div>}
      </details>
    })}
    {focus === 'socials' && <details className="portfolio-group" open><summary>Footer & socials</summary>
      <Rows title="Add social link" cap={8} items={value.socials} change={list('socials')} label={(item, at) => item.label || 'Social link ' + (at + 1)} fresh={() => ({ label: '', url: '' })}>
        {(item, save) => <>
          <Input label="Link label" value={item.label} change={(label) => save((row) => ({ ...row, label }))} />
          <Input label="Social HTTPS URL" value={item.url} limit={1200} change={(url) => save((row) => ({ ...row, url }))} />
        </>}
      </Rows>
    </details>}
  </div>
}
