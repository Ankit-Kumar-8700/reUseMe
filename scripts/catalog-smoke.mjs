import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { parse } from 'parse5'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const origin = 'https://catalog-check.test'
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2' }
const names = ['portfolio', 'resume', 'photography', 'developer', 'creator']
const states = ['paper', 'ink', 'mint']
const sizes = [360, 768, 1280]
const vite = await createServer({ configFile: false, logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true }, appType: 'custom' })
const { initialProject } = await vite.ssrLoadModule('/src/project/project.ts')
const { createZip, renderSite } = await vite.ssrLoadModule('/src/exports/export.ts')
const { pageFile } = await vite.ssrLoadModule('/src/project/layout.ts')
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const failures = []
const children = (node) => [node, ...(node.childNodes ?? []).flatMap(children)]
const attr = (node, key) => node.attrs?.find(({ name }) => name === key)?.value

try {
  for (const name of names) {
    const design = (await vite.ssrLoadModule('/src/catalog/' + name + '/template.ts'))[name + 'Design']
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    let files, override
    await page.route(origin + '/**', async (route) => {
      const path = new URL(route.request().url()).pathname.slice(1)
      const asset = path === 'index.html' && override ? override : files?.get(path)
      await route.fulfill(asset ? { body: asset, contentType: mime[path.split('.').at(-1)] ?? 'application/octet-stream' } : { status: 404 })
    })
    const check = (passed, issue) => { if (!passed) failures.push(name + ' ' + issue) }
    let routes = 0
    try {
      for (const multi of [true, false]) {
        override = undefined
        const project = design(initialProject, multi)
        const zip = await JSZip.loadAsync((await createZip(project)).bytes, { checkCRC32: true })
        files = new Map(await Promise.all(Object.entries(zip.files).filter(([, file]) => !file.dir)
          .map(async ([path, file]) => [path.split('/').slice(1).join('/'), await file.async('nodebuffer')])))
        const documents = new Map(project.layout.pages.map((entry) => {
          const path = pageFile(project.layout, entry)
          const document = children(parse(files.get(path).toString('utf8')))
          return [path, { ids: document.flatMap((node) => attr(node, 'id') || []),
            links: document.filter((node) => node.tagName === 'a').flatMap((node) => attr(node, 'href') || []) }]
        }))
        routes += documents.size
        for (const [path, { ids, links }] of documents) {
          check(new Set(ids).size === ids.length, 'duplicate IDs on ' + path)
          for (const href of links) {
            const target = new URL(href, origin + '/' + path)
            if (target.origin !== origin) continue
            const targetPath = target.pathname.slice(1)
            check(files.has(targetPath), 'missing link from ' + path + ' to ' + targetPath)
            if (target.hash && documents.has(targetPath)) {
              check(documents.get(targetPath).ids.includes(decodeURIComponent(target.hash.slice(1))), 'missing anchor on ' + targetPath + target.hash)
            }
          }
          const response = await page.goto(origin + '/' + path, { waitUntil: 'domcontentloaded' })
          check(response?.ok(), 'failed to open ' + path)
          check(await page.locator('main h1').count() === 1, 'incorrect main heading count on ' + path)
          for (const width of sizes) {
            await page.setViewportSize({ width, height: 900 })
            check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path + ' overflows at ' + width)
          }
        }
        if (name === 'creator') {
          const expanded = structuredClone(project)
          const parent = multi ? 'creator-latest-preview' : 'creator-latest'
          const model = expanded.creator
          for (let i = 0; i < 7; i++) {
            const id = 'catalog-stress-post-' + i
            model.insertedElements.push({ id, kind: 'CARD9', page: 'home', parent })
            model.content[id] = { title: 'Extra post ' + i, category: 'Journal', text: 'Example' }
          }
          override = renderSite(expanded)
          await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' })
          const list = page.locator('#' + parent)
          await list.getByRole('button', { name: multi ? 'Page 2' : 'Load more', exact: true }).click()
          check(await list.locator('[data-catalog-item]:visible').count() === (multi ? 3 : 10), 'long carousel list did not page correctly')
          if (multi) {
            await list.getByLabel('Filter by category').selectOption('Studio notes')
            check(await list.locator('[data-catalog-item]:visible').count() === 1, 'post filtering did not reset pagination')
          }
        }
        if (multi) continue
        for (const theme of name === 'creator' ? ['sunset', 'mint', 'studio'] : states) {
          const themed = structuredClone(project)
          themed.layout.pages[0].design = name === 'creator' ? { creatorTheme: theme } : { theme }
          override = renderSite(themed)
          await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' })
          await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
          const contrast = await page.evaluate(async () => {
            const result = await window.axe.run({ runOnly: ['color-contrast'] })
            return result.violations.flatMap(({ nodes }) => nodes.map(({ target }) => target.join(' ')))
          })
          check(contrast.length === 0, theme + ' contrast failures ' + contrast.join(', '))
        }
        const stress = structuredClone(project)
        stress.name = 'W'.repeat(90)
        if (name === 'portfolio') stress.portfolio.projects = []
        else if (name === 'resume') stress.resume.projects = []
        else {
          const model = stress[name]
          const headingId = { photography: 'photo-about', developer: 'developer-hero', creator: 'creator-name' }[name]
          model.content[headingId].title = stress.name
          model.insertedElements = model.insertedElements.filter(({ kind }) => !['IMG8', 'CARD12', 'CARD9'].includes(kind))
          for (const value of Object.values(model.content)) {
            delete value.sample
            delete value.media
            value.usePlaceholder = true
          }
        }
        await page.setViewportSize({ width: 360, height: 900 })
        override = renderSite(stress)
        await page.goto(origin + '/index.html', { waitUntil: 'domcontentloaded' })
        const measured = await page.evaluate(() => document.documentElement.scrollWidth)
        check(measured <= 360, 'long content overflows to ' + measured + ' px')
      }
      console.log(name + ' checked ' + routes + ' pages and three themes')
    } finally { await page.close() }
  }
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
  await vite.close()
}
