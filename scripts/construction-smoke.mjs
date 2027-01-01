import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, strictPort: true } })
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const exact = (page, name) => page.getByRole('button', { name, exact: true })
const endpoint = 'https://quotes.construction.test/request'
const photo = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+tKioAAAAASUVORK5CYII=', 'base64')
let files = new Map()
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files.get(path)
  const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', ttf: 'font/ttf' }[path.split('.').at(-1)]
  if (!file) { response.writeHead(404).end(); return }
  response.writeHead(200, { 'Content-Type': mime || 'application/octet-stream' }).end(await file.async('nodebuffer'))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port

async function download(editor) {
  await exact(editor, 'Export ZIP').click()
  await editor.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const pending = editor.waitForEvent('download')
  await exact(editor, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  return new Map(Object.entries(zip.files).filter(([, entry]) => !entry.dir)
    .map(([path, entry]) => [path.split('/').slice(1).join('/'), entry]))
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
    await exact(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await exact(picker, 'Business and services').click()
    await picker.getByRole('button', { name: /^Construction and Home Services/ }).click()
    await picker.getByRole('combobox', { name: 'Construction layout' }).selectOption(multi ? 'multi' : 'single')
    await exact(picker, 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    const headline = site.getByRole('heading', { name: 'Good work starts here.', level: 1 })
    await headline.waitFor()
    const standard = await headline.evaluate((node) => parseFloat(getComputedStyle(node).fontSize))
    await exact(editor, 'Pages').click()
    await editor.getByText('Site appearance', { exact: true }).click()
    await editor.getByRole('combobox', { name: 'Type scale', exact: true }).selectOption('large')
    await site.locator('body[data-builder-type-scale=large]').waitFor()
    assert.ok(await headline.evaluate((node) => parseFloat(getComputedStyle(node).fontSize)) > standard)
    await exact(editor, 'Elements').click()
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('construction-hero')
    await editor.getByRole('tab', { name: 'Style', exact: true }).click()
    await editor.getByRole('combobox', { name: 'Image fit', exact: true }).selectOption('contain')
    await editor.getByText('Image appearance', { exact: true }).click()
    await editor.getByRole('spinbutton', { name: 'Horizontal focus (%)' }).fill('29')
    await site.locator('#construction-hero[style*="29%"]').waitFor()
    assert.equal(await site.locator('#construction-hero img').evaluate((node) => getComputedStyle(node).objectFit), 'contain')
    if (multi) await site.locator('#construction-nav').getByRole('link', { name: 'Projects' }).click()
    await site.locator('#construction-compare figcaption').click()
    await editor.getByRole('spinbutton', { name: 'Starting amount of after image (%)' }).fill('62')
    await site.locator('#construction-compare input[value="62"]').waitFor()
    if (multi) await site.locator('#construction-nav').getByRole('link', { name: 'Get a quote' }).click()
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('construction-quote')
    await editor.getByRole('textbox', { name: 'Form HTTPS endpoint' }).fill(endpoint)
    assert.equal(await site.locator('#construction-quote form').getAttribute('data-endpoint'), null)
    files = await download(editor)

    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    let body = ''
    let submissionType
    let submissions = 0
    let mapRequests = 0
    await page.route(endpoint, async (route) => {
      body = route.request().postData()
      submissionType = route.request().headers()['content-type']
      await route.fulfill({ status: ++submissions === 1 ? 422 : 200, headers: { 'Access-Control-Allow-Origin': origin }, body: '{}' })
    })
    await page.route('https://www.openstreetmap.org/export/embed.html?**', async (route) => {
      mapRequests++
      await route.fulfill({ body: '<!doctype html><title>Test map</title><p>Map loaded</p>', contentType: 'text/html' })
    })
    const sections = multi ? ['/', '/pages/services.html', '/pages/projects.html', '/pages/quote.html'] : ['/']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      for (const section of sections) {
        await page.goto(origin + section)
        assert.equal(await page.locator('main h1').count(), 1, section)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), section + ' at ' + width)
        assert.equal(await page.locator('#construction-dock').isVisible(), width === 360)
        if (width === 360) assert.equal(await page.locator('#construction-dock').getByRole('link', { name: 'Call' }).getAttribute('href'), 'tel:+12065550137')
        if (width === 1280) await axe(page)
      }
    }
    await page.setViewportSize({ width: 390, height: 820 })
    await page.goto(origin)
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }))
    const phoneNav = page.locator('#construction-nav[data-nav-mode=sidebar][data-nav-scrolled]')
    await phoneNav.getByRole('button', { name: 'Open navigation' }).click()
    const drawer = phoneNav.getByRole('dialog', { name: 'Navigation menu' })
    const scrim = phoneNav.locator('.pf-menu-scrim')
    assert.equal((await drawer.boundingBox()).height, 820)
    assert.deepEqual(await scrim.boundingBox(), { x: 0, y: 0, width: 390, height: 820 })
    await drawer.getByRole('button', { name: 'Close navigation' }).click()
    await drawer.waitFor({ state: 'hidden' })
    const dock = page.locator('#construction-dock')
    assert.equal(await dock.getByRole('link', { name: 'Call' }).locator('[aria-hidden=true]').textContent(), '☎')
    await dock.getByRole('link', { name: 'Get a quote' }).click()
    if (multi) await page.waitForURL('**/pages/quote.html#construction-quote')
    await page.locator('#construction-dock[data-dock-indicated] [aria-current]').waitFor()
    assert.equal(await dock.evaluate((node) => getComputedStyle(node, '::before').opacity), '1')
    await page.setViewportSize({ width: 1280, height: 900 })
    assert.equal(mapRequests, 0)
    await page.goto(origin + (multi ? '/pages/projects.html' : '/'))
    const range = page.locator('#construction-compare input')
    assert.equal(await range.inputValue(), '62')
    await range.press('Home')
    assert.equal(await range.inputValue(), '0')
    await range.press('End')
    assert.equal(await range.inputValue(), '100')
    assert.equal(await page.locator('#construction-compare').evaluate((el) => el.style.getPropertyValue('--compare-position')), '100%')
    const gallery = page.locator('#construction-projects')
    await exact(gallery, 'Commercial').click()
    assert.equal(await exact(gallery, 'Commercial').getAttribute('aria-pressed'), 'true')
    assert.equal(await gallery.locator('.builder-card:visible').count(), 1)
    await exact(gallery, 'All categories').click()
    assert.equal(await gallery.locator('.builder-card:visible').count(), 6)
    await page.goto(origin)
    const hero = page.locator('#construction-hero img')
    assert.equal(await hero.evaluate((node) => getComputedStyle(node).animationName), 'none')
    assert.equal(await page.locator('main').evaluate((node) => getComputedStyle(node).paddingBlockStart), '0px')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await hero.evaluate((node) => getComputedStyle(node).animationName), 'builder-full-photo-zoom')
    await exact(page, 'Pause decorative motion').click()
    assert.equal(await hero.evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
    assert.equal(await hero.evaluate((node) => getComputedStyle(node).objectPosition), '29% 54%')
    const review = page.locator('#construction-reviews .builder-TST1').first()
    assert.equal(await review.evaluate((node) => getComputedStyle(node).backdropFilter), 'blur(11px)')
    await page.goto(origin + (multi ? '/pages/services.html' : '/'))
    const card = page.locator('#construction-services .builder-CARD1').first()
    const cardPhoto = card.locator('img')
    assert.equal(await cardPhoto.evaluate((node) => getComputedStyle(node).aspectRatio), '4 / 3')
    const border = await card.evaluate((node) => getComputedStyle(node).borderColor)
    await card.getByRole('link').first().focus()
    await page.waitForFunction(() => {
      const image = document.querySelector('#construction-services .builder-CARD1 img')
      return getComputedStyle(image).scale === '1.12'
    })
    assert.notEqual(await card.evaluate((node) => getComputedStyle(node).borderColor), border)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await cardPhoto.evaluate((node) => getComputedStyle(node).scale), 'none')

    await page.goto(origin + (multi ? '/pages/quote.html' : '/'))
    const serviceArea = page.locator('#construction-area')
    await exact(serviceArea, 'Load interactive map').click()
    await serviceArea.frameLocator('iframe').getByText('Map loaded').waitFor()
    assert.equal(mapRequests, 1)
    await exact(serviceArea, 'Close interactive map').click()
    assert.equal(await serviceArea.locator('iframe').count(), 0)
    assert.equal(await page.locator('#construction-footer [aria-current=date]').count(), 1)
    const form = page.locator('#construction-quote form')
    const progress = form.getByRole('list', { name: 'Quote progress' })
    assert.ok((await progress.boundingBox()).height > 40)
    assert.equal(await progress.evaluate(node => getComputedStyle(node).overflow), 'visible')
    await exact(form, 'Next').click()
    assert.equal(await form.locator('[aria-current=step]').textContent(), 'Project')
    await form.getByLabel('Job type').selectOption('Repair')
    await exact(form, 'Next').click()
    assert.equal(await progress.locator('[data-quote-complete]').count(), 1)
    await form.getByLabel('Add a current project photo').setInputFiles({ name: 'deck.png', mimeType: 'image/png', buffer: photo })
    await exact(form, 'Next').click()
    await form.getByRole('textbox', { name: 'Town or postal code' }).fill('Shoreline')
    await exact(form, 'Next').click()
    await form.getByRole('textbox', { name: 'Your name' }).fill('Avery')
    await form.getByRole('textbox', { name: 'Email address' }).fill('avery@example.test')
    await exact(form, 'Next').click()
    await form.getByText('deck.png').waitFor()
    await exact(form, 'Back').click()
    assert.equal(await form.getByRole('textbox', { name: 'Your name' }).inputValue(), 'Avery')
    await exact(form, 'Next').click()
    await exact(form, 'Send quote request').click()
    await form.getByRole('status').getByText('We could not send your request. Check your connection and try again.').waitFor()
    await form.getByText('deck.png').waitFor()
    await exact(form, 'Send quote request').click()
    await form.getByRole('status').getByText('Thanks. Your quote request was sent.').waitFor()
    assert.equal(submissions, 2)
    assert.match(submissionType, /^multipart\/form-data;/)
    assert.match(body, /name="job"[\s\S]*Repair/)
    assert.match(body, /name="project_photo"; filename="deck.png"/)
    assert.match(body, /name="location"[\s\S]*Shoreline/)
    assert.deepEqual(errors, [])
    await page.close()
    await editor.close()
  }
  console.log('Construction template editing, responsive exports, comparison, filters, maps and multipart quote delivery verified.')
} finally {
  await browser.close()
  await new Promise((done) => server.close(done))
  await new Promise((done) => studio.httpServer.close(done))
}
