import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement } from './studio-controls.mjs'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4187, strictPort: true } })
const studioUrl = new URL('studio/', server.resolvedUrls.local[0]).href
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const target = 'http://photo-export.test'
const mime = { html: 'text/html', jpg: 'image/jpeg', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2' }

async function openTemplate(browser, layout) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(12000)
  await page.goto(studioUrl)
  await button(page, 'Templates').click()
  await page.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
  await page.getByRole('button', { name: /^Photography Studio/ }).click()
  await page.getByRole('combobox', { name: 'Photography layout' }).selectOption(layout)
  await button(page, 'Use template').click()
  return { page, site: page.frameLocator('iframe[title="Website preview"]') }
}

async function downloadZip(page) {
  await button(page, 'Export ZIP').click()
  await page.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const download = page.waitForEvent('download')
  await button(page, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
  return JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
}

async function checkExport(browser, zip, multi) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(12000)
  const faults = []
  page.on('pageerror', (error) => faults.push(error))
  const root = Object.keys(zip.files).find((path) => zip.files[path].dir && path.split('/').length === 2)
  let submitted
  await page.route('https://booking.example.test/enquiry', async (route) => {
    submitted = new URLSearchParams(route.request().postData())
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: 'OK' })
  })
  await page.route(target + '/**', async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    const file = zip.file(root + path)
    await route.fulfill(file ? { contentType: mime[path.split('.').at(-1)] ?? 'text/plain', body: await file.async('nodebuffer') } : { status: 404 })
  })
  try {
    for (const width of [1440, 820, 375, 320]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of multi ? ['index.html', 'pages/work.html', 'pages/studio.html', 'pages/booking.html'] : ['index.html']) {
        await page.goto(target + '/' + path)
        assert.equal(await page.locator('main h1').count(), 1)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} overflows at ${width}px`)
      }
    }
    await page.goto(target + '/index.html')
    await page.locator('.ph-slide.is-active img').evaluate((image) => image.decode())
    assert.deepEqual(faults, [])
    if (!multi && process.env.REUSEME_CAPTURE_PHOTOGRAPHY === '1') {
      await mkdir('test-results', { recursive: true })
      await page.screenshot({ path: 'test-results/photography-phone.png' })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.screenshot({ path: 'test-results/photography-desktop.png' })
      await page.setViewportSize({ width: 320, height: 900 })
    }
    await button(page, 'Next photograph').click()
    assert.match(await page.locator('.ph-slide.is-active .ph-eyebrow').textContent(), /Portraits/)
    await button(page, 'Menu').click()
    const menu = page.getByRole('dialog', { name: 'Studio navigation' })
    await menu.getByRole('link', { name: 'Selected work' }).click()
    await page.locator('.ph-gallery').waitFor()
    const gallery = page.locator('.ph-gallery')
    if (!multi) {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const card = gallery.locator('[data-ph-item]').first()
      await card.scrollIntoViewIfNeeded()
      await page.mouse.move(0, 0)
      assert.equal(await card.locator('figcaption').evaluate((node) => getComputedStyle(node).opacity), '0')
      await card.getByRole('button').focus()
      await card.locator('figcaption').evaluate(async (node) => {
        const animations = node.getAnimations()
        await Promise.allSettled(animations.map((animation) => animation.finished))
        if (getComputedStyle(node).opacity !== '1') throw new Error('Focusing the image did not show its caption.')
      })
      const exitStarted = await gallery.evaluate((node) => {
        Array.from(node.querySelectorAll('.ph-filters button')).find((chip) => chip.textContent === 'Travel').click()
        return Array.from(node.querySelectorAll('[data-ph-item]')).some((item) => !item.hidden &&
          item.getAnimations().some((animation) => animation.effect.getKeyframes().some((frame) => frame.scale === '0.86')))
      })
      assert.ok(exitStarted, 'Outgoing gallery cards did not start shrinking.')
      await gallery.locator('[data-ph-item]:not([data-category="Travel"])').first().waitFor({ state: 'hidden' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    await button(gallery, 'Travel').click()
    assert.equal(await gallery.locator('[data-ph-item]:visible').count(), 1)
    await button(gallery, 'Enlarge Coast study').click()
    const viewer = page.getByRole('dialog', { name: 'Photograph viewer' })
    await viewer.getByText('1 / 1').waitFor()
    await button(viewer, 'Close photograph').click()
    await button(gallery, 'All work').click()
    await gallery.locator('[data-ph-lightbox]').first().click()
    await viewer.getByText('1 / 4').waitFor()
    await page.keyboard.press('ArrowRight')
    await viewer.getByText('2 / 4').waitFor()
    await viewer.evaluate((dialog) => {
      for (const [type, clientX] of [['touchstart', 225], ['touchend', 110]]) {
        const event = new Event(type, { bubbles: true })
        Object.defineProperty(event, 'changedTouches', { value: [{ clientX }] })
        dialog.dispatchEvent(event)
      }
    })
    await viewer.getByText('3 / 4').waitFor()
    await page.keyboard.press('Escape')
    assert.ok(await viewer.isHidden())
    if (multi) {
      await page.goto(target + '/pages/booking.html')
      await page.getByText('Portrait', { exact: true }).click()
      await page.getByLabel('Preferred date').fill('2028-05-18')
      await page.getByText('09:00', { exact: true }).click()
      await page.getByLabel('Email address').fill('client@example.test')
      await page.getByLabel('Tell us about your plans').fill('Portrait session enquiry')
      await button(page, 'Send enquiry').click()
      await page.getByRole('status').getByText('Your enquiry was sent.').waitFor()
      assert.equal(submitted?.get('service'), 'Portrait')
      assert.equal(submitted?.get('date'), '2028-05-18')
    } else {
      assert.ok(await button(page, 'Send enquiry').isDisabled())
    }
    assert.equal(await page.locator('input[value="16:00"]').isDisabled(), true)
  } finally { await page.close() }
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    for (const layout of ['single', 'multi']) {
      const { page, site } = await openTemplate(browser, layout)
      await site.locator('.ph-slide.is-active').waitFor()
      const selected = page.getByRole('combobox', { name: 'Selected element' })
      await selected.selectOption('photo-slide-wedding-cta')
      await page.getByRole('textbox', { name: 'Button label', exact: true }).fill('Browse photographs')
      await site.locator('.ph-slide.is-active').getByRole('link', { name: 'Browse photographs' }).waitFor()
      if (layout === 'multi') {
        await button(site, 'Menu').click()
        await site.getByRole('dialog', { name: 'Studio navigation' }).getByRole('link', { name: 'Selected work' }).click()
      }
      await site.locator('#photo-gallery').getByText('Where land ends', { exact: true }).click()
      await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Coast study')
      await site.locator('#photo-gallery').getByText('Coast study', { exact: true }).waitFor()
      if (layout === 'multi') {
        await button(site, 'Menu').click()
        await site.getByRole('dialog', { name: 'Studio navigation' }).getByRole('link', { name: 'Book a session' }).click()
        await site.getByRole('heading', { name: 'Request a session' }).click()
        await page.getByRole('textbox', { name: 'Form HTTPS endpoint' }).fill('https://booking.example.test/enquiry')
        assert.ok(await button(site, 'Send enquiry').isDisabled())
        await button(page, 'Add booking field').click()
        await page.getByText('New field', { exact: true }).click()
        await page.getByRole('textbox', { name: 'Field label' }).fill('Guest count')
        await page.getByRole('combobox', { name: 'Field type' }).selectOption('number')
        await button(page, 'Move Guest count up').click()
        await site.getByRole('spinbutton', { name: 'Guest count' }).waitFor()
        await site.getByRole('spinbutton', { name: 'Guest count' }).click()
        await page.getByRole('textbox', { name: 'Field label', exact: true }).fill('Guest total')
        await site.getByRole('spinbutton', { name: 'Guest total' }).waitFor()
        const names = await site.locator('form[data-ph-booking] :is(input,textarea)[name]').evaluateAll((nodes) => nodes.map((node) => node.name))
        assert.ok(names.findIndex((name) => name.startsWith('field-')) < names.indexOf('message'))
      }
      await checkExport(browser, await downloadZip(page), layout === 'multi')
      await page.close()
    }
    const { page, site } = await openTemplate(browser, 'empty')
    await addElement(page, 'GRID5')
    const gallery = site.locator('[data-component="GRID5"]')
    await gallery.locator('[data-component="GRID2"] [data-component="IMG8"]').waitFor()
    await button(page, 'Duplicate element').click()
    await site.locator('[data-component="GRID5"]').nth(1).locator('[data-component="GRID2"] [data-component="IMG8"]').waitFor()
    for (const kind of ['TEXT1', 'TST4']) {
      await addElement(page, kind)
      await site.locator(`[data-component="${kind}"]`).waitFor()
      await addElement(page, 'BTN4', 'inside')
      await site.locator(`[data-component="${kind}"] [data-component="BTN4"]`).waitFor()
    }
    await page.close()
    console.log('Photography Studio layouts, editable gallery, empty canvas, ZIP assets, and native interactions verified.')
  } finally { await browser.close() }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
