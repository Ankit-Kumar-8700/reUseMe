import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4196, strictPort: true } })
const studio = new URL('studio/', server.resolvedUrls.local[0]).href
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const button = (page, name) => page.getByRole('button', { name, exact: true })

async function download(editor) {
  await button(editor, 'Export ZIP').click()
  await editor.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const pending = editor.waitForEvent('download')
  await button(editor, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  return new Map(Object.entries(zip.files).filter(([, file]) => !file.dir).map(([path, file]) => [path.split('/').slice(1).join('/'), file]))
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
    await picker.getByRole('button', { name: /^Creative Agency/ }).click()
    await picker.getByRole('combobox', { name: 'Agency layout' }).selectOption(multi ? 'multi' : 'single')
    await button(picker, 'Use template').click()
    const site = editor.frameLocator('iframe[title="Website preview"]')
    const hero = site.getByRole('heading', { level: 1, name: 'Make it mean something.' })
    await hero.waitFor()
    await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('agency-hero')
    await editor.getByRole('tab', { name: 'Animation', exact: true }).click()
    await editor.getByRole('checkbox', { name: 'Loop a slow image zoom' }).uncheck()
    await site.locator('#agency-hero[data-editorial-loop=false]').waitFor()
    await button(site, 'Open navigation').click()
    const menu = site.getByRole('dialog', { name: 'Navigation menu' })
    await menu.getByRole('heading', { name: 'Project enquiries' }).waitFor()
    await menu.getByRole('link', { name: /Services/ }).waitFor()
    await menu.getByRole('link', { name: /Services/ }).press('Escape')
    await menu.waitFor({ state: 'hidden' })
    const workCard = site.locator('#agency-work .builder-card').first()
    await workCard.hover()
    await workCard.getByText('View case study').click()
    if (multi) {
      await site.getByRole('heading', { name: 'Counter Culture', level: 1 }).waitFor()
      await button(site, 'Open navigation').click()
      assert.equal(await menu.getByRole('link', { name: /^Work/ }).getAttribute('aria-current'), 'true')
      await menu.getByRole('link', { name: /^Work/ }).press('Escape')
      await site.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: /Work/ }).click()
      await site.getByRole('heading', { name: 'Work with a point of view.', level: 1 }).waitFor()
      await button(site, 'Open navigation').click()
      await menu.getByRole('link', { name: /Services/ }).click()
    } else {
      const dialog = site.getByRole('dialog', { name: 'Counter Culture' })
      await dialog.waitFor()
      await dialog.locator('button').first().press('Escape')
      await dialog.waitFor({ state: 'hidden' })
    }
    const accordion = site.locator('#agency-services')
    const campaign = accordion.locator('summary').filter({ hasText: 'Campaigns' })
    await campaign.press('Enter')
    assert.equal(await accordion.locator('details[open]').count(), 1)
    await accordion.locator('details[open] img').waitFor()
    if (!multi) {
      await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('agency-enquiry')
    } else {
      await button(site, 'Open navigation').click()
      await menu.getByRole('link', { name: /Contact/ }).click()
      await site.getByRole('heading', { name: /make something/, level: 1 }).waitFor()
      await editor.getByRole('combobox', { name: 'Selected element' }).selectOption('agency-enquiry')
    }
    await editor.getByRole('textbox', { name: 'Form HTTPS endpoint' }).fill('https://forms.agency-review.test/enquiries')
    const form = site.locator('#agency-enquiry form')
    assert.equal(await form.getAttribute('data-endpoint'), null)
    await button(form, 'Continue').click()
    await form.getByText('Question 1 of 5').waitFor()
    assert.equal(await form.getByRole('textbox', { name: /your name/ }).getAttribute('aria-invalid'), 'true')
    await form.getByRole('alert').waitFor()
    await form.getByRole('textbox', { name: /your name/ }).fill('Taylor')
    await form.getByRole('textbox', { name: /your name/ }).press('Enter')
    await form.getByText('Question 2 of 5').waitFor()
    await button(form, 'Back').click()
    assert.equal(await form.getByRole('textbox', { name: /your name/ }).inputValue(), 'Taylor')
    const files = await download(editor)
    const origin = 'https://agency-review.test'
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    let payload
    let attempts = 0
    let releaseSubmission
    const pendingResponse = new Promise((resolve) => { releaseSubmission = resolve })
    await page.route('https://forms.agency-review.test/enquiries', async (route) => {
      payload = route.request().postData()
      attempts++
      if (attempts === 1) await pendingResponse
      await route.fulfill({ status: attempts === 1 ? 422 : 200, headers: { 'Access-Control-Allow-Origin': origin }, body: '{}' })
    })
    const serveArchive = async (route) => {
      const path = new URL(route.request().url()).pathname.slice(1) || 'index.html'
      const file = files.get(path)
      const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', ttf: 'font/ttf' }[path.split('.').pop()]
      await route.fulfill(file ? { body: await file.async('nodebuffer'), contentType: mime } : { status: 404 })
    }
    await page.route(origin + '/**', serveArchive)
    if (!multi) {
      const touch = await browser.newPage({ viewport: { width: 360, height: 820 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
      await touch.route(origin + '/**', serveArchive)
      await touch.goto(origin)
      const caseCard = touch.locator('#agency-work [data-card-ready]').first()
      const toggle = button(caseCard, 'Show details')
      await toggle.tap()
      assert.equal(await button(caseCard, 'Hide details').getAttribute('aria-expanded'), 'true')
      await caseCard.getByRole('button', { name: 'View case study' }).tap()
      await touch.getByRole('dialog', { name: 'Counter Culture' }).waitFor()
      await touch.close()
    }
    const paths = multi ? ['', '/pages/work.html', '/pages/studio.html', '/pages/contact.html', '/pages/counter-culture.html', '/pages/offbeat.html'] : ['']
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 880 })
      for (const path of paths) {
        await page.goto(origin + path)
        assert.equal(await page.locator('main h1').count(), 1, path)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path || 'Home'} overflows at ${width}`)
        assert.equal(await page.locator('.builder-motion-control').isVisible(), false)
      }
    }
    await page.goto(origin + (multi ? '/pages/contact.html' : ''))
    const live = page.locator('#agency-enquiry form')
    await live.getByRole('textbox', { name: /your name/ }).fill('Taylor')
    await button(live, 'Continue').click()
    await live.getByRole('textbox', { name: /would you like to make/ }).fill('A project identity')
    await button(live, 'Continue').click()
    await live.getByRole('combobox', { name: /budget/ }).selectOption({ label: 'Still deciding' })
    await button(live, 'Continue').click()
    await live.getByRole('combobox', { name: /start/ }).selectOption({ label: 'Flexible' })
    await button(live, 'Continue').click()
    await live.getByRole('textbox', { name: /reach you/ }).fill('taylor@example.com')
    await button(live, 'Send message').click()
    try {
      await live.locator('[data-form-status]').getByText('Sending', { exact: false }).waitFor()
      assert.equal(await button(live, 'Send message').getAttribute('aria-busy'), 'true')
    } finally { releaseSubmission() }
    await live.locator('[data-form-status]').getByText('The message could not be sent.').waitFor()
    assert.equal(await live.getByRole('textbox', { name: /reach you/ }).inputValue(), 'taylor@example.com')
    await button(live, 'Send message').click()
    await live.getByRole('status').getByText('Message sent.').waitFor()
    assert.equal(await live.getAttribute('data-submission-state'), 'success')
    assert.deepEqual(Object.fromEntries(new URLSearchParams(payload)), {
      name: 'Taylor', need: 'A project identity', budget: 'Still deciding', timeline: 'Flexible', email: 'taylor@example.com',
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(origin + (multi ? '/pages/studio.html' : ''))
    const travel = page.locator('#agency-studio[data-travel-ready]')
    await travel.waitFor()
    await travel.evaluate((element) => window.scrollTo({
      top: element.getBoundingClientRect().top + window.scrollY + 220, behavior: 'instant',
    }))
    await page.waitForFunction(() => document.querySelector('#agency-studio .builder-travel-items').scrollLeft > 80)
    assert.equal(await page.locator('#agency-process .builder-stack-card').first().evaluate((item) => getComputedStyle(item).position), 'sticky')
    const quote = page.locator('[data-word-quote]').first()
    await quote.scrollIntoViewIfNeeded()
    await page.waitForFunction(() => !!document.querySelector('[data-quote-visible] .builder-quote-word'))
    assert.equal(await quote.locator('.builder-quote-word').first().evaluate((word) => getComputedStyle(word).animationName), 'element-rise')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await travel.waitFor({ state: 'detached' })
    await page.goto(origin)
    assert.equal(await page.locator('body').getAttribute('data-ambient'), 'grain')
    assert.equal(await page.locator('body').getAttribute('data-page-transition'), multi ? 'wipe' : 'none')
    assert.ok(await page.evaluate(async () => {
      await Promise.all([document.fonts.load('700 18px "Space Grotesk"'), document.fonts.load('500 16px "DM Sans"')])
      return document.fonts.check('700 18px "Space Grotesk"') && document.fonts.check('500 16px "DM Sans"')
    }))
    const primary = page.locator('#agency-hero .builder-BTN8')
    await page.locator('body').evaluate((body) => body.setAttribute('data-builder-buttons', 'outline'))
    assert.equal(await primary.evaluate((element) => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)')
    await page.locator('body').evaluate((body) => body.removeAttribute('data-builder-buttons'))
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const violations = await page.evaluate(async () => (await window.axe.run({
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    })).violations.map(({ id, nodes }) => [id, nodes.map(({ html, failureSummary }) => [html, failureSummary])]))
    assert.deepEqual(violations, [])
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const marquee = page.locator('#agency-marquee')
    const motionTrack = marquee.locator('.pf-marquee').first()
    await marquee.getByRole('button', { name: /^Pause/ }).click()
    assert.equal(await motionTrack.evaluate((node) => getComputedStyle(node).animationPlayState), 'paused')
    await marquee.getByRole('button', { name: /^Play/ }).click()
    assert.equal(await motionTrack.evaluate((node) => getComputedStyle(node).animationPlayState), 'running')
    assert.deepEqual(errors, [])
    await page.close()
    await editor.close()
  }
  console.log('Creative Agency editing, menu, cases, accordion, enquiry delivery, accessibility, and responsive ZIP verified.')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
