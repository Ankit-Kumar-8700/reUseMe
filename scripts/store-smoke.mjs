import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const require = createRequire(import.meta.url)
const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', png: 'image/png', ttf: 'font/ttf' }
const exact = (scope, role, name) => scope.getByRole(role, { name, exact: true })
let files
const server = createServer(async (request, response) => {
  const key = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const entry = files?.get(key)
  if (!entry) { response.writeHead(404).end(); return }
  response.setHeader('Content-Type', mime[key.split('.').at(-1)] ?? 'application/octet-stream')
  response.end(await entry.async('nodebuffer'))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port

async function download(editor) {
  await exact(editor, 'button', 'Export ZIP').click()
  await editor.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const pending = editor.waitForEvent('download')
  await exact(editor, 'button', 'Download ZIP').click()
  const stream = await (await pending).createReadStream()
  const archive = await JSZip.loadAsync(await new Promise((resolve, reject) => {
    const chunks = []
    stream.on('data', (chunk) => chunks.push(chunk))
    stream.once('end', () => resolve(Buffer.concat(chunks)))
    stream.once('error', reject)
  }), { checkCRC32: true })
  return new Map(Object.values(archive.files).filter((entry) => !entry.dir)
    .map((entry) => [entry.name.slice(entry.name.indexOf('/') + 1), entry]))
}

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1500, height: 950 }, reducedMotion: 'reduce' })
    await editor.goto(new URL('studio/', studio.resolvedUrls.local[0]).href)
    await exact(editor, 'button', 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await exact(picker, 'button', 'Store and commerce').click()
    await picker.getByRole('button', { name: /^Online Store/ }).click()
    if (multi) await picker.getByLabel('Store layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    await site.getByRole('heading', { name: 'Everyday goods, thoughtfully made.', level: 1 }).waitFor()
    const bestsellers = site.locator('#store-bestsellers')
    await bestsellers.getByRole('heading', { name: 'Pivot desk lamp' }).click()
    await editor.getByLabel('Price', { exact: true }).fill('64')
    await bestsellers.getByText('$64.00', { exact: true }).waitFor()
    if (multi) {
      const selected = editor.getByLabel('Selected element', { exact: true })
      await selected.selectOption('store-navigation')
      await editor.locator('label', { hasText: 'Sidebar placement' }).locator('select').selectOption('left')
      await settings(editor, 'Layout').click()
      await editor.locator('label', { hasText: 'Phone navigation' }).locator('select').selectOption('sidebar')
      await editor.getByLabel('Preview page', { exact: true }).selectOption('store-detail-lamp')
      const images = site.locator('#store-detail-lamp [data-store-gallery-frame]')
      await selected.selectOption(await images.first().getAttribute('data-studio-element'))
      await addElement(editor, 'IMG5', 'below')
      await editor.getByLabel('Upload image', { exact: true })
        .setInputFiles(fileURLToPath(new URL('../src/catalog/store/assets/bottle-detail.jpg', import.meta.url)))
      await editor.getByRole('button', { name: 'Remove custom image' }).waitFor()
      await editor.getByLabel('Alternative text', { exact: true }).fill('Additional gallery photo')
      await site.getByRole('button', { name: 'Show photo 2: Additional gallery photo' }).waitFor()
    }
    files = await download(editor)
    await editor.close()

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const paths = multi ? [...files.keys()].filter((path) => /^pages\/.*\.html$/.test(path)).map((path) => '/' + path).concat('/') : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of paths) {
        await page.goto(origin + path)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ' at ' + width)
        if (width === 1280) {
          await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
          const violations = await page.evaluate(async () => (await window.axe.run({
            runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
          })).violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]))
          assert.deepEqual(violations, [], path)
        }
      }
    }

    await page.goto(origin)
    const exportedBestsellers = page.locator('#store-bestsellers')
    assert.equal(await exportedBestsellers.getAttribute('data-auto'), 'true')
    assert.equal(await exportedBestsellers.getAttribute('data-interval'), '5')
    assert.equal(await exportedBestsellers.locator('.builder-quote-progress').count(), 1)
    await page.setViewportSize({ width: 360, height: 850 })
    assert.equal(await exportedBestsellers.locator('.builder-slides').evaluate((node) => getComputedStyle(node).getPropertyValue('--slides').trim()), '1.2')
    const dock = exact(page, 'navigation', 'Store shortcuts')
    assert.equal(await dock.getByRole('link').count(), 4)
    assert.equal(await dock.locator('a > [aria-hidden=true]').count(), 4)
    await page.setViewportSize({ width: 1280, height: 900 })
    const promotions = page.getByRole('region', { name: 'Featured offers' })
    await exact(promotions, 'button', 'Next slide').click()
    await promotions.locator('[aria-current=true][aria-label="Show slide 2"]').waitFor()
    if (!multi) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.mouse.move(2, 2)
      await page.reload()
      const active = promotions.locator('[aria-current=true][data-progress-running]')
      await active.waitFor()
      assert.equal(await active.evaluate((dot) => getComputedStyle(dot, '::after').animationDuration), '5s')
      assert.equal(await promotions.getAttribute('data-duration'), '800')
      const feedback = await page.locator('main .builder-BTN1').filter({ hasText: 'Browse the shop' }).evaluate((button) => {
        button.addEventListener('click', (event) => event.preventDefault(), { once: true })
        button.click()
        const ripple = button.querySelector('.builder-button-ripple')
        return [getComputedStyle(button).paddingBlockStart, ripple?.getAnimations()[0]?.effect.getTiming().duration]
      })
      assert.deepEqual(feedback, ['14px', 600])
      await promotions.locator('[aria-label="Show slide 2"][data-progress-running]').waitFor()
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    const navigation = page.locator('#store-navigation')
    await navigation.getByRole('searchbox', { name: 'Search products' }).fill('Pivot')
    const result = navigation.locator('[data-store-search-result]').filter({ hasText: 'Pivot desk lamp' })
    await result.waitFor()
    assert.equal(await navigation.locator('[data-store-search-result]:visible').count(), 1)
    assert.equal(await result.locator('mark').textContent(), 'Pivot')
    await result.locator('a,button').click()
    const product = multi ? page.locator('#store-detail-lamp') : page.getByRole('dialog', { name: 'Pivot desk lamp' })
    await product.waitFor()
    const secondPhoto = product.getByRole('button', { name: /^Show photo 2/ })
    if (multi) {
      await page.setViewportSize({ width: 390, height: 820 })
      assert.equal(await product.locator('.store-gallery-thumbs button').count(), 3)
      await exact(navigation, 'button', 'Open navigation').click()
      const menu = navigation.getByRole('dialog', { name: 'Navigation menu' })
      assert.equal(await menu.evaluate((node) => Math.round(node.getBoundingClientRect().left)), 0)
      assert.equal(await menu.getByRole('link', { name: 'Shop', exact: true }).getAttribute('aria-current'), 'true')
      await exact(menu, 'button', 'Close navigation').click()
      await secondPhoto.click()
      await product.getByRole('img', { name: 'Additional gallery photo', exact: true }).waitFor()
    } else await secondPhoto.press('Enter')
    assert.equal(await secondPhoto.getAttribute('aria-pressed'), 'true')
    assert.ok(await exact(product, 'button', 'Limited finish').isDisabled())
    await exact(product, 'button', 'Save Pivot desk lamp').click()
    await exact(product, 'button', 'Increase quantity').click()
    await exact(product, 'button', 'Add Pivot desk lamp to cart').click()
    await page.getByRole('status').getByText('Added to cart. Quantity 2.').waitFor()
    if (!multi) await product.getByRole('button', { name: 'Close details', exact: true }).click()

    if (multi) {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(origin + '/pages/shop.html')
      const list = page.locator('#store-shop')
      await navigation.getByRole('searchbox', { name: 'Search products' }).focus()
      await navigation.locator('[data-store-recent]').getByRole('button', { name: 'Pivot', exact: true }).waitFor()
      await page.keyboard.press('Escape')
      const saved = exact(list, 'checkbox', 'Saved products')
      await saved.check()
      await list.getByRole('heading', { name: 'Pivot desk lamp' }).waitFor()
      assert.equal(await list.locator('[data-store-product]:visible').count(), 1)
      await saved.uncheck()
      await exact(list, 'button', 'Results page 2').click()
      await list.getByRole('heading', { name: 'Market canvas tote' }).waitFor()
      await list.getByLabel('Sort products').selectOption('low')
      assert.match(await list.getByLabel('Sort products').locator('option:checked').textContent(), /^✓ Price low to high$/)
      assert.equal(await list.locator('[data-store-product]:visible h3').first().textContent(), 'Margin cloth notebook')
      await page.setViewportSize({ width: 360, height: 900 })
      await exact(list, 'button', 'Filters').click()
      const filters = page.getByRole('dialog', { name: 'Filter products' })
      const categories = filters.locator('details').filter({ hasText: 'Categories' })
      await categories.locator('summary').click()
      assert.equal(await categories.getAttribute('open'), null)
      await categories.locator('summary').click()
      await filters.getByRole('checkbox', { name: /Kitchen/ }).check()
      await exact(filters, 'button', 'Done').click()
      assert.equal(await list.locator('[data-store-product]:visible').count(), 1)
      await exact(list, 'button', 'Remove Kitchen filter').click()
      await page.goto(origin + '/pages/cart.html')
    } else {
      await page.locator('#store-shop').getByRole('button', { name: 'Load more', exact: true }).click()
      assert.equal(await page.locator('#store-shop [data-store-product]:visible').count(), 6)
      await page.locator('#store-ratings').evaluate((node) => node.scrollIntoView())
      await page.waitForFunction(() => document.querySelector('#store-navigation .store-categories a[href="#store-shop"]')?.getAttribute('aria-current') === 'location')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForFunction(() => document.querySelector('#store-navigation .store-categories a[href="#store-shop"]')?.getAttribute('aria-current') !== 'location')
      await page.goto(origin + '/#store-cart')
    }
    const cart = page.locator('#store-cart')
    assert.equal(await cart.getByLabel('Quantity for Pivot desk lamp · Cobalt', { exact: true }).inputValue(), '2')
    assert.equal(await cart.locator('[data-cart-total]').textContent(), '$128.00')
    const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem('reuseme:cart:store-product-lamp')))
    assert.equal(stored.length, 1)
    assert.deepEqual(stored[0][1], 2)
    await navigation.getByRole('button', { name: /^Shopping cart/ }).click()
    const drawer = navigation.getByRole('dialog', { name: 'Shopping cart' })
    await exact(drawer, 'link', 'Demo checkout').click()
    if (!multi) await drawer.waitFor({ state: 'hidden' })
    const checkout = page.locator('#store-checkout')
    await exact(checkout, 'button', 'Complete demo').click()
    await checkout.getByText('Demo complete. No order was placed and no payment was taken.').waitFor()
    if (multi) {
      await page.goto(origin + '/pages/product-tote.html')
      const tote = page.locator('#store-detail-tote')
      await exact(tote, 'button', 'Indigo').click()
      await exact(tote, 'button', 'Large').click()
      assert.equal(await exact(tote, 'button', 'Indigo').getAttribute('aria-pressed'), 'true')
      assert.equal(await exact(tote, 'button', 'Large').getAttribute('aria-pressed'), 'true')
      await exact(tote, 'button', 'Add Market canvas tote to cart').click()
      await page.goto(origin + '/pages/cart.html')
      assert.equal(await cart.getByLabel(/^Quantity for Market canvas tote.*Indigo \/ Large$/).inputValue(), '1')
      assert.equal(await cart.locator('[data-cart-total]').textContent(), '$156.00')
    }
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Online Store editing, layouts, product galleries, filters, cart persistence, accessibility and checkout verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
