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
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', ttf: 'font/ttf' }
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
  for await (const chunk of await (await pending).createReadStream()) pieces.push(chunk)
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
    await picker.getByRole('button', { name: /^Grocery and Organic/ }).click()
    if (multi) await picker.getByLabel('Grocery layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const frame = editor.frameLocator('iframe[title="Website preview"]')
    await exact(frame, 'heading', 'Good food, close to home.').waitFor()
    await editor.getByLabel('Selected element', { exact: true }).selectOption('grocery-hero')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Photo tilt (degrees)', { exact: true }).fill('8')
    await frame.locator('#grocery-hero[style*="--collage-angle:8deg"]').waitFor({ state: 'attached' })
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('grocery-shop-page')
    await exact(frame.locator('#grocery-product-berries'), 'heading', 'Market berries').click()
    await editor.getByText('Product options', { exact: true }).click()
    await editor.getByLabel('Option price', { exact: true }).nth(1).fill('9.75')
    await frame.locator(`[data-builder-catalog*='"price":975']`).waitFor({ state: 'attached' })
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('grocery-offers-page')
    const offer = frame.locator('#grocery-offers .builder-CARD4').first()
    await editor.getByLabel('Selected element', { exact: true }).selectOption(await offer.getAttribute('data-studio-element'))
    await settings(editor, 'Style').click()
    await exact(editor, 'combobox', 'Image fit').selectOption('contain')
    await exact(editor, 'combobox', 'Aspect ratio').selectOption('1/1')
    await frame.locator('#grocery-offers .builder-CARD4[style*="--element-ratio"] img').waitFor({ state: 'attached' })
    files = await exportSite(editor)
    await editor.close()

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    const submissions = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => { if (request.method() === 'POST') submissions.push(request.url()) })
    const routes = multi ? ['/','/pages/shop.html','/pages/offers.html','/pages/cart.html','/pages/item-berries.html','/pages/item-box.html'] : ['/']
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
    assert.equal(await page.locator('#grocery-hero .builder-collage-tile').count(), 4)
    assert.equal(await page.locator('#grocery-aisles .builder-CARD1').count(), 8)
    assert.equal(await page.locator('#grocery-aisles .builder-CARD1 p').count(), 8)
    assert.ok(!(await page.locator('#grocery-aisles .builder-CARD1 p').allTextContents()).includes('Introduce this item.'))
    assert.equal(await page.locator('#grocery-picks .builder-CARD5[data-card-glass=true][data-card-tilt="4"]').count(), 4)
    await exact(page, 'button', 'Account: Account demo').click()
    const account = exact(page, 'dialog', 'Account demo')
    await account.waitFor()
    assert.equal(await account.locator('form, input').count(), 0)
    assert.equal(await account.getByText('Sign in', { exact: true }).getAttribute('aria-disabled'), 'true')
    await page.keyboard.press('Escape')
    await account.waitFor({ state: 'hidden' })
    const check = page.locator('#grocery-delivery')
    await exact(check, 'textbox', 'Postcode').fill('10001')
    await exact(check, 'button', 'Check postcode').click()
    await check.getByText('This postcode matches the sample area. This is a demo.', { exact: true }).waitFor()
    await exact(check, 'textbox', 'Postcode').fill('90001')
    await exact(check, 'button', 'Check postcode').click()
    await check.getByText('This postcode is outside the sample area. This is a demo.', { exact: true }).waitFor()
    assert.deepEqual(submissions, [])
    await exact(page.locator('#grocery-aisles'), 'link', 'Shop fruit').click()
    await page.locator('#grocery-product-berries').waitFor()
    await page.locator('#grocery-product-carrots').waitFor({ state: 'hidden' })

    if (multi) await page.goto(origin + '/pages/offers.html')
    const pricing = page.locator('#grocery-weekly-box')
    assert.equal(await pricing.locator('.builder-price').count(), 3)
    await exact(pricing, 'button', 'Four weeks').click()
    await pricing.getByText('$68 / four weeks', { exact: true }).waitFor()
    await pricing.getByText('Save $4', { exact: true }).waitFor()
    await exact(pricing, 'button', 'Weekly').click()
    await pricing.getByText('$18 / week', { exact: true }).waitFor()
    const carousel = page.locator('#grocery-offers')
    const offerArt = carousel.locator('.builder-CARD4 img').first()
    assert.deepEqual(await offerArt.evaluate((node) => {
      const { objectFit, aspectRatio } = getComputedStyle(node)
      return [objectFit, aspectRatio]
    }), ['contain', '1 / 1'])
    await exact(carousel, 'button', 'Next slide').click()
    await carousel.locator('[aria-label="Show slide 2"][aria-current=true]').waitFor()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const roll = await pricing.evaluate((section) => {
      section.querySelector('[data-period-choice="1"]').click()
      const price = section.querySelector('[data-period-price]')
      return [...price.children].map((layer) => [layer.textContent, layer.getAttribute('aria-hidden'), layer.getAnimations().length])
    })
    assert.deepEqual(roll, [['$18 / week', 'true', 1], ['$68 / four weeks', null, 1]])
    await exact(pricing, 'button', 'Weekly').click()
    await exact(pricing, 'button', 'Four weeks').click()
    await pricing.locator('[data-period-rolling]').first().waitFor({ state: 'detached' })
    assert.equal(await pricing.locator('[data-period-price]').first().textContent(), '$68 / four weeks')
    await page.emulateMedia({ reducedMotion: 'reduce' })

    await page.setViewportSize({ width: 360, height: 840 })
    await page.goto(origin + (multi ? '/pages/shop.html' : '/'))
    const dock = page.getByRole('navigation', { name: 'Grocery shortcuts' })
    assert.equal(await dock.isVisible(), true)
    if (multi) {
      assert.equal(await exact(dock, 'link', 'Shop').getAttribute('aria-current'), 'page')
      await page.locator('.builder-mobile-dock[data-dock-indicated]').waitFor()
    }
    const products = page.locator('#grocery-shop .builder-grid')
    assert.equal((await products.evaluate((node) => getComputedStyle(node).gridTemplateColumns)).split(' ').length, 2)
    assert.equal(await products.locator('.builder-CARD5 .store-alternate img').count(), 8)
    const berries = products.locator('#grocery-product-berries')
    const stepper = berries.locator('.store-quantity')
    const controlBoxes = await stepper.locator('button,input').evaluateAll((controls) => controls.map((control) => {
      const { top, width, height } = control.getBoundingClientRect()
      return { top, width, height }
    }))
    assert.equal(new Set(controlBoxes.map(({ top }) => Math.round(top))).size, 1)
    assert.ok(controlBoxes[0].width >= 44 && controlBoxes[2].width >= 44)
    assert.ok(controlBoxes.every(({ height }) => height >= 44))
    await exact(berries, 'button', '500 g').click()
    await berries.getByText('$9.75', { exact: true }).waitFor()
    await exact(berries, 'button', 'Increase quantity').click()
    await exact(berries, 'button', 'Add Market berries to cart').click()
    await page.getByText('Added to cart. Quantity 2.', { exact: true }).waitFor()
    if (multi) {
      await exact(berries, 'link', 'View details').click()
      await page.waitForURL('**/pages/item-berries.html**')
      await page.locator('main h1').filter({ hasText: 'Market berries' }).waitFor()
      const gallery = page.locator('#grocery-item-berries [data-store-gallery]')
      await gallery.getByRole('button', { name: /^Show photo 2/ }).click()
      await gallery.getByRole('img', { name: 'Close-up detail of market berries' }).waitFor()
      await page.goto(origin + '/pages/cart.html')
    }
    const basket = page.locator('#grocery-cart')
    assert.equal(await basket.locator('[data-cart-total]').textContent(), '$19.50')
    assert.equal(await basket.locator('.store-cart-sticky-total').evaluate((node) => getComputedStyle(node).position), 'sticky')
    await exact(page.locator('#grocery-checkout'), 'button', 'Complete demo').click()
    await page.getByText('Demo complete. No order was placed and no payment was taken.', { exact: true }).waitFor()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(origin)
    assert.equal(await page.locator('.builder-collage-tile > *').first()
      .evaluate((node) => getComputedStyle(node).animationName), 'builder-collage-float')
    assert.equal(await page.locator('.builder-footer-waves > span').first()
      .evaluate((node) => getComputedStyle(node).animationName), 'builder-footer-wave')
    assert.deepEqual(errors, [])
    await page.close()
  }

  const blank = await browser.newPage({ viewport: { width: 1500, height: 950 }, reducedMotion: 'reduce' })
  await blank.goto(studioUrl)
  for (const kind of ['HERO8','CAR1','PRC3','FOOT7','BG8']) await addElement(blank, kind)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  for (const kind of ['HERO8','CAR1','PRC3','FOOT7','BG8']) await canvas.locator('[data-component="' + kind + '"]').waitFor({ state: 'attached' })
  const collageId = await canvas.locator('[data-component=HERO8]').getAttribute('data-studio-element')
  for (const count of [5, 6]) {
    await blank.getByLabel('Selected element', { exact: true }).selectOption(collageId)
    await addElement(blank, 'IMG5', 'inside')
    const image = canvas.locator('.builder-collage-tile').nth(count - 1)
    await image.waitFor({ state: 'attached' })
    assert.deepEqual(await image.evaluate((node) => {
      const layout = getComputedStyle(node)
      const intro = getComputedStyle(node.parentElement.querySelector('.builder-collage-intro'))
      return [layout.gridColumnStart, layout.gridRowStart, intro.gridRowEnd]
    }), [count === 5 ? '1' : '3', '3', 'span 3'])
  }
  await blank.close()
  console.log('Grocery editing, local demos, pack prices, mobile basket, responsive layouts, and accessibility verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
