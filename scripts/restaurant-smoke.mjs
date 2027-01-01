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
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', ttf: 'font/ttf', jpg: 'image/jpeg' }
const endpoint = 'https://example.com/reservations'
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
  const download = editor.waitForEvent('download')
  await button(editor, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  files = new Map(Object.values(zip.files).filter((file) => !file.dir).map((file) => [file.name.split('/').slice(1).join('/'), file]))
}

try {
  const page = await browser.newPage({ reducedMotion: 'reduce', timezoneId: 'UTC' })
  await page.clock.setFixedTime(new Date('2026-07-20T02:00:00Z'))
  let mapRequests = 0
  await page.route('https://www.openstreetmap.org/export/embed.html?*', async (route) => {
    mapRequests++
    await route.fulfill({ contentType: 'text/html', body: '<title>Example map</title>' })
  })
  let posted
  await page.route(endpoint, async (route) => {
    posted = new URLSearchParams(route.request().postData())
    assert.equal(route.request().method(), 'POST')
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
    await editor.clock.setFixedTime(new Date('2026-07-20T02:00:00Z'))
    await editor.goto(studioUrl)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Food and hospitality').click()
    await picker.getByRole('button', { name: /^Restaurant \/ Café/ }).click()
    if (multi) await picker.getByLabel('Restaurant layout').selectOption('multi')
    await button(picker, 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    await canvas.locator('#linden-hero h1').waitFor()
    if (!multi) {
      await editor.getByLabel('Selected element', { exact: true }).selectOption('linden-visit')
      await settings(editor, 'Content').click()
      await editor.getByText('Business hours', { exact: true }).click()
      await editor.getByLabel('Sunday', { exact: true }).fill('6–9 pm')
      await canvas.locator('[data-venue-hours]').getByText('Sunday · 6–9 pm', { exact: true }).waitFor()
      await button(editor, 'Pages').click()
      await editor.getByLabel('Grain strength (%)').fill('19')
      await canvas.locator('body[style*="--page-grain-strength"]').waitFor({ state: 'attached' })
      assert.equal(await canvas.locator('body').evaluate((node) => getComputedStyle(node, '::before').opacity), '0.19')
      await button(editor, 'Elements').click()
    }
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('linden-menu-page')
    const row = canvas.locator('.builder-menu-item').first()
    const rowId = await row.getAttribute('data-studio-element')
    await editor.getByLabel('Selected element', { exact: true }).selectOption(rowId)
    await settings(editor, 'Content').click()
    await editor.getByRole('textbox', { name: 'Display price', exact: true }).fill('$9')
    await row.getByText('$9', { exact: true }).waitFor()
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('linden-visit-page')
    await canvas.locator('#linden-reserve').waitFor({ state: 'attached' })
    await editor.getByLabel('Selected element', { exact: true }).selectOption('linden-reserve')
    await settings(editor, 'Content').click()
    await editor.getByRole('textbox', { name: /form https endpoint/i }).fill(endpoint)
    assert.equal(await canvas.locator('#linden-reserve form').getAttribute('data-endpoint'), null)
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('linden-about-page')
    const gallery = canvas.locator('#linden-gallery')
    const tile = gallery.locator('.store-mosaic-grid > .builder-IMG8').first()
    const tileId = await tile.getAttribute('data-studio-element')
    await editor.getByLabel('Selected element', { exact: true }).selectOption(tileId)
    await settings(editor, 'Style').click()
    await editor.locator('label').filter({ hasText: /^Aspect ratio/ }).locator('select').selectOption('1/1')
    const edited = canvas.locator('[data-studio-element="' + tileId + '"][style*="--element-ratio"] button img')
    assert.equal(await edited.evaluate((img) => getComputedStyle(img).aspectRatio), '1 / 1')
    await editor.getByLabel('Selected element', { exact: true }).selectOption('linden-gallery')
    await settings(editor, 'Layout').click()
    await editor.getByText('Arrange children', { exact: true }).click()
    await editor.getByLabel('Grid columns', { exact: true }).fill('3')
    const updatedGrid = canvas.locator('#linden-gallery[style*="--shared-catalog-columns:3"] .store-mosaic-grid')
    assert.equal(await updatedGrid.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 3)
    await editor.getByLabel('Grid columns', { exact: true }).fill('')
    await exportSite(editor)
    await editor.close()

    const routes = multi ? ['/', '/pages/menu.html', '/pages/about.html', '/pages/visit.html'] : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 880 })
      for (const path of routes) {
        assert.equal((await page.goto(origin + path)).status(), 200)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ' at ' + width)
        assert.equal(await page.locator('#linden-dock').isVisible(), width === 360)
        if (width === 768) continue
        await page.evaluate(() => document.fonts.ready)
        await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
        const violations = await page.evaluate(async () => (await window.axe.run({
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
        assert.deepEqual(violations, [], path + ' at ' + width)
      }
    }
    await page.setViewportSize({ width: 320, height: 820 })
    await page.goto(origin + (multi ? '/pages/menu.html' : '/'))
    const tabs = page.locator('#linden-menu')
    const starters = tabs.getByRole('tab', { name: 'Starters', exact: true })
    assert.equal(await starters.getAttribute('aria-selected'), 'true')
    assert.equal(await tabs.getByRole('tabpanel').getByText('$9', { exact: true }).count(), 1)
    await starters.press('End')
    const drinks = tabs.getByRole('tab', { name: 'Drinks', exact: true })
    assert.equal(await drinks.getAttribute('aria-selected'), 'true')
    assert.ok(await drinks.evaluate((tab) => {
      const parent = tab.parentElement.getBoundingClientRect()
      return tab.getBoundingClientRect().right <= parent.right + 1
    }))
    await drinks.press('Home')
    assert.equal(await starters.getAttribute('aria-selected'), 'true')

    await page.goto(origin + (multi ? '/pages/about.html' : '/'))
    assert.equal(await page.locator('#linden-gallery .store-mosaic-grid > *').count(), 5)
    assert.equal(await page.locator('#linden-guest-words .builder-quote img').count(), 3)
    const opener = button(page.locator('#linden-gallery'), 'Enlarge The dining room')
    await opener.scrollIntoViewIfNeeded()
    await opener.locator('img').evaluate((image) => image.decode())
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await opener.click()
    const lightbox = page.getByRole('dialog', { name: 'The dining room', exact: true })
    await lightbox.waitFor()
    await lightbox.locator('.builder-lightbox-flight').waitFor({ state: 'attached' })
    await lightbox.getByText('Photo 1 of 5', { exact: true }).waitFor()
    await page.keyboard.press('ArrowRight')
    const nextPhoto = page.getByRole('dialog', { name: 'Bread at the worktable', exact: true })
    await nextPhoto.getByText('Photo 2 of 5: Bread at the worktable', { exact: true }).waitFor()
    await button(nextPhoto, 'Previous photo').click()
    await lightbox.waitFor()
    await page.keyboard.press('Escape')
    await lightbox.waitFor({ state: 'hidden' })
    assert.equal(await opener.evaluate((node) => node === document.activeElement), true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('#linden-gallery').getByRole('button', { name: /^View all photos/ }).click()
    const allPhotos = page.getByRole('dialog', { name: 'Restaurant gallery', exact: true })
    await allPhotos.waitFor()
    assert.equal(await allPhotos.locator('img').count(), 5)
    await button(allPhotos, 'Close gallery').click()

    await page.goto(origin + (multi ? '/pages/visit.html' : '/'))
    const mapCount = mapRequests
    assert.equal(await page.locator('#linden-visit [aria-current=date]').count(), 1)
    assert.equal(await page.locator('#linden-visit [aria-current=date]').getAttribute('data-office-day'), '0')
    assert.equal(await page.locator('#linden-visit iframe').count(), 0)
    const mapResponse = page.waitForResponse((response) => response.url().includes('/export/embed.html'))
    await button(page, 'Load interactive map').click()
    await page.locator('#linden-visit iframe[title="Location map"]').scrollIntoViewIfNeeded()
    await mapResponse
    assert.equal(mapRequests, mapCount + 1)
    await button(page, 'Close interactive map').click()
    assert.equal(await page.locator('#linden-visit iframe').count(), 0)
    const reservation = page.locator('#linden-reserve')
    const date = reservation.locator('input[type=date]')
    assert.equal(await page.evaluate(() => new Date().getDate()), 20)
    assert.equal(await date.getAttribute('min'), '2026-07-19')
    await button(reservation, 'Continue').click()
    assert.equal(await reservation.locator('[data-question-position]').innerText(), 'Step 1 of 3')
    await date.fill('2026-07-19')
    await reservation.getByLabel('Party size').selectOption('2 guests')
    await button(reservation, 'Continue').click()
    assert.equal(await reservation.getByRole('radio', { name: '7:00 pm (unavailable)' }).isDisabled(), true)
    await reservation.getByRole('radio', { name: '6:00 pm', exact: true }).check()
    await button(reservation, 'Back').click()
    assert.equal(await date.inputValue(), '2026-07-19')
    assert.equal(await reservation.getByLabel('Party size').inputValue(), '2 guests')
    await button(reservation, 'Continue').click()
    assert.equal(await reservation.getByRole('radio', { name: '6:00 pm', exact: true }).isChecked(), true)
    await button(reservation, 'Continue').click()
    await reservation.getByRole('textbox', { name: 'Name', exact: true }).fill('Taylor Example')
    await reservation.getByRole('textbox', { name: 'Email address', exact: true }).fill('guest@example.com')
    await button(reservation, 'Send reservation request').click()
    await reservation.getByText('Your request was sent. Please wait for confirmation.', { exact: true }).waitFor()
    assert.equal(posted?.get('guests'), '2 guests')
    assert.equal(posted?.get('time'), '6:00 pm')
    assert.equal(posted?.get('date'), '2026-07-19')
  }

  const blank = await browser.newPage({ viewport: { width: 1480, height: 920 } })
  await blank.goto(studioUrl)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  const selected = blank.getByLabel('Selected element', { exact: true })
  await addElement(blank, 'INFO2')
  const tabs = canvas.locator('[data-component=INFO2]')
  await selected.selectOption(await tabs.getAttribute('data-studio-element'))
  await settings(blank, 'Content').click()
  await blank.getByLabel('Use scrollable menu tabs').check()
  const panel = tabs.locator('[data-component=TAB]').first()
  await selected.selectOption(await panel.getAttribute('data-studio-element'))
  await addElement(blank, 'PRC6', 'inside')
  await tabs.locator('[data-component=PRC6] [data-component=PRCITEM]').first().waitFor({ state: 'attached' })
  console.log('Restaurant layouts, Studio controls, menu tabs, lightbox, map, reservations and Blank elements verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
