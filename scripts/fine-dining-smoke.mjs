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
const endpoint = 'https://example.com/fine-dining'
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', jpg: 'image/jpeg', webm: 'video/webm', ttf: 'font/ttf', woff2: 'font/woff2' }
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
  const page = await browser.newPage({ reducedMotion: 'reduce', timezoneId: 'UTC' })
  await page.clock.setFixedTime(new Date('2026-07-20T02:00:00Z'))
  let submitted
  await page.route(endpoint, async (route) => {
    submitted = new URLSearchParams(route.request().postData())
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  for (const multi of [false, true]) {
    submitted = undefined
    const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
    await editor.goto(studioUrl)
    await button(editor, 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await button(picker, 'Food and hospitality').click()
    await picker.getByRole('button', { name: /^Fine Dining/ }).click()
    if (multi) await editor.getByLabel('Fine Dining layout').selectOption('multi')
    await button(picker, 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    const selected = editor.getByLabel('Selected element', { exact: true })
    await exact(canvas, 'heading', 'Vesper House').waitFor()
    await selected.selectOption('vesper-chef-quote')
    await settings(editor, 'Content').click()
    await editor.getByLabel('Quote attribution', { exact: true }).fill('Elena Vale, Executive Chef')
    await canvas.getByText('Elena Vale, Executive Chef', { exact: true }).waitFor()
    await selected.selectOption('vesper-chef')
    const chefRows = canvas.locator('#vesper-chef .builder-story-rows')
    const chefColumns = () => chefRows.locator('.builder-group').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length)
    assert.equal(await chefColumns(), 2)
    const storyLayout = editor.getByLabel('Story layout')
    await storyLayout.selectOption('stacked')
    await canvas.locator('#vesper-chef [data-story-layout=stacked]').waitFor({ state: 'attached' })
    assert.equal(await chefColumns(), 1)
    await storyLayout.selectOption('alternating')
    await canvas.locator('#vesper-chef [data-story-layout=alternating]').waitFor({ state: 'attached' })
    const editorPage = editor.getByLabel('Preview page', { exact: true })
    if (multi) await editorPage.selectOption('vesper-menu-page')
    await canvas.locator('#vesper-menu').waitFor()
    await selected.selectOption('vesper-course-1')
    await settings(editor, 'Content').click()
    await editor.getByLabel('Pairing note', { exact: true }).fill('Sparkling pear tea')
    await canvas.getByText(/Sparkling pear tea/).waitFor()
    await selected.selectOption('vesper-menu')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Delay between items (ms)', { exact: true }).fill('310')
    await canvas.locator('#vesper-course-2[style*="--element-delay:310ms"]').waitFor({ state: 'attached' })
    const stagger = editor.getByLabel('Reveal items in sequence', { exact: true })
    await stagger.uncheck()
    await canvas.locator('#vesper-course-2[data-element-animation]').waitFor({ state: 'detached' })
    await stagger.check()
    await canvas.locator('#vesper-course-2[data-element-animation=fade]').waitFor({ state: 'attached' })
    if (multi) await editorPage.selectOption('vesper-reserve-page')
    await canvas.locator('#vesper-reserve').waitFor()
    await selected.selectOption('vesper-reserve')
    await settings(editor, 'Content').click()
    await editor.getByLabel('Form HTTPS endpoint', { exact: true }).fill(endpoint)
    assert.equal(await canvas.locator('#vesper-reserve form').getAttribute('data-endpoint'), null)
    await exportSite(editor)
    await editor.close()

    const routes = multi ? ['/', '/pages/menu.html', '/pages/the-room.html', '/pages/reservations.html'] : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 880 })
      for (const path of routes) {
        assert.equal((await page.goto(origin + path)).status(), 200)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, path + ' at ' + width)
        assert.equal(await page.locator('#vesper-mobile-reserve').isVisible(), width === 360)
        if (path === '/') {
          assert.equal(await page.locator('#vesper-hero').evaluate((node) => getComputedStyle(node).alignItems), width === 360 ? 'center' : 'end')
          assert.equal(await page.locator('#vesper-chef-row').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), width === 360 ? 1 : 2)
        }
        const footer = page.locator('#vesper-footer')
        assert.equal(await footer.getAttribute('data-footer-divider-glow'), '')
        assert.equal(await exact(footer, 'link', 'Call the restaurant').getAttribute('href'), 'tel:+12125550142')
        await exact(footer, 'link', 'Back to top').waitFor()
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
    const film = page.locator('#vesper-hero video')
    assert.equal(await film.getAttribute('src'), null)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => (document.querySelector('#vesper-hero video')?.currentTime ?? 0) > .15)
    assert.equal(await film.evaluate((video) => video.loop && video.muted), true)
    await button(page, 'Pause campaign video').click()
    assert.equal(await film.evaluate((video) => video.paused), true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await button(page, 'Open navigation').click()
    const navigation = page.locator('#vesper-nav')
    assert.equal(await navigation.locator('#vesper-menu-contact a').getAttribute('href'), 'tel:+12125550142')
    await exact(navigation, 'link', 'Tasting menu').click()
    await page.locator('#vesper-menu').waitFor()
    assert.equal(await page.locator('.builder-course-number').count(), 4)
    assert.equal(await page.locator('#vesper-menu .builder-price-leader').count(), 0)
    await page.getByText(/Sparkling pear tea/).waitFor()
    if (multi) await page.goto(origin + '/pages/the-room.html')
    const room = page.locator('#vesper-room')
    await button(room, 'Next slide').click()
    await room.locator('.builder-slide[aria-hidden=false]').getByText('The private room', { exact: true }).waitFor()
    const activePhoto = room.locator('.builder-slide[aria-hidden=false] img')
    assert.equal(await activePhoto.evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await activePhoto.evaluate((node) => getComputedStyle(node).animationName), 'builder-photo-zoom')
    await button(room, 'Pause carousel').click()
    assert.equal(await room.getAttribute('data-carousel-paused'), '')
    assert.equal(await activePhoto.evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (multi) await page.goto(origin + '/pages/reservations.html')
    const reservation = page.locator('#vesper-reserve')
    const next = button(reservation, 'Continue')
    await next.click()
    await reservation.locator('[data-question-error]:visible').waitFor()
    const guests = reservation.getByLabel('How many guests?')
    await guests.selectOption('4')
    await guests.press('Enter')
    const date = reservation.locator('[name=date]')
    assert.equal(await date.getAttribute('min'), '2026-07-19')
    await date.fill('2026-07-20')
    await date.press('Enter')
    const seating = exact(reservation, 'radio', 'Private dining room')
    await seating.check()
    await seating.press('Enter')
    await reservation.getByLabel('What is your name?').fill('Taylor Example')
    await reservation.getByLabel('What is your name?').press('Enter')
    await reservation.getByLabel('Where can we email you?').fill('guest@example.com')
    await next.click()
    const note = reservation.getByLabel('Anything you’d like us to know?')
    await note.fill('Anniversary')
    await note.press('End')
    await note.press('Enter')
    assert.equal(await note.inputValue(), 'Anniversary\n')
    assert.equal(submitted, undefined)
    await button(reservation, 'Send reservation request').click()
    await reservation.getByText(/Your inquiry was sent/).waitFor()
    assert.equal(submitted.get('guests'), '4')
    assert.equal(submitted.get('seating'), 'Private dining room')
    console.log('Fine Dining', multi ? 'multipage' : 'single-page', 'layout verified.')
  }

  const blank = await browser.newPage({ viewport: { width: 1480, height: 920 } })
  await blank.goto(studioUrl)
  await addElement(blank, 'TEXT2')
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  await canvas.locator('[data-component=TEXT2] blockquote').waitFor()
  await addElement(blank, 'RULE')
  const rule = canvas.locator('[data-component=RULE]')
  await blank.getByLabel('Selected element', { exact: true }).selectOption(await rule.getAttribute('data-studio-element'))
  await settings(blank, 'Animation').click()
  await blank.locator('label').filter({ hasText: /^Effect/ }).locator('select').selectOption('draw-line')
  await canvas.locator('[data-component=RULE][data-element-animation=draw-line]').waitFor({ state: 'attached' })
  console.log('Fine Dining pull quote and drawing motion verified in Blank.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
  await new Promise((resolve) => studio.httpServer.close(resolve))
}
