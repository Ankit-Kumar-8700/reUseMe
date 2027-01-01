import { expect, test } from 'vitest'
import { flatten, part } from '../src/catalog/builder/blueprint'
import { creatorDesign } from '../src/catalog/creator/template'
import { developerDesign } from '../src/catalog/developer/template'
import { readElementEntries } from '../src/catalog/elements/render'
import { photographyDesign } from '../src/catalog/photography/template'
import { portfolioDesign } from '../src/catalog/portfolio/template'
import { resumeDesign } from '../src/catalog/resume/template'
import { renderSite, websiteSource } from '../src/exports/export'
import { exportStacks, isPythonStack } from '../src/exports/export-stacks'
import { initialProject, projectSchema } from '../src/project/project'

test.each([
  { name: 'Portfolio', design: portfolioDesign }, { name: 'Résumé', design: resumeDesign },
  { name: 'Photography', design: photographyDesign }, { name: 'Developer', design: developerDesign },
  { name: 'Creator', design: creatorDesign },
])('$name keeps its native elements when a shared component is added to a page', ({ design }) => {
  const project = design(initialProject, true)
  const [home, target] = project.layout.pages
  const before = readElementEntries(renderSite(project, { preview: true, pageId: target.id }))
  const builder = flatten({ [target.id]: [part('INFO19', { title: 'Artist workshops', hoursTimeZone: 'UTC' }, [], 'new-schedule', { animation: 'bounce' })] })
  const mixed = projectSchema.parse({ ...project, builder })
  const after = renderSite(mixed, { preview: true, pageId: target.id })
  const editorEntries = readElementEntries(after)
  expect(editorEntries.filter(({ sharedCatalog }) => !sharedCatalog)).toEqual(before)
  expect(editorEntries).toContainEqual(expect.objectContaining({ id: 'new-schedule', kind: 'INFO19', sharedCatalog: true }))
  expect(after).toContain('data-element-animation="bounce"')
  expect(renderSite(mixed, { pageId: home.id })).not.toContain('id="new-schedule"')
})

test.each(exportStacks)('mixed Portfolio pages package both interaction sets for %s', async (stack) => {
  const project = portfolioDesign({ ...initialProject, stack }, false)
  const builder = flatten({ home: [part('INFO19', { title: 'Artist workshops' }, [], 'new-schedule')] })
  const files = await websiteSource(projectSchema.parse({ ...project, builder }))
  const runtime = files[stack === 'html' ? 'scripts/portfolio.js' : isPythonStack(stack) ? 'static/scripts/portfolio.js' : 'src/portfolio.js']
  expect(runtime).toContain('function startPortfolio(')
  expect(runtime).toContain('function startWeekSchedules(')
  expect(runtime.match(/function startCatalogDialogs\(/g)).toHaveLength(1)
  expect(Object.values(files).some((file) => file.includes('Artist workshops'))).toBe(true)
  expect(Object.values(files).some((file) => file.includes('Selected work'))).toBe(true)
})
