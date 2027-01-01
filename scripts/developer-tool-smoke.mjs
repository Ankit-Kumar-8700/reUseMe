import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const require = createRequire(import.meta.url)
const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const studioUrl = new URL('studio/', studio.resolvedUrls.local[0]).href
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', ttf: 'font/ttf' }
const exact = (scope, role, name) => scope.getByRole(role, { name, exact: true })
let files = new Map()
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files.get(path)
  if (!file) return response.writeHead(404).end()
  response.setHeader('Content-Type', types[path.split('.').at(-1)] ?? 'application/octet-stream')
  response.end(await file.async('nodebuffer'))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port

async function exportSite(editor) {
  await exact(editor, 'button', 'Export ZIP').click()
  const warnings = editor.getByRole('checkbox', { name: /reviewed these warnings/ })
  if (await warnings.count()) await warnings.check()
  const download = editor.waitForEvent('download')
  await exact(editor, 'button', 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  return new Map(Object.values(zip.files).filter((file) => !file.dir).map((file) => [file.name.split('/').slice(1).join('/'), file]))
}

async function checkPages(page, routes, background) {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    for (const route of routes) {
      assert.equal((await page.goto(origin + route)).status(), 200)
      assert.equal(await page.locator('main h1').count(), 1, route)
      assert.equal(await page.locator('body').evaluate((node) => node.style.getPropertyValue('--page-paper')), background)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' at ' + width)
      if (width === 768) continue
      await page.evaluate(() => document.fonts.ready)
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
      const violations = await page.evaluate(async () => (await window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
      })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
      assert.deepEqual(violations, [], route + ' ' + background + ' at ' + width)
    }
  }
}

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
    await editor.goto(studioUrl)
    await exact(editor, 'button', 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await exact(picker, 'button', 'Technology and apps').click()
    await picker.getByRole('button', { name: /^Developer Tool and Docs/ }).click()
    if (multi) await picker.getByLabel('Developer Tool layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    const command = 'npm install --save-dev ./kiteframe-example.tgz'
    await canvas.locator('#kite-hero h1').waitFor()
    await editor.getByLabel('Selected element', { exact: true }).selectOption('kite-hero-command')
    await settings(editor, 'Content').click()
    await editor.getByRole('textbox', { name: /^Code or command/ }).fill(command)
    await canvas.locator('#kite-hero-command code').filter({ hasText: command }).waitFor()
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Typing duration (ms)', { exact: true }).fill('1500')
    await editor.getByText('Typing timing', { exact: true }).click()
    await editor.getByLabel('Typing delay (ms)', { exact: true }).fill('120')
    await editor.getByLabel('Typing easing', { exact: true }).selectOption('ease-in-out')
    await editor.getByLabel('Typing intensity (%)', { exact: true }).fill('75')
    await editor.getByLabel('Typing passes', { exact: true }).fill('2')
    await editor.getByText('Checkmark timing', { exact: true }).click()
    await editor.getByLabel('Checkmark delay (ms)', { exact: true }).fill('100')
    await editor.getByLabel('Checkmark passes', { exact: true }).fill('2')
    await canvas.locator('#kite-hero-command[style*="1500ms"][style*="--docs-type-repeat:2"][style*="--docs-copy-repeat:2"]').waitFor({ state: 'attached' })
    const selected = editor.getByLabel('Selected element', { exact: true })
    await selected.selectOption('kite-examples')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Tab transition (ms)', { exact: true }).fill('450')
    await editor.getByText('Tab transition timing', { exact: true }).click()
    await editor.getByLabel('Tab transition delay (ms)', { exact: true }).fill('40')
    await editor.getByLabel('Tab transition intensity (%)', { exact: true }).fill('80')
    await editor.getByLabel('Tab transition passes', { exact: true }).fill('2')
    await canvas.locator('#kite-examples[style*="--docs-tab-repeat:2"]').waitFor({ state: 'attached' })
    if (multi) {
      await editor.getByLabel('Preview page', { exact: true }).selectOption('kite-docs-page')
      await canvas.locator('#kite-contents').waitFor()
    }
    await selected.selectOption('kite-contents')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Contents marker transition (ms)', { exact: true }).fill('500')
    await editor.getByText('Contents marker timing', { exact: true }).click()
    await editor.getByLabel('Contents marker delay (ms)', { exact: true }).fill('60')
    await editor.getByLabel('Contents marker easing', { exact: true }).selectOption('linear')
    await editor.getByLabel('Contents marker passes', { exact: true }).fill('2')
    await canvas.locator('#kite-contents[style*="--docs-marker-repeat:2"]').waitFor({ state: 'attached' })
    if (multi) {
      await editor.getByLabel('Preview page', { exact: true }).selectOption('home')
      await canvas.locator('#kite-hero h1').waitFor()
    }
    files = await exportSite(editor)

    const page = await browser.newPage({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce' })
    await page.context().grantPermissions(['clipboard-read','clipboard-write'], { origin })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const routes = multi ? ['/', '/pages/docs.html', '/pages/changelog.html'] : ['/']
    await checkPages(page, routes, '#ffffff')
    await page.goto(origin)
    const nav = page.locator('#kite-nav')
    const gradient = exact(nav, 'link', 'Get started')
    assert.match(await gradient.evaluate((node) => getComputedStyle(node).backgroundImage), /linear-gradient/)
    assert.equal((await nav.boundingBox()).height, 72)
    await page.evaluate(() => scrollTo({ top: 100, behavior: 'instant' }))
    await page.locator('#kite-nav[data-nav-scrolled]').waitFor()
    assert.equal((await nav.boundingBox()).height, 60)
    const thumbnails = page.locator('.builder-docs-page-links img')
    assert.equal(await thumbnails.count(), 2)
    await thumbnails.first().scrollIntoViewIfNeeded()
    await page.waitForFunction(() => [...document.querySelectorAll('.builder-docs-page-links img')].every(({ complete, naturalWidth }) => complete && naturalWidth === 840))
    const code = page.locator('#kite-hero-command')
    assert.match(await code.locator('code').evaluate((node) => getComputedStyle(node).fontFamily), /Geist Mono/)
    assert.equal(await code.locator('code').evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const timing = (node) => {
      const style = getComputedStyle(node)
      return [style.animationDuration, style.animationDelay, style.animationTimingFunction, style.animationIterationCount]
    }
    assert.deepEqual(await code.locator('code').evaluate(timing), ['1.5s', '0.12s', 'ease-in-out', '2'])
    const clipping = await code.locator('code').evaluate((node) => {
      const animation = node.getAnimations().find((item) => item.animationName === 'docs-type')
      animation.pause()
      animation.currentTime = 120
      return getComputedStyle(node).clipPath
    })
    assert.match(clipping, /75%/)
    await exact(code, 'button', 'Copy').click()
    await code.getByText('Copied to clipboard.', { exact: true }).waitFor()
    assert.deepEqual(await code.locator('[data-docs-copy] span').evaluate(timing), ['0.26s', '0.1s', 'ease-out', '2'])
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), command)
    const tabs = page.locator('#kite-examples')
    await exact(tabs, 'tab', 'Shell').focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await exact(tabs, 'tab', 'JavaScript').getAttribute('aria-selected'), 'true')
    const panel = exact(tabs, 'tabpanel', 'JavaScript')
    await panel.getByText(/export const config/).waitFor()
    assert.deepEqual(await panel.evaluate(timing), ['0.45s', '0.04s', 'ease-out', '2'])
    await tabs.locator('.docs-tab-pill').waitFor()
    await tabs.locator('.docs-tab-pill').evaluate((node) => {
      if (!node.style.getPropertyValue('--docs-tab-x')) throw new Error('Tab marker did not move')
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })

    await page.keyboard.press('Control+k')
    const palette = exact(page, 'dialog', 'Search Kiteframe')
    const query = palette.getByRole('searchbox')
    await query.fill('nothing matches this')
    await exact(palette, 'status', '').getByText('No results').waitFor()
    await query.fill('configuration')
    await page.keyboard.press('ArrowDown')
    const result = exact(palette, 'link', 'Read configuration')
    assert.ok(await result.evaluate((node) => document.activeElement === node))
    await page.keyboard.press('Enter')
    await page.waitForURL(multi ? '**/pages/docs.html#kite-configuration' : '**/#kite-configuration')
    await palette.waitFor({ state: 'hidden' })
    const contents = page.locator('#kite-contents')
    await contents.locator('a[aria-current=location]').filter({ hasText: 'Configuration' }).waitFor()
    assert.equal(await contents.evaluate((node) => node.style.getPropertyValue('--docs-marker-easing')), 'linear')
    if (!multi) {
      await page.waitForFunction(() => document.activeElement?.id === 'kite-configuration')
      await exact(nav, 'link', 'Docs').and(nav.locator('[aria-current=location]')).waitFor()
      assert.equal(await page.locator('.docs-search-dialog a[aria-current=location]').count(), 0)
    }
    await page.setViewportSize({ width: 360, height: 850 })
    const menu = exact(nav, 'button', 'Open navigation')
    await menu.waitFor()
    await page.evaluate(() => document.activeElement?.blur())
    await page.keyboard.press('Control+k')
    await exact(palette, 'searchbox', 'Search pages and actions').waitFor()
    await page.keyboard.press('Escape')
    await palette.waitFor({ state: 'hidden' })
    await page.waitForFunction(() => document.activeElement === document.querySelector('#kite-nav .pf-menu-toggle'))
    await menu.click()
    await exact(nav, 'button', 'Search').click()
    await palette.waitFor()
    assert.equal(await exact(nav, 'button', 'Open navigation').getAttribute('aria-expanded'), 'false')
    await page.keyboard.press('Escape')
    await palette.waitFor({ state: 'hidden' })
    const tree = page.locator('#kite-tree')
    await exact(tree, 'button', 'Browse docs').click()
    const drawer = exact(tree, 'dialog', 'Docs navigation')
    await exact(drawer, 'link', 'Installation').waitFor()
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })
    assert.equal(await contents.locator('details').getAttribute('open'), null)
    await contents.locator('summary').click()
    await exact(contents, 'link', 'Reports').waitFor()
    if (multi) await page.goto(origin + '/pages/changelog.html')
    assert.equal(await page.locator('#kite-changelog [data-docs-release]').count(), 3)

    await exact(editor, 'button', 'Pages').click()
    await editor.getByText('Site appearance', { exact: true }).click()
    for (const [tone, color] of [['ink','#0b1120'],['mint','#fdfbf6']]) {
      await editor.getByLabel('Site color theme').selectOption(tone)
      await canvas.locator('body[style*="' + color + '"]').waitFor({ state: 'attached' })
      files = await exportSite(editor)
      await checkPages(page, routes, color)
    }
    assert.deepEqual(errors, [])
    await page.close()
    await editor.close()
  }
  const blank = await browser.newPage()
  await blank.goto(studioUrl)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  for (const kind of ['CODE','BROWSE7','INFO2','SIDE9','SIDE5','PAGE2']) {
    await addElement(blank, kind)
    await canvas.locator('[data-component="' + kind + '"]').first().waitFor({ state: 'attached' })
  }
  await blank.close()
  console.log('Developer Tool layouts, code editing and copy, search, docs navigation, themes, and Blank elements verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
