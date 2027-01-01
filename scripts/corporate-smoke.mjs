import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4193, strictPort: true } })
const studio = new URL('studio/', server.resolvedUrls.local[0]).href
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const siteFrame = (page) => page.frameLocator('iframe[title="Website preview"]')

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1560, height: 1000 } })
    const errors = []
    editor.on('pageerror', (error) => errors.push(error.message))
    await editor.goto(studio)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Business and services').waitFor()
    await button(picker, 'Store and commerce').click()
    await picker.getByRole('button', { name: /^Online Store/ }).waitFor()
    await button(picker, 'Categories').click()
    if (!multi) {
      await picker.getByRole('button', { name: /^Blank site/ }).click()
      await editor.getByRole('heading', { name: 'Blank site' }).waitFor()
      await button(editor, 'Templates').click()
    }
    await button(picker, 'Business and services').click()
    assert.equal(await picker.getByRole('button', { name: /^Personal Portfolio/ }).count(), 0)
    await picker.getByRole('button', { name: /^Corporate Business/ }).click()
    await picker.getByRole('combobox', { name: 'Corporate layout' }).selectOption(multi ? 'multi' : 'single')
    await button(picker, 'Use template').click()
    const site = siteFrame(editor)
    await site.getByRole('heading', { name: 'Make the next move count.' }).waitFor()
    const cover = site.locator('#business-hero figure img')
    await cover.click()
    await editor.getByRole('tab', { name: 'Style', exact: true }).click()
    await editor.getByRole('combobox', { name: 'Image fit' }).selectOption('contain')
    await editor.getByRole('combobox', { name: 'Aspect ratio' }).selectOption('1/1')
    assert.deepEqual(await cover.evaluate((image) => {
      const style = getComputedStyle(image)
      return [style.objectFit, style.aspectRatio, image.loading]
    }), ['contain', '1 / 1', 'eager'])
    const cards = site.locator('#services [data-builder-feature]')
    const card = cards.first()
    await card.hover({ position: { x: 60, y: 55 } })
    await card.locator('xpath=self::*[@data-card-pointer]').waitFor()
    assert.equal(await card.evaluate((element) => element.style.getPropertyValue('--spot-x').endsWith('%')), true)
    assert.equal(await site.locator('#business-clients [data-marquee-fade]').evaluate((element) => getComputedStyle(element).maskImage.startsWith('linear-gradient')), true)
    assert.deepEqual(await site.locator('#about .builder-story-rows > [data-element-animation]').evaluateAll((rows) =>
      rows.map((row) => row.dataset.elementAnimation)), ['slide-right', 'slide-left'])
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('business-navigation')
    await editor.getByRole('tab', { name: 'Layout', exact: true }).click()
    await editor.getByText('Navigation breakpoints', { exact: true }).click()
    const phoneWidth = editor.getByRole('spinbutton', { name: 'Phone up to (px)' })
    await phoneWidth.fill('850')
    await button(editor, 'Tablet').click()
    await site.locator('#business-navigation[data-nav-mode=sidebar]').waitFor()
    await phoneWidth.fill('')
    await site.locator('#business-navigation[data-nav-mode=dropdown]').waitFor()
    await button(editor, 'Desktop').click()
    const pause = button(site, 'Pause decorative motion')
    await pause.click()
    await button(site, 'Resume decorative motion').waitFor()
    assert.equal(await site.locator('#business-hero .builder-mesh').evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
    const menu = site.locator('[data-builder-menu]')
    const summary = menu.locator('summary')
    await summary.hover()
    await summary.click()
    await menu.getByRole('link', { name: 'View all services' }).waitFor()
    await summary.focus()
    await summary.press('Escape')
    await menu.getByRole('link', { name: 'View all services' }).waitFor({ state: 'hidden' })
    await summary.press('Enter')
    await menu.getByRole('link', { name: 'Explore Strategy & advisory' }).click()
    if (multi) {
      await site.getByRole('heading', { name: 'Strategy & advisory', level: 1 }).waitFor()
      await site.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Services' }).click()
      await site.getByRole('heading', { name: 'Services that move work forward.' }).waitFor()
    }
    else await site.locator('#strategy').waitFor()
    await button(editor, 'Mobile').click()
    await button(site, 'Open navigation').click()
    const drawer = site.getByRole('dialog', { name: 'Navigation menu' })
    await drawer.locator('summary').click()
    await drawer.getByRole('link', { name: 'View all services' }).waitFor()
    await drawer.getByRole('link', { name: 'About', exact: true }).click()
    await drawer.waitFor({ state: 'hidden' })
    if (multi) await site.getByRole('heading', { name: 'People who make progress practical.' }).waitFor()
    const quote = site.getByRole('region', { name: 'What working together can look like' })
    await button(quote, 'Show slide 1').click()
    await button(quote, 'Next slide').click()
    await quote.locator('button[aria-label="Show slide 2"][aria-current=true]').waitFor()
    await button(editor, 'Desktop').click()
    await site.getByRole('heading', { name: 'Meet the team' }).click()
    await editor.getByRole('textbox', { name: 'Title', exact: true }).fill('Meet our advisors')
    await site.getByRole('heading', { name: 'Meet our advisors' }).waitFor()
    await button(editor, 'Pages').click()
    await editor.getByText('Site appearance', { exact: true }).click()
    await editor.getByRole('combobox', { name: 'Site color theme' }).selectOption('mint')
    await editor.getByRole('combobox', { name: 'Corner style' }).selectOption('rounded')
    await editor.getByRole('combobox', { name: 'Color theme', exact: true }).selectOption('ink')
    await editor.frames().find((frame) => frame.url() === 'about:srcdoc').waitForFunction(() =>
      getComputedStyle(document.body).getPropertyValue('--page-paper').trim() === '#0b1526')
    await button(editor, 'Export ZIP').click()
    await editor.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
    const pending = editor.waitForEvent('download')
    await button(editor, 'Download ZIP').click()
    const stream = await (await pending).createReadStream()
    const chunks = []
    for await (const chunk of stream) chunks.push(chunk)
    const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
    const files = new Map(Object.entries(zip.files).filter(([, file]) => !file.dir).map(([path, file]) => [path.split('/').slice(1).join('/'), file]))
    const origin = 'https://corporate-review.test'
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route(origin + '/**', async (route) => {
      const path = new URL(route.request().url()).pathname.slice(1) || 'index.html'
      const file = files.get(path)
      const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', ttf: 'font/ttf' }[path.split('.').pop()]
      await route.fulfill(file ? { body: await file.async('nodebuffer'), contentType: mime } : { status: 404 })
    })
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of multi ? ['', '/pages/services.html', '/pages/about.html', '/pages/contact.html', '/pages/strategy.html', '/pages/operations.html', '/pages/change.html'] : ['']) {
        await page.goto(origin + path)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.equal(await page.locator('body').getAttribute('data-builder-radius'), 'rounded')
        assert.equal(await page.locator('.builder-motion-control').isVisible(), false)
        if (path && multi && width === 1280) {
          assert.equal(await page.locator('main > [data-block-kind]').count() >= 8, true)
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path} overflows at ${width}`)
        if (!path && width === 360) {
          const columns = await page.locator('#numbers .builder-grid').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length)
          assert.equal(columns, 2)
        }
      }
    }
    for (const path of multi ? ['', '/pages/about.html', '/pages/contact.html'] : ['']) {
      await page.goto(origin + path)
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
      const violations = await page.evaluate(async () => (await window.axe.run({
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
      })).violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]))
      assert.deepEqual(violations, [], path || 'Home')
    }
    await page.goto(origin)
    assert.ok(await page.evaluate(async () => { await document.fonts.load('700 18px Manrope'); return document.fonts.check('700 18px Manrope') }))
    await button(page, 'Dismiss announcement').click()
    await page.locator('#business-announcement').waitFor({ state: 'hidden' })
    assert.deepEqual(errors, [])
    await page.close()
    await editor.close()
  }
  console.log('Corporate Business editing, pointer and keyboard interactions, themes, accessibility, and standalone responsive HTML verified.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}

