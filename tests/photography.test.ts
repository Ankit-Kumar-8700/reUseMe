import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { photographyDesign } from '../src/catalog/photography/template'
import { photographyInsertableKinds } from '../src/catalog/elements/model'
import { applyDesign, initialProject, saveTemplate } from '../src/project/project'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'
import { createZip, renderSite, websiteSource } from '../src/exports/export'
import { readElementEntries } from '../src/catalog/elements/render'
import { bookingFields } from '../src/catalog/photography/model'

it('composes every Photography Studio component from the same editable element model', () => {
  const project = photographyDesign(initialProject, false)
  const preview = renderSite(project, { preview: true })
  const entries = readElementEntries(preview)
  const used = new Set(entries.map(({ kind }) => kind))
  for (const kind of photographyInsertableKinds.filter((value) => value !== 'HEAD1')) expect(used.has(kind)).toBe(true)
  expect(entries.find(({ id }) => id === 'photo-gallery-wedding')?.parent).toBe('photo-masonry')
  expect(preview.includes('data-ph-lightbox')).toBe(true)
  expect(preview.includes('data-endpoint=')).toBe(false)
  expect(preview.includes('16:00 (unavailable)')).toBe(true)
  expect(photographyDesign(initialProject, false, true).photography?.insertedElements).toEqual([])
})

it('round-trips customization and generates standalone galleries, assets, and stack-specific source', async () => {
  const project = photographyDesign(initialProject, true)
  project.photography!.content['photo-gallery-coast'].title = 'The headland'
  const draft = saveTemplate(project, 'Photography draft', 'photography-draft')
  const { bytes } = await saveProjectFile(draft)
  const restored = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
  const design = applyDesign(initialProject, restored.templates[0].design)
  const home = renderSite(design)
  const work = renderSite(design, { pageId: 'photo-work' })
  expect(home).toContain('pages/work.html#photo-gallery')
  expect(work).toContain('The headland')
  expect(work).toContain('../assets/photography/coast.jpg')
  const exported = await createZip(design)
  const zip = await JSZip.loadAsync(exported.bytes, { checkCRC32: true })
  expect(Object.keys(zip.files).some((file) => file.endsWith('assets/photography/jost.woff2'))).toBe(true)
  expect(Object.keys(zip.files).some((file) => file.endsWith('scripts/photography.js'))).toBe(true)
  for (const stack of ['react-js', 'react-ts', 'flask', 'fastapi'] as const) {
    const files = await websiteSource({ ...design, stack })
    const script = stack.startsWith('react') ? 'src/portfolio.js' : 'static/scripts/photography.js'
    expect(files[script]).toContain('initPhotoLightbox')
  }
})

it('exports nested text and quote controls, independent slide links, and reordered booking fields', () => {
  const project = photographyDesign(initialProject, false)
  const photo = project.photography!
  photo.insertedElements.push(
    { id: 'intro-link', kind: 'BTN4', page: 'home', placement: { target: 'photo-intro', position: 'inside' } },
    { id: 'quote-link', kind: 'BTN4', page: 'home', placement: { target: 'photo-quote', position: 'inside' } },
  )
  photo.content['intro-link'] = { title: 'Intro link', url: '#photo-gallery' }
  photo.content['quote-link'] = { title: 'Quote link', url: '#photo-booking' }
  photo.content['photo-slide-wedding-cta'].title = 'Independent slide action'
  photo.content['photo-gallery'].filterMotion = false
  photo.content['photo-gallery-wedding'].captionMode = 'always'
  const defaults = bookingFields({
    labels: ['Service', 'Your date', 'Your time', 'Reply to', 'Message'],
    services: ['Wedding'], times: ['09:00', '12:00'], unavailable: ['12:00'],
  })
  const email = defaults.find(({ id }) => id === 'email')!
  photo.content['photo-booking'].fields = [
    { ...email, label: 'Phone for enquiries', type: 'tel' },
    ...defaults.filter(({ id }) => id !== 'email' && id !== 'message'),
  ]
  const preview = renderSite(project, { preview: true })
  const entries = readElementEntries(preview)
  expect(entries.find(({ id }) => id === 'intro-link')?.parent).toBe('photo-intro')
  expect(entries.find(({ id }) => id === 'quote-link')?.parent).toBe('photo-quote')
  expect(entries.find(({ id }) => id === 'photo-slide-wedding-cta')?.label).toBe('Independent slide action')
  const fields = entries.filter(({ binding }) => binding?.startsWith('booking-field:'))
  expect(fields.map(({ label }) => label)).toEqual(['Phone for enquiries', 'Service', 'Your date', 'Your time'])
  const exported = renderSite(project)
  expect(exported).toContain('type="tel"')
  expect(exported).toContain('12:00 (unavailable)')
  expect(exported).not.toContain('name="message"')
  expect(exported).toContain('data-filter-motion="false"')
  expect(exported).toContain('data-caption-mode="always"')
})
