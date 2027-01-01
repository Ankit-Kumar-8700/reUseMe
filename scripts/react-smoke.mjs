import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const npm = process.env.npm_execpath
if (!npm) throw new Error('Run this test through npm.')
const cache = resolve(process.env.npm_config_cache || '.npm-cache')
await mkdir('test-results', { recursive: true })
const output = await mkdtemp(resolve('test-results', 'react-exports-'))
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4176, strictPort: true } })

function runNpm(args, cwd) {
  const result = spawnSync(process.execPath, [npm, ...args], { cwd, stdio: 'inherit' })
  if (result.status !== 0) throw result.error ?? new Error(`npm ${args.join(' ')} failed in ${cwd}`)
}

async function extractZip(bytes, destination) {
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true })
  const roots = new Set(Object.keys(zip.files).map((name) => name.split('/')[0]))
  if (roots.size !== 1) throw new Error('Expected a single project root in the ZIP.')
  const [root] = roots
  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue
    if (!name.startsWith(root + '/')) throw new Error(`Unexpected ZIP path ${name}`)
    const file = resolve(destination, name.slice(root.length + 1))
    if (!file.startsWith(destination + sep)) throw new Error(`Invalid ZIP path ${name}`)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, await entry.async('nodebuffer'))
  }
}

async function download(page) {
  await page.getByRole('button', { name: 'Export ZIP' }).click()
  await page.getByRole('checkbox', { name: 'I’ve reviewed these warnings.' }).check()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download ZIP' }).click()
  const stream = await (await pending).createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}


async function verifyBuild(browser, folder, multi, template = 'blank') {
  const portfolio = template === 'portfolio'
  const resume = template === 'resume'
  const photo = template === 'photography'
  const dev = template === 'developer'
  const creator = template === 'creator'
  const nextTitle = creator ? 'Studio notes' : portfolio ? 'Selected work' : resume ? 'Experience' : photo || dev ? 'Work' : 'Notes'
  const nextPage = creator ? 'posts' : portfolio || photo || dev ? 'work' : resume ? 'experience' : 'notes'
  const dist = resolve(folder, 'dist')
  const html = await readFile(resolve(dist, 'index.html'), 'utf8')
  if (!html.includes(creator ? 'data-component="TST5"' : portfolio || dev ? 'data-component="HERO1"' : resume ? 'data-component="SIDE1"' : photo ? 'data-component="HERO6"' : '<h1>Home</h1>')) throw new Error('Home was not prerendered.')
  if (multi && !new RegExp('<h1[^>]*>' + nextTitle + '</h1>')
    .test(await readFile(resolve(dist, `pages/${nextPage}.html`), 'utf8'))) {
    throw new Error('The second page was not prerendered.')
  }
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error))
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()) && /hydrat|did not match/.test(message.text())) errors.push(new Error(message.text()))
  })
  const domain = 'http://generated-react.test'
  await page.route(`${domain}/**`, async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/favicon.ico') return route.fulfill({ status: 204 })
    const file = resolve(dist, path.replace(/^\/blank\//, ''))
    if (!file.startsWith(dist + sep)) return route.fulfill({ status: 404 })
    const mime = { css: 'text/css', js: 'text/javascript', jpg: 'image/jpeg', webp: 'image/webp', webm: 'video/webm', vtt: 'text/vtt' }
    const contentType = mime[file.split('.').at(-1)] || 'text/html'
    try { return await route.fulfill({ contentType, body: await readFile(file) }) }
    catch { return route.fulfill({ status: 404 }) }
  })
  try {
    await page.goto(`${domain}/blank/index.html`)
    if (photo) {
      await page.locator('.ph-slide.is-active img').evaluate((image) => image.decode())
      await page.getByRole('button', { name: 'Next photograph', exact: true }).click()
      await page.locator('.ph-slide.is-active').getByText(/Portraits/).waitFor()
      await page.getByRole('button', { name: 'Menu', exact: true }).click()
      await page.getByRole('dialog', { name: 'Studio navigation' }).getByRole('link', { name: 'Selected work' }).click()
      await page.getByRole('button', { name: 'Travel', exact: true }).click()
      await page.getByRole('button', { name: 'Enlarge Where land ends' }).click()
      await page.getByRole('dialog', { name: 'Photograph viewer' }).waitFor()
    } else if (dev) {
      await page.getByRole('heading', { name: 'Avery Park' }).waitFor()
      await page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link', { name: 'Projects', exact: true }).click()
      await page.getByRole('button', { name: 'Web apps', exact: true }).click()
      await page.getByRole('img', { name: 'Signal Desk sample interface' }).evaluate((image) => image.decode())
      await page.locator('.dev-project[data-category="Developer tools"]').first().waitFor({ state: 'hidden' })
      await page.locator('.dev-project[data-category="Web apps"]').getByRole('link', { name: 'Project details', exact: true }).click()
      await page.getByRole('heading', { name: 'Signal Desk', level: 1 }).waitFor()
      await page.getByRole('navigation', { name: 'Portfolio' }).getByRole('link', { name: 'Notes', exact: true }).click()
      await page.getByRole('link', { name: 'Read article', exact: true }).first().click()
      await page.getByRole('heading', { name: 'Designing for empty states', level: 1 }).waitFor()
    } else if (creator) {
      await page.getByRole('heading', { name: 'Mika Chen', level: 1 }).waitFor()
      await page.getByRole('button', { name: 'Play A little desk reset', exact: true }).click()
      const dialog = page.getByRole('dialog', { name: 'A little desk reset' })
      await dialog.waitFor()
      await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      await page.getByRole('navigation', { name: 'Creator navigation' }).getByRole('link', { name: 'Latest', exact: true }).click()
      await page.getByRole('link', { name: 'Read post', exact: true }).first().click()
      await page.getByRole('heading', { name: 'A little desk reset', level: 1 }).waitFor()
    } else {
      await page.getByRole('heading', { name: portfolio ? /Hi, I.m Alex Morgan/ : resume ? 'Summary' : 'Home' }).waitFor()
    }
    if (portfolio) {
      await page.getByRole('button', { name: 'Pause rotating roles' }).click()
      await page.getByRole('button', { name: 'Play rotating roles' }).waitFor()
      await page.locator('.pf-arch img').evaluate((image) => image.decode())
    }
    if (multi && !photo && !dev && !creator) {
      await page.getByRole('link', { name: portfolio ? 'Work' : nextTitle, exact: true }).click()
      await page.getByRole('heading', { name: nextTitle, exact: true }).waitFor()
    }
    if (resume) {
      await page.getByText('Associate designer', { exact: true }).click()
      await page.getByText('Supported identity and accessibility reviews.').waitFor()
      await page.getByRole('link', { name: 'Download résumé' }).waitFor()
    }
    if (portfolio) {
      await page.setViewportSize({ width: 375, height: 800 })
      await page.getByRole('button', { name: 'Open navigation', exact: true }).click()
      const drawer = page.getByRole('dialog', { name: 'Navigation menu' })
      await drawer.getByRole('link', { name: 'Contact', exact: true }).waitFor()
      await page.keyboard.press('Escape')
      await drawer.waitFor({ state: 'hidden' })
    }
    if (errors.length) throw errors[0]
  } finally { await page.close() }
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    const editor = await browser.newPage()
    await editor.goto(new URL('studio/', server.resolvedUrls.local[0]).href)
    for (const multi of [false, true]) {
      if (multi) {
        await editor.getByRole('button', { name: 'Pages', exact: true }).click()
        await editor.getByRole('button', { name: 'Add page', exact: true }).click()
        await editor.getByLabel('Page title', { exact: true }).fill('Notes')
        await editor.getByLabel('Page slug', { exact: true }).fill('notes')
      }
      for (const stack of ['react-js', 'react-ts']) {
        await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
        const folder = resolve(output, `${stack}-${multi ? 'multi' : 'single'}`)
        await extractZip(await download(editor), folder)
        runNpm(['ci', '--no-audit', '--no-fund', '--prefer-offline', '--cache', cache], folder)
        runNpm(['run', 'build'], folder)
        await verifyBuild(browser, folder, multi)
        console.log(`Verified ${stack} ${multi ? 'multipage' : 'single-page'} blank export.`)
      }
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Personal Portfolio/ }).click()
    await editor.getByLabel('Portfolio layout').selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['react-js', 'react-ts']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = resolve(output, `${stack}-portfolio`)
      await extractZip(await download(editor), folder)
      runNpm(['ci', '--no-audit', '--no-fund', '--prefer-offline', '--cache', cache], folder)
      runNpm(['run', 'build'], folder)
      await verifyBuild(browser, folder, true, 'portfolio')
      console.log(`Verified ${stack} Personal Portfolio export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Résumé \/ CV/ }).click()
    await editor.getByRole('combobox', { name: 'Résumé layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['react-js', 'react-ts']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = resolve(output, `${stack}-resume`)
      await extractZip(await download(editor), folder)
      runNpm(['ci', '--no-audit', '--no-fund', '--prefer-offline', '--cache', cache], folder)
      runNpm(['run', 'build'], folder)
      await verifyBuild(browser, folder, true, 'resume')
      console.log(`Verified ${stack} Résumé export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Photography Studio/ }).click()
    await editor.getByRole('combobox', { name: 'Photography layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['react-js', 'react-ts']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = resolve(output, `${stack}-photography`)
      await extractZip(await download(editor), folder)
      runNpm(['ci', '--no-audit', '--no-fund', '--prefer-offline', '--cache', cache], folder)
      runNpm(['run', 'build'], folder)
      await verifyBuild(browser, folder, true, 'photography')
      console.log(`Verified ${stack} Photography Studio export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Developer Portfolio/ }).click()
    await editor.getByRole('combobox', { name: 'Developer layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['react-js', 'react-ts']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = resolve(output, `${stack}-developer`)
      await extractZip(await download(editor), folder)
      runNpm(['ci', '--no-audit', '--no-fund', '--prefer-offline', '--cache', cache], folder)
      runNpm(['run', 'build'], folder)
      await verifyBuild(browser, folder, true, 'developer')
      console.log(`Verified ${stack} Developer Portfolio export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Creator Link Page/ }).click()
    await editor.getByRole('combobox', { name: 'Creator layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['react-js', 'react-ts']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = resolve(output, `${stack}-creator`)
      await extractZip(await download(editor), folder)
      runNpm(['ci', '--no-audit', '--no-fund', '--prefer-offline', '--cache', cache], folder)
      runNpm(['run', 'build'], folder)
      await verifyBuild(browser, folder, true, 'creator')
      console.log(`Verified ${stack} Creator Link Page export.`)
    }
  } finally { await browser.close() }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)) }
