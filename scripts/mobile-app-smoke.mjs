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
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', ttf: 'font/ttf' }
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

async function checkAccessibility(page, label) {
  await page.evaluate(() => document.fonts.ready)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () => (await window.axe.run({
    runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
  })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
  assert.deepEqual(violations, [], label)
}

async function checkPages(page, routes, background) {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 })
    for (const route of routes) {
      assert.equal((await page.goto(origin + route)).status(), 200)
      assert.equal(await page.locator('main h1').count(), 1, route)
      assert.equal(await page.locator('body').evaluate((node) => node.style.getPropertyValue('--page-paper')), background)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route + ' at ' + width)
      if (width !== 768) await checkAccessibility(page, route + ' ' + background + ' at ' + width)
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
    await picker.getByRole('button', { name: /^Mobile App/ }).click()
    if (multi) await picker.getByLabel('Mobile App layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    await canvas.locator('#app-hero h1').waitFor()
    const selection = editor.getByLabel('Selected element', { exact: true })
    await canvas.locator('#app-hero h1').click()
    await settings(editor, 'Content').click()
    await editor.getByLabel('Title', { exact: true }).fill('Make more space for a better day.')
    await exact(canvas, 'heading', 'Make more space for a better day.').waitFor()
    const pairId = await canvas.locator('.builder-device-pair').getAttribute('data-studio-element')
    await selection.selectOption(pairId)
    await editor.getByLabel('Device overlap (%)', { exact: true }).fill('0')
    await canvas.locator('.builder-device-pair[style*="--device-overlap:0%"]').waitFor({ state: 'attached' })
    await selection.selectOption('app-hero-phone')
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Float cycle (seconds)', { exact: true }).fill('9')
    await editor.getByText('Float timing', { exact: true }).click()
    await editor.getByLabel('Float delay (ms)', { exact: true }).fill('120')
    await editor.getByLabel('Float easing', { exact: true }).selectOption('linear')
    await editor.getByLabel('Loop continuously', { exact: true }).uncheck()
    await editor.getByLabel('Float passes', { exact: true }).fill('4')
    await canvas.locator('#app-hero-phone[style*="9s"][style*="120ms"][style*="--device-float-repeat:4"]').waitFor({ state: 'attached' })
    await selection.selectOption('app-blob')
    await settings(editor, 'Animation').click()
    await editor.getByText('Blob morph timing', { exact: true }).click()
    await editor.getByLabel('Blob morph easing', { exact: true }).selectOption('ease')
    await editor.getByLabel('Blob morph intensity (%)', { exact: true }).fill('70')
    await editor.getByLabel('Loop continuously', { exact: true }).uncheck()
    await editor.getByLabel('Blob morph passes', { exact: true }).fill('2')
    await canvas.locator('#app-blob[style*="--blob-repeat:2"][style*="--blob-strength:0.7"]').waitFor({ state: 'attached' })
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('app-features-page')
    const featureDevice = canvas.locator('#app-explorer details[open] [data-component="IMG9"], #app-explorer .builder-explorer-stage [data-component="IMG9"]')
    const featureDeviceId = await featureDevice.first().getAttribute('data-studio-element')
    await selection.selectOption(featureDeviceId)
    await settings(editor, 'Content').click()
    await editor.getByRole('combobox', { name: /^Device frame/ }).selectOption('browser')
    await canvas.locator('#app-explorer [data-device-frame=browser]').waitFor({ state: 'attached' })
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('home')
    await canvas.locator('#app-hero h1').waitFor()
    assert.equal(await canvas.locator('#app-hero .builder-app-store[aria-disabled=true]').count(), 2)
    await exact(editor, 'button', 'Site details').click()
    await editor.getByLabel('App Store URL', { exact: true }).fill('https://example.com/app')
    await canvas.locator('#app-download a[href="https://example.com/app"]').waitFor({ state: 'attached' })
    files = await exportSite(editor)

    const page = await browser.newPage({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce', hasTouch: true })
    const errors = []
    page.on('pageerror', ({ message }) => errors.push(message))
    const routes = multi ? ['/', '/pages/features.html', '/pages/support.html'] : ['/']
    await checkPages(page, routes, '#f5f3ff')
    await page.goto(origin)
    assert.equal(await page.locator('#app-hero h1').evaluate((node) => getComputedStyle(node).fontFamily.split(',')[0]), 'Lexend')
    assert.equal(await page.locator('#app-hero .builder-device:visible').count(), 2)
    const nav = page.locator('#app-nav')
    assert.equal((await nav.boundingBox()).y, 12)
    assert.notEqual(await nav.evaluate((node) => getComputedStyle(node).boxShadow), 'none')
    await page.evaluate(() => scrollTo({ top: 180, behavior: 'instant' }))
    assert.equal((await nav.boundingBox()).y, 12)
    const pair = page.locator('.builder-device-pair > .builder-device')
    const [firstPhone, secondPhone] = await Promise.all([pair.first().boundingBox(), pair.last().boundingBox()])
    assert.ok(firstPhone.x + firstPhone.width <= secondPhone.x + 1)
    assert.ok(Math.abs(firstPhone.y - secondPhone.y) < 2)
    const phone = page.locator('#app-hero-phone .builder-device-frame')
    assert.equal(await phone.evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const timing = (node) => {
      const style = getComputedStyle(node)
      return [style.animationDuration, style.animationDelay, style.animationTimingFunction, style.animationIterationCount]
    }
    assert.deepEqual(await phone.evaluate(timing), ['9s', '0.12s', 'linear', '4'])
    assert.deepEqual(await page.locator('#app-blob .builder-blob-shape').evaluate(timing), ['12s', '0s', 'ease', '2'])
    await exact(page, 'button', 'Pause decorative motion').click()
    assert.equal(await phone.evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 360, height: 820 })
    await page.goto(origin)
    assert.equal(await page.locator('#app-hero .builder-device:visible').count(), 1)
    const carousel = page.locator('#app-screens')
    const slides = carousel.locator('.builder-slides')
    await slides.scrollIntoViewIfNeeded()
    const bounds = await slides.boundingBox()
    const touch = await page.context().newCDPSession(page)
    const x = bounds.x + bounds.width * .75
    const y = bounds.y + Math.min(bounds.height / 2, 150)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (const distance of [30, 75, 130, 180]) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - distance, y }] })
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await carousel.locator('.builder-slide[data-center-current]').getByText('Routines', { exact: true }).waitFor()
    await exact(carousel, 'button', 'Previous slide').focus()
    await page.keyboard.press('Enter')
    await carousel.locator('.builder-slide[data-center-current]').getByText('Today', { exact: true }).waitFor()
    await slides.locator(':scope > .builder-slide > .builder-device').evaluateAll((devices) => devices.forEach((device) => { device.hidden = true }))
    await carousel.getByText('No slides to show yet.', { exact: true }).waitFor()
    assert.equal(await slides.getAttribute('tabindex'), null)
    assert.equal(await exact(carousel, 'button', 'Next slide').isVisible(), false)
    await slides.locator(':scope > .builder-slide > .builder-device').first().evaluate((device) => { device.hidden = false })
    await slides.locator('.builder-slide[data-center-current] .builder-device').waitFor()
    assert.equal(await exact(carousel, 'button', 'Next slide').isVisible(), false)
    if (multi) await page.goto(origin + '/pages/features.html')
    const explorer = page.locator('#app-explorer')
    await page.setViewportSize({ width: 1280, height: 850 })
    const stagedBrowser = explorer.locator('.builder-explorer-stage [data-device-frame=browser]')
    await stagedBrowser.waitFor()
    const [list, frame] = await Promise.all([explorer.locator('.builder-image-accordion-items').boundingBox(), stagedBrowser.boundingBox()])
    assert.ok(frame.x >= list.x + list.width)
    await explorer.locator('summary').filter({ hasText: 'Reflection' }).focus()
    await page.keyboard.press('Enter')
    await explorer.locator('.builder-explorer-stage').getByText('Notice what felt good', { exact: true }).waitFor()
    await page.setViewportSize({ width: 360, height: 820 })
    await explorer.locator('details[open]').getByText('Notice what felt good', { exact: true }).waitFor()
    assert.equal(await explorer.locator('details[open]').count(), 1)
    if (multi) await page.goto(origin + '/pages/support.html')
    await page.locator('#app-faq summary').first().click()
    assert.equal(await page.locator('#app-faq details[open]').count(), 1)
    assert.equal(await exact(page.locator('#app-download'), 'link', 'App Store').getAttribute('href'), 'https://example.com/app')
    await exact(editor, 'button', 'Pages').click()
    await editor.getByText('Site appearance', { exact: true }).click()
    for (const [tone, color] of [['ink', '#141127'], ['mint', '#effcf9']]) {
      await editor.getByLabel('Site color theme').selectOption(tone)
      await canvas.locator('body[style*="' + color + '"]').waitFor({ state: 'attached' })
      files = await exportSite(editor)
      await checkPages(page, routes, color)
    }
    assert.deepEqual(errors, [])
    await editor.close()
    await page.close()
  }
  const blank = await browser.newPage({ viewport: { width: 1480, height: 920 } })
  await blank.goto(studioUrl)
  for (const kind of ['IMG4','IMG9','TST7','FOOT10']) await addElement(blank, kind)
  const canvas = blank.frameLocator('iframe[title="Website preview"]')
  for (const kind of ['IMG4','IMG9','TST7','FOOT10']) await canvas.locator('[data-component="' + kind + '"]').first().waitFor({ state: 'attached' })
  const device = canvas.locator('main [data-component=IMG9]').first()
  const deviceId = await device.getAttribute('data-studio-element')
  await blank.getByLabel('Selected element', { exact: true }).selectOption(deviceId)
  await settings(blank, 'Content').click()
  await blank.getByRole('combobox', { name: /^Device frame/ }).selectOption('browser')
  const screenshot = await blank.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 1000 })
    const context = canvas.getContext('2d')
    context.fillStyle = '#6d4aff'
    context.fillRect(0, 0, 400, 500)
    context.fillStyle = '#f5f3ff'
    context.fillRect(0, 500, 400, 500)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await blank.evaluate(() => {
    const decodeImage = window.createImageBitmap.bind(window)
    const ready = new Promise((resolve) => window.addEventListener('test:finish-screen-upload', resolve, { once: true }))
    window.createImageBitmap = async (...args) => {
      await ready
      return decodeImage(...args)
    }
  })
  await blank.getByLabel('Upload screen image', { exact: true }).setInputFiles({
    name: 'sample-screen.png', mimeType: 'image/png', buffer: Buffer.from(screenshot, 'base64'),
  })
  await blank.getByLabel('Alternative text', { exact: true }).fill('Two color panels in a sample screen')
  await blank.evaluate(() => window.dispatchEvent(new Event('test:finish-screen-upload')))
  const uploaded = device.locator('img[alt="Two color panels in a sample screen"]')
  await uploaded.waitFor()
  assert.equal(await device.getAttribute('data-device-frame'), 'browser')
  await device.locator('.builder-device-screen').hover()
  await uploaded.evaluate((node) => Promise.all(node.getAnimations().map((animation) => animation.finished)))
  assert.ok(await uploaded.evaluate((node) =>
    node.getBoundingClientRect().top - node.parentElement.getBoundingClientRect().top + node.parentElement.scrollTop < -1))
  await exact(blank, 'button', 'Remove custom image').click()
  await device.locator('.builder-placeholder').waitFor({ state: 'attached' })
  await blank.close()
  console.log('Mobile App layouts, editable elements, store links, motion, swipe, keyboard navigation, and responsive exports verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
