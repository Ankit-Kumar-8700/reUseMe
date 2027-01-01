import { mkdir } from 'node:fs/promises'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4179, strictPort: true } })
const studio = new URL('studio/', server.resolvedUrls.local[0]).href
const marker = '<!-- manual source override -->'
const siteName = 'Updated name from Studio'

async function download(page, name) {
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  return Buffer.concat(chunks)
}

async function exportHtml(page) {
  await page.getByRole('button', { name: 'Export ZIP', exact: true }).click()
  await page.getByRole('checkbox', { name: 'I’ve reviewed these warnings.' }).check()
  const zip = await JSZip.loadAsync(await download(page, 'Download ZIP'), { checkCRC32: true })
  const home = Object.values(zip.files).find((entry) => /^[^/]+\/index\.html$/.test(entry.name))
  if (!home) throw new Error('The ZIP did not contain a home page.')
  return home.async('string')
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error))
    await page.goto(studio)
    await page.getByRole('button', { name: 'Code', exact: true }).click()
    const code = page.getByRole('textbox', { name: 'Source editor', exact: true })
    await code.waitFor()
    const original = (await download(page, 'Download file')).toString()
    await code.focus()
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(marker + '\n' + original.replace('<main id="content">',
      '<main id="content">\n<aside style="color: navy">Manual HTML content</aside><script>console.log("example")</script>'))
    await page.getByText('Source override', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Source preview', exact: true }).click()
    const staticPreview = page.frameLocator('iframe[title="Static source preview"]')
    await staticPreview.getByText('Manual HTML content', { exact: true }).waitFor()
    if (await staticPreview.locator('script').count()) throw new Error('The static preview included a script.')
    if (await page.locator('iframe[title="Static source preview"]').getAttribute('sandbox') !== '') throw new Error('The source preview was not fully sandboxed.')
    await page.getByRole('button', { name: 'Source preview', exact: true }).click()
    const single = await download(page, 'Download file')
    if (!single.toString().startsWith(marker)) throw new Error('The edited file download lost the override.')

    await page.getByLabel('Project name', { exact: true }).fill(siteName)
    await page.getByText('Generated changes to review', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Export ZIP', exact: true }).click()
    await page.getByRole('button', { name: 'Review source changes', exact: true }).click()
    await page.getByRole('button', { name: 'Review diff', exact: true }).click()
    await page.getByRole('region', { name: 'Previous vs latest generated' }).getByText(siteName, { exact: false }).first().waitFor()
    await mkdir('test-results', { recursive: true })
    await page.screenshot({ path: 'test-results/source-review.png' })
    await page.getByRole('button', { name: 'Keep override', exact: true }).click()
    const html = await exportHtml(page)
    if (!html.startsWith(marker) || html.includes(siteName)) throw new Error('The ZIP did not preserve the accepted whole-file override.')
    await page.getByRole('button', { name: 'Preview', exact: true }).click()
    await page.waitForFunction((title) => document.querySelector('iframe[title="Website preview"]')?.srcdoc.includes('<title>' + title + '</title>'), siteName)

    const project = await download(page, 'Save project file')
    const reopened = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    reopened.on('pageerror', (error) => errors.push(error))
    await reopened.goto(studio)
    await reopened.getByLabel('Project file', { exact: true }).setInputFiles({
      name: 'blank.siteproject', mimeType: 'application/zip', buffer: project,
    })
    await reopened.getByRole('status').getByText('Project file opened.').waitFor()
    await reopened.getByRole('button', { name: 'Code', exact: true }).click()
    await reopened.locator('.cm-content').getByText(marker, { exact: false }).waitFor()
    await reopened.getByLabel('Export stack', { exact: true }).selectOption('react-js')
    await reopened.locator('.cm-content').getByText('import SiteLayout', { exact: false }).waitFor()
    await reopened.getByLabel('Export stack', { exact: true }).selectOption('html')
    await reopened.locator('.cm-content').getByText(marker, { exact: false }).waitFor()
    await reopened.getByRole('button', { name: 'Use generated', exact: true }).click()
    const regenerated = await exportHtml(reopened)
    if (regenerated.includes(marker) || !regenerated.includes(siteName)) throw new Error('Regeneration did not restore the latest visual version.')
    if (errors.length) throw errors[0]
    console.log('Source editor smoke test passed.')
  } finally {
    await browser.close()
  }
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve))
}
