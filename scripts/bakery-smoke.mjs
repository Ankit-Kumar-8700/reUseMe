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
const exact = (scope, role, name) => scope.getByRole(role, { name, exact: true })
const button = (scope, name) => exact(scope, 'button', name)
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', ttf: 'font/ttf', jpg: 'image/jpeg' }
const endpoint = 'https://example.com/bakery-request'
let files = new Map()
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files.get(path)
  if (!file) return response.writeHead(404).end()
  response.setHeader('Content-Type', mime[path.split('.').at(-1)] ?? 'application/octet-stream')
  response.end(await file.async('nodebuffer'))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port

async function exportSite(editor) {
  await button(editor, 'Export ZIP').click()
  const review = editor.getByRole('checkbox', { name: /reviewed these warnings/ })
  if (await review.count()) await review.check()
  const [download] = await Promise.all([
    editor.waitForEvent('download', { timeout: 15000 }),
    button(editor, 'Download ZIP').click(),
  ]).catch(async (error) => {
    const notice = await editor.locator('.toast').textContent({ timeout: 1000 }).catch(() => '')
    throw new Error(notice || error.message, { cause: error })
  })
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  files = new Map(Object.values(zip.files).filter((file) => !file.dir).map((file) => [file.name.split('/').slice(1).join('/'), file]))
}

try {
  const page = await browser.newPage({ reducedMotion: 'reduce', timezoneId: 'UTC' })
  await page.clock.setFixedTime(new Date('2026-07-20T02:00:00Z'))
  let posted
  await page.route(endpoint, async (route) => {
    assert.equal(route.request().method(), 'POST')
    posted = new URLSearchParams(route.request().postData())
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
    await editor.goto(studioUrl)
    await button(editor, 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await button(picker, 'Food and hospitality').click()
    await picker.getByRole('button', { name: /^Bakery/ }).click()
    if (multi) await editor.getByLabel('Bakery layout').selectOption('multi')
    await button(picker, 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    await canvas.locator('#crumb-hero h1').waitFor()
    const selected = editor.getByLabel('Selected element', { exact: true })
    await selected.selectOption('crumb-sticker')
    await settings(editor, 'Animation').click()
    assert.equal(await editor.locator('label').filter({ hasText: /^Effect/ }).locator('select').inputValue(), 'wobble')
    await selected.selectOption('crumb-process')
    await settings(editor, 'Layout').click()
    await editor.locator('summary').getByText('Arrange children', { exact: true }).click()
    await editor.getByLabel('Grid columns', { exact: true }).fill('3')
    await canvas.locator('#crumb-process[style*="--shared-catalog-columns:3"]').waitFor({ state: 'attached' })
    assert.equal(await canvas.locator('#crumb-process .builder-process-track').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 3)
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('crumb-shop-page')
    await selected.selectOption('crumb-product-loaf')
    await settings(editor, 'Content').click()
    await exact(editor, 'textbox', 'Title').fill('Country bakery loaf')
    await canvas.locator('#crumb-product-loaf h3').getByText('Country bakery loaf', { exact: true }).waitFor()
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('home')
    const freshLoaf = canvas.locator('#crumb-fresh-loaf h3')
    await freshLoaf.getByText('Country bakery loaf', { exact: true }).waitFor()
    await selected.selectOption('crumb-fresh-loaf')
    await settings(editor, 'Content').click()
    const localTitle = editor.getByLabel('Use a local title', { exact: true })
    await localTitle.check()
    await exact(editor, 'textbox', 'Title').fill('Fresh feature loaf')
    await freshLoaf.getByText('Fresh feature loaf', { exact: true }).waitFor()
    await localTitle.uncheck()
    await freshLoaf.getByText('Country bakery loaf', { exact: true }).waitFor()
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('crumb-shop-page')
    await canvas.locator('#crumb-categories').waitFor()
    for (const id of ['crumb-product-loaf', 'crumb-product-half']) {
      await selected.selectOption(id)
      await settings(editor, 'Actions').click()
      const visibility = editor.locator('details').filter({ has: editor.getByText('Visibility & advanced', { exact: true }) })
      if (await visibility.getAttribute('open') === null) await visibility.locator('summary').click()
      await visibility.getByLabel('Show on mobile', { exact: true }).uncheck()
      await canvas.locator('#' + id + '[data-hide-mobile]').waitFor({ state: 'attached' })
    }
    await selected.selectOption('crumb-categories')
    await settings(editor, 'Content').click()
    await exact(editor, 'textbox', 'All categories label').fill('All items')
    await button(canvas, 'All items (6)').waitFor()
    await selected.selectOption('crumb-pickup')
    await settings(editor, 'Content').click()
    await exact(editor, 'textbox', 'Form HTTPS endpoint').fill(endpoint)
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('crumb-cakes-page')
    await canvas.locator('#crumb-cakes').waitFor({ state: 'attached' })
    await selected.selectOption('crumb-cakes')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Step transition (ms)', { exact: true }).fill('410')
    await canvas.locator('#crumb-cakes [style*="410ms"]').waitFor({ state: 'attached' })
    await settings(editor, 'Content').click()
    await exact(editor, 'textbox', 'Form HTTPS endpoint').fill(endpoint)
    assert.equal(await canvas.locator('#crumb-cakes form').getAttribute('data-endpoint'), null)
    await exportSite(editor)
    await editor.close()

    const routes = multi ? ['/', '/pages/shop.html', '/pages/custom-cakes.html', '/pages/visit.html'] : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 880 })
      for (const path of routes) {
        assert.equal((await page.goto(origin + path)).status(), 200)
        assert.equal(await page.locator('main h1').count(), 1, path)
        const overflow = await page.evaluate(() => {
          const width = document.documentElement.scrollWidth
          const nodes = [...document.querySelectorAll('body *')].filter((node) =>
            !node.closest('.builder-slides,.builder-filter-chips') && node.getBoundingClientRect().right > innerWidth + 1)
          return { width, nodes: nodes.slice(0, 12).map((node) => [node.id, node.getAttribute('class'), Math.round(node.getBoundingClientRect().right)]) }
        })
        assert.ok(overflow.width <= width + 1, path + ' at ' + width + ': ' + JSON.stringify(overflow))
        if (path === '/') {
          const slides = page.locator('#crumb-today .builder-slides')
          const views = await slides.evaluate((track) => {
            const viewport = track.getBoundingClientRect()
            const cards = [...track.children].map((slide) => slide.getBoundingClientRect())
            return {
              full: cards.filter((card) => card.right <= viewport.right + 1).length,
              peek: cards.some((card) => card.left < viewport.right && card.right > viewport.right + 1),
            }
          })
          assert.equal(views.full, width === 360 ? 1 : width === 768 ? 2 : 3)
          assert.equal(views.peek, width === 360)
        }
        if (width === 1280 && path === (multi ? '/pages/custom-cakes.html' : '/')) {
          const gallery = page.locator('#crumb-celebrations .builder-grid')
          const photos = gallery.locator('figure > button > img')
          const dimensions = await photos.evaluateAll((images) => images.map((image) => {
            const { left, height } = image.getBoundingClientRect()
            return [Math.round(left), Math.round(height)]
          }))
          assert.equal(new Set(dimensions.map(([left]) => left)).size, 3)
          assert.equal(new Set(dimensions.map(([, height]) => height)).size, 3)
          const first = gallery.locator(':scope > figure').first()
          const caption = first.locator(':scope > figcaption')
          assert.equal(await caption.evaluate((node) => getComputedStyle(node).opacity), '0')
          await first.locator(':scope > button').focus()
          assert.equal(await caption.evaluate((node) => getComputedStyle(node).opacity), '1')
        }
        if (width === 768) continue
        await page.evaluate(() => document.fonts.ready)
        await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
        const violations = await page.evaluate(async () => (await window.axe.run({
          runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
        })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
        assert.deepEqual(violations, [], path + ' at ' + width)
      }
    }

    await page.goto(origin)
    const sticker = page.locator('#crumb-sticker')
    assert.equal(await sticker.evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.reload()
    assert.ok(await sticker.evaluate((node) => getComputedStyle(node).animationName.includes('element-wobble')))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 360, height: 820 })
    await page.goto(origin + (multi ? '/pages/shop.html' : '/'))
    const grid = page.locator('#crumb-shop .builder-grid')
    assert.equal(await grid.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 2)
    await button(page, 'Pastry (2)').click()
    assert.equal(await button(page, 'Pastry (2)').getAttribute('aria-pressed'), 'true')
    assert.equal(await grid.locator('.builder-CARD5:visible').count(), 2)
    await button(page, 'Cake (2)').press('Enter')
    assert.equal(await grid.locator('.builder-CARD5:visible').count(), 2)
    await button(page, 'Bread (0)').click()
    assert.equal(await grid.locator('.builder-CARD5:visible').count(), 0)
    await page.getByText('No matching items.', { exact: true }).waitFor()
    await page.setViewportSize({ width: 1280, height: 820 })
    await button(page, 'Bread (2)').waitFor()
    assert.equal(await grid.locator('.builder-CARD5:visible').count(), 2)
    await button(page, 'All items (6)').click()
    assert.equal(await grid.locator('.builder-CARD5:visible').count(), 6)
    await page.setViewportSize({ width: 360, height: 820 })
    await button(page, 'All items (4)').waitFor()
    assert.equal(await page.locator('[data-builder-add]').count(), 0)

    const pickup = page.locator('#crumb-pickup')
    const items = pickup.getByRole('textbox', { name: 'Items and quantities' })
    await items.fill('Two baguettes')
    for (const id of ['croissant', 'croissant', 'berry']) {
      await exact(grid.locator('#crumb-product-' + id), 'link', 'Request pickup').click()
    }
    assert.equal(await items.inputValue(), 'Two baguettes\nButter croissant\nStrawberry layer cake')
    await pickup.locator('input[type=date]').fill('2026-07-19')
    await exact(pickup, 'textbox', 'Name').fill('Taylor Example')
    await exact(pickup, 'textbox', 'Email address').fill('guest@example.com')
    await button(pickup, 'Send pickup request').click()
    await pickup.getByText(/Your pickup request was sent/).waitFor()
    assert.equal(posted?.get('items'), 'Two baguettes\nButter croissant\nStrawberry layer cake')

    if (multi) await page.goto(origin + '/pages/custom-cakes.html')
    const cakes = page.locator('#crumb-cakes')
    const cakeDate = cakes.locator('input[type=date]')
    assert.equal(await cakeDate.getAttribute('min'), '2026-07-19')
    await button(cakes, 'Next').click()
    await cakes.locator('[data-quote-error]').waitFor()
    await cakes.getByLabel('Occasion').selectOption('Birthday')
    await cakes.getByLabel('Cake size').selectOption('8 inch')
    await exact(cakes, 'radio', 'Chocolate').check()
    await button(cakes, 'Next').click()
    assert.equal(await button(cakes, 'Next').evaluate((node) => Math.round(node.getBoundingClientRect().width)),
      await cakes.locator('.builder-quote-controls').evaluate((node) => Math.round(node.getBoundingClientRect().width)))
    await cakeDate.fill('2026-07-19')
    await cakes.getByRole('textbox', { name: 'Decoration or flavor notes' }).fill('Simple cocoa rosettes')
    await button(cakes, 'Back').click()
    assert.equal(await cakes.getByLabel('Cake size').inputValue(), '8 inch')
    await button(cakes, 'Next').click()
    await button(cakes, 'Next').click()
    await exact(cakes, 'textbox', 'Name').fill('Taylor Example')
    await exact(cakes, 'textbox', 'Email address').fill('guest@example.com')
    await button(cakes, 'Next').click()
    const summary = cakes.locator('[data-quote-summary]')
    for (const line of ['Birthday','8 inch','Chocolate','Simple cocoa rosettes']) await summary.getByText(line, { exact: true }).waitFor()
    await button(cakes, 'Send cake request').click()
    await cakes.getByText(/Your cake request was sent/).waitFor()
    assert.equal(posted?.get('flavor'), 'Chocolate')
    assert.equal(posted?.get('note'), 'Simple cocoa rosettes')
    await button(page.locator('#crumb-celebrations'), 'Enlarge Blush strawberry cake').click()
    const celebration = exact(page, 'dialog', 'Blush strawberry cake')
    await celebration.getByText('Photo 1 of 3', { exact: true }).waitFor()
    assert.equal(await celebration.locator('.builder-lightbox-flight').count(), 0)
    await button(celebration, 'Next photo').click()
    await exact(page, 'dialog', 'Chocolate rosette cake').getByText(/Photo 2 of 3/).waitFor()
    await page.keyboard.press('Escape')
  }

  const blank = await browser.newPage({ viewport: { width: 1480, height: 920 } })
  await blank.goto(studioUrl)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  const selected = blank.getByLabel('Selected element', { exact: true })
  await addElement(blank, 'GRID5')
  const grid = canvas.locator('[data-component=GRID5]')
  await selected.selectOption(await grid.getAttribute('data-studio-element'))
  await addElement(blank, 'BROWSE2', 'inside')
  await grid.locator('[data-component=BROWSE2]').waitFor({ state: 'attached' })
  await selected.selectOption(await grid.getAttribute('data-studio-element'))
  await addElement(blank, 'CARD5', 'inside')
  const product = grid.locator('[data-component=CARD5]')
  await selected.selectOption(await product.getAttribute('data-studio-element'))
  await settings(blank, 'Content').click()
  await exact(blank, 'textbox', 'Category').fill('Bread')
  await button(grid, 'Bread (1)').waitFor()
  const productId = await product.getAttribute('data-studio-element')
  await addElement(blank, 'CAR2')
  const carousel = canvas.locator('[data-component=CAR2]')
  await selected.selectOption(await carousel.getAttribute('data-studio-element'))
  await addElement(blank, 'CARD1', 'inside')
  const card = carousel.locator('[data-component=CARD1]').first()
  await selected.selectOption(await card.getAttribute('data-studio-element'))
  await settings(blank, 'Content').click()
  await blank.getByLabel('Catalog product source', { exact: true }).selectOption(productId)
  await exact(card, 'heading', 'New product').waitFor()
  await addElement(blank, 'GRID2')
  const gallery = canvas.locator('[data-component=GRID2]')
  const galleryId = await gallery.getAttribute('data-studio-element')
  for (const [index, sample] of ['cake','lemon'].entries()) {
    await selected.selectOption(galleryId)
    await addElement(blank, 'IMG8', 'inside')
    await settings(blank, 'Content').click()
    await blank.getByLabel('Bakery sample photograph', { exact: true }).selectOption(sample)
    await gallery.locator('[data-builder-lightbox]').nth(index).waitFor()
  }
  await settings(blank, 'Animation').click()
  await blank.locator('summary').filter({ hasText: /^Lightbox$/ }).click()
  await blank.getByLabel('Expand the photo from its thumbnail', { exact: true }).uncheck()
  await gallery.locator('[data-lightbox-dialog][data-lightbox-zoom=false]').waitFor({ state: 'attached' })
  await selected.selectOption(galleryId)
  await settings(blank, 'Content').click()
  await blank.getByLabel('Browse photos together in the lightbox', { exact: true }).uncheck()
  await canvas.locator('[data-component=GRID2][data-lightbox-gallery=false]').waitFor()
  console.log('Bakery layouts, animations, responsive shop, pickup, cake review, gallery, and Blank elements verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
