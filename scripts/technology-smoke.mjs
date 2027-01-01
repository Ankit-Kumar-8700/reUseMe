import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { addElement, settings } from './studio-controls.mjs'

const studio = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
const url = new URL('studio/', studio.resolvedUrls.local[0]).href
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const select = (scope, label) => scope.locator('label').filter({ hasText: label }).locator('select')

try {
  const editor = await browser.newPage({ viewport: { width: 1480, height: 920 }, reducedMotion: 'reduce' })
  const canvas = editor.frameLocator('iframe[title="Website preview"]')
  const selected = editor.getByLabel('Selected element', { exact: true })
  const selectElement = async (element) => selected.selectOption(await element.getAttribute('data-studio-element'))
  for (const { name, palette } of [
    { name: /^SaaS Landing/, palette: 'saas' },
    { name: /^Product Launch/, palette: 'launch' },
    { name: /^Mobile App/, palette: 'mobile-app' },
    { name: /^Developer Tool and Docs/, palette: 'developer-tool' },
    { name: /^Waitlist \/ Coming Soon/, palette: 'waitlist' },
  ]) {
    await editor.goto(url)
    await button(editor, 'Templates').click()
    const picker = editor.getByRole('dialog', { name: 'Start with a template' })
    await button(picker, 'Technology and apps').click()
    await picker.getByRole('button', { name }).click()
    await button(picker, 'Use template').click()
    const body = canvas.locator('body[data-builder-style="' + palette + '"]')
    await body.waitFor({ state: 'attached' })
    await button(editor, 'Pages').click()
    await editor.getByText('Site appearance', { exact: true }).click()
    const spacing = select(editor, /^Site section spacing/)
    const typeScale = select(editor, /^Type scale/)
    const measures = (node) => ({
      gap: getComputedStyle(node.querySelector('main .builder-block + .builder-block')).marginBlockStart,
      title: getComputedStyle(node.querySelector('main h1')).fontSize,
    })
    const standard = await body.evaluate(measures)
    await spacing.selectOption('compact')
    await typeScale.selectOption('compact')
    const compact = await canvas.locator('body[data-spacing=compact][data-builder-type-scale=compact]').evaluate(measures)
    await spacing.selectOption('spacious')
    await typeScale.selectOption('large')
    const spacious = await canvas.locator('body[data-spacing=spacious][data-builder-type-scale=large]').evaluate(measures)
    assert.ok(parseFloat(compact.gap) < parseFloat(standard.gap) && parseFloat(standard.gap) < parseFloat(spacious.gap), palette)
    assert.ok(parseFloat(compact.title) < parseFloat(standard.title) && parseFloat(standard.title) < parseFloat(spacious.title), palette)

    if (palette === 'launch') {
      await button(editor, 'Elements').click()
      const finish = canvas.locator('.builder-finish-frame[data-finish-filter=silver] figure')
      await selectElement(finish)
      await settings(editor, 'Style').click()
      await editor.getByText('Image appearance', { exact: true }).click()
      await select(editor, /^Image filter/).selectOption('vivid')
      const edited = canvas.locator('.builder-finish-frame[data-finish-filter=silver] [data-image-filter=vivid] img')
      assert.match(await edited.evaluate((img) => getComputedStyle(img).filter), /saturate\(1\.5\).*brightness\(1\.75\)/)
    }
    if (palette === 'developer-tool') {
      await button(editor, 'Elements').click()
      const tree = canvas.locator('[data-docs-tree]')
      const contents = canvas.locator('[data-docs-contents]')
      const layout = canvas.locator('.builder-docs-layout')
      const columns = () => layout.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length)
      assert.equal(await columns(), 3)
      await selectElement(tree)
      await settings(editor, 'Content').click()
      await editor.getByLabel('Collapse at widths up to (px)').fill('1200')
      await canvas.locator('[data-docs-tree][data-docs-breakpoint="1200"]:not([data-docs-inline])').waitFor({ state: 'attached' })
      assert.equal(await columns(), 1)
      await selectElement(tree)
      await settings(editor, 'Content').click()
      await editor.getByLabel('Collapse at widths up to (px)').fill('899')
      await canvas.locator('[data-docs-tree][data-docs-inline]').waitFor({ state: 'attached' })
      await selectElement(contents)
      await settings(editor, 'Content').click()
      await editor.getByLabel('Collapse at widths up to (px)').fill('1200')
      await canvas.locator('[data-docs-contents][data-docs-contents-mobile]').waitFor({ state: 'attached' })
      assert.equal(await columns(), 1)
    }
  }

  await editor.goto(url)
  // Build the main interactive pieces through the regular element library on one Blank page.
  for (const [root, child, selector] of [
    ['HERO3', 'HEAD4', '.builder-product-stage [data-component=HEAD4]'],
    ['GRID10', 'IMG5', '[data-component=GRID10] [data-component=IMG5]'],
    ['CAR3', 'IMG9', '[data-component=CAR3] [data-component=IMG9]'],
    ['PAGE2', 'CARD4', '[data-component=PAGE2] [data-component=CARD4]'],
    ['HERO10', 'CARD12', '[data-component=HERO10] [data-component=CARD12]'],
  ]) {
    await addElement(editor, root)
    const parent = canvas.locator('[data-component="' + root + '"]').first()
    await selectElement(parent)
    await addElement(editor, child, 'inside')
    await canvas.locator(selector).last().waitFor({ state: 'attached' })
  }
  await selectElement(canvas.locator('[data-component=HERO3]'))
  await settings(editor, 'Content').click()
  await editor.getByLabel('Frame the image as a browser window').check()
  await canvas.locator('[data-component=HERO3] .builder-stage-browser').waitFor({ state: 'attached' })
  await selectElement(canvas.locator('[data-component=GRID10]'))
  await settings(editor, 'Content').click()
  await editor.getByLabel(/Pin.*image|pinned product/i).check()
  await canvas.locator('[data-component=GRID10][data-pinned-story]').waitFor({ state: 'attached' })
  await selectElement(canvas.locator('[data-component=CAR3] [data-component=IMG9]'))
  await settings(editor, 'Animation').click()
  await editor.getByLabel('Float the device', { exact: true }).check()
  await canvas.locator('[data-component=CAR3] [data-device-float=true]').waitFor({ state: 'attached' })
  const previewCard = canvas.locator('[data-component=HERO10] [data-component=CARD12]')
  await selectElement(previewCard)
  await settings(editor, 'Content').click()
  await editor.getByLabel('Waitlist teaser artwork', { exact: true }).selectOption('inbox')
  await editor.getByLabel('Teaser blur (px)', { exact: true }).fill('6')
  await previewCard.locator('img[alt="Sample workspace inbox"]').waitFor({ state: 'attached' })
  await canvas.locator('[data-component=HERO10] [data-waitlist-teaser]').waitFor({ state: 'attached' })
  await selectElement(canvas.locator('[data-component=PAGE2] [data-component=CARD4]').last())
  await settings(editor, 'Content').click()
  await editor.getByLabel('Documentation thumbnail', { exact: true }).selectOption('docs')
  await canvas.locator('[data-component=PAGE2] [data-component=CARD4] img').waitFor({ state: 'attached' })
  console.log('Technology templates honor spacing and type scale, and their elements can be composed in Blank.')
} finally {
  await browser.close()
  await new Promise((done) => studio.httpServer.close(done))
}
