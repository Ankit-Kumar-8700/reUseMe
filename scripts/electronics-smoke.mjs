import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const exact = (scope, role, name) => scope.getByRole(role, { name, exact: true })
const studioUrl = new URL('studio/', studio.resolvedUrls.local[0]).href
const require = createRequire(import.meta.url)
let files
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', ttf: 'font/ttf', woff2: 'font/woff2' }
const server = createServer(async (request, response) => {
  const key = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files?.get(key)
  if (!file) { response.writeHead(404).end(); return }
  response.setHeader('Content-Type', types[key.split('.').at(-1)] || 'application/octet-stream')
  response.end(await file.async('nodebuffer'))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port

async function exportSite(editor) {
  await exact(editor, 'button', 'Export ZIP').click()
  const warnings = editor.getByRole('checkbox', { name: /reviewed these warnings/ })
  if (await warnings.count()) await warnings.check()
  const pending = editor.waitForEvent('download')
  await exact(editor, 'button', 'Download ZIP').click()
  const pieces = []
  const download = await pending.catch(async (error) => {
    const toast = await editor.locator('.toast').textContent({ timeout: 1500 }).catch(() => '')
    throw new Error(toast || error.message, { cause: error })
  })
  for await (const chunk of await download.createReadStream()) pieces.push(chunk)
  const archive = await JSZip.loadAsync(Buffer.concat(pieces), { checkCRC32: true })
  return new Map(Object.values(archive.files).filter((entry) => !entry.dir).map((entry) => [entry.name.split('/').slice(1).join('/'), entry]))
}

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1500, height: 950 }, reducedMotion: 'reduce' })
    await editor.goto(studioUrl)
    await exact(editor, 'button', 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await exact(picker, 'button', 'Store and commerce').click()
    await picker.getByRole('button', { name: /^Electronics and Gadgets/ }).click()
    if (multi) await picker.getByLabel('Electronics layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const preview = editor.frameLocator('iframe[title="Website preview"]')
    await exact(preview, 'heading', 'Meet Arc One.').waitFor()
    await editor.getByLabel('Selected element', { exact: true }).selectOption('electronics-hero')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Starting tilt (degrees)', { exact: true }).fill('9')
    await preview.locator('#electronics-hero [style*="--stage-tilt: 9deg"]').waitFor({ state: 'attached' })
    await settings(editor, 'Style').click()
    await exact(editor, 'combobox', 'Image fit').selectOption('cover')
    const stage = preview.locator('#electronics-hero[style*="--element-fit"] img')
    assert.equal(await stage.evaluate((node) => getComputedStyle(node).objectFit), 'cover')
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('electronics-shop-page')
    await exact(preview.locator('#electronics-product-arc-one'), 'heading', 'Arc One').click()
    await editor.getByLabel('Price', { exact: true }).fill('629')
    await preview.locator('#electronics-product-arc-one').getByText('$629.00', { exact: true }).waitFor()
    await settings(editor, 'Style').click()
    await exact(editor, 'combobox', 'Image fit').selectOption('fill')
    await exact(editor, 'combobox', 'Aspect ratio').selectOption('4/3')
    await editor.getByText('Image appearance', { exact: true }).click()
    await exact(editor, 'combobox', 'Image filter').selectOption('grayscale')
    const media = preview.locator('#electronics-product-arc-one[data-image-filter=grayscale] .store-product-media')
    assert.equal(await media.evaluate((node) => getComputedStyle(node).aspectRatio), '4 / 3')
    assert.deepEqual(await media.locator('img').evaluateAll((images) => images.map((node) => {
      const { objectFit, filter } = getComputedStyle(node)
      return [objectFit, filter]
    })), [['fill', 'grayscale(1)'], ['fill', 'grayscale(1)']])
    files = await exportSite(editor)
    await editor.close()

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const routes = multi ? [...files.keys()].filter((name) => /^pages\/.*\.html$/.test(name)).map((name) => '/' + name).concat('/') : ['/']
    await page.clock.setFixedTime(new Date('2027-06-28T12:15:05Z'))
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const route of routes) {
        await page.goto(origin + route)
        assert.equal(await page.locator('main h1').count(), 1, route)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' at ' + width)
        if (width === 1280) {
          await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
          const violations = await page.evaluate(async () => (await window.axe.run({
            runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
          })).violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]))
          assert.deepEqual(violations, [], route)
        }
      }
    }

    await page.goto(origin)
    const menuToggle = page.locator('.builder-menu-group > summary')
    await menuToggle.hover()
    const megaMenu = page.locator('.builder-menu-group[open] .builder-mega-panel')
    await megaMenu.waitFor()
    const menuRows = await megaMenu.evaluate((node) => [...node.children].map((child) =>
      Math.round(child.getBoundingClientRect().top)))
    assert.ok(menuRows[0] < menuRows[1])
    assert.deepEqual(menuRows.slice(1, 4), Array(3).fill(menuRows[1]))
    assert.ok(menuRows[4] > menuRows[3])
    assert.equal(await megaMenu.locator('.builder-mega-icon').count(), 4)
    assert.equal(await megaMenu.getByRole('link', { name: 'Arc One', exact: true }).evaluate((node) =>
      document.getElementById(node.getAttribute('aria-describedby'))?.textContent), 'A bright OLED and versatile 50 MP camera.')
    await menuToggle.focus()
    await page.keyboard.press('Escape')
    assert.equal(await megaMenu.count(), 0)

    const offers = page.locator('#electronics-offers')
    const track = offers.locator('.builder-slides')
    assert.equal(await offers.getAttribute('data-auto'), 'true')
    assert.equal(await offers.getAttribute('data-interval'), '5')
    assert.equal(await offers.locator('[data-store-image-swap]').count(), 4)
    assert.equal(await offers.locator('.builder-quote-progress').count(), 1)
    assert.equal(await track.evaluate((node) => getComputedStyle(node).getPropertyValue('--slides').trim()), '3')
    await page.setViewportSize({ width: 360, height: 850 })
    assert.ok(await track.evaluate((node) => node.children[1].offsetLeft < node.clientWidth), 'Next card peeks into the phone viewport')
    await exact(offers, 'button', 'Show slide 4').click()
    await offers.locator('[aria-label="Show slide 4"][aria-current=true]').waitFor()
    assert.ok(await track.evaluate((node) => Math.abs(node.scrollWidth - node.clientWidth - node.scrollLeft) <= 2))
    await page.setViewportSize({ width: 1280, height: 900 })
    assert.equal(await page.locator('[data-stage-float]').evaluate((node) => getComputedStyle(node).animationName), 'none')
    assert.deepEqual(await page.locator('[data-countdown-tile]').allTextContents(), ['02','11','43','55'])
    assert.equal(await exact(page, 'timer', 'Time remaining').textContent(), '2 days, 11 hours, 43 minutes, 55 seconds')
    const hotspot = page.locator('[data-look-hotspot] > summary[aria-label="Camera module"]')
    await hotspot.click()
    await exact(page, 'heading', 'Camera module').waitFor()
    await page.keyboard.press('Escape')
    if (multi) await page.goto(origin + '/pages/shop.html')
    const shop = page.locator('#electronics-shop')
    await exact(shop, 'checkbox', 'Compare Arc One').check()
    await exact(shop, 'checkbox', 'Compare Relay Studio').check()
    if (multi) await page.locator('header a[data-compare-link]').click()
    const compare = page.locator('#electronics-compare')
    await exact(compare, 'columnheader', 'Arc One').waitFor()
    await exact(compare, 'cell', '$629.00').waitFor()
    assert.notEqual(await exact(compare, 'columnheader', 'Arc One').getAttribute('data-comparison-highlight'), null)
    await exact(compare, 'rowheader', 'Display and imaging').waitFor()
    await exact(compare, 'cell', 'Included').waitFor()
    await exact(compare, 'checkbox', 'Pulse Watch').check()
    await exact(compare, 'checkbox', 'Drift Buds').click()
    assert.equal(await exact(compare, 'checkbox', 'Drift Buds').isChecked(), false)
    await page.getByRole('status').filter({ hasText: 'You can compare up to three products.' }).waitFor({ state: 'attached' })
    await page.setViewportSize({ width: 360, height: 840 })
    const region = compare.getByRole('region', { name: 'Compare specifications' })
    assert.ok(await region.evaluate((node) => node.scrollWidth > node.clientWidth))
    assert.equal(await compare.getByRole('rowheader', { name: 'Price' }).evaluate((node) => getComputedStyle(node).position), 'sticky')
    await exact(compare, 'button', 'Clear selection').click()
    assert.equal(await region.isVisible(), false)
    await exact(compare, 'checkbox', 'Drift Buds').check()
    await exact(compare, 'cell', 'Not included').waitFor()
    assert.equal(await compare.locator('[data-compare-group]').first().getAttribute('colspan'), '2')

    if (multi) await page.goto(origin + '/pages/shop.html')
    const product = page.locator('#electronics-product-arc-one')
    await product.getByRole('button', { name: 'Add Arc One to cart', exact: true }).click()
    await page.getByText('Added to cart. Quantity 1.', { exact: true }).waitFor()
    if (multi) await page.goto(origin + '/pages/cart.html')
    assert.equal(await page.locator('#electronics-cart [data-cart-total]').textContent(), '$629.00')
    await page.clock.setFixedTime(new Date('2027-07-01T00:00:00Z'))
    await page.goto(origin)
    await page.getByText('The sample launch event has ended.', { exact: true }).waitFor()
    assert.equal(await page.locator('[data-countdown-tiles]').isVisible(), false)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(origin)
    assert.equal(await page.locator('[data-stage-float]').evaluate((node) => getComputedStyle(node).animationName), 'builder-stage-float')
    const action = page.locator('#electronics-hero .builder-BTN1')
    await action.scrollIntoViewIfNeeded()
    await action.hover()
    await page.mouse.down()
    try {
      await page.waitForFunction(() => {
        const transform = getComputedStyle(document.querySelector('#electronics-hero .builder-BTN1')).transform
        return transform !== 'none' && Math.abs(new DOMMatrix(transform).a - .96) < .005
      })
    } finally {
      await action.evaluate((node) => node.addEventListener('click', (event) => event.preventDefault(), { once: true }))
      await page.mouse.up()
    }
    assert.equal(await action.locator('.builder-button-ripple').evaluate((node) => node.getAnimations()[0].effect.getTiming().duration), 600)
    const warranty = page.locator('#electronics-warranty')
    await warranty.hover({ position: { x: 10, y: 10 } })
    assert.notEqual(await warranty.locator('.builder-service-icon').evaluate((node) => getComputedStyle(node).transform), 'none')
    assert.deepEqual(errors, [])
    await page.close()
  }
  const blank = await browser.newPage({ reducedMotion: 'reduce' })
  await blank.goto(studioUrl)
  for (const kind of ['HERO3', 'INFO8', 'PRC2']) await addElement(blank, kind)
  const preview = blank.frameLocator('iframe[title="Website preview"]')
  for (const kind of ['HERO3','INFO8','PRC2']) await preview.locator('[data-component="' + kind + '"]').waitFor({ state: 'attached' })
  await blank.close()
  console.log('Electronics editing, countdown expiry, comparison, cart navigation, responsive layouts, and accessibility verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
