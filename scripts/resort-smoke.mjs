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
const provider = 'https://example.com/reserve?channel=website'
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', ttf: 'font/ttf' }
let files = new Map()
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files.get(path)
  if (!file) return response.writeHead(404).end()
  response.setHeader('Content-Type', mime[path.split('.').at(-1)] ?? 'application/octet-stream')
  response.end(await file.async('nodebuffer'))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port

async function exportSite(editor) {
  await button(editor, 'Export ZIP').click()
  const review = editor.getByRole('checkbox', { name: /reviewed these warnings/ })
  if (await review.count()) await review.check()
  const [download] = await Promise.all([editor.waitForEvent('download'), button(editor, 'Download ZIP').click()])
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  files = new Map(Object.values(zip.files).filter((file) => !file.dir).map((file) => [file.name.split('/').slice(1).join('/'), file]))
}

try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.clock.setFixedTime(new Date('2026-07-20T02:00:00Z'))
  await page.route('https://example.com/reserve?**', (route) => route.fulfill({ status: 200, body: 'Sample provider' }))
  await page.route('https://www.openstreetmap.org/export/embed.html?**', (route) => route.fulfill({ status: 200, body: 'Map preview' }))
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
    await editor.goto(studioUrl)
    await button(editor, 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await button(picker, 'Food and hospitality').click()
    await picker.getByRole('button', { name: /^Hotel and Resort/ }).click()
    if (multi) await editor.getByLabel('Hotel and Resort layout').selectOption('multi')
    await button(picker, 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    await exact(canvas, 'heading', 'Driftwood Cove Resort').waitFor()
    const selected = editor.getByLabel('Selected element', { exact: true })
    await selected.selectOption('cove-booking')
    await settings(editor, 'Content').click()
    await editor.getByLabel('Maximum guests', { exact: true }).fill('4')
    await editor.getByLabel('Minimum nights', { exact: true }).fill('2')
    await canvas.locator('#cove-booking[data-stay-minimum="2"] [data-stay-guests][max="4"]').waitFor({ state: 'attached' })
    const bookingStyle = editor.locator('label').filter({ hasText: /^Desktop booking style/ }).locator('select')
    await bookingStyle.selectOption('card')
    await canvas.locator('#cove-booking[data-stay-style=card]').waitFor({ state: 'attached' })
    await bookingStyle.selectOption('capsule')
    await canvas.locator('#cove-booking[data-stay-style=capsule]').waitFor({ state: 'attached' })
    await selected.selectOption('cove-welcome')
    await settings(editor, 'Layout').click()
    await editor.locator('summary').getByText('Arrange children', { exact: true }).click()
    await editor.getByLabel('Arrange children').selectOption('stack')
    const welcome = canvas.locator('#cove-welcome[data-arrangement=stack]')
    await welcome.waitFor({ state: 'attached' })
    assert.equal(await welcome.evaluate((node) => getComputedStyle(node).flexDirection), 'column')
    await editor.getByLabel('Arrange children').selectOption('')
    await selected.selectOption('cove-scenes')
    await settings(editor, 'Content').click()
    await editor.getByLabel('tablet slides per view', { exact: true }).fill('2')
    await canvas.locator('#cove-scenes:is([style*="--slides-tablet:2"], [style*="--slides-tablet: 2"])').waitFor({ state: 'attached' })
    await exportSite(editor)

    const routes = multi ? ['/', '/pages/rooms.html', '/pages/experiences.html', '/pages/location.html'] : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of routes) {
        assert.equal((await page.goto(origin + path)).status(), 200)
        assert.equal(await page.locator('main h1').count(), 1, path)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
        assert.equal(overflow, false, path + ' at ' + width)
        if (path === '/') {
          const heroSlides = page.locator('#cove-scenes')
          assert.equal((await heroSlides.getAttribute('data-fade-ready')) !== null, width !== 768)
          assert.equal(await heroSlides.locator('.builder-slide[inert]').count(), width === 768 ? 0 : 2)
        }
        if (width === 360 || width === 1280) {
          await page.evaluate(() => document.fonts.ready)
          await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
          const violations = await page.evaluate(async () => (await window.axe.run({
            runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
          })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
          assert.deepEqual(violations, [], path + ' at ' + width)
        }
      }
    }

    await page.goto(origin)
    const navigation = page.locator('#cove-nav')
    assert.equal(await page.locator('#cove-booking .builder-stay-fields').evaluate((node) => getComputedStyle(node).borderTopLeftRadius), '999px')
    assert.equal(await navigation.evaluate((node) => getComputedStyle(node).backgroundColor), 'rgba(0, 0, 0, 0)')
    await page.evaluate(() => scrollTo(0, 100))
    await page.locator('#cove-nav[data-nav-scrolled]').waitFor({ state: 'attached' })
    const slides = page.locator('#cove-scenes')
    assert.equal(await slides.locator('.builder-slide').count(), 3)
    await button(slides, 'Next slide').click()
    await slides.locator('.builder-slide[aria-hidden=false]').getByText('Let the afternoon linger', { exact: true }).waitFor()
    assert.equal(await slides.locator('.builder-slide[aria-hidden=false] .builder-full-photo-media').evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await slides.locator('.builder-slide[aria-hidden=false] .builder-full-photo-media').evaluate((node) => getComputedStyle(node).animationName), 'stay-photo-drift')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (multi) await page.goto(origin + '/pages/experiences.html')
    const panels = page.locator('#cove-experiences .builder-expanding-rail > *')
    assert.equal(await panels.count(), 4)
    const panel = panels.first()
    assert.equal(await panel.getAttribute('tabindex'), '0')
    assert.equal(await panel.locator('.builder-image').evaluate((node) => getComputedStyle(node).position), 'absolute')
    const caption = panel.locator('.builder-text')
    assert.equal(await caption.evaluate((node) => getComputedStyle(node).opacity), '0')
    const initialPanelWidth = await panel.evaluate((node) => node.getBoundingClientRect().width)
    await panel.focus()
    assert.equal(await caption.evaluate((node) => getComputedStyle(node).opacity), '1')
    assert.ok(await panel.evaluate((node) => node.getBoundingClientRect().width) > initialPanelWidth)
    const rowHeights = await page.locator('#cove-gallery img').evaluateAll(async (images) => {
      await Promise.all(images.map(async (image) => { image.loading = 'eager'; await image.decode() }))
      return images.map((image) => image.getBoundingClientRect().height)
    })
    assert.ok(rowHeights.every((height) => Math.abs(height - rowHeights[0]) < 2), rowHeights.join(', '))
    const footerColors = await page.locator('#cove-footer').evaluate((footer) => {
      const colors = () => [getComputedStyle(footer).backgroundImage, getComputedStyle(footer.querySelector('.builder-BTN1')).backgroundColor]
      const before = colors()
      document.body.style.setProperty('--page-primary', '#630b25')
      document.body.style.setProperty('--page-accent', '#dd902e')
      return [before, colors()]
    })
    assert.notEqual(footerColors[0][0], footerColors[1][0])
    assert.notEqual(footerColors[0][1], footerColors[1][1])
    await page.setViewportSize({ width: 360, height: 820 })
    await page.goto(origin)
    const planner = page.locator('#cove-booking')
    const open = button(planner, 'Choose dates and guests')
    const phoneNav = page.locator('#cove-nav')
    await button(phoneNav, 'Open navigation').click()
    await exact(phoneNav, 'link', 'Book a stay').click()
    const sheet = exact(planner, 'dialog', 'Plan your stay')
    await sheet.waitFor()
    const checkIn = sheet.getByLabel('Check-in', { exact: true })
    const checkOut = sheet.getByLabel('Check-out', { exact: true })
    assert.equal(await checkIn.getAttribute('min'), '2026-07-19')
    await checkIn.fill('2026-07-22')
    assert.equal(await checkOut.getAttribute('min'), '2026-07-24')
    await checkOut.fill('2026-07-23')
    await button(sheet, 'Check availability').click()
    assert.equal(await sheet.locator('[data-stay-result]').textContent(), '')
    await checkOut.fill('2026-07-25')
    await button(sheet, 'Add one guest').click()
    await button(sheet, 'Add one guest').click()
    assert.equal(await button(sheet, 'Add one guest').isDisabled(), true)
    await button(sheet, 'Check availability').click()
    await sheet.getByText(/Sample stay: 3 nights for 4 guests/).waitFor()
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'hidden' })
    await open.click()
    assert.equal(await checkOut.inputValue(), '2026-07-25')
    await page.setViewportSize({ width: 1280, height: 900 })
    await sheet.waitFor({ state: 'hidden' })
    assert.equal(await planner.getByLabel('Guests', { exact: true }).inputValue(), '4')
    if (multi) await page.goto(origin + '/pages/location.html')
    const location = page.locator('#cove-location')
    assert.equal(await location.locator('iframe').count(), 0)
    await location.getByText(/Newport waterfront.*3 miles/).waitFor()
    await button(location, 'Load interactive map').click()
    const map = location.locator('iframe')
    await map.waitFor()
    assert.match(await map.getAttribute('src'), /^https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?/)

    if (multi) {
      await selected.selectOption('cove-booking')
      await settings(editor, 'Content').click()
      await editor.getByLabel('Booking provider HTTPS URL', { exact: true }).fill(provider)
      await canvas.getByText(/Demo only/).waitFor()
      assert.equal(await canvas.locator('#cove-booking').getAttribute('data-stay-provider'), null)
      await exportSite(editor)
      await page.goto(origin)
      await planner.getByLabel('Check-in', { exact: true }).fill('2026-07-22')
      await planner.getByLabel('Check-out', { exact: true }).fill('2026-07-25')
      await planner.getByLabel('Guests', { exact: true }).fill('3')
      await Promise.all([
        page.waitForURL('https://example.com/reserve?**'),
        button(planner, 'Check availability').click(),
      ])
      const { searchParams } = new URL(page.url())
      assert.deepEqual(Object.fromEntries(searchParams), { channel: 'website', 'check-in': '2026-07-22', 'check-out': '2026-07-25', guests: '3' })
    }
    await editor.close()
    console.log('Hotel and Resort', multi ? 'multipage' : 'single-page', 'layout verified.')
  }

  const fallback = await browser.newPage({ viewport: { width: 1280, height: 880 }, reducedMotion: 'no-preference' })
  await fallback.addInitScript(() => {
    const supports = CSS.supports.bind(CSS)
    CSS.supports = (...args) => args[0] === 'animation-timeline' && args[1] === 'view()' ? false : supports(...args)
  })
  await fallback.goto(origin)
  const fallbackPhoto = fallback.locator('#cove-scene-coast[data-parallax-fallback] .builder-full-photo-media')
  await fallbackPhoto.waitFor({ state: 'attached' })
  const offset = () => fallbackPhoto.evaluate((node) => getComputedStyle(node).translate)
  const initialOffset = await offset()
  await fallback.evaluate(() => scrollTo({ top: 160, behavior: 'instant' }))
  await fallback.waitForFunction((before) => getComputedStyle(document.querySelector('#cove-scene-coast .builder-full-photo-media')).translate !== before, initialOffset)
  await fallback.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await offset(), 'none')
  await fallback.close()

  const blank = await browser.newPage({ viewport: { width: 1480, height: 920 } })
  await blank.goto(studioUrl)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  await addElement(blank, 'HEAD3')
  await canvas.locator('[data-component=HEAD3] h2').waitFor()
  await addElement(blank, 'BROWSE10')
  await canvas.locator('[data-component=BROWSE10]').getByLabel('Check-in', { exact: true }).waitFor()
  await addElement(blank, 'FOOT3')
  await canvas.locator('[data-component=FOOT3] h2').waitFor()
  console.log('Hotel and Resort elements verified from Blank.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
  await new Promise((resolve) => studio.httpServer.close(resolve))
}
