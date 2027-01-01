import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { resumeDesign } from '../src/catalog/resume/template'
import { createZip, renderSite, websiteSource } from '../src/exports/export'
import { initialProject, saveTemplate, applyDesign } from '../src/project/project'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'

it('composes the résumé catalog components with collapsed history and hidden references', () => {
  const project = resumeDesign(initialProject, false)
  const html = renderSite(project, { preview: true })
  for (const kind of ['SIDE1', 'IMG2', 'UTL8', 'TEXT1', 'INFO4', 'INFO7', 'UTL5', 'CARD4', 'GRID1', 'CARD1', 'FORM1', 'FOOT2']) {
    expect(html).toContain('data-component="' + kind + '"')
  }
  expect(renderSite(project)).toMatch(/<details>\s*<summary><span><strong>Associate designer/)
  expect(html).not.toContain('id="cv-references"')
  expect(html).not.toContain('data-endpoint="')
  project.resume!.showReferences = true
  expect(renderSite(project)).toContain('Sample testimonial')
})

it('round-trips résumé content, responsive options and reusable template drafts', async () => {
  const project = resumeDesign(initialProject, true)
  project.resume!.experience[0].role = 'Lead product designer'
  project.resume!.elementEdits = { 'cv-role': { responsive: { linked: false, phone: { textSize: 22 } } } }
  const saved = saveTemplate(project, 'Career template', 'career')
  const { bytes } = await saveProjectFile(saved)
  const restored = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
  const applied = applyDesign(initialProject, restored.templates[0].design)
  expect(renderSite(applied, { pageId: 'cv-experience' })).toContain('Lead product designer')
  expect(renderSite(applied)).toContain('--phone-text-size:22px')
  expect(renderSite(applied)).not.toContain('Lead product designer')
})

it('exports standalone assets, complete printable content and all framework adapters', async () => {
  const project = resumeDesign(initialProject, true)
  const { bytes } = await createZip(project)
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true })
  const archiveRoot = Object.keys(zip.files).find((key) => zip.files[key].dir && key.split('/').length === 2)!
  expect(zip.file(archiveRoot + 'assets/resume/source-serif.woff2')).not.toBeNull()
  expect(zip.file(archiveRoot + 'assets/resume/sample-portrait.jpg')).not.toBeNull()
  const print = await zip.file(archiveRoot + 'assets/resume/resume.html')!.async('string')
  const home = await zip.file(archiveRoot + 'index.html')!.async('string')
  expect(home).toContain(`resume.html · ${(new TextEncoder().encode(print).length / 1024).toFixed(0)} KB`)
  expect(print).toContain('Associate designer')
  expect(print).toContain('BFA in Communication Design')
  expect(print).toContain('<details open="">')
  for (const stack of ['react-js', 'react-ts', 'flask', 'fastapi'] as const) {
    const files = await websiteSource({ ...project, stack })
    if (stack.startsWith('react')) {
      expect(files['src/portfolio.js']).toContain('startResume')
      expect(files['public/assets/resume/resume.html']).toContain('Communication Design')
      const skills = Object.entries(files).find(([path]) => /\/cv-skills\.[jt]sx$/.test(path))?.[1]
      expect(skills).toContain('aria-valuenow={92}')
    } else {
      expect(files['static/scripts/resume.js']).toContain('startResume')
      expect(files['templates/pages/experience.html']).toContain('Associate designer')
    }
  }
})

it('keeps added résumé blocks independent through editable project files and framework exports', async () => {
  const project = resumeDesign(initialProject, false)
  const resume = project.resume!
  const kinds = ['SIDE1', 'UTL8', 'INFO4', 'GRID1', 'TST1', 'FORM1', 'FOOT2'] as const
  resume.insertedElements = kinds.map((kind) => ({ kind, id: 'extra-' + kind.toLowerCase(), page: 'home' }))
  resume.blockContent = {
    'extra-side1': { name: 'Independent profile' },
    'extra-utl8': { downloadLabel: 'Download complete profile' },
    'extra-info4': { experience: [{ ...resume.experience[0], role: 'Independent role' }] },
    'extra-grid1': { projects: [{ ...resume.projects[0], name: 'Independent project' }] },
    'extra-tst1': { references: [{ ...resume.references[0], quote: 'Independent reference' }] },
    'extra-form1': { submitLabel: 'Send a question' },
    'extra-foot2': { footer: 'Independent footer' },
  }
  const { bytes } = await saveProjectFile(project)
  const restored = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
  expect(restored.resume?.blockContent).toEqual(resume.blockContent)
  const preview = renderSite(restored, { preview: true })
  for (const [id, kind] of resume.insertedElements.map(({ id, kind }) => [id, kind])) {
    expect(preview.includes(`data-component="${kind}"`) && preview.includes(`data-studio-element="${id}"`)).toBe(true)
  }
  expect(preview.includes('data-element-binding="references:taylor"')).toBe(true)
  const files = await websiteSource({ ...restored, stack: 'react-ts' })
  const source = Object.entries(files).filter(([file]) => file.startsWith('src/components/sections/')).map(([, content]) => content).join('\n')
  for (const text of ['Independent profile', 'Independent role', 'Independent project', 'Independent reference', 'Send a question', 'Independent footer']) {
    expect(source.includes(text)).toBe(true)
  }
  expect(source).toContain('extra-form1-pf-form-note')
})
