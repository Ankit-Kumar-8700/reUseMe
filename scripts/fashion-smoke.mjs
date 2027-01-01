import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const vite = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const require = createRequire(import.meta.url)
const exact = (scope, role, name) => scope.getByRole(role, { name, exact: true })
const mime = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', webm: 'video/webm', ttf: 'font/ttf' }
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
    const editor = await browser.newPage({ viewport: { width: 1520, height: 950 }, reducedMotion: 'reduce' })
    editor.setDefaultTimeout(15000)
    await editor.goto(new URL('studio/', vite.resolvedUrls.local[0]).href)
    await exact(editor, 'button', 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await exact(picker, 'button', 'Store and commerce').click()
    await picker.getByRole('button', { name: /^Fashion Boutique/ }).click()
    if (multi) await picker.getByLabel('Boutique layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    await exact(site, 'heading', 'Between seasons.').waitFor()
    const selected = editor.getByLabel('Selected element', { exact: true })
    const look = site.locator(multi ? '#fashion-shop-look-home' : '#fashion-shop-look')
    const pointId = await look.locator('[data-look-hotspot]').first().getAttribute('data-studio-element')
    await selected.selectOption(pointId)
    await settings(editor, 'Layout').click()
    await editor.getByLabel('Horizontal position (%)', { exact: true }).fill('46')
    await look.locator('[data-look-hotspot][style*="--point-x:46%"]').waitFor({ state: 'attached' })
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('fashion-collections-page')
    await exact(site.locator('#fashion-product-linen'), 'heading', 'Dune Linen Blazer').click()
    await editor.getByLabel('Price', { exact: true }).fill('119')
    await site.locator('#fashion-product-linen').getByText('$119.00', { exact: true }).waitFor()
    files = await exportSite(editor)
    await editor.close()

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const routes = multi ? [...files.keys()].filter((name) => /^pages\/.*\.html$/.test(name)).map((name) => '/' + name).concat('/') : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const route of routes) {
        await page.goto(origin + route)
        assert.equal(await page.locator('main h1').count(), 1, route)
        const overflow = await page.evaluate(() => {
          if (document.documentElement.scrollWidth <= innerWidth + 1) return []
          return [document.documentElement.scrollWidth, ...[...document.querySelectorAll('body *')]
            .filter((node) => node.getBoundingClientRect().right > innerWidth + 1 && !node.closest('.builder-slides,.builder-expanding-rail,.builder-travel-items'))
            .map((node) => node.id || node.className).slice(0, 10)]
        })
        assert.deepEqual(overflow, [], route + ' at ' + width)
        if (width === 360 && route === '/') {
          assert.match(await page.locator('#fashion-campaign img').evaluate((node) => getComputedStyle(node).objectPosition), /^87%/)
          assert.equal(await page.locator('.builder-expanding-rail .builder-text').first()
            .evaluate((node) => getComputedStyle(node).opacity), '1')
        }
        const newsletter = page.locator('#fashion-newsletter .builder-newsletter-capsule')
        const email = newsletter.getByRole('textbox', { name: 'Email address' })
        const subscribe = exact(newsletter, 'button', 'Join the list')
        const [inputBox, submitBox] = await Promise.all([email.boundingBox(), subscribe.boundingBox()])
        assert.equal(Math.abs(inputBox.y - submitBox.y) < 5, width >= 640, 'Newsletter layout at ' + width)
        assert.ok(await subscribe.isDisabled())
        if (width === 1280) {
          assert.ok(await page.locator('.builder-oversized-brand > .builder-brand')
            .evaluate((node) => parseFloat(getComputedStyle(node).fontSize)) > 80)
          await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
          const violations = await page.evaluate(async () => (await window.axe.run({
            runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] },
          })).violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]))
          assert.deepEqual(violations, [], route)
        }
      }
    }

    await page.goto(origin)
    const hero = page.locator('#fashion-campaign')
    assert.equal(await hero.locator('video').getAttribute('src'), null)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const pause = exact(hero, 'button', 'Pause campaign video')
    await pause.waitFor()
    if (!multi) {
      const themedSurfaces = await page.evaluate(() => {
        const nav = document.querySelector('[data-campaign-header] .builder-NAV2')
        const playback = document.querySelector('[data-campaign-play]')
        const action = document.querySelector('#fashion-campaign .builder-BTN1')
        const read = () => [getComputedStyle(nav).backgroundImage, getComputedStyle(playback).backgroundColor,
          getComputedStyle(action).backgroundImage]
        const before = read()
        document.body.style.setProperty('--page-primary', '#7358a6')
        document.body.style.setProperty('--page-accent', '#d4a323')
        const after = read()
        return before.map((value, index) => value !== after[index])
      })
      assert.deepEqual(themedSurfaces, [true, true, true])
      await page.reload()
      await pause.waitFor()
    }
    await pause.click()
    await exact(hero, 'button', 'Play campaign video').waitFor()
    assert.equal(await hero.locator('img').evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await hero.locator('video').evaluate((node) => node.paused), true)
    assert.equal(await page.locator('[data-campaign-header]').count(), 1)
    const desktopPanels = page.locator('.builder-expanding-rail > .builder-group')
    const description = desktopPanels.first().locator('.builder-text')
    await page.mouse.move(0, 0)
    assert.equal(await description.evaluate((node) => getComputedStyle(node).opacity), '0')
    await desktopPanels.first().getByRole('link').focus()
    assert.equal(await description.evaluate((node) => getComputedStyle(node).opacity), '1')
    await desktopPanels.first().hover()
    const panelWidths = await desktopPanels.evaluateAll((panels) => panels.map((panel) => panel.getBoundingClientRect().width))
    assert.ok(panelWidths[0] > panelWidths[1])

    const slides = page.locator('#fashion-new')
    await exact(slides, 'button', 'Next slide').click()
    await slides.locator('[aria-label="Show slide 2"][aria-current=true]').waitFor()
    await slides.locator('[data-center-current]').getByRole('heading', { name: 'Afterlight Slip Dress' }).waitFor()
    assert.equal(await slides.locator('.builder-slide:not([data-center-current]) > .builder-CARD5').first()
      .evaluate((node) => getComputedStyle(node).scale), '0.85')
    await page.setViewportSize({ width: 360, height: 850 })
    const rail = page.locator('.builder-expanding-rail')
    assert.ok(await rail.evaluate((node) => node.scrollWidth > node.clientWidth))
    await rail.focus()
    await page.keyboard.press('End')
    assert.ok(await rail.evaluate((node) => node.scrollLeft > 0))
    const previewArea = page.locator(multi ? '#fashion-shop-look-home' : '#fashion-shop-look')
    const hotspot = previewArea.locator('[data-look-hotspot]').first()
    await hotspot.locator('summary').click()
    await hotspot.getByText('$119.00', { exact: true }).waitFor()
    await exact(hotspot, 'button', 'M').click()
    await exact(hotspot, 'button', 'Add Dune Linen Blazer to cart').click()
    await page.getByText('Added to cart. Quantity 1.', { exact: true }).waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await hotspot.getAttribute('open'), null)
    if (multi) await page.goto(origin + '/pages/cart.html')
    const cart = page.locator('#fashion-cart')
    assert.equal(await cart.getByLabel(/Quantity for Dune Linen Blazer.* M$/).inputValue(), '1')
    assert.equal(await cart.locator('[data-cart-total]').textContent(), '$119.00')
    await exact(page.locator('#fashion-checkout'), 'button', 'Complete demo').click()
    await page.getByText('Demo complete. No order was placed and no payment was taken.').waitFor()
    assert.deepEqual(errors, [])
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(origin)
    await slides.locator('.builder-slides').focus()
    await page.keyboard.press('ArrowRight')
    await slides.locator('xpath=self::*[@data-center-scrolling]').waitFor({ state: 'attached' })
    await slides.locator('xpath=self::*[@data-center-scrolling]').waitFor({ state: 'detached' })
    assert.ok(await slides.locator('.builder-slides').evaluate((node) => node.scrollLeft > 0))
    await previewArea.evaluate((node) => node.scrollIntoView({ behavior: 'instant', block: 'center' }))
    const curtain = previewArea.locator('.builder-curtain-panel')
    await curtain.waitFor({ state: 'attached' })
    assert.equal(await curtain.evaluate((node) => node.getAnimations()[0].effect.getKeyframes().at(-1).transform), 'translateX(100%)')
    await curtain.waitFor({ state: 'detached' })
    const wordmark = page.locator('[data-footer-fill-ready]')
    await wordmark.evaluate((node) => node.scrollIntoView({ behavior: 'instant' }))
    await page.locator('[data-footer-filled]').waitFor({ state: 'attached' })
    assert.deepEqual(errors, [])
    await page.close()
    if (!multi) {
      const saver = await browser.newPage({ reducedMotion: 'no-preference' })
      await saver.addInitScript(() => Object.defineProperty(navigator.connection, 'saveData', { value: true }))
      await saver.goto(origin)
      const savedCampaign = saver.locator('#fashion-campaign[data-campaign-saving]')
      await savedCampaign.waitFor()
      assert.equal(await savedCampaign.locator('video').getAttribute('src'), null)
      await saver.close()
    }
  }
  const editor = await browser.newPage({ viewport: { width: 1420, height: 900 }, reducedMotion: 'reduce' })
  await editor.goto(new URL('studio/', vite.resolvedUrls.local[0]).href)
  for (const kind of ['HERO5','GRID8','CAR3','GRID6','IMG10','HOTSPOT']) await addElement(editor, kind)
  const site = editor.frameLocator('iframe[title="Website preview"]')
  for (const kind of ['HERO5','GRID8','CAR3','GRID6','IMG10']) await site.locator('[data-component="' + kind + '"]').waitFor({ state: 'attached' })
  await editor.close()
  console.log('Fashion Boutique editing, campaign, responsive galleries, cart, accessibility, and checkout verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => vite.httpServer.close(done))
}
