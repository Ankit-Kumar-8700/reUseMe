import type { ReactNode } from 'react'
import type { InsertableKind } from '../catalog/elements/model'
import type { PhotoContent } from '../catalog/photography/model'
import type { SitePage } from '../project/layout'
import { ImageFields, Input, Lines } from './portfolio-editor'
import { Numeric } from './layout-editor'

type TextKey = keyof Pick<PhotoContent, 'title' | 'text' | 'category' | 'location' | 'action' | 'url' |
  'body' | 'email' | 'endpoint' | 'emptyMessage' | 'success' | 'error' | 'author' | 'readingTime' | 'icon'>

export function DeveloperContentControls({ kind, value, patch, siteName, rename, notice, fields, samples, pages }: {
  kind: InsertableKind; value: PhotoContent; patch: (change: Partial<PhotoContent>) => void
  siteName: string; rename: (name: string) => void; notice: (text: string) => void; fields?: ReactNode
  samples: readonly NonNullable<PhotoContent['sample']>[]
  pages: SitePage[]
}) {
  function text(key: TextKey, label: string, limit = 160, lines = false) {
    return <Input label={label} value={value[key] ?? ''} change={(next) => patch({ [key]: next })} limit={limit} lines={lines} />
  }
  function toggle(key: 'scramble' | 'typing' | 'spotlight' | 'filterMotion' | 'stagger' | 'countMotion' | 'timelineMotion', label: string) {
    return <label className="check-control"><input type="checkbox" checked={value[key] !== false}
      onChange={(event) => patch({ [key]: event.target.checked })} /> {label}</label>
  }
  function lines(label: string) {
    return <Lines label={label} value={value.details ?? []} limit={16} change={(details) => patch({ details })} />
  }
  function picture() {
    return <>
      <label className="structure-field">Sample image<select value={value.media?.image ? 'upload' : value.usePlaceholder ? '' : value.sample ?? ''}
        onChange={(event) => {
          const sample = samples.find((name) => name === event.target.value)
          patch({ sample, usePlaceholder: !sample, media: { alt: sample ? sample + ' sample interface' : '', position: 0 } })
        }}>
        <option value="">No image</option>
        {value.media?.image && <option value="upload">Uploaded image</option>}
        {samples.map((name) => <option key={name} value={name}>{name}</option>)}
      </select></label>
      <ImageFields label="Screenshot or cover" value={value.media ?? { alt: '', position: 50 }} error={notice}
        external={{ url: value.externalImageUrl, change: (externalImageUrl) => patch({ externalImageUrl }) }}
        change={(media) => patch({ media: { alt: '', position: 50, ...value.media, ...media },
          ...('image' in media && !media.image ? { usePlaceholder: true } : {}) })} />
    </>
  }
  function destination() {
    return <>
      <label className="structure-field">Destination page
        <select value={value.destinationPage ?? ''} onChange={(event) => patch({ destinationPage: event.target.value || undefined })}>
          <option value="">Use a link or section anchor</option>
          {value.destinationPage && !pages.some(({ id }) => id === value.destinationPage) &&
            <option value={value.destinationPage}>Removed page</option>}
          {pages.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}
        </select>
      </label>
      {text('url', value.destinationPage ? 'Section anchor (optional)' : 'HTTPS link or section anchor', 1200)}
    </>
  }
  if (kind === 'NAV1') return <><Input label="Site handle" value={siteName} change={rename} limit={100} />{text('title', 'Mobile menu label')}</>
  if (kind === 'UTL1') return <>{text('text', 'Current page label')}{text('action', 'Back link label')}{destination()}</>
  if (kind === 'BTN4') return <>{text('title', 'Button label')}{destination()}</>
  if (kind === 'TEXT1') return text('text', 'Text', 1200, true)
  if (kind === 'TEXT5') return <>{text('title', 'Terminal label')}{lines('Terminal lines')}{toggle('typing', 'Animate terminal typing')}
    {value.typing !== false && <>
      <label className="structure-field">Terminal playback
        <select value={value.typingMode ?? 'cycle'} onChange={(event) => patch({ typingMode: event.target.value === 'once' ? 'once' : 'cycle' })}>
          <option value="cycle">Type, pause, delete, and repeat</option><option value="once">Type once</option>
        </select>
      </label>
      <Numeric label="Typing delay per character (ms)" value={value.revealDelay ?? 25} min={5} max={200} change={(revealDelay) => patch({ revealDelay })} />
      {value.typingMode !== 'once' && <>
        <p className="panel-help">Separate command groups with a blank line.</p>
        <Numeric label="Hold before deleting (ms)" value={value.typingPause ?? 1800} min={250} max={6000} change={(typingPause) => patch({ typingPause })} />
        <Numeric label="Delete delay per character (ms)" value={value.typingDelete ?? 20} min={5} max={150} change={(typingDelete) => patch({ typingDelete })} />
      </>}
    </>}</>
  if (kind === 'OVR6') return <>{text('title', 'Technology')}{text('icon', 'Icon text', 16)}{text('text', 'Tooltip text')}
    <Numeric label="Tooltip delay (ms)" value={value.tooltipDelay ?? 300} min={0} max={2000} change={(tooltipDelay) => patch({ tooltipDelay })} /></>
  if (kind === 'CARD12') return <>{text('title', 'Project name')}{text('category', 'Filter category')}{text('text', 'Description', 1200, true)}
    {text('body', 'Project details in lightbox', 1200, true)}{text('action', 'Details button label')}
    {lines('Project tags')}{picture()}{toggle('spotlight', 'Pointer spotlight')}</>
  if (kind === 'CARD9') return <>{text('title', 'Article title')}{text('category', 'Category')}{text('text', 'Excerpt', 1200, true)}
    {text('author', 'Author')}{text('location', 'Article date')}{text('readingTime', 'Reading time')}
    {text('action', 'Article link label')}{destination()}{text('body', 'Article in lightbox', 1200, true)}{picture()}
    <ImageFields label="Author avatar" value={value.avatar ?? { alt: '', position: 50 }} error={notice}
      change={(avatar) => patch({ avatar: { alt: '', position: 50, ...value.avatar, ...avatar } })} /></>
  if (kind === 'FORM1') return <>{text('title', 'Contact heading')}{text('text', 'Invitation', 1200, true)}
    {text('email', 'Email to copy', 150)}{text('category', 'Copy email button label')}{text('endpoint', 'Form HTTPS endpoint', 1200)}
    {text('action', 'Submit label')}{text('success', 'Success message')}{text('error', 'Error message')}{fields}</>
  if (kind === 'FOOT2') return <><Input label="Site handle" value={siteName} change={rename} limit={100} />{text('text', 'Footer text', 1200, true)}</>
  if (kind === 'GRID5') return <>{text('title', 'Heading')}{text('text', 'Introduction', 1200, true)}
    {text('action', 'All projects label')}{text('emptyMessage', 'Empty projects message')}{toggle('filterMotion', 'Animate filter changes')}
    {toggle('scramble', 'Scramble heading on entry')}
    <Numeric label="Filter transition (ms)" value={value.transitionMs ?? 250} min={100} max={2000} change={(transitionMs) => patch({ transitionMs })} /></>
  return <>{text('title', 'Heading')}{text('text', 'Description', 1200, true)}
    {kind === 'HEAD1' && <label className="check-control"><input type="checkbox" checked={!!value.pageHeading}
      onChange={(event) => patch({ pageHeading: event.target.checked })} /> Use as page heading</label>}
    {kind === 'HERO1' && text('category', 'Role label')}
    {kind === 'GRID1' && <><Numeric label="Desktop columns" value={value.columns ?? 3} min={2} max={4} change={(columns) => patch({ columns })} />
      {toggle('stagger', 'Stagger the grid entrance')}</>}
    {kind === 'INFO3' && <>
      <label className="check-control"><input type="checkbox" checked={value.figure !== undefined}
        onChange={(event) => patch({ figure: event.target.checked ? value.figure ?? 0 : undefined })} /> Display as a single figure</label>
      {value.figure !== undefined && <><Numeric label="Figure" value={value.figure} min={0} max={999999} change={(figure) => patch({ figure: figure ?? 0 })} />
        {toggle('countMotion', 'Animate count-up')}</>}
    </>}
    {kind === 'INFO4' && <>
      <label className="check-control"><input type="checkbox" checked={!!value.tier}
        onChange={(event) => patch({ tier: event.target.checked })} /> Display as a single commit</label>
      {value.tier ? <>{text('icon', 'Short code', 16)}{text('category', 'Date')}</> : <>
        {toggle('timelineMotion', 'Draw timeline as it scrolls')}
        <label className="check-control"><input type="checkbox" checked={!!value.alternating}
          onChange={(event) => patch({ alternating: event.target.checked })} /> Alternate entries on desktop</label>
      </>}
    </>}
    {!(kind === 'INFO3' && value.figure !== undefined) && !(kind === 'INFO4' && value.tier) && toggle('scramble', 'Scramble heading on entry')}
  </>
}
