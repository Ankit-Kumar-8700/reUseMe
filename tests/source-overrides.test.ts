import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { createZip, renderSite, websiteSource } from '../src/exports/export'
import { reviewSourceOverrides } from '../src/exports/source-review'
import { initialProject, projectSchema } from '../src/project/project'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'
import { acceptSourceOverride, overrideStatus, saveSourceOverride, withoutSourceOverride } from '../src/project/source-overrides'

describe('source overrides', () => {
  it('remembers the first generated version until a conflict is explicitly resolved', async () => {
    const edits = saveSourceOverride('html', 'index.html', 'my edit', 'original\r\n', [])
    const further = saveSourceOverride('html', 'index.html', 'new manual edit', 'regenerated', edits)
    expect(further[0].baseline).toBe('original\n')
    expect(overrideStatus(further[0], { 'index.html': 'original\r\n' })).toBe('edited')
    expect(overrideStatus(further[0], { 'index.html': 'regenerated' })).toBe('changed')
    const kept = acceptSourceOverride('html', 'index.html', 'regenerated', further)
    expect(kept[0].contents).toBe('new manual edit')
    expect(overrideStatus(kept[0], { 'index.html': 'regenerated' })).toBe('edited')
    expect(withoutSourceOverride('html', 'index.html', kept)).toEqual([])
  })

  it('round-trips overrides and rejects invalid source paths', async () => {
    const project = { ...initialProject, sourceOverrides: saveSourceOverride('html', 'index.html', 'edited', 'base', []) }
    const file = await saveProjectFile(project)
    const restored = await openProjectFile(new Blob([Uint8Array.from(file.bytes)]))
    expect(restored.sourceOverrides).toEqual(project.sourceOverrides)
    expect(projectSchema.safeParse({ ...project, sourceOverrides: [
      { ...project.sourceOverrides[0], path: '../outside.html' },
    ] }).success).toBe(false)
  })

  it('exports the chosen contents while keeping visual preview generated', async () => {
    const generated = await websiteSource(initialProject)
    const custom = '<!-- source override -->\n' + generated['index.html']
    const project = { ...initialProject, sourceOverrides: saveSourceOverride('html', 'index.html', custom, generated['index.html'], []) }
    expect(renderSite(project, { preview: true })).not.toContain('<!-- source override -->')
    const file = await createZip(project)
    const archive = await JSZip.loadAsync(file.bytes)
    expect(await archive.file('untitled-website/index.html')!.async('string')).toBe(custom)
    const changed = { ...project, name: 'A new site name' }
    await expect(createZip(changed)).rejects.toThrow('has generated changes')
    const differentStack = await createZip({ ...project, stack: 'flask' })
    const python = await JSZip.loadAsync(differentStack.bytes)
    expect(await python.file('untitled-website/templates/index.html')!.async('string')).not.toContain('source override')
  })

  it('never inserts an orphan file or exports invalid JSON silently', async () => {
    const missing = await reviewSourceOverrides('html', { 'index.html': 'home' },
      saveSourceOverride('html', 'pages/about.html', 'kept draft', 'old page', []))
    expect(missing.conflicts).toEqual(['pages/about.html'])
    expect(missing.files['pages/about.html']).toBeUndefined()
    const files = await websiteSource({ ...initialProject, stack: 'fastapi' })
    const invalid = await reviewSourceOverrides('fastapi', files,
      saveSourceOverride('fastapi', 'site_app/site.json', '{', files['site_app/site.json'], []))
    expect(invalid.errors.join()).toContain('Invalid JSON')
  })

  it('checks edited dependency declarations against the matching lockfile', async () => {
    const original = { ...initialProject, stack: 'react-ts' as const }
    const generated = await websiteSource(original)
    const manifest = JSON.parse(generated['package.json'])
    manifest.dependencies.unlocked = '1.0.0'
    await expect(createZip({ ...original, sourceOverrides:
      saveSourceOverride(original.stack, 'package.json', JSON.stringify(manifest), generated['package.json'], []),
    })).rejects.toThrow('disagree on dependencies')
  })
})
