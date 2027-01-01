import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const studioUrl = new URL('studio/', studio.resolvedUrls.local[0]).href
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const types = { html: 'text/html', js: 'application/javascript', css: 'text/css', jpg: 'image/jpeg', ttf: 'font/ttf' }
let files = new Map()
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const file = files.get(path)
  if (!file) return response.writeHead(404).end()
  response.setHeader('Content-Type', types[path.split('.').at(-1)] ?? 'application/octet-stream')
  response.end(await file.async('nodebuffer'))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

try {
  for (const template of ['Personal Portfolio', 'Résumé / CV', 'Photography Studio', 'Developer Portfolio', 'Creator Link Page']) {
    const editor = await browser.newPage({ viewport: { width: 1500, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    editor.on('pageerror', (error) => errors.push(error.message))
    await editor.goto(studioUrl)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Portfolio and personal').click()
    await picker.getByRole('button', { name: new RegExp('^' + template) }).click()
    await button(picker, 'Use template').click()
    const canvas = editor.frameLocator('iframe[title="Website preview"]')
    const heading = await canvas.locator('main h1').first().innerText()

    await button(editor, 'All elements').click()
    await addElement(editor, 'INFO19')
    const schedule = canvas.locator('[data-shared-catalog] [data-component=INFO19]')
    await schedule.getByRole('tab', { name: /Monday/ }).waitFor()
    await settings(editor, 'Content').click()
    await editor.getByLabel('Schedule time zone', { exact: true }).fill('UTC')
    await canvas.locator('[data-component=INFO19][data-schedule-zone=UTC]').waitFor()
    await settings(editor, 'Animation').click()
    await editor.getByRole('combobox', { name: 'Effect', exact: true }).selectOption('bounce')
    await canvas.locator('[data-component=INFO19][data-element-animation=bounce]').waitFor()
    assert.equal(await canvas.locator('main h1').first().innerText(), heading)
    await button(editor, 'Template elements').click()
    assert.equal(await button(editor, 'Template elements').getAttribute('aria-pressed'), 'true')
    await schedule.locator('h2').click()
    assert.equal(await button(editor, 'All elements').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(errors, [])

    if (template === 'Personal Portfolio') {
      await button(editor, 'Export ZIP').click()
      const warnings = editor.getByRole('checkbox', { name: /reviewed these warnings/ })
      if (await warnings.count()) await warnings.check()
      const [download] = await Promise.all([editor.waitForEvent('download'), button(editor, 'Download ZIP').click()])
      const chunks = []
      for await (const chunk of await download.createReadStream()) chunks.push(chunk)
      const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
      files = new Map(Object.values(zip.files).filter((file) => !file.dir)
        .map((file) => [file.name.split('/').slice(1).join('/'), file]))

      const exported = await browser.newPage()
      const exportErrors = []
      exported.on('pageerror', (error) => exportErrors.push(error.message))
      await exported.goto('http://127.0.0.1:' + server.address().port)
      assert.equal(await exported.locator('main h1').first().innerText(), heading)
      const monday = exported.getByRole('tab', { name: /Monday/ })
      await monday.click()
      await monday.press('ArrowRight')
      assert.equal(await exported.getByRole('tab', { name: /Tuesday/ }).getAttribute('aria-selected'), 'true')
      assert.deepEqual(exportErrors, [])
      await exported.close()
    }
    await editor.close()
    console.log(`${template} accepts editable elements from the shared library.`)
  }
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
  await new Promise((resolve) => studio.httpServer.close(resolve))
}
