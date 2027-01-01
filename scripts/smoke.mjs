import assert from 'node:assert/strict'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4175, strictPort: true } })
const address = server.resolvedUrls.local[0]
const button = (page, name) => page.getByRole('button', { name, exact: true })

async function download(page, name) {
  const pending = page.waitForEvent('download')
  await button(page, name).click()
  const stream = await (await pending).createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error))
    await page.goto(address)
    await page.getByRole('link', { name: 'Open Studio', exact: true }).first().click()
    const site = page.frameLocator('iframe[title="Website preview"]')
    await site.getByRole('heading', { name: 'Home', exact: true }).waitFor()
    if (process.env.REUSEME_CAPTURE_PREVIEW === '1') await page.screenshot({ path: 'src/landing/assets/studio-preview.png' })
    await button(page, 'Templates').click()
    const picker = page.getByRole('dialog', { name: 'Start with a template' })
    await picker.getByText('Blank site', { exact: true }).waitFor()
    assert.equal(await picker.getByRole('button', { name: 'Use template', exact: true }).count(), 1)
    await button(picker, 'Close templates').click()

    await button(page, 'Pages').click()
    await button(page, 'Add page').click()
    await site.getByRole('heading', { name: 'New page', exact: true }).waitFor()
    const iframe = page.locator('iframe[title="Website preview"]')
    const originalPreview = await iframe.getAttribute('srcdoc')
    await iframe.evaluate((frame) => {
      frame.dataset.testLoads = '0'
      frame.addEventListener('load', () => { frame.dataset.testLoads = String(Number(frame.dataset.testLoads) + 1) })
    })
    const time = new Date('2025-01-01T12:00:00Z')
    await page.clock.install({ time })
    await page.clock.pauseAt(new Date(time.getTime() + 1000))
    const title = page.getByLabel('Page title', { exact: true })
    await title.fill('Draft notes')
    await page.clock.runFor(1000)
    await title.fill('Field notes')
    await page.getByLabel('Page slug', { exact: true }).fill('notes')
    assert.equal(await title.inputValue(), 'Field notes')
    await page.clock.runFor(1999)
    assert.equal(await iframe.getAttribute('srcdoc'), originalPreview)
    assert.equal(await iframe.getAttribute('data-test-loads'), '0')
    await page.clock.runFor(1)
    await site.getByRole('heading', { name: 'Field notes', exact: true }).waitFor()
    await page.locator('iframe[data-test-loads="1"]').waitFor()
    await page.clock.resume()
    await site.getByRole('link', { name: 'Home', exact: true }).click()
    await site.getByRole('heading', { name: 'Home', exact: true }).waitFor()
    await button(page, 'Mobile').click()
    assert.ok(Math.abs(await page.locator('iframe').evaluate((frame) => frame.clientWidth) - 375) <= 4)

    await button(page, 'Templates').click()
    await button(picker, 'Save project as template').click()
    await page.getByLabel('Template name', { exact: true }).fill('My blank site')
    await button(page, 'Save template').click()
    const bytes = await download(page, 'Save project file')
    const reopened = await browser.newPage()
    await reopened.goto(new URL('studio/', address).href)
    await reopened.getByLabel('Project file', { exact: true }).setInputFiles({ name: 'sample.siteproject', mimeType: 'application/zip', buffer: bytes })
    await reopened.getByRole('status').getByText('Project file opened.').waitFor()
    await reopened.frameLocator('iframe').getByRole('link', { name: 'Field notes', exact: true }).waitFor()

    await reopened.getByRole('textbox', { name: 'Project name', exact: true }).fill('Latest website')
    await reopened.getByText('Preview updates 2 seconds after your last edit', { exact: true }).waitFor()
    await button(reopened, 'Export ZIP').click()
    await reopened.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
    const zip = await JSZip.loadAsync(await download(reopened, 'Download ZIP'), { checkCRC32: true })
    assert.ok(zip.file('latest-website/pages/notes.html'))
    assert.equal(zip.file('latest-website/scripts/interactions.js'), null)
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
    if (errors.length) throw errors[0]
    console.log('Blank Studio, navigation, project files, and source ZIP verified.')
  } finally { await browser.close() }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
