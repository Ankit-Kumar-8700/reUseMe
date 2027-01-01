import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const require = createRequire(import.meta.url)
const vite = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const exact = (scope, role, name) => scope.getByRole(role, { name, exact: true })
const mime = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', webp: 'image/webp', txt: 'text/plain', ttf: 'font/ttf', woff2: 'font/woff2' }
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
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  return new Map(Object.values(zip.files).filter((entry) => !entry.dir).map((entry) => [entry.name.split('/').slice(1).join('/'), entry]))
}

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1520, height: 950 }, reducedMotion: 'reduce' })
    editor.setDefaultTimeout(15000)
    await editor.goto(new URL('studio/', vite.resolvedUrls.local[0]).href)
    await exact(editor, 'button', 'Templates').click()
    const picker = exact(editor, 'dialog', 'Start with a template')
    await exact(picker, 'button', 'Store and commerce').click()
    await picker.getByRole('button', { name: /^Digital Downloads/ }).click()
    if (multi) await picker.getByLabel('Downloads layout').selectOption('multi')
    await exact(picker, 'button', 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    await exact(site, 'heading', 'Make your next project with better parts.').waitFor()
    const selected = editor.getByLabel('Selected element', { exact: true })
    await selected.selectOption('downloads-licenses')
    await editor.getByRole('textbox', { name: 'Plan names (one per line)', exact: true }).fill('Personal\nProfessional\nTeam')
    await exact(site, 'columnheader', 'Professional').waitFor()
    if (!multi) {
      const featuredImage = site.locator('#downloads-featured [data-bento-span="2"]')
      await selected.selectOption(await featuredImage.getAttribute('data-studio-element'))
      await settings(editor, 'Layout').click()
      const span = editor.locator('label', { hasText: 'Featured grid width' }).locator('select')
      await span.selectOption('1')
      await site.locator('#downloads-featured [data-bento-span="1"]').waitFor()
      await span.selectOption('2')
    }
    if (multi) await editor.getByLabel('Preview page', { exact: true }).selectOption('downloads-library-page')
    await exact(site.locator('#downloads-pack-orbit'), 'heading', 'Orbit UI Kit').click()
    await editor.getByLabel('Price', { exact: true }).fill('30')
    await editor.getByLabel('File size', { exact: true }).fill('88 MB')
    await site.locator('#downloads-pack-orbit').getByText('$30.00', { exact: true }).waitFor()
    await selected.selectOption('downloads-preview-orbit')
    const previewSettings = editor.locator('details').filter({ has: editor.locator('summary', { hasText: /^Preview appearance and behavior$/ }) })
    await previewSettings.locator('summary').click()
    await previewSettings.getByLabel('Maximum width (px)', { exact: true }).fill('640')
    await previewSettings.getByLabel('Backdrop blur (px)', { exact: true }).fill('5')
    await site.locator('#downloads-preview-orbit-glow[style*="--preview-blur:5px"]').waitFor({ state: 'attached' })
    await settings(editor, 'Animation').click()
    await editor.getByLabel('Scale in when opening').uncheck()
    await site.locator('#downloads-preview-orbit-glow[data-preview-scale=false]').waitFor({ state: 'attached' })
    const previewPhoto = site.locator('#downloads-preview-orbit-glow [data-store-gallery-frame]').first()
    await selected.selectOption(await previewPhoto.getAttribute('data-studio-element'))
    await exact(site, 'dialog', 'Orbit UI Kit').waitFor()
    await editor.getByLabel('Alternative text', { exact: true }).fill('Updated Orbit workspace preview')
    await exact(site, 'dialog', 'Orbit UI Kit').getByRole('img', { name: 'Updated Orbit workspace preview' }).waitFor()
    assert.equal(await exact(site, 'dialog', 'Orbit UI Kit').evaluate((node) => getComputedStyle(node, '::backdrop').backdropFilter), 'blur(5px)')
    files = await exportSite(editor)
    await editor.close()

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const paths = multi ? [...files.keys()].filter((path) => /^pages\/.*\.html$/.test(path)).map((path) => '/' + path).concat('/') : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of paths) {
        await page.goto(origin + path)
        assert.equal(await page.locator('main h1').count(), 1, path)
        const overflow = await page.evaluate(() => {
          if (document.documentElement.scrollWidth <= innerWidth + 1) return []
          return [document.documentElement.scrollWidth, ...[...document.querySelectorAll('body *')].flatMap((element) => {
            const box = element.getBoundingClientRect()
            return box.right > innerWidth + 1 && !element.closest('.builder-comparison-scroll') ? [[element.id, element.className, Math.round(box.right)]] : []
          }).slice(0, 12)]
        })
        assert.deepEqual(overflow, [], path + ' at ' + width)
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
    assert.equal(await page.locator('h1').evaluate((node) => getComputedStyle(node).fontFamily.split(',')[0]), 'Sora')
    assert.equal(await page.locator('body').getAttribute('data-ambient'), 'beams')
    assert.equal(await page.locator('.builder-footer-columns > .builder-group').count(), 3)
    await page.locator('.builder-footer-brand').getByText('Socials', { exact: true }).waitFor()
    const navbar = page.locator('#downloads-navigation')
    await exact(navbar, 'searchbox', 'Search packs in navigation').waitFor()
    await navbar.getByRole('button', { name: /^Account/ }).click()
    const account = exact(navbar, 'dialog', 'Account demo')
    await account.getByText('Demo only. Sign-in and signup are disabled.').waitFor()
    assert.equal(await account.locator('[aria-disabled=true]').count(), 2)
    await exact(account, 'button', 'Close account demo').click()
    await page.locator('#downloads-featured').getByText('88 MB', { exact: true }).waitFor()
    const hero = page.locator('#downloads-hero')
    assert.equal(await hero.locator('[data-beam-motion]').count(), 0)
    const ambientAnimation = () => page.locator('body').evaluate((node) => getComputedStyle(node, '::before').animationName)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await ambientAnimation(), 'builder-ambient-beams')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await ambientAnimation(), 'none')
    if (!multi) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const milliseconds = await page.locator('main .builder-BTN1').filter({ hasText: 'Explore the library' }).evaluate((button) => {
        button.addEventListener('click', (event) => event.preventDefault(), { once: true })
        button.click()
        return button.querySelector('.builder-button-ripple')?.getAnimations()[0]?.effect.getTiming().duration
      })
      assert.equal(milliseconds, 600)
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    const search = exact(hero, 'searchbox', 'Search the library')
    await search.fill('signal')
    assert.equal(await hero.locator('mark').textContent(), 'Signal')
    await hero.getByRole('combobox', { name: 'File category' }).selectOption('Textures')
    await hero.getByText('No matching packs.', { exact: true }).waitFor()
    await hero.getByRole('combobox', { name: 'File category' }).selectOption('')
    await search.focus()
    await search.press('ArrowDown')
    await page.keyboard.press('Enter')
    if (multi) {
      await page.waitForURL('**/pages/signal.html*')
      await exact(page, 'button', 'Open pack preview: Signal Icons').click()
    }
    let dialog = exact(page, 'dialog', 'Signal Icons')
    await dialog.waitFor()
    await dialog.getByRole('button', { name: /^Show photo 2/ }).click()
    await dialog.getByRole('img', { name: 'Additional Signal icon shapes on a dark grid', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })

    await page.goto(origin)
    const faq = page.locator('#downloads-faq')
    const query = exact(faq, 'searchbox', 'Search questions and answers')
    await query.fill('protected delivery')
    assert.equal(await faq.locator('.builder-accordion-row:visible').count(), 1)
    await faq.getByText('How do I receive paid files?', { exact: true }).click()
    await faq.locator('mark').getByText('protected delivery', { exact: true }).waitFor()
    await query.fill('free sample')
    assert.equal(await faq.locator('.builder-accordion-row:visible').count(), 1)
    await faq.getByText('Can I download a free sample?', { exact: true }).click()
    const samplePath = await faq.getByRole('link', { name: /^Download free worksheet sample/ }).getAttribute('href')
    assert.match(await (await fetch(new URL(samplePath, origin))).text(), /FIELD NOTES/)
    await exact(hero, 'link', 'SVG').click()
    const grid = page.locator('#downloads-library')
    if (multi) await page.waitForURL('**/pages/library.html?format=SVG#downloads-library')
    await exact(grid, 'heading', 'Signal Icons').waitFor()
    assert.equal(await grid.locator('[data-store-product]:visible').count(), 2)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.evaluate(() => {
      const animate = Element.prototype.animate
      window.filterTransitions = 0
      Element.prototype.animate = function (...args) {
        if (this.hasAttribute('data-builder-list-item')) window.filterTransitions++
        return animate.apply(this, args)
      }
    })
    await exact(grid, 'button', 'Remove SVG filter').click()
    assert.ok(await page.evaluate(() => window.filterTransitions > 0))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await exact(grid, 'heading', 'Orbit UI Kit').waitFor()
    await page.setViewportSize({ width: 360, height: 850 })
    assert.equal(await grid.locator('.builder-grid').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 1)
    await exact(grid, 'button', 'Preview: Orbit UI Kit').click()
    dialog = exact(page, 'dialog', 'Orbit UI Kit')
    await dialog.waitFor()
    assert.ok(await dialog.evaluate((node) => Math.abs(node.getBoundingClientRect().bottom - innerHeight) < 2))
    await exact(dialog, 'button', 'Close preview').click()
    const orbit = grid.locator('#downloads-pack-orbit')
    assert.equal(await orbit.evaluate((node) => getComputedStyle(node).backdropFilter), 'blur(14px)')
    await exact(orbit, 'button', 'Save Orbit UI Kit').click()
    await exact(navbar, 'button', 'Wishlist').click()
    const wishlist = exact(navbar, 'dialog', 'Wishlist')
    await wishlist.getByText('Orbit UI Kit', { exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await wishlist.waitFor({ state: 'hidden' })
    await exact(orbit, 'button', 'Team').click()
    await exact(grid, 'button', 'Add Orbit UI Kit to cart').click()
    if (multi) await page.goto(origin + '/pages/cart.html')
    assert.equal(await page.getByLabel(/Quantity for Orbit UI Kit.*Team/).last().inputValue(), '1')
    assert.equal(await page.locator('#downloads-cart [data-cart-total]').textContent(), '$30.00')
    await exact(page.locator('#downloads-checkout'), 'button', 'Complete demo').click()
    await page.getByText('Demo complete. No order was placed and no payment was taken.').waitFor()
    assert.deepEqual(errors, [])
    await page.close()
  }
  const editor = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await editor.goto(new URL('studio/', vite.resolvedUrls.local[0]).href)
  for (const kind of ['HERO7', 'OVR1', 'PRC2', 'INFO10', 'BG4', 'BG9', 'CARD12']) await addElement(editor, kind)
  const site = editor.frameLocator('iframe[title="Website preview"]')
  await site.locator('[data-component="PRC2"]').waitFor()
  await editor.getByLabel('Sell a digital item').check()
  await site.getByRole('button', { name: /^Add New spotlight card to cart/ }).waitFor()
  for (const kind of ['HEAD1', 'IMG5', 'OVR1', 'TEXT3']) {
    await addElement(editor, kind)
    await editor.getByLabel('Catalog product source', { exact: true }).selectOption({ label: 'New spotlight card' })
    assert.notEqual(await editor.getByLabel('Catalog product source', { exact: true }).inputValue(), '')
  }
  await editor.getByLabel('File details to show', { exact: true }).selectOption('contents')
  await editor.close()
  console.log('Digital Downloads Studio edits, catalog, previews, licenses, FAQ, responsive exports, and checkout verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => vite.httpServer.close(done))
}
