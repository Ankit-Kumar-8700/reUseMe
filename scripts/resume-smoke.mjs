import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement } from './studio-controls.mjs'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4186, strictPort: true } })
const address = server.resolvedUrls.local[0]
const button = (target, name) => target.getByRole('button', { name, exact: true })
const local = 'http://exported-resume.test'
const contentType = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', woff2: 'font/woff2' }

async function checkExport(browser, zip, multi) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const root = Object.keys(zip.files).find((path) => zip.files[path].dir && path.split('/').length === 2)
  await page.route(local + '/**', async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    const file = zip.file(root + path)
    if (file) await route.fulfill({ contentType: contentType[path.split('.').at(-1)] ?? 'text/plain', body: await file.async('nodebuffer') })
    else await route.fulfill({ status: 404 })
  })
  try {
    for (const width of [1440, 820, 375, 320]) {
      await page.setViewportSize({ width, height: 920 })
      for (const path of multi ? ['index.html', 'pages/experience.html', 'pages/credentials.html', 'pages/contact.html'] : ['index.html']) {
        await page.goto(local + '/' + path)
        await page.locator('main h1').waitFor()
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} overflows at ${width}px`)
      }
    }
    await page.setViewportSize({ width: 1440, height: 920 })
    await page.goto(local + '/index.html')
    const bundled = page.locator('header .cv-download[download]')
    assert.match(await bundled.innerText(), /resume\.html · \d+ KB/)
    await page.locator('.cv-download-status').waitFor({ state: 'attached' })
    await bundled.evaluate((element) => {
      const observer = new MutationObserver(() => {
        if (element.hasAttribute('data-download-started')) {
          element.dataset.feedbackObserved = 'true'
          observer.disconnect()
        }
      })
      observer.observe(element, { attributes: true, attributeFilter: ['data-download-started'] })
    })
    const download = page.waitForEvent('download')
    await bundled.click()
    assert.equal((await download).suggestedFilename(), 'resume.html')
    assert.equal(await bundled.getAttribute('data-feedback-observed'), 'true')
    assert.ok(await page.locator('footer .cv-footer-brand').isVisible())
    assert.equal(await page.locator('footer .cv-footer-socials a[aria-label="Email"]').count(), 1)
    if (!multi) {
      await page.getByText('Independent profile').waitFor()
      await page.locator('#cv-references').getByText('“Reference updated in Studio”', { exact: true }).waitFor()
      assert.equal(await page.locator('form.pf-form').count(), 2)
      assert.equal(await page.locator('.cv-card-picture').first().evaluate((node) => getComputedStyle(node).aspectRatio), '4 / 3')
      const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((node) => node.id))
      assert.equal(new Set(ids).size, ids.length)
    }
    await page.goto(local + '/assets/resume/resume.html')
    await page.emulateMedia({ media: 'print' })
    await page.getByText('BFA in Communication Design', { exact: true }).waitFor()
    await page.getByRole('progressbar', { name: 'Accessibility testing' }).waitFor()
    assert.ok(await page.getByRole('navigation', { name: 'Résumé sections' }).isHidden())
    assert.ok(await page.locator('#cv-contact').isHidden())
    assert.equal(await page.locator('.cv-timeline details:not([open])').count(), 0)
  } finally { await page.close() }
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    for (const multi of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'reduce' })
      const faults = []
      page.on('pageerror', (issue) => faults.push(issue))
      await page.goto(new URL('studio/', address).href)
      await button(page, 'Templates').click()
      await page.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
      await page.getByRole('button', { name: /^Résumé \/ CV/ }).click()
      if (multi) await page.getByRole('combobox', { name: 'Résumé layout' }).selectOption('multi')
      await button(page, 'Use template').click()
      const site = page.frameLocator('iframe[title="Website preview"]')
      await site.getByRole('heading', { name: 'Summary', exact: true }).waitFor()
      await site.getByText('Senior product designer', { exact: true }).first().click()
      await page.getByRole('textbox', { name: 'Professional title', exact: true }).fill('Principal designer')
      await site.getByText('Principal designer', { exact: true }).waitFor()
      if (multi) await site.getByRole('link', { name: 'Experience', exact: true }).click()
      await site.locator('#cv-experience h1, #cv-experience h2').waitFor()
      const history = site.locator('.cv-timeline details').last()
      assert.equal(await history.getAttribute('open'), null)
      await history.locator('summary').click()
      await history.locator('li').first().waitFor()
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('section-skills')
      await button(page, 'Move element up').click()
      await site.locator('main section:has(+ #cv-experience)#cv-skills').waitFor()
      await addElement(page, 'INFO7', 'inside')
      await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Accessibility testing')
      await page.getByRole('spinbutton', { name: 'Level (%)', exact: true }).fill('74')
      await site.locator('#cv-skills [role="progressbar"][aria-label="Accessibility testing"][aria-valuenow="74"]').waitFor()
      if (!multi) {
        const selected = page.getByRole('combobox', { name: 'Selected element' })
        await selected.selectOption('cv-portrait')
        await page.getByRole('textbox', { name: 'Alternative text', exact: true }).fill('Portrait edited in Studio')
        await site.getByRole('img', { name: 'Portrait edited in Studio' }).waitFor()
        await button(page, 'Duplicate element').click()
        assert.equal(await page.getByRole('textbox', { name: 'Alternative text', exact: true }).inputValue(), 'Portrait edited in Studio')
        await selected.selectOption('cv-profile')
        await page.getByRole('checkbox', { name: 'Show sample references' }).check()
        await site.locator('#cv-references').getByText('Taylor Chen', { exact: true }).click()
        await page.getByRole('textbox', { name: 'Sample quote', exact: true }).first().fill('Reference updated in Studio')
        await site.locator('#cv-references').getByText('“Reference updated in Studio”', { exact: true }).waitFor()
        for (const kind of ['SIDE1', 'UTL8', 'INFO4', 'GRID1', 'TST1', 'FORM1', 'FOOT2']) {
          await addElement(page, kind)
          const id = await selected.inputValue()
          await site.locator(`[data-studio-element="${id}"][data-component="${kind}"]`).waitFor()
          if (kind === 'SIDE1') await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Independent profile')
        }
      }
      await button(page, 'Mobile').click()
      await site.locator('header[data-component="SIDE1"]').waitFor()
      assert.ok(await site.locator('body').evaluate((node) => node.ownerDocument.documentElement.scrollWidth <= node.ownerDocument.defaultView.innerWidth))
      await button(page, 'Desktop').click()
      if (!multi && process.env.REUSEME_CAPTURE_RESUME === '1') {
        await mkdir('test-results', { recursive: true })
        await page.screenshot({ path: 'test-results/resume-studio.png' })
      }
      await button(page, 'Export ZIP').click()
      await page.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
      const download = page.waitForEvent('download')
      await button(page, 'Download ZIP').click()
      const chunks = []
      for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
      const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
      await checkExport(browser, zip, multi)
      assert.deepEqual(faults, [])
      await page.close()
    }
    console.log('Résumé Studio, printable download, and both layouts verified at four widths.')
  } finally { await browser.close() }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
