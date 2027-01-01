import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, strictPort: true } })
const studio = new URL('studio/', server.resolvedUrls.local[0]).href
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const button = (page, name) => page.getByRole('button', { name, exact: true })
let siteFiles
const archiveServer = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
    const file = siteFiles?.get(path)
    if (!file) { response.writeHead(404).end(); return }
    const mime = { html:'text/html', css:'text/css', js:'text/javascript', jpg:'image/jpeg', ttf:'font/ttf', txt:'text/plain' }[path.split('.').pop()]
    response.writeHead(200, { 'Content-Type': mime || 'application/octet-stream' }).end(await file.async('nodebuffer'))
  } catch { response.writeHead(500).end() }
})
await new Promise((resolve, reject) => {
  archiveServer.once('error', reject)
  archiveServer.listen(0, '127.0.0.1', resolve)
})
const origin = 'http://127.0.0.1:' + archiveServer.address().port

async function download(editor) {
  await button(editor, 'Export ZIP').click()
  await editor.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const pending = editor.waitForEvent('download')
  await button(editor, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  return new Map(Object.entries(zip.files).filter(([, file]) => !file.dir)
    .map(([path, file]) => [path.split('/').slice(1).join('/'), file]))
}

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1560, height: 1000 }, reducedMotion: 'reduce' })
    const errors = []
    editor.on('pageerror', (error) => errors.push(error.message))
    await editor.goto(studio)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Business and services').click()
    await picker.getByRole('button', { name: /^Consultant \/ Coach/ }).click()
    await picker.getByRole('combobox', { name: 'Consultant layout' }).selectOption(multi ? 'multi' : 'single')
    await button(picker, 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    await site.getByRole('heading', { name: 'Make your next move with clarity.', level: 1 }).waitFor()
    await site.locator('#consultant-enquiry input').first().waitFor()
    assert.equal(await site.locator('#consultant-enquiry form').getAttribute('data-endpoint'), null)
    if (multi) await site.locator('#consultant-navigation').getByRole('link', { name: 'Services', exact: true }).click()
    const plan = site.locator('[data-plan-featured=true]')
    const planId = await plan.getAttribute('id')
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption(planId)
    await editor.getByRole('textbox', { name: 'Featured plan badge' }).fill('Featured programme')
    await plan.getByText('Featured programme').waitFor()
    await button(editor, 'Mobile').click()
    await site.locator('#consultant-mobile-book').click()
    const booking = site.locator('#consultant-book')
    await booking.getByRole('radio', { name: /14:00/ }).waitFor()
    assert.equal(await booking.getByRole('radio', { name: /14:00/ }).isDisabled(), true)
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('consultant-book')
    await editor.getByRole('textbox', { name: 'Form HTTPS endpoint' }).fill('https://booking.consultant-review.test/request')
    assert.equal(await booking.locator('form').getAttribute('data-endpoint'), null)
    if (multi) {
      await button(editor, 'Desktop').click()
      await site.locator('#consultant-navigation').getByRole('link', { name: 'Resources', exact: true }).click()
    }
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('consultant-download')
    await editor.getByRole('combobox', { name: 'Button shape' }).selectOption('pill')
    await editor.getByRole('combobox', { name: 'Button size' }).selectOption('large')
    const previewGuide = site.locator('#consultant-download')
    await previewGuide.locator('xpath=self::*[@data-button-shape="pill" and @data-button-size="large"]').waitFor()
    siteFiles = await download(editor)
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    let payload
    await page.route('https://booking.consultant-review.test/request', async (route) => {
      if (route.request().method() === 'POST') payload = new URLSearchParams(route.request().postData())
      await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': origin }, body: '{}' })
    })
    const paths = multi ? ['', '/pages/services.html', '/pages/resources.html', '/pages/book.html'] : ['']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of paths) {
        await page.goto(origin + path)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path || 'Home'} at ${width}`)
        assert.equal(await page.locator('#consultant-mobile-book').isVisible(), width < 640)
        assert.equal(await page.locator('.builder-motion-control').isVisible(), false)
        if (!path) {
          const columns = await page.locator('.builder-lead-content').evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length)
          assert.equal(columns, width < 640 ? 1 : 2)
        }
      }
    }
    await page.setViewportSize({ width: 680, height: 900 })
    await page.goto(origin)
    await page.locator('#consultant-navigation[data-nav-mode=dropdown]').waitFor()
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(origin + (multi ? '/pages/book.html' : ''))
    const live = page.locator('#consultant-book form')
    await page.locator('#consultant-faq summary').first().press('Enter')
    await page.locator('#consultant-faq details[open]').first().waitFor()
    await live.getByRole('radio', { name: 'Introductory call' }).check()
    await live.getByLabel('Preferred date').fill('2099-04-03')
    await live.getByRole('radio', { name: '11:30' }).check()
    await live.getByRole('textbox', { name: /your name/i }).fill('Taylor')
    await live.getByRole('textbox', { name: 'Email address' }).fill('taylor@example.com')
    await button(live, 'Send booking request').click()
    await live.getByRole('status').getByText('Your request was sent. Your booking is confirmed separately.').waitFor()
    assert.equal(payload.get('service'), 'Introductory call')
    assert.equal(payload.get('date'), '2099-04-03')
    assert.equal(payload.get('time'), '11:30')
    await page.goto(origin + (multi ? '/pages/resources.html' : ''))
    const guide = page.getByRole('link', { name: /^Download the field guide/ })
    assert.equal(await guide.getAttribute('data-button-shape'), 'pill')
    assert.equal(await guide.getAttribute('data-button-size'), 'large')
    const pending = page.waitForEvent('download')
    await guide.click()
    const downloaded = await pending
    assert.equal(downloaded.suggestedFilename(), 'clarity-first-field-guide.txt')
    const chunks = []
    for await (const chunk of await downloaded.createReadStream()) chunks.push(chunk)
    assert.match(Buffer.concat(chunks).toString('utf8'), /Name the decision/)
    await page.goto(origin)
    assert.ok(await page.evaluate(async () => {
      const fonts = await Promise.all([document.fonts.load('700 20px Lora'), document.fonts.load('500 16px "Nunito Sans"')])
      return fonts.every((faces) => faces.length > 0)
    }))
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const issues = await page.evaluate(async () => (await window.axe.run({
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
    assert.deepEqual(issues, [])
    const nav = page.locator('#consultant-navigation')
    assert.equal(await nav.evaluate((node) => getComputedStyle(node).backgroundColor), 'rgba(0, 0, 0, 0)')
    assert.match(await nav.getByRole('link', { name: 'Book a call' }).evaluate((node) => getComputedStyle(node).backgroundImage), /^linear-gradient/)
    assert.ok(await page.locator('#consultant-enquiry').evaluate((el) => getComputedStyle(el).backdropFilter.startsWith('blur(')))
    await page.evaluate(() => window.scrollTo({ top: 100, behavior: 'instant' }))
    await page.locator('#consultant-navigation[data-nav-scrolled]').waitFor()
    assert.equal(await nav.evaluate((node) => getComputedStyle(node).backdropFilter), 'blur(14px)')
    assert.equal(await nav.evaluate((node) => node.getBoundingClientRect().height), 60)
    const arch = page.locator('#consultant-hero [data-arch-rise=true] img')
    await arch.scrollIntoViewIfNeeded()
    assert.equal(await arch.evaluate((node) => getComputedStyle(node).animationName), 'none')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#consultant-hero [data-arch-rise=true] img')).animationName === 'builder-arch-rise')
    if (!multi) {
      const guideCard = page.locator('#consultant-guide')
      await guideCard.hover()
      assert.equal(await guideCard.locator('.builder-horizontal-media').evaluate((node) =>
        getComputedStyle(node, '::after').animationName), 'builder-horizontal-wipe')
      await page.setViewportSize({ width: 360, height: 900 })
      const floating = page.locator('#consultant-mobile-book')
      await floating.waitFor()
      assert.equal(await floating.evaluate((node) => getComputedStyle(node).animationName), 'builder-floating-intro')
      await page.waitForFunction(() => document.querySelector('#consultant-mobile-book').getBoundingClientRect().width > 48)
    }
    await button(page, 'Pause decorative motion').click()
    assert.equal(await page.locator('.builder-waves > span').first().evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
    assert.deepEqual(errors, [])
    await page.close()
    if (!multi) {
      await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('consultant-guide')
      await editor.getByRole('tab', { name: 'Actions' }).click()
      await editor.getByText('Visibility & advanced', { exact: true }).click()
      await editor.getByRole('checkbox', { name: 'Show element', exact: true }).uncheck()
      const hidden = await download(editor)
      assert.equal(hidden.has('downloads/consultant-download/clarity-first-field-guide.txt'), false)
      assert.doesNotMatch(await hidden.get('index.html').async('text'), /href="downloads\/consultant-download\//)
    }
    await editor.close()
  }
  console.log('Consultant template editing, responsive ZIPs, accessible forms, booking request, guide download, and motion verified.')
} finally {
  await browser.close()
  await new Promise((resolve) => archiveServer.close(resolve))
  await new Promise((resolve) => server.httpServer.close(resolve))
}
