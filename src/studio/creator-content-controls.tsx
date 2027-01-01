import type { ReactNode } from 'react'
import type { CreatorKind } from '../catalog/creator/model'
import { creatorSamples } from '../catalog/creator/model'
import { creatorIcons } from '../catalog/elements/creator-components'
import type { PhotoContent } from '../catalog/photography/model'
import type { SitePage } from '../project/layout'
import { Numeric } from './layout-editor'
import { ImageFields, Input } from './portfolio-editor'

type TextKey = keyof Pick<PhotoContent, 'title' | 'text' | 'category' | 'action' | 'url' | 'body' | 'videoUrl' |
  'closeLabel' | 'endpoint' | 'success' | 'error' | 'shareFeedback' | 'location' | 'readingTime' | 'captions'>
type ToggleKey = keyof Pick<PhotoContent, 'featured' | 'liquid' | 'ring' | 'statusDot' | 'useStudioName' | 'pageHeading' |
  'sampleVideo' | 'videoPulse' | 'arrows' | 'dots' | 'stagger' | 'spotlight' | 'tier' | 'activeLink'>

export function CreatorContentControls({ kind, value, patch, siteName, rename, notice, fields, pages, mint, posts }: {
  kind: CreatorKind; value: PhotoContent; patch: (change: Partial<PhotoContent>) => void
  siteName: string; rename: (name: string) => void; notice: (message: string) => void
  fields?: ReactNode; pages: SitePage[]; mint: boolean
  posts: { id: string; title: string }[]
}) {
  function text(key: TextKey, label: string, limit = 160, lines = false) {
    return <Input label={label} value={value[key] ?? ''} change={(next) => patch({ [key]: next })} limit={limit} lines={lines} />
  }
  function toggle(key: ToggleKey, label: string, fallback = false) {
    return <label className="check-control"><input type="checkbox" checked={value[key] ?? fallback}
      onChange={(event) => patch({ [key]: event.target.checked })} /> {label}</label>
  }
  function destination() {
    return <>
      <label className="structure-field">Destination page<select value={value.destinationPage ?? ''} onChange={(event) =>
        patch({ destinationPage: event.target.value || undefined })}>
        <option value="">Use a link or section anchor</option>
        {value.destinationPage && !pages.some(({ id }) => id === value.destinationPage) && <option value={value.destinationPage}>Removed page</option>}
        {pages.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select></label>
      {text('url', value.destinationPage ? 'Section anchor (optional)' : 'HTTPS link or section anchor', 1200)}
    </>
  }
  function icon() {
    return <label className="structure-field">Icon<select value={value.icon ?? 'arrow'} onChange={(event) => patch({ icon: event.target.value })}>
      {creatorIcons.map((name) => <option key={name} value={name}>{name[0].toUpperCase() + name.slice(1)}</option>)}
    </select></label>
  }
  function picture(label: string) {
    const names = ['Portrait', 'Desk', 'Journal']
    return <>
      <label className="structure-field">Sample image<select value={value.media?.image ? 'upload' : value.usePlaceholder ? '' : value.sample ?? ''}
        onChange={(event) => {
          const sample = creatorSamples.find((name) => name === event.target.value)
          patch({ sample, usePlaceholder: !sample, media: { alt: value.media?.alt ?? '', position: value.media?.position ?? 50 } })
        }}>
        <option value="">Placeholder</option>
        {value.media?.image && <option value="upload">Uploaded image</option>}
        {creatorSamples.map((name, index) => <option key={name} value={name}>{names[index]}</option>)}
      </select></label>
      <ImageFields label={label} value={value.media ?? { alt: '', position: 50 }} error={notice}
        external={{ url: value.externalImageUrl, change: (externalImageUrl) => patch({ externalImageUrl }) }}
        change={(media) => patch({ media: { alt: '', position: 50, ...value.media, ...media },
          ...('image' in media && !media.image ? { usePlaceholder: true } : {}) })} />
    </>
  }
  if (kind === 'HEAD1') return <>{toggle('useStudioName', 'Use shared site name')}
    {value.useStudioName ? <Input label="Site name" value={siteName} limit={100} change={rename} /> : text('title', 'Heading')}
    {text('category', 'Eyebrow')}{text('text', 'Introduction', 1200, true)}{toggle('pageHeading', 'Use as page heading')}</>
  if (kind === 'TEXT1') return text('text', 'Text', 1200, true)
  if (kind === 'IMG2') return <>{text('title', 'Layer label')}{picture('Portrait')}{toggle('ring', 'Animated avatar ring', true)}
    {toggle('statusDot', 'Show status dot')}</>
  if (kind === 'BTN5' || kind === 'BTN9') return <>{text('title', kind === 'BTN5' ? 'Accessible link label' : 'Link label')}{icon()}{destination()}
    {kind === 'BTN9' && <>
      <label className="structure-field">Open a post lightbox<select value={value.dialogTarget ?? ''} onChange={(event) =>
        patch({ dialogTarget: event.target.value || undefined })}>
        <option value="">Use the link destination</option>
        {value.dialogTarget && !posts.some(({ id }) => id === value.dialogTarget) && <option value={value.dialogTarget}>Unavailable post</option>}
        {posts.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select></label>
      {toggle('featured', 'Featured link')}{value.featured && text('category', 'Featured badge label')}
      {toggle('liquid', 'Liquid fill on hover and focus', true)}{toggle('activeLink', 'Indicate the current page or section')}</>}</>
  if (kind === 'GROUP') return <>{text('title', 'Group label')}{toggle('tier', 'Use as navigation')}
    <label className="structure-field">Group style<select value={value.category ?? ''} onChange={(event) => patch({ category: event.target.value })}>
      <option value="">Stack</option><option value="profile">Centered profile</option><option value="social">Social row</option></select></label>
    {toggle('stagger', 'Stagger link entrances')}{value.stagger && <Numeric label="Stagger delay (ms)" value={value.staggerInterval ?? 80}
      min={0} max={400} change={(staggerInterval) => patch({ staggerInterval })} />}</>
  if (kind === 'TST5') return <>{text('title', 'Video title')}{text('category', 'Eyebrow')}{text('text', 'Poster caption', 1200, true)}
    {picture('Video poster')}{text('videoUrl', 'Direct HTTPS video URL', 1200)}{toggle('sampleVideo', 'Use bundled sample video when URL is empty')}
    <p className="panel-help">Use a direct video file such as MP4 or WebM. The player loads when visitors press play.</p>
    {text('action', 'Play button label')}{text('closeLabel', 'Close button label')}{text('body', 'Transcript or video description', 1200, true)}
    {text('captions', 'Timed captions (WebVTT)', 8000, true)}
    {text('error', 'Playback error message')}{toggle('videoPulse', 'Pulse the play button', true)}</>
  if (kind === 'CAR2') return <>{text('title', 'Carousel title')}{text('text', 'Introduction', 1200, true)}
    {(['desktopSlides', 'tabletSlides', 'phoneSlides'] as const).map((key, index) =>
      <Numeric key={key} label={`${['Desktop', 'Tablet', 'Phone'][index]} visible slides`} value={value[key] ?? [3, 2, 1.2][index]}
        min={1} max={4} step={.1} change={(next) => patch({ [key]: next })} />)}
    {toggle('arrows', 'Show arrows', true)}{toggle('dots', 'Show slide dots', true)}
    <label className="structure-field">Carousel transition<select value={value.carouselMotion ?? 'smooth'}
      onChange={(event) => patch({ carouselMotion: event.target.value === 'instant' ? 'instant' : 'smooth' })}>
      <option value="smooth">Smooth slide</option><option value="instant">Instant</option></select></label></>
  if (kind === 'CARD2') return <>{text('title', 'Card heading')}{text('text', 'Description', 1200, true)}{icon()}
    {toggle('spotlight', 'Enable pointer spotlight and icon lift', true)}</>
  if (kind === 'CARD9') return <>{text('title', 'Post title')}{text('category', 'Category')}{text('text', 'Excerpt', 1200, true)}
    {text('location', 'Date')}{text('readingTime', 'Reading time')}{picture('Post image')}{text('action', 'Read button label')}
    {destination()}{!value.destinationPage && !value.url && text('body', 'Post text in lightbox', 1200, true)}</>
  if (kind === 'FORM6') return <>{text('title', 'Newsletter title')}{text('text', 'Introduction', 1200, true)}
    {text('endpoint', 'Newsletter HTTPS endpoint', 1200)}{text('action', 'Submit label')}{text('success', 'Success message')}{text('error', 'Error message')}{fields}</>
  if (kind === 'UTL4') return <>{text('title', 'Share button label')}{text('shareFeedback', 'Copy confirmation')}
    {(['native', 'copy', 'email'] as const).map((option) => {
      const selected = value.shareOptions ?? ['native', 'copy', 'email']
      return <label key={option} className="check-control"><input type="checkbox" checked={selected.includes(option)}
        onChange={(event) => patch({ shareOptions: event.target.checked ? [...selected, option] : selected.filter((entry) => entry !== option) })} />
        {{ native: 'System share menu', copy: 'Copy link', email: 'Email link' }[option]}</label>
    })}</>
  if (kind === 'FOOT2') return <><Input label="Site name" value={siteName} change={rename} limit={100} />{text('text', 'Footer text', 1200, true)}</>
  if (kind === 'UTL1') return <>{text('title', 'Navigation label')}{text('action', 'Back link label')}{text('text', 'Current page label')}
    <label className="structure-field">Back link page<select value={value.destinationPage ?? ''}
      onChange={(event) => patch({ destinationPage: event.target.value || undefined })}>
      <option value="">Choose a page</option>{pages.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}</select></label></>
  return <>{text('title', 'Layer label')}
    <div className="element-two-columns">
      <label className="structure-field">Mesh start color<input type="color" value={value.gradientStart ?? (mint ? '#9debd3' : '#ff8a65')}
        onChange={(event) => patch({ gradientStart: event.target.value })} /></label>
      <label className="structure-field">Mesh end color<input type="color" value={value.gradientEnd ?? (mint ? '#a0cbed' : '#7e57c2')}
        onChange={(event) => patch({ gradientEnd: event.target.value })} /></label>
    </div>
    <button type="button" className="inline-action" onClick={() => patch({ gradientStart: undefined, gradientEnd: undefined })}>Reset mesh colors</button>
    <Numeric label="Drift duration (seconds)" value={value.motionDuration ?? 24} min={8} max={90} change={(motionDuration) => patch({ motionDuration })} />
    <Numeric label="Gradient intensity (%)" value={value.intensity ?? 76} min={0} max={100} change={(intensity) => patch({ intensity })} />
    {toggle('stagger', 'Animate background drift', true)}</>
}

