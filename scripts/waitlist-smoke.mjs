import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const require = createRequire(import.meta.url)
const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', ttf: 'font/ttf', woff2: 'font/woff2', jpg: 'image/jpeg' }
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
const endpoint = 'https://example.com/waitlist'
const button = (page, name) => page.getByRole('button', { name, exact: true })

async function exportSite(editor) {
  await button(editor, 'Export ZIP').click()
  const warnings = editor.getByRole('checkbox', { name: /reviewed these warnings/ })
  if (await warnings.count()) await warnings.check()
  const download = editor.waitForEvent('download')
  await button(editor, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  files = new Map(Object.values(zip.files).filter((file) => !file.dir).map((file) => [file.name.split('/').slice(1).join('/'), file]))
}

try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
    await editor.goto(new URL('studio/', studio.resolvedUrls.local[0]).href)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Technology and apps').click()
    await picker.getByRole('button', { name: /^Waitlist \/ Coming Soon/ }).click()
    if (multi) await picker.getByLabel('Waitlist layout').selectOption('multi')
    await button(picker, 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    await canvas.locator('#lumen-hero h1').waitFor()
    const selected = editor.getByLabel('Selected element', { exact: true })
    const heading = canvas.locator('#lumen-hero h1')
    const headingId = await heading.getAttribute('id')
    await heading.click()
    await editor.waitForFunction((id) => [...document.querySelectorAll('select')].some((select) =>
      select.getAttribute('aria-label') === 'Selected element' && select.value === id), headingId)
    await selected.selectOption('lumen-aurora')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Aurora cycle (seconds)').fill('28')
    await canvas.locator('#lumen-aurora[style*="--aurora-time:28s"]').waitFor({ state: 'attached' })
    await selected.selectOption('lumen-join')
    await settings(editor, 'Content').click()
    await editor.getByRole('textbox', { name: /endpoint/i }).fill(endpoint)
    const previewForm = canvas.locator('#lumen-join form')
    await previewForm.waitFor()
    assert.equal(await previewForm.getAttribute('data-endpoint'), null)
    await selected.selectOption('lumen-hero')
    await settings(editor, 'Content').click()
    await editor.getByRole('textbox', { name: 'Venue (optional)', exact: true }).fill('Studio & Gallery')
    await canvas.locator('.builder-launch-venue').filter({ hasText: 'Studio & Gallery' }).waitFor()
    await selected.selectOption('lumen-countdown')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Flip duration (ms)', { exact: true }).fill('700')
    await editor.getByText('Digit flip timing', { exact: true }).click()
    await editor.getByLabel('Digit flip passes', { exact: true }).fill('3')
    await editor.getByLabel('Digit flip delay (ms)', { exact: true }).fill('150')
    await canvas.locator('#lumen-countdown[style*="--countdown-repeat:3"]').waitFor({ state: 'attached' })
    const teaserId = await canvas.locator('[data-waitlist-teaser]').first().getAttribute('data-studio-element')
    await selected.selectOption(teaserId)
    await settings(editor, 'Style').click()
    await editor.locator('label').filter({ hasText: /^Aspect ratio/ }).locator('select').selectOption('1/1')
    await editor.getByText('Image appearance', { exact: true }).click()
    await editor.locator('label').filter({ hasText: /^Image filter/ }).locator('select').selectOption('grayscale')
    const previewTeaser = canvas.locator('[data-waitlist-teaser][data-image-filter="grayscale"]').first()
    assert.equal(await previewTeaser.locator('.waitlist-teaser-media').evaluate((image) => getComputedStyle(image).aspectRatio), '1 / 1')
    await button(editor, 'Pages').click()
    const theme = editor.locator('.page-design label').filter({ hasText: /^Color theme/ }).locator('select')
    for (const [tone, background] of [['ink', '#fbf7ff'], ['mint', '#03121a'], ['paper', '#07070a']]) {
      await theme.selectOption(tone)
      const frame = await (await editor.locator('iframe[title="Website preview"]').elementHandle()).contentFrame()
      await frame.waitForFunction((color) => document.body?.style.getPropertyValue('--page-paper').trim() === color, background)
    }
    const spacing = editor.locator('.page-design label').filter({ hasText: /^Section spacing/ }).locator('select')
    const flow = async (mode) => canvas.locator('body[data-spacing="' + mode + '"]').evaluate((node) =>
      parseFloat(getComputedStyle(node.querySelector('.builder-FOOT2')).paddingBlockStart))
    const standard = await flow('standard')
    await spacing.selectOption('spacious')
    assert.ok(await flow('spacious') > standard)
    await spacing.selectOption('compact')
    assert.ok(await flow('compact') < standard)
    await exportSite(editor)
    await editor.close()
    const routes = multi ? ['/', '/pages/roadmap.html', '/pages/faq.html'] : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 860 })
      for (const route of routes) {
        assert.equal((await page.goto(origin + route)).status(), 200)
        assert.equal(await page.locator('main h1').count(), 1, route)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' at ' + width)
        assert.equal(await page.locator('.builder-NAV2').getAttribute('data-centered-hairline'), 'true')
        const footer = page.locator('.builder-FOOT2')
        assert.equal(await footer.locator('.builder-BTN5[aria-disabled="true"]').count(), 2)
        assert.match(await footer.evaluate((node) => getComputedStyle(node).borderImageSource), /linear-gradient/)
        if (route === '/') {
          assert.match(await page.locator('.builder-launch-venue').innerText(), /Studio & Gallery/)
          assert.equal(await page.locator('body').getAttribute('data-spacing'), 'compact')
          const tiles = page.locator('[data-countdown-tiles]')
          await tiles.waitFor()
          assert.equal(await tiles.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), width === 360 ? 2 : 4)
          if (width === 360) {
            const toggle = page.locator('.pf-menu-toggle')
            await toggle.click()
            assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
            await page.keyboard.press('Escape')
            assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
          }
        }
        if (width === 768) continue
        await page.evaluate(() => document.fonts.ready)
        await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
        const violations = await page.evaluate(async () => (await window.axe.run({
          runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
        })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
        assert.deepEqual(violations, [], route + ' at ' + width)
      }
    }
    await page.goto(origin + (multi ? '/pages/roadmap.html' : '/'))
    const track = page.locator('.roadmap-track')
    await track.press('End')
    assert.ok(await track.evaluate((node) => node.scrollLeft > 20))
    await track.press('Home')
    assert.equal(await track.evaluate((node) => node.scrollLeft), 0)
    await button(page, 'Next roadmap phases').click()
    assert.ok(await track.evaluate((node) => node.scrollLeft > 20))
    await track.press('Home')
    await track.scrollIntoViewIfNeeded()
    const { x, y } = await track.boundingBox()
    await page.mouse.move(x + 280, y + 65)
    await page.mouse.down()
    await page.mouse.move(x + 70, y + 65, { steps: 12 })
    await page.mouse.up()
    assert.ok(await track.evaluate((node) => node.scrollLeft > 20))
  }

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  let status = 422
  await page.route(endpoint, async (route) => {
    assert.equal(route.request().method(), 'POST')
    assert.equal(new URLSearchParams(route.request().postData()).get('email'), 'hello@example.com')
    await route.fulfill({ status, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto(origin)
  const lastDigit = page.locator('[data-countdown-tile]').last()
  assert.equal(await lastDigit.evaluate(async (digit) => {
    let flip
    while (!flip) {
      await new Promise(requestAnimationFrame)
      flip = digit.getAnimations()[0]
    }
    const initial = digit.textContent
    await flip.finished
    return digit.textContent !== initial && flip.effect.getTiming().iterations === 3
  }), true)
  const motionControl = button(page, 'Pause decorative motion')
  await motionControl.click()
  assert.equal(await lastDigit.evaluate((digit) => digit.getAnimations().length), 0)
  await button(page, 'Resume decorative motion').click()
  const form = page.locator('#lumen-join form')
  const email = form.getByRole('textbox', { name: 'Email address' })
  await email.fill('hello@example.com')
  await button(form, 'Join waitlist').click()
  await page.locator('form[data-submission-state=error]').waitFor()
  assert.equal(await form.locator('.waitlist-confetti').count(), 0)
  status = 200
  await button(form, 'Join waitlist').click()
  await page.locator('form[data-submission-state=success] .waitlist-confetti').waitFor({ state: 'attached' })
  assert.equal(await email.inputValue(), '')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await email.fill('hello@example.com')
  await button(form, 'Join waitlist').click()
  await page.locator('form[data-submission-state=success]').waitFor()
  assert.equal(await form.locator('.waitlist-confetti').count(), 0)
  const reveal = button(page, 'Show preview').first()
  const teaserImage = page.locator('[data-waitlist-teaser]').first().locator('img')
  const filter = (node) => getComputedStyle(node).filter
  assert.match(await teaserImage.evaluate(filter), /grayscale\(1\) blur\(6px\)/)
  await reveal.click()
  assert.equal(await page.locator('[data-teaser-clear]').count(), 1)
  assert.match(await teaserImage.evaluate(filter), /grayscale\(1\) blur\(0px\)/)
  await button(page, 'Hide preview').first().click()
  assert.match(await teaserImage.evaluate(filter), /grayscale\(1\) blur\(6px\)/)
  const deadline = await page.locator('#lumen-countdown time').getAttribute('datetime')
  await page.clock.setFixedTime(new Date(Date.parse(deadline) + 1000))
  await page.reload()
  await page.locator('[data-countdown-ended]').waitFor()
  assert.equal(await page.locator('[data-countdown-tiles]').isVisible(), false)
  const blank = await browser.newPage({ viewport: { width: 1480, height: 920 } })
  await blank.goto(new URL('studio/', studio.resolvedUrls.local[0]).href)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  for (const kind of ['HERO10', 'BG1', 'INFO18']) {
    await addElement(blank, kind)
    await canvas.locator('[data-component="' + kind + '"]').first().waitFor({ state: 'attached' })
  }
  assert.equal(await canvas.locator('[data-component="HERO10"] [data-component="INFO8"]').count(), 1)
  assert.equal(await canvas.locator('[data-component="INFO18"] [data-roadmap-phase]').count(), 3)
  await blank.close()
  console.log('Waitlist Studio, responsive exports, accessibility, roadmap, countdown, and signup checks passed.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
