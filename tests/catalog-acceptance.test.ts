import { chromium, firefox, webkit, type Route } from 'playwright-core'
import { expect, it } from 'vitest'
import { appendCombination, combinations } from '../src/catalog/builder/combinations'
import { siteAssets, websiteSource } from '../src/exports/export'
import { initialProject, projectSchema, type Project } from '../src/project/project'

const runtime = globalThis as typeof globalThis & {
  process?: { env: Record<string, string | undefined> }
  Buffer: { from: (data: string, encoding: string) => NonNullable<Parameters<Route['fulfill']>[0]>['body'] }
}
const run = runtime.process?.env.REUSEME_CATALOG_ACCEPTANCE === '1' ? it : it.skip
const engine = runtime.process?.env.REUSEME_CATALOG_BROWSER
const includeSecondary = runtime.process?.env.REUSEME_CATALOG_ROUTES === '1'

function stressProject(project: Project): Project {
  const builder = project.builder
  if (!builder) return project
  const content = Object.fromEntries(Object.entries(builder.content).map(([id, value]) => [id, {
    ...value,
    ...(value.title && value.title.length < 155 ? { title: (value.title + ' ' + 'LongUnbrokenWord'.repeat(7)).slice(0, 160) } : {}),
    ...(value.media || value.sample ? { media: undefined, sample: undefined, usePlaceholder: true } : {}),
  }]))
  const collections = builder.insertedElements.filter(({ kind }) => kind === 'GRID5')
  const rows = collections.length > 1 ? builder.insertedElements.filter(({ parent }) => parent === collections[1].id &&
    parent !== collections[0].id).map(({ id }) => id) : []
  const elementEdits = { ...builder.elementEdits }
  for (const id of rows) elementEdits[id] = { ...elementEdits[id], removed: true }
  const expanded = [...builder.insertedElements]
  const collection = collections[0]
  if (collection) {
    for (let index = 1; index <= 35; index++) {
      const id = 'stress-card-' + index
      expanded.push({ id, kind: 'CARD1', page: collection.page, parent: collection.id })
      content[id] = { title: 'Sample item ' + index, category: 'More results', usePlaceholder: true }
    }
  }
  return { ...project, builder: { ...builder, content, elementEdits, insertedElements: expanded } }
}

run('renders every Blank-built starter in both layouts, three themes and three widths', async () => {
  const browser = await (engine === 'firefox' ? firefox : engine === 'webkit' ? webkit : chromium).launch({
    executablePath: engine !== 'firefox' && engine !== 'webkit' ? runtime.process?.env.BROWSER_PATH || undefined : undefined,
  })
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const failures: string[] = []
  const filter = runtime.process?.env.REUSEME_CATALOG_FILTER?.split(',').map((value) => value.trim()).filter(Boolean)
  let files: Record<string, string> = {}
  let images = new Map<string, string>()
  await page.route('http://catalog.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    const type = path.split('.').at(-1)
    if (images.has(path)) {
      const source = images.get(path)!
      if (!source.startsWith('data:')) return route.fulfill({ status: 204 })
      const [header, data] = source.split(',')
      return route.fulfill({ contentType: header.slice(5).split(';')[0], body: runtime.Buffer.from(data, 'base64') })
    }
    if (!Object.hasOwn(files, path)) return route.fulfill({ status: 404, body: '' })
    return route.fulfill({ contentType: type === 'html' ? 'text/html' : type === 'css' ? 'text/css'
      : type === 'js' ? 'text/javascript' : 'text/plain', body: files[path] })
  })
  await page.route('https://**/*', (route) => route.abort())
  try {
    for (const { id, label } of combinations.filter(({ site }) => site)) {
      if (filter?.length && !filter.some((value) => label.includes(value))) continue
      for (const multi of [false, true]) {
        const result = appendCombination(initialProject, 'home', id, multi, true)
        expect(result.first, label).toBeDefined()
        const project = projectSchema.parse(runtime.process?.env.REUSEME_CATALOG_STRESS === '1' ? stressProject(result.project) : result.project)
        expect(project.layout.pages.length > 1, label).toBe(multi)
        for (const [index, theme] of (['paper','ink','mint'] as const).entries()) {
          const themed = { ...project, layout: { ...project.layout, pages: project.layout.pages.map((entry) => ({
            ...entry, design: { ...entry.design, theme, ...(id === 'creator' ? { creatorTheme: (['sunset','mint','studio'] as const)[index] } : {}) },
          })) } }
          const assets = siteAssets(themed)
          images = new Map([...assets].map(([data, path]) => [path, data]))
          files = await websiteSource(themed, assets)
          expect(files['styles/site.css'], label).toContain('.builder-site')
          const errors: string[] = []
          const record = (error: Error) => errors.push(error.message)
          page.on('pageerror', record)
          try {
            const routes = includeSecondary ? Object.keys(files).filter((path) => path === 'index.html' || /^pages\/[^/]+\.html$/.test(path))
              : ['index.html']
            for (const route of routes) {
              const response = await page.goto('http://catalog.test/' + route, { waitUntil: 'domcontentloaded' })
              expect(response?.ok(), label + ' / ' + route).toBe(true)
              await page.locator('main').waitFor()
              await page.waitForFunction(() => Array.from(document.styleSheets).some(({ cssRules }) => cssRules.length > 10))
              for (const width of [360, 768, 1280]) {
                await page.setViewportSize({ width, height: 900 })
                const overflow = await page.evaluate(async () => {
                  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
                  const actual = document.documentElement.scrollWidth
                  if (actual <= innerWidth + 2) return
                  const offenders = [...document.body.querySelectorAll('*')].flatMap((element) => {
                    const bounds = element.getBoundingClientRect()
                    let right = bounds.right
                    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
                      if (['hidden','clip','auto','scroll'].includes(getComputedStyle(parent).overflowX)) {
                        right = Math.min(right, parent.getBoundingClientRect().right)
                      }
                    }
                    return bounds.width && right > innerWidth + 2
                      ? [{ right, name: element.tagName + '.' + (element.getAttribute('class') ?? '') +
                        '/' + (element.parentElement?.className || '') }] : []
                  }).sort((a, b) => b.right - a.right).slice(0, 6)
                  return actual + ' (' + offenders.map(({ name, right }) => name + ' @ ' + Math.round(right)).join(', ') + ')'
                })
                if (overflow) failures.push(label + ' / ' + route + ' / ' + (multi ? 'multipage' : 'single page') + ' / ' + theme + ' / ' + width + ': ' + overflow)
              }
            }
            if (errors.length) failures.push(label + ' / ' + theme + ': ' + errors.join(', '))
          } finally { page.off('pageerror', record) }
        }
      }
      console.log('Checked ' + label)
    }
  } finally { await browser.close() }
  expect(failures).toEqual([])
}, includeSecondary ? 1_800_000 : 600_000)
