import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const use = createRequire(import.meta.url)
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4192, strictPort: true } })
const studio = new URL('studio/', server.resolvedUrls.local[0]).href
const target = 'https://creator-export.test'
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', webp: 'image/webp', woff2: 'font/woff2', webm: 'video/webm', vtt: 'text/vtt' }
const button = (scope, name) => scope.getByRole('button', { name, exact: true })

async function openTemplate(browser, layout) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(10000)
  await page.goto(studio)
  await button(page, 'Templates').click()
  await page.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
  await page.getByRole('button', { name: /^Creator Link Page/ }).click()
  await page.getByRole('combobox', { name: 'Creator layout' }).selectOption(layout)
  await button(page, 'Use template').click()
  return { page, site: page.frameLocator('iframe[title="Website preview"]') }
}

async function download(page) {
  await button(page, 'Export ZIP').click()
  await page.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const pending = page.waitForEvent('download')
  await button(page, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  return JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
}

async function verify(browser, zip, multi) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  page.setDefaultTimeout(10000)
  const root = Object.keys(zip.files).find((path) => zip.files[path].dir && path.split('/').length === 2)
  let mediaRequests = 0
  let submitted
  await page.route('https://forms.example.test/subscribe', async (route) => {
    submitted = new URLSearchParams(route.request().postData())
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: 'OK' })
  })
  await page.route(target + '/**', async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    const file = zip.file(root + path)
    if (path.endsWith('.webm')) mediaRequests++
    await route.fulfill(file ? { contentType: mime[path.split('.').at(-1)] ?? 'text/plain', body: await file.async('nodebuffer') } : { status: 404 })
  })
  try {
    const routes = multi ? ['index.html', ...['posts', 'about', 'desk-reset', 'paper-journal', 'color-pairing'].map((slug) => `pages/${slug}.html`)] : ['index.html']
    for (const width of [1440, 820, 375, 320]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of routes) {
        await page.goto(target + '/' + path)
        assert.equal(await page.locator('main h1').count(), 1)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} overflows at ${width}px`)
      }
    }
    await page.goto(target + '/index.html')
    assert.equal(mediaRequests, 0)
    await page.locator('.cl-avatar img').evaluate((img) => img.decode())
    assert.ok(await page.locator('main').evaluate((main) => main.getBoundingClientRect().width > 285 && main.getBoundingClientRect().width < 295))
    assert.match(await page.locator('h1').evaluate((node) => getComputedStyle(node).fontFamily), multi ? /Poppins/ : /Georgia/)
    assert.ok(await button(page, 'Pause background motion').isHidden())
    assert.equal(await page.locator('.cl-mesh').evaluate((node) => getComputedStyle(node, '::before').animationName), 'none')
    const centers = await page.locator('.cl-video-poster').evaluate((poster) => {
      const area = poster.getBoundingClientRect()
      const play = poster.querySelector('button').getBoundingClientRect()
      return [area.left + area.width / 2, play.left + play.width / 2]
    })
    assert.ok(Math.abs(centers[0] - centers[1]) < 1)
    if (!multi) {
      assert.equal(await page.locator('h1').evaluate((node) => getComputedStyle(node).fontSize), '64px')
      const featured = page.getByRole('link', { name: /Watch the studio video/ })
      assert.equal(await featured.evaluate((node) => getComputedStyle(node).backgroundColor), 'rgba(0, 0, 0, 0)')
      const pills = page.getByRole('navigation', { name: 'Explore Mika’s links' }).locator('[data-cl-pill]')
      assert.match(await pills.first().innerText(), /More about me/)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.waitForFunction(() => document.querySelector('#creator-links [data-cl-pill]').textContent.includes('Watch the studio video'))
      await page.setViewportSize({ width: 320, height: 900 })
      await page.waitForFunction(() => document.querySelector('#creator-links [data-cl-pill]').textContent.includes('More about me'))
      const journal = button(page, 'Explore my pocket journal')
      await journal.click()
      const article = page.getByRole('dialog', { name: 'The pocket journal' })
      await article.waitFor()
      await page.keyboard.press('Escape')
      await article.waitFor({ state: 'hidden' })
      assert.equal(await journal.evaluate((node) => node === document.activeElement), true)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto(target + '/index.html')
      await page.locator('.cl-video-card').scrollIntoViewIfNeeded()
      await page.locator('.cl-video-card.element-entered').waitFor()
      assert.equal(await page.locator('.cl-video-card').evaluate((node) => getComputedStyle(node).animationName), 'element-rise')
      const background = page.locator('.cl-mesh')
      assert.equal(await background.evaluate((node) => getComputedStyle(node, '::before').animationName), 'cl-drift')
      await button(page, 'Pause background motion').click()
      assert.equal(await background.evaluate((node) => getComputedStyle(node, '::before').animationPlayState), 'paused')
      assert.equal(await page.locator('.cl-avatar').evaluate((node) => getComputedStyle(node, '::before').animationPlayState), 'paused')
      await button(page, 'Resume background motion').click()
      assert.equal(await background.evaluate((node) => getComputedStyle(node, '::before').animationPlayState), 'running')
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    const play = button(page, 'Play A little desk reset')
    await play.click()
    const player = page.getByRole('dialog', { name: 'A little desk reset' })
    await player.locator('video').waitFor()
    await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
    await player.locator('track').evaluate((track) => { track.track.mode = 'hidden' })
    await page.waitForFunction(() => document.querySelector('track')?.track.cues?.length === 1)
    assert.equal(mediaRequests, 1)
    await page.keyboard.press('Escape')
    await player.waitFor({ state: 'hidden' })
    await page.locator('video').waitFor({ state: 'detached' })
    assert.equal(await play.evaluate((node) => node === document.activeElement), true)
    if (multi) {
      await page.getByRole('navigation', { name: 'Creator navigation' }).getByRole('link', { name: 'Latest', exact: true }).click()
      await page.getByRole('heading', { name: 'Studio notes', level: 1 }).waitFor()
      await page.getByRole('link', { name: 'Read post' }).first().click()
      await page.getByRole('heading', { name: 'A little desk reset', level: 1 }).waitFor()
      await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Studio notes' }).click()
      await page.getByRole('heading', { name: 'Studio notes', level: 1 }).waitFor()
    } else {
      await page.getByRole('navigation', { name: 'Creator navigation' }).getByRole('link', { name: 'Latest', exact: true }).click()
      await page.getByRole('heading', { name: 'Latest from the studio' }).waitFor()
      await page.waitForFunction(() => document.querySelector('[data-cl-active-section][aria-current="location"]')?.getAttribute('href') === '#creator-latest')
      await button(page, 'Read post').first().click()
      await page.getByRole('dialog', { name: 'A little desk reset' }).waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog', { name: 'A little desk reset' }).waitFor({ state: 'hidden' })
    }
    const carousel = page.getByRole('region', { name: 'Latest from the studio' })
    const track = carousel.locator('[data-cl-track]')
    const before = await track.evaluate((node) => node.scrollLeft)
    await button(carousel, 'Next slide').click()
    await page.waitForFunction((position) => document.querySelector('[data-cl-track]').scrollLeft > position, before)
    await track.focus()
    await page.keyboard.press('Home')
    await page.waitForFunction(() => document.querySelector('[data-cl-track]').scrollLeft === 0)
    if (multi) await page.getByRole('navigation', { name: 'Creator navigation' }).getByRole('link', { name: 'About', exact: true }).click()
    if (multi) {
      await page.getByLabel('Email address').fill('reader@example.test')
      await button(page, 'Subscribe').click()
      await page.getByText('Thanks for subscribing!', { exact: true }).waitFor()
      assert.equal(submitted?.get('email'), 'reader@example.test')
    } else assert.ok(await button(page, 'Subscribe').isDisabled())

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: target })
    await button(page, 'Share this page').click()
    await button(page, 'Copy link').click()
    await page.getByText('Link copied', { exact: true }).waitFor()
    const clipboard = await page.evaluate(() => navigator.clipboard.readText())
    assert.match(clipboard, /creator-export\.test\//u)
    await page.keyboard.press('Escape')
    assert.equal(await button(page, 'Share this page').getAttribute('aria-expanded'), 'false')
    await page.addScriptTag({ path: use.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations
      .map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]))
    assert.deepEqual(violations, [])
    assert.deepEqual(errors, [])
    if (process.env.REUSEME_CAPTURE_CREATOR) {
      await mkdir('test-results', { recursive: true })
      for (const width of [1440, 820, 375]) {
        await page.setViewportSize({ width, height: 950 })
        await page.goto(target + '/index.html')
        await page.locator('.cl-avatar img').evaluate((img) => img.decode())
        await page.screenshot({ path: `test-results/creator-${multi ? 'multi' : 'single'}-${width}.png`, fullPage: true })
      }
    }
  } finally {
    await page.close()
  }
}

const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined, headless: true })
try {
  const empty = await openTemplate(browser, 'empty')
  await addElement(empty.page, 'CAR2')
  await empty.site.getByRole('region', { name: 'Latest' }).getByRole('heading', { name: 'New post' }).waitFor()
  await empty.site.getByRole('heading', { name: 'Latest', exact: true }).click()
  await settings(empty.page, 'Style').click()
  const layer = empty.page.getByLabel('Background layer')
  await layer.selectOption('gradient')
  const example = empty.site.getByRole('region', { name: 'Latest' })
  await empty.site.locator('.cl-carousel[style*="linear-gradient"]').waitFor()
  await example.evaluate((node) => {
    if (!getComputedStyle(node).backgroundImage.startsWith('linear-gradient')) throw new Error('The gradient did not apply.')
  })
  await layer.selectOption('image')
  await empty.page.getByLabel('Upload background image').setInputFiles('src/catalog/creator/assets/journal.webp')
  await empty.site.locator('.cl-carousel[style*="data:image/webp"]').waitFor()
  assert.match(await example.evaluate((node) => getComputedStyle(node).backgroundImage), /data:image\/webp/)
  const backgroundZip = await download(empty.page)
  assert.ok(Object.keys(backgroundZip.files).some((name) => name.endsWith('/assets/creator/image-1.webp')))
  await empty.page.close()

  const single = await openTemplate(browser, 'single')
  const heading = single.site.getByRole('heading', { name: 'Mika Chen', level: 1 })
  await heading.click()
  await settings(single.page, 'Layout').click()
  await single.page.getByText('More sizing options', { exact: true }).click()
  await single.page.getByLabel('Text size (px)', { exact: true }).fill('64')
  await settings(single.page, 'Style').click()
  await single.page.locator('select').filter({ has: single.page.locator('option[value=serif]') })
    .filter({ has: single.page.locator('option[value=poppins]') }).selectOption('serif')
  await single.site.locator('.cl-heading[data-element-font=serif]').waitFor()
  assert.equal(await heading.evaluate((node) => getComputedStyle(node).fontSize), '64px')
  await single.site.getByRole('heading', { name: 'Support my work' }).click()
  await single.page.getByLabel('Card heading').fill('Support the studio')
  await single.site.getByRole('heading', { name: 'Support the studio' }).waitFor()
  await single.site.getByRole('link', { name: 'Watch my latest video Featured' }).click()
  await single.page.getByLabel('Link label').fill('Watch the studio video')
  await settings(single.page, 'Style').click()
  await single.page.locator('select').filter({ has: single.page.locator('option[value=outline]') }).selectOption('outline')
  await single.site.getByRole('link', { name: 'Watch the studio video Featured' }).waitFor()
  await settings(single.page, 'Content').click()
  await single.page.locator('select').filter({ has: single.page.locator('option[value=creator-link-about]') }).selectOption('creator-link-about')
  await settings(single.page, 'Layout').click()
  await single.page.getByLabel('Use the same position and sizing on all devices').uncheck()
  await button(single.page, 'Phone layout').click()
  await single.page.getByText('More sizing options', { exact: true }).click()
  await single.page.getByLabel('Sibling order').fill('-5')
  await single.site.locator('[data-element-order-phone="-5"]').waitFor()
  await button(single.page, 'Pages').click()
  await single.page.getByLabel('Motion level').selectOption('expressive')
  await verify(browser, await download(single.page), false)
  await single.page.close()

  const multi = await openTemplate(browser, 'multi')
  await multi.site.getByRole('navigation', { name: 'Creator navigation' }).getByRole('link', { name: 'About', exact: true }).click()
  await multi.site.getByRole('heading', { name: 'Notes from my desk' }).click()
  await multi.page.getByLabel('Newsletter HTTPS endpoint').fill('https://forms.example.test/subscribe')
  assert.ok(await button(multi.site, 'Subscribe').isDisabled())
  await button(multi.page, 'Pages').click()
  await multi.page.getByLabel('Color theme').selectOption('mint')
  await multi.site.locator('body[data-cl-palette="mint"]').waitFor()
  await verify(browser, await download(multi.page), true)
  await multi.page.close()
  console.log('Verified Creator Link Page Studio customization and responsive HTML exports.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}

