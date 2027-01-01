import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4181, strictPort: true } })
const address = server.resolvedUrls.local[0]
const button = (page, name) => page.getByRole('button', { name, exact: true })

const origin = 'http://portfolio-export.test'
async function serveZip(page, zip, root) {
  const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', woff2: 'font/woff2' }
  await page.route(origin + '/**', async (route) => {
    const filename = new URL(route.request().url()).pathname.slice(1)
    const file = zip.file(root + filename)
    if (file) await route.fulfill({ contentType: types[filename.split('.').at(-1)] || 'text/plain', body: await file.async('nodebuffer') })
    else await route.fulfill({ status: 404 })
  })
}

async function checkResponsivePages(browser, zip, root, layout) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await serveZip(page, zip, root)
  const pages = layout === 'single' ? ['index.html'] : ['index.html', 'pages/work.html', 'pages/about.html', 'pages/contact.html']
  try {
    for (const [width, mode] of [[1440, 'expanded'], [820, 'dropdown'], [375, 'sidebar'], [320, 'sidebar']]) {
      await page.setViewportSize({ width, height: 900 })
      for (const route of pages) {
        await page.goto(origin + '/' + route)
        await page.locator(`[data-nav-mode="${mode}"]`).waitFor()
        await page.locator('main h1').waitFor()
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `${layout} ${route} overflows at ${width}px`)
        if (mode === 'expanded') {
          await page.getByRole('link', { name: 'Work', exact: true }).waitFor()
        } else {
          assert.ok(await page.getByRole('link', { name: 'Work', exact: true }).isHidden())
          await button(page, 'Open navigation').click()
          await page.getByRole('link', { name: 'Work', exact: true }).waitFor()
          if (mode === 'sidebar') await page.getByRole('dialog', { name: 'Navigation menu' }).waitFor()
          await page.keyboard.press('Escape')
          assert.ok(await page.getByRole('link', { name: 'Work', exact: true }).isHidden())
        }
      }
    }
  } finally { await page.close() }
}

async function checkPublishedForm(browser, zip, root) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const endpoint = 'https://contact.example.test/send'
  let submissions = 0
  await serveZip(page, zip, root)
  await page.route(endpoint, async (route) => {
    assert.equal(route.request().method(), 'POST')
    assert.equal(new URLSearchParams(route.request().postData()).get('name'), 'Sam Taylor')
    await route.fulfill({ status: ++submissions === 1 ? 503 : 200, headers: { 'access-control-allow-origin': origin } })
  })
  try {
    await page.goto(origin + '/index.html')
    assert.ok(await page.getByRole('button', { name: 'Pause rotating roles' }).isHidden())
    await page.getByRole('link', { name: 'Contact', exact: true }).click()
    await page.getByRole('textbox', { name: 'Name' }).fill('Sam Taylor')
    await page.getByRole('textbox', { name: 'Email' }).fill('sam@example.test')
    await page.getByRole('textbox', { name: 'Tell me about your project' }).fill('Testing an exported site.')
    await page.getByRole('button', { name: 'Send message' }).click()
    await page.getByText('The message could not be sent. Please try again or use email.').waitFor()
    await page.getByRole('button', { name: 'Send message' }).click()
    await page.getByText('Thanks for your message.').waitFor()
    assert.equal(submissions, 2)
    assert.equal(await page.getByRole('textbox', { name: 'Name' }).inputValue(), '')
  } finally { await page.close() }
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    for (const layout of ['single', 'multi']) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
      const failures = []
      page.on('pageerror', (issue) => failures.push(issue))
      await page.goto(new URL('studio/', address).href)
      await button(page, 'Templates').click()
      await page.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
      await page.getByRole('button', { name: /^Personal Portfolio/ }).click()
      await page.getByLabel('Portfolio layout').selectOption(layout)
      await button(page, 'Use template').click()
      const site = page.frameLocator('iframe[title="Website preview"]')
      await site.getByRole('heading', { name: /Hi, I.m Alex Morgan/ }).waitFor()
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('nav')
      await addElement(page, 'BTN2', 'navbar-actions')
      await page.getByRole('textbox', { name: 'Button label', exact: true }).fill('Book a call')
      await settings(page, 'Actions').click()
      await page.getByText('Hover', { exact: true }).click()
      await page.getByRole('combobox', { name: 'Hover effect' }).selectOption('lift')
      await page.getByLabel('Hover background color', { exact: true }).fill('#ffeede')
      await page.getByText('Click', { exact: true }).click()
      await page.getByRole('combobox', { name: 'Click action' }).selectOption(layout === 'single' ? 'scroll' : 'link')
      if (layout === 'single') {
        await page.getByText('Set an anchor manually', { exact: true }).click()
        await page.getByRole('textbox', { name: 'Target anchor ID' }).fill('pf-contact')
      } else {
        await page.getByRole('textbox', { name: 'HTTPS link', exact: true }).fill('https://example.test/booking')
        await page.getByRole('checkbox', { name: 'Open in a new tab' }).check()
      }
      await page.getByRole('combobox', { name: 'Click feedback' }).selectOption('pulse')
      const navButton = site.locator('.pf-nav-actions').getByRole('link', { name: 'Book a call' })
      await navButton.hover()
      assert.equal(await navButton.evaluate(async (node) => {
        await Promise.allSettled(node.getAnimations().map((animation) => animation.finished))
        return getComputedStyle(node).backgroundColor
      }), 'rgb(255, 238, 222)')
      if (layout === 'single') {
        await navButton.click()
        await site.locator('#pf-contact:focus').waitFor()
        await site.getByText('Available for projects', { exact: true }).click()
        await settings(page, 'Actions').click()
        await page.getByText('Visibility & advanced', { exact: true }).click()
        await page.getByRole('textbox', { name: 'Anchor ID' }).fill('availability-badge')
        const navId = await navButton.getAttribute('data-studio-element')
        await page.getByRole('combobox', { name: 'Selected element' }).selectOption(navId)
        await addElement(page, 'BTN2', 'left')
        await page.getByRole('textbox', { name: 'Button label', exact: true }).fill('Toggle availability')
        await settings(page, 'Actions').click()
        await page.getByText('Click', { exact: true }).click()
        await page.getByRole('combobox', { name: 'Click action' }).selectOption('toggle')
        await page.getByText('Set an anchor manually', { exact: true }).click()
        await page.getByRole('textbox', { name: 'Target anchor ID' }).fill('availability-badge')
        const toggle = site.locator('.pf-nav-actions').getByRole('button', { name: 'Toggle availability' })
        await toggle.waitFor()
        const placement = site.locator('.pf-nav-actions .element-placement-row')
        assert.equal(await placement.locator('.element-placement-side').textContent(), 'Toggle availability')
        assert.equal(await placement.locator('.element-placement-target').textContent(), 'Book a call')
        assert.ok(await toggle.evaluate((node) => node.getBoundingClientRect().left <
          node.closest('.element-placement-row').querySelector('.element-placement-target a').getBoundingClientRect().left))
        await toggle.click()
        await site.locator('#availability-badge').waitFor({ state: 'hidden' })
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
        await toggle.click()
        await site.locator('#availability-badge').waitFor()
      }
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('navbar-links')
      await settings(page, 'Layout').click()
      await page.getByRole('combobox', { name: 'Horizontal position', exact: true }).selectOption('right')
      await page.getByRole('combobox', { name: 'Vertical position', exact: true }).selectOption('bottom')
      await site.locator('.pf-menu-items > [data-cell-x="right"][data-cell-y="bottom"] > nav').waitFor()
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('nav-about')
      await settings(page, 'Layout').click()
      await page.getByRole('combobox', { name: 'Horizontal position', exact: true }).selectOption('center')
      await page.getByRole('combobox', { name: 'Vertical position', exact: true }).selectOption('top')
      await site.locator('nav[data-position-grid] > [data-cell-x="center"][data-cell-y="top"]').getByRole('link', { name: 'About' }).waitFor()
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('hero-heading')
      await settings(page, 'Layout').click()
      await page.getByText('More sizing options', { exact: true }).click()
      const sizes = page.locator('details').filter({ has: page.getByText('Position & sizing', { exact: true }) })
      const linked = sizes.getByRole('checkbox', { name: 'Use the same position and sizing on all devices' })
      const size = sizes.getByRole('spinbutton', { name: 'Text size (px)', exact: true })
      const horizontal = sizes.getByRole('combobox', { name: 'Horizontal position', exact: true })
      const heading = site.locator('[data-studio-element="hero-heading"]')
      assert.ok(await linked.isChecked())
      await linked.uncheck()
      await size.fill('61')
      await horizontal.selectOption('left')
      await site.locator('[data-desktop-position-x="left"]').waitFor()
      assert.equal(await heading.evaluate((node) => getComputedStyle(node).fontSize), '61px')
      await sizes.getByRole('button', { name: 'Tablet layout', exact: true }).click()
      await sizes.getByRole('spinbutton', { name: 'Text size (px)', exact: true }).fill('52')
      await horizontal.selectOption('center')
      await site.locator('[data-nav-mode="dropdown"]').waitFor()
      await site.locator('[data-tablet-position-x="center"]').waitFor()
      assert.deepEqual(await heading.evaluate((node) => [getComputedStyle(node).fontSize, getComputedStyle(node).justifySelf]), ['52px', 'center'])
      await button(site, 'Open navigation').click()
      await navButton.waitFor()
      await button(site, 'Close navigation').click()
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('hero-heading')
      await settings(page, 'Layout').click()
      const moreSizing = page.getByText('More sizing options', { exact: true })
      if (!(await moreSizing.evaluate((node) => node.parentElement.open))) await moreSizing.click()
      await sizes.getByRole('button', { name: 'Phone layout', exact: true }).click()
      await size.fill('36')
      await horizontal.selectOption('right')
      await site.locator('[data-nav-mode="sidebar"]').waitFor()
      await site.locator('[data-phone-position-x="right"]').waitFor()
      assert.deepEqual(await heading.evaluate((node) => [getComputedStyle(node).fontSize, getComputedStyle(node).justifySelf]), ['36px', 'end'])
      await linked.check()
      await site.locator('[data-studio-element="hero-heading"][data-position-x="left"]:not([data-phone-text-size])').waitFor()
      assert.equal(await heading.evaluate((node) => getComputedStyle(node).fontSize), '61px')
      await linked.uncheck()
      await site.locator('[data-studio-element="hero-heading"][data-phone-text-size]').waitFor()
      assert.equal(await heading.evaluate((node) => getComputedStyle(node).fontSize), '36px')
      await page.getByRole('combobox', { name: 'Selected element' }).selectOption('nav')
      await settings(page, 'Layout').click()
      const phoneMode = page.getByRole('combobox', { name: 'Phone navigation', exact: true })
      await phoneMode.selectOption('expanded')
      await site.locator('[data-nav-mode="expanded"]').waitFor()
      await navButton.waitFor()
      await phoneMode.selectOption('dropdown')
      await site.locator('[data-nav-mode="dropdown"]').waitFor()
      await button(site, 'Open navigation').click()
      await navButton.waitFor()
      await phoneMode.selectOption('sidebar')
      await site.locator('[data-nav-mode="sidebar"]').waitFor()
      await button(site, 'Open navigation').click()
      await site.getByRole('dialog', { name: 'Navigation menu' }).waitFor()
      if (layout === 'single' && process.env.REUSEME_CAPTURE_PORTFOLIO === '1') {
        await mkdir('test-results', { recursive: true })
        await page.locator('.browser').screenshot({ path: 'test-results/portfolio-phone-sidebar.png' })
      }
      await site.locator('.pf-menu-close').click()
      await button(page, 'Desktop').click()
      assert.equal(await site.locator('.pf-arch img').evaluate((image) => image.decode().then(() => image.naturalWidth)), 800)
      await site.getByRole('button', { name: 'Pause rotating roles' }).click()
      await site.getByRole('button', { name: 'Play rotating roles' }).waitFor()
      if (layout === 'single' && process.env.REUSEME_CAPTURE_PORTFOLIO === '1') {
        await mkdir('test-results', { recursive: true })
        await page.screenshot({ path: 'test-results/portfolio-studio.png' })
      }
      await site.locator('.pf-arch img').click()
      await page.getByLabel('Alternative text', { exact: true }).fill('Edited portfolio portrait')
      await site.getByRole('img', { name: 'Edited portfolio portrait' }).waitFor()
      assert.equal(await site.locator('[data-studio-selected]').getAttribute('data-studio-element'), 'hero-image')
      await button(page, 'Pages').click()
      await page.getByRole('combobox', { name: 'Color theme', exact: true }).selectOption('mint')
      await page.getByRole('combobox', { name: 'Anchor scrolling', exact: true }).selectOption('instant')
      await site.locator('body[data-theme="mint"]').waitFor()
      await site.locator('body[data-scroll="instant"]').waitFor()
      await page.getByRole('combobox', { name: 'Anchor scrolling', exact: true }).selectOption('smooth')
      await site.getByRole('link', { name: 'Work', exact: true }).click()
      await site.getByRole('heading', { name: 'Selected work', exact: true }).waitFor()
      await site.locator('.pf-case-trigger').first().click()
      await site.getByText('Problem', { exact: true }).first().waitFor()
      if (layout === 'single') await site.getByRole('button', { name: 'Close details' }).click()
      else await site.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'All projects' }).click()
      await site.getByRole('heading', { name: 'Selected work', exact: true }).click()
      await page.getByRole('textbox', { name: 'Text', exact: true }).fill('My latest work')
      await site.getByRole('heading', { name: 'My latest work' }).waitFor()
      await addElement(page, 'TEXT1', 'section')
      await page.getByRole('textbox', { name: 'Text', exact: true }).fill('This element was inserted in Studio.')
      await site.getByText('This element was inserted in Studio.').waitFor()
      await settings(page, 'Animation').click()
      await page.getByRole('combobox', { name: 'Effect', exact: true }).selectOption('fade')
      await site.locator('[data-element-animation="fade"]').getByText('This element was inserted in Studio.').waitFor()
      await button(page, 'Delete element').click()
      await site.getByText('This element was inserted in Studio.').waitFor({ state: 'detached' })
      await button(page, 'Undo').click()
      await site.getByText('This element was inserted in Studio.').waitFor()
      await button(page, 'Mobile').click()
      const mobile = await site.locator('.pf-work-grid').evaluate((node) => ({
        tracks: getComputedStyle(node).gridTemplateColumns.split(/\s+/).length,
        pageWidth: node.ownerDocument.documentElement.scrollWidth,
      }))
      assert.equal(mobile.tracks, 1)
      assert.ok(mobile.pageWidth <= 375)
      await button(site, 'Open navigation').click()
      await site.getByRole('link', { name: 'Contact', exact: true }).click()
      await site.getByRole('textbox', { name: 'Name' }).fill('Sample entry')
      assert.ok(await site.getByRole('button', { name: 'Send message' }).isDisabled())
      if (layout === 'multi') {
        await site.locator('form.pf-form').getByText('Studio preview. Entries stay in this frame.').click()
        await page.getByLabel('Form HTTPS endpoint', { exact: true }).fill('https://contact.example.test/send')
        assert.ok(await site.getByRole('button', { name: 'Send message' }).isDisabled())
      }
      await button(page, 'Export ZIP').click()
      await page.getByRole('checkbox', { name: /reviewed these warnings/ }).check()
      const pending = page.waitForEvent('download')
      await button(page, 'Download ZIP').click()
      const chunks = []
      for await (const chunk of await (await pending).createReadStream()) chunks.push(chunk)
      const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
      const root = 'alex-morgan-personal-portfolio/'
      const output = await zip.file(root + (layout === 'single' ? 'index.html' : 'pages/work.html')).async('string')
      assert.match(output, /My latest work/)
      assert.match(output, /This element was inserted in Studio./)
      assert.match(output, /<header[\s\S]*Book a call[\s\S]*<\/header>/)
      assert.match(output, /data-click-feedback="pulse"/)
      if (layout === 'single') assert.match(output, /data-cell-x="right" data-cell-y="bottom"/)
      assert.doesNotMatch(output, /data-studio-element/)
      assert.ok(zip.file(root + 'assets/portfolio/cv.txt'))
      await checkResponsivePages(browser, zip, root, layout)
      if (layout === 'multi') await checkPublishedForm(browser, zip, root)
      assert.deepEqual(failures, [])
      await page.close()
    }
    console.log('Personal Portfolio verified in Studio and both HTML ZIP layouts.')
  } finally { await browser.close() }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
