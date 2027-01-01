import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4189, strictPort: true } })
const address = new URL('studio/', server.resolvedUrls.local[0]).href
const target = 'http://developer-export.test'
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', woff2: 'font/woff2' }
const button = (scope, name) => scope.getByRole('button', { name, exact: true })

async function openTemplate(browser, layout) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(12000)
  await page.goto(address)
  await button(page, 'Templates').click()
  await page.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
  await page.getByRole('button', { name: /^Developer Portfolio/ }).click()
  await page.getByRole('combobox', { name: 'Developer layout' }).selectOption(layout)
  await button(page, 'Use template').click()
  return { page, site: page.frameLocator('iframe[title="Website preview"]') }
}

async function zipFromStudio(page) {
  await button(page, 'Export ZIP').click()
  await page.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
  const pending = page.waitForEvent('download')
  await button(page, 'Download ZIP').click()
  const chunks = []
  for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
  return JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
}

async function checkExport(browser, zip, multi) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  const root = Object.keys(zip.files).find((path) => zip.files[path].dir && path.split('/').length === 2)
  let message
  await page.route('https://form.example.test/contact', async (route) => {
    message = new URLSearchParams(route.request().postData())
    await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: 'OK' })
  })
  await page.route(target + '/**', async (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    const file = zip.file(root + path)
    await route.fulfill(file ? { contentType: mime[path.split('.').at(-1)] ?? 'text/plain', body: await file.async('nodebuffer') } : { status: 404 })
  })
  try {
    for (const width of [1440, 820, 375, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const pages = ['index.html', 'pages/work.html', 'pages/notes.html', 'pages/contact.html',
        ...['signal', 'schema', 'workbench'].map((name) => `pages/project-${name}.html`),
        ...['empty', 'api', 'logs'].map((name) => `pages/article-${name}.html`)]
      for (const path of multi ? pages : ['index.html']) {
        await page.goto(target + '/' + path)
        assert.equal(await page.locator('main h1').count(), 1)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} overflows at ${width}px`)
      }
    }
    await page.goto(target + '/index.html')
    const title = page.getByRole('heading', { name: 'Avery Park' })
    await title.waitFor()
    assert.match(await title.evaluate((node) => getComputedStyle(node).fontFamily), /JetBrains Mono/)
    const terminal = page.getByLabel('Terminal transcript')
    assert.ok(await terminal.evaluate((node) => node.scrollWidth > node.clientWidth))
    if (!multi) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.goto(target + '/index.html')
      await page.locator('[data-dev-typing-phase=holding]').waitFor()
      await page.locator('[data-dev-typing-phase=deleting]').waitFor()
      await page.locator('[data-dev-typing-phase=typing] [data-dev-stream]').getByText(/focus/).waitFor()
      await button(page, 'Pause typing').click()
      await page.locator('[data-dev-typing-active]').waitFor({ state: 'detached' })
      await page.getByLabel('Terminal transcript').getByText('Open to select collaborations').waitFor()
      await button(page, 'Resume typing').click()
      await page.locator('[data-dev-typing-active]').waitFor()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.locator('[data-dev-typing-active]').waitFor({ state: 'detached' })
    }
    const trigger = button(page, 'Menu')
    const nav = page.getByRole('navigation', { name: 'Portfolio' })
    if (multi) {
      assert.ok(await trigger.isHidden())
      await nav.getByRole('link', { name: 'Projects', exact: true }).waitFor()
    } else {
      await trigger.click()
      const drawer = page.getByRole('dialog', { name: 'Portfolio menu' })
      assert.equal((await drawer.boundingBox()).x, 0)
      await page.keyboard.press('Escape')
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
      await page.setViewportSize({ width: 820, height: 900 })
      await page.locator('.dev-nav[data-nav-mode="dropdown"]').waitFor()
      await trigger.click()
      await nav.getByRole('link', { name: 'Projects', exact: true }).waitFor()
      assert.equal(await page.getByRole('dialog', { name: 'Portfolio menu' }).count(), 0)
    }
    await nav.getByRole('link', { name: 'Projects', exact: true }).click()
    const gallery = page.locator('.ph-gallery')
    await gallery.getByRole('heading', { name: 'Selected projects' }).waitFor()
    await button(gallery, 'Web apps').click()
    assert.equal(await gallery.locator('[data-ph-item]:visible').count(), 1)
    await gallery.getByRole('heading', { name: 'Signal Console' }).waitFor()
    await gallery.getByRole('img', { name: 'Signal Desk sample interface' }).evaluate((node) => node.decode())
    const project = gallery.locator('.dev-project:visible')
    assert.equal(await project.locator('.dev-project-image').evaluate((node) => getComputedStyle(node).aspectRatio), '4 / 3')
    assert.equal(await project.locator('img').evaluate((node) => getComputedStyle(node).objectFit), 'contain')
    if (multi) {
      await project.getByRole('link', { name: 'Project details' }).click()
      await page.getByRole('heading', { name: 'Signal Desk', level: 1 }).waitFor()
      await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Projects', exact: true }).click()
      await page.getByRole('heading', { name: 'Selected projects' }).waitFor()
      await page.getByRole('link', { name: 'Notes', exact: true }).first().click()
      const note = page.locator('.dev-note').first()
      assert.equal(await note.locator('.dev-note-image').evaluate((node) => getComputedStyle(node).aspectRatio), '1 / 1')
      await note.getByRole('link', { name: 'Read article' }).click()
      await page.getByRole('heading', { name: 'Designing for empty states', level: 1 }).waitFor()
      await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Notes', exact: true }).click()
      await page.getByRole('heading', { name: 'Latest notes' }).waitFor()
      await page.goto(target + '/pages/contact.html')
    } else {
      const open = project.getByRole('button', { name: 'Project details' })
      await open.click()
      const dialog = page.getByRole('dialog', { name: 'Signal Console' })
      await dialog.getByText(/The overview groups checks/).waitFor()
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(await open.evaluate((element) => element === document.activeElement), true)
      await page.locator('.dev-note').first().getByRole('button', { name: 'Read article' }).click()
      const article = page.getByRole('dialog', { name: 'Designing for empty states' })
      await article.getByText(/An empty list can mean/).waitFor()
      await article.getByRole('button', { name: 'Close details' }).click()
    }
    await button(page, 'Copy email').click()
    await page.locator('.dev-contact-copy [role=status]').getByText(/Email (selected|copied)/).waitFor()
    if (multi) {
      await page.getByLabel('Name', { exact: true }).fill('Sample visitor')
      await page.getByLabel('Email', { exact: true }).fill('visitor@example.test')
      await page.getByLabel('Message', { exact: true }).fill('Example inquiry')
      await button(page, 'Send message').click()
      await page.locator('[data-ph-form-status]').getByText('Thanks for your message.').waitFor()
      assert.equal(message?.get('message'), 'Example inquiry')
    } else {
      assert.ok(await button(page, 'Send message').isDisabled())
    }
    assert.deepEqual(errors, [])
    if (!multi && process.env.REUSEME_CAPTURE_DEVELOPER === '1') {
      await mkdir('test-results', { recursive: true })
      await page.setViewportSize({ width: 375, height: 900 })
      await page.goto(target + '/index.html')
      await page.screenshot({ path: 'test-results/developer-phone.png' })
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.screenshot({ path: 'test-results/developer-desktop.png' })
    }
  } finally { await page.close() }
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    for (const layout of ['single', 'multi']) {
      const { page, site } = await openTemplate(browser, layout)
      await site.locator('.dev-terminal figcaption').click()
      const lines = page.getByRole('textbox', { name: /^Terminal lines/ })
      const original = await lines.inputValue()
      await lines.fill('$ run preview --target local --format readable --diagnostics enabled --output terminal\nPreview ready')
      await site.getByText('Preview ready', { exact: true }).waitFor()
      await lines.fill(original)
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('developer-navigation')
      await settings(page, 'Layout').click()
      await page.getByRole('combobox', { name: 'Tablet navigation' }).selectOption('dropdown')
      await page.getByRole('combobox', { name: 'Phone navigation' }).selectOption(layout === 'multi' ? 'expanded' : 'sidebar')
      await page.getByRole('combobox', { name: 'Drawer side' }).selectOption('left')
      if (layout === 'multi') await site.getByRole('navigation', { name: 'Portfolio' }).getByRole('link', { name: 'Projects', exact: true }).click()
      await site.getByRole('heading', { name: 'Signal Desk' }).click()
      await page.getByRole('complementary', { name: 'Website editor' }).getByRole('textbox', { name: 'Project name', exact: true }).fill('Signal Console')
      await site.getByRole('heading', { name: 'Signal Console' }).waitFor()
      await settings(page, 'Style').click()
      await page.getByRole('combobox', { name: 'Image fit' }).selectOption('contain')
      await page.getByRole('combobox', { name: 'Aspect ratio' }).selectOption('4/3')
      if (layout === 'multi') {
        await site.getByRole('navigation', { name: 'Portfolio' }).getByRole('link', { name: 'Notes', exact: true }).click()
        await site.getByRole('heading', { name: 'Designing for empty states' }).click()
        await settings(page, 'Style').click()
        await page.getByRole('combobox', { name: 'Aspect ratio' }).selectOption('1/1')
        await site.getByRole('navigation', { name: 'Portfolio' }).getByRole('link', { name: 'Contact', exact: true }).click()
        await site.getByRole('heading', { name: 'Get in touch' }).click()
        await page.getByRole('textbox', { name: 'Form HTTPS endpoint' }).fill('https://form.example.test/contact')
      }
      await checkExport(browser, await zipFromStudio(page), layout === 'multi')
      await page.close()
    }
    const { page, site } = await openTemplate(browser, 'empty')
    const selected = page.getByRole('combobox', { name: 'Selected element' })
    for (const kind of ['NAV1','HERO1','TEXT5','GRID1','OVR6','GRID5','CARD12','INFO3','INFO4','CARD9','FORM1','FOOT2']) {
      await addElement(page, kind)
      const id = await selected.inputValue()
      await site.locator(`[data-studio-element="${id}"][data-component="${kind}"]`).waitFor({ state: 'attached' })
    }
    await addElement(page, 'HERO1')
    await site.locator('.dev-hero').nth(1).waitFor()
    assert.equal(await site.locator('main h1').count(), 1)
    await page.close()
    console.log('Developer Portfolio elements, responsive layouts, editing, and standalone HTML verified.')
  } finally { await browser.close() }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
