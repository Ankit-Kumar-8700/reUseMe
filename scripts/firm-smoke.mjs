import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const endpoint = 'https://consultation.firm.test/request'
let files = new Map()
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files.get(path)
  if (!file) { response.writeHead(404).end(); return }
  const type = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', ttf: 'font/ttf' }[path.split('.').at(-1)]
  response.writeHead(200, { 'Content-Type': type || 'application/octet-stream' }).end(await file.async('nodebuffer'))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port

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

async function axe(page) {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const issues = await page.evaluate(async () => (await window.axe.run({
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
  })).violations.map(({ id, nodes }) => [id, nodes.map(({ target, failureSummary }) => [target, failureSummary])]))
  assert.deepEqual(issues, [])
}

try {
  for (const multi of [false, true]) {
    const editor = await browser.newPage({ viewport: { width: 1560, height: 1000 }, reducedMotion: 'reduce' })
    const errors = []
    editor.on('pageerror', (error) => errors.push(error.message))
    await editor.goto(new URL('studio/', studio.resolvedUrls.local[0]).href)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Business and services').click()
    await picker.getByRole('button', { name: /^Law and Accounting Firm/ }).click()
    await picker.getByRole('combobox', { name: 'Firm layout' }).selectOption(multi ? 'multi' : 'single')
    await button(picker, 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    await site.getByRole('heading', { name: 'Clear advice for important decisions.', level: 1 }).waitFor()
    await button(editor, 'Site details').click()
    await editor.getByRole('textbox', { name: 'Site name' }).fill('Harbor, Finch, Mora, Rutherford and Associates International Legal and Accounting Services')
    await button(editor, 'Elements').click()
    const select = editor.getByRole('combobox', { name: 'Selected element' })
    await select.selectOption('firm-navigation')
    await editor.getByRole('checkbox', { name: 'Show a thin accent border' }).uncheck()
    await site.locator('#firm-navigation[data-centered-hairline=false]').waitFor()
    if (multi) await site.locator('#firm-navigation').getByRole('link', { name: 'The firm' }).click()
    await select.selectOption('firm-approach')
    await editor.getByRole('spinbutton', { name: 'First step number' }).fill('3')
    await site.locator('#firm-approach .builder-accordion-number').getByText('03', { exact: true }).waitFor()
    await select.selectOption(await site.locator('#firm-approach details').first().getAttribute('data-studio-element'))
    await button(editor, 'Add element').click()
    const library = editor.getByRole('dialog', { name: 'Add element' })
    await library.locator('[data-kind=FAQ]').click()
    await library.getByRole('combobox', { name: 'Place element' }).selectOption('below')
    await button(library, 'Add element').click()
    await editor.getByRole('textbox', { name: 'Question', exact: true }).fill('An added step')
    await site.locator('#firm-approach .builder-accordion-row').filter({ hasText: 'An added step' }).waitFor()
    if (multi) {
      await site.locator('#firm-navigation').getByRole('link', { name: 'Insights' }).click()
      await select.selectOption(await site.locator('#firm-insights .builder-CARD9').first().getAttribute('data-studio-element'))
      await editor.getByRole('textbox', { name: 'Title', exact: true }).fill('Better first meetings')
      await editor.getByText('Article details', { exact: true }).click()
      await editor.getByLabel('Publication date').fill('2031-06-21')
      await site.locator('#firm-insights .builder-CARD9').first().getByRole('link', { name: 'Read article' }).click()
      await site.getByRole('heading', { level: 1, name: 'Better first meetings' }).waitFor()
      await site.locator('main time[datetime="2031-06-21"]').waitFor()
      await site.locator('#firm-navigation').getByRole('link', { name: 'Consultation' }).click()
    }
    await select.selectOption('firm-consultation')
    await editor.getByRole('textbox', { name: 'Confidentiality note' }).fill('Please share general details only.')
    await editor.getByRole('textbox', { name: 'Form HTTPS endpoint' }).fill(endpoint)
    assert.equal(await site.locator('#firm-consultation form').getAttribute('data-endpoint'), null)
    files = await download(editor)

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    let payload
    await page.route(endpoint, async (route) => {
      payload = new URLSearchParams(route.request().postData())
      await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': origin }, body: '{}' })
    })
    const paths = multi ? ['', '/pages/practice.html', '/pages/business-law.html', '/pages/tax-planning.html',
      '/pages/private-client-matters.html', '/pages/accounting-and-reporting.html', '/pages/firm.html', '/pages/insights.html', '/pages/consultation.html',
      '/pages/organize-business-records.html', '/pages/prepare-financial-review.html', '/pages/first-consultation.html'] : ['']
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const path of paths) {
        await page.goto(origin + path)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ' at ' + width)
        const mode = width < 640 ? 'sidebar' : width < 1024 ? 'dropdown' : 'expanded'
        await page.locator('#firm-navigation[data-nav-mode=' + mode + ']').waitFor()
        const brand = await page.locator('#firm-navigation .builder-brand').boundingBox()
        const bar = await page.locator('#firm-navigation').boundingBox()
        assert.ok(Math.abs(brand.x + brand.width / 2 - width / 2) < 2)
        assert.ok(brand.y + brand.height <= bar.y + bar.height + 1)
        if (!path && width === 390) {
          const cta = await page.locator('#firm-hero').getByRole('link', { name: 'Request a consultation' }).boundingBox()
          assert.ok(cta.y + cta.height < 900)
        }
        assert.equal(await page.locator('#firm-office a[href^="tel:"]').getAttribute('href'), 'tel:+12025550142')
        if (width === 1280) await axe(page)
      }
    }
    await page.goto(origin)
    assert.equal(await page.locator('#firm-navigation').getAttribute('data-centered-hairline'), 'false')
    if (multi) {
      await page.locator('#firm-navigation').getByRole('link', { name: 'Practice areas' }).click()
      await page.waitForURL('**/pages/practice.html#firm-practice')
      await page.getByRole('link', { name: 'Explore business law' }).click()
      await page.getByRole('heading', { name: 'Business law', level: 1 }).waitFor()
      assert.equal(await page.locator('#firm-navigation').getByRole('link', { name: 'Practice areas' }).getAttribute('aria-current'), 'true')
      await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Practice areas' }).click()
      await page.waitForURL('**/pages/practice.html#firm-practice')
    }
    await page.goto(origin + (multi ? '/pages/firm.html' : ''))
    const approach = page.locator('#firm-approach')
    assert.equal(await approach.locator('.builder-accordion-number').first().textContent(), '03')
    const added = approach.locator('details').filter({ hasText: 'An added step' })
    assert.equal(await added.locator('.builder-accordion-number').textContent(), '04')
    assert.equal(await added.getAttribute('name'), 'firm-approach-items')
    await approach.locator('summary').filter({ hasText: 'Agree the scope' }).press('Enter')
    assert.equal(await approach.locator('details[open]').count(), 1)
    assert.match(await approach.locator('details[open] summary').textContent(), /Agree the scope/)
    const profile = page.locator('#firm-people .builder-profile').first()
    assert.equal(await profile.locator('img').evaluate((node) => getComputedStyle(node).filter), 'grayscale(1)')
    await profile.getByRole('link').focus()
    assert.equal(await profile.locator('img').evaluate((node) => getComputedStyle(node).filter), 'grayscale(0)')
    await page.goto(origin + (multi ? '/pages/insights.html' : ''))
    const first = page.locator('#firm-insights .builder-CARD9').first()
    assert.equal(await first.locator('time').getAttribute('datetime'), multi ? '2031-06-21' : '2026-09-22')
    if (multi) {
      await first.getByRole('link', { name: 'Read article' }).click()
      await page.getByRole('heading', { level: 1, name: 'Better first meetings' }).waitFor()
      await page.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Better first meetings', { exact: true }).waitFor()
      await page.locator('main time[datetime="2031-06-21"]').waitFor()
      assert.match(await page.title(), /^Better first meetings/)
    } else {
      await button(first, 'Read article').click()
      await page.getByRole('dialog', { name: 'Organizing records for a first meeting' }).waitFor()
    }
    await page.goto(origin + (multi ? '/pages/consultation.html' : ''))
    const form = page.locator('#firm-consultation form')
    await form.getByText('Please share general details only.').waitFor()
    assert.equal(await form.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 2)
    await page.setViewportSize({ width: 390, height: 900 })
    assert.equal(await form.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length), 1)
    await form.getByRole('textbox', { name: 'Your name' }).fill('Avery')
    await form.getByRole('textbox', { name: 'Email address' }).fill('avery@example.test')
    await form.getByRole('combobox', { name: 'What would you like to discuss?' }).selectOption('Accounting services')
    await form.getByRole('checkbox', { name: 'I understand this is an initial enquiry.' }).check()
    await button(form, 'Send consultation request').click()
    await form.getByRole('status').getByText('Your enquiry was sent.').waitFor()
    assert.equal(payload.get('matter'), 'Accounting services')
    assert.equal(payload.get('consent'), 'on')
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(origin)
    const cta = page.locator('#firm-hero .builder-BTN1')
    await cta.hover()
    assert.equal(await cta.evaluate((node) => getComputedStyle(node).transform), 'none')
    const navLink = page.locator('#firm-navigation nav a').first()
    await navLink.hover()
    assert.equal(await navLink.locator('[aria-hidden=true]').evaluate((node) => getComputedStyle(node).transform), 'none')
    assert.deepEqual(errors, [])
    await page.close()
    await editor.close()
  }
  console.log('Firm template editing, responsive exports, accordions, articles and consultation delivery verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
