import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { creatorArtwork } from '../src/catalog/creator/assets'
import { creatorDesign } from '../src/catalog/creator/template'
import { creatorInsertableKinds } from '../src/catalog/elements/model'
import { readElementEntries } from '../src/catalog/elements/render'
import { createZip, projectWarnings, renderSite, websiteSource } from '../src/exports/export'
import { applyDesign, initialProject, projectSchema, saveTemplate, updatePage } from '../src/project/project'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'

it('composes reusable Creator elements and keeps preview subscriptions disabled', () => {
  const single = creatorDesign(initialProject, false)
  const multi = creatorDesign(initialProject, true)
  expect(projectSchema.safeParse(single).success).toBe(true)
  expect(projectSchema.safeParse(multi).success).toBe(true)
  const entries = multi.layout.pages.flatMap(({ id }) => readElementEntries(renderSite(multi, { pageId: id, preview: true })))
  expect(new Set(entries.filter(({ kind }) => kind !== 'GROUP').map(({ kind }) => kind)))
    .toEqual(new Set(creatorInsertableKinds.filter((kind) => kind !== 'GROUP')))
  const svg = renderSite(single)
  expect(svg.match(/<h1[ >]/g)).toHaveLength(1)
  expect(svg).toContain('aria-label="Newsletter"')
  expect(svg).toContain('data-cl-dialog-open="creator-card-desk-reset-post"')
  expect(svg).toContain('assets/creator/desk-reset.webm')
  expect(svg).not.toContain('<video')
  expect(projectWarnings(single).join(' ')).toContain('HTTPS endpoint')
  single.creator!.content['creator-newsletter'].endpoint = 'https://forms.example.test/subscribe'
  expect(renderSite(single)).toContain('data-endpoint="https://forms.example.test/subscribe"')
  expect(renderSite(single, { preview: true })).not.toContain('https://forms.example.test/subscribe')
  expect(creatorDesign(initialProject, false, true).creator?.insertedElements).toEqual([])
  single.creator!.elementEdits!['creator-tip'] = { click: { action: 'scroll', target: 'creator-about' } }
  expect(renderSite(single, { preview: true })).toMatch(/<a[^>]*data-studio-element="creator-tip"[^>]*href="#creator-about"/)
})

it('preserves Creator drafts and resolves post links by page ID across exports', async () => {
  const project = creatorDesign(initialProject, true)
  project.creator!.content['creator-latest'].phoneSlides = 1.5
  project.creator!.elementEdits!['creator-name'] = { color: '#fa0088', font: 'serif', repeat: 2, intensity: 75,
    responsive: { linked: false, phone: { textSize: 29, order: -2 } } }
  const draft = saveTemplate(project, 'Creator draft', 'creator-draft')
  const { bytes } = await saveProjectFile(draft)
  const saved = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
  const restored = updatePage(applyDesign(initialProject, saved.templates[0].design), 'creator-post-paper-journal',
    (page) => ({ ...page, slug: 'new-post', design: { creatorTheme: 'mint' } }))
  restored.creator!.elementEdits!['creator-name'].backdrop = {
    mode: 'image', media: { alt: '', position: 34, image: creatorArtwork['creator-avatar'] }, fit: 'contain',
  }
  const listing = renderSite(restored, { pageId: 'creator-posts-page' })
  const home = renderSite(restored)
  expect(home).toContain('data-element-font="serif"')
  expect(home).toContain('background-image:url(&quot;assets/creator/creator-avatar.webp&quot;)')
  expect(home).toContain('data-element-order-phone="-2"')
  expect(home).toContain('--element-iterations:2')
  expect(listing).toContain('new-post.html#content')
  expect(listing).toContain('--cl-slides-phone:1.5')
  const detail = renderSite(restored, { pageId: 'creator-post-paper-journal' })
  expect(detail).toContain('data-cl-palette="mint"')
  expect(detail).toContain('posts.html#content')
  expect(detail.match(/<h1[ >]/g)).toHaveLength(1)
  const zip = await JSZip.loadAsync((await createZip(restored)).bytes, { checkCRC32: true })
  const keys = Object.keys(zip.files)
  for (const file of ['assets/creator/desk-reset.webm', 'assets/creator/creator-highlight.vtt', 'assets/creator/poppins-400.woff2', 'licenses/Poppins.txt', 'pages/new-post.html']) {
    expect(keys.some((path) => path.endsWith('/' + file))).toBe(true)
  }
  expect(keys.filter((path) => path.endsWith('.html'))).toHaveLength(6)
  for (const stack of ['react-js', 'react-ts', 'flask', 'fastapi'] as const) {
    const files = await websiteSource({ ...restored, stack })
    const react = stack.startsWith('react')
    expect(files[react ? 'src/portfolio.js' : 'static/scripts/creator.js']).toContain('startCreator')
    expect(files['README.md']).toContain('URL-encoded POST')
    if (!react) expect(files['templates/index.html']).toContain('static/assets/creator/desk-reset.webm')
  }
})

