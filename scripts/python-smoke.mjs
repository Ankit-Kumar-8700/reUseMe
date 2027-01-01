import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { dirname, join, resolve, sep } from 'node:path'
import JSZip from 'jszip'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const python = process.env.PYTHON_BIN || 'python'
const windows = process.platform === 'win32'
const bin = windows ? 'Scripts' : 'bin'
const editorServer = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4178, strictPort: true } })
await mkdir('test-results', { recursive: true })
const workspace = await mkdtemp(resolve('test-results', 'python-exports-'))

async function bounded(promise, label, timeout = 12000) {
  let timer
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Timed out during ${label}.`)), timeout)
    })])
  } finally {
    clearTimeout(timer)
  }
}

function run(executable, args, cwd) {
  const result = spawnSync(executable, args, { cwd, stdio: 'inherit' })
  if (result.status !== 0) throw result.error ?? new Error(`Command failed: ${executable} ${args.join(' ')}`)
}

async function download(editor, destination) {
  await editor.getByRole('button', { name: 'Export ZIP' }).click()
  await editor.getByRole('checkbox', { name: 'I’ve reviewed these warnings.' }).check()
  const pending = editor.waitForEvent('download')
  await editor.getByRole('button', { name: 'Download ZIP' }).click()
  const stream = await (await pending).createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  const zip = await JSZip.loadAsync(Buffer.concat(chunks), { checkCRC32: true })
  const roots = new Set(Object.keys(zip.files).map((name) => name.split('/')[0]))
  if (roots.size !== 1) throw new Error('Expected one project directory.')
  const [root] = roots
  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue
    const file = resolve(destination, name.slice(root.length + 1))
    if (!file.startsWith(destination + sep)) throw new Error('Unexpected ZIP path.')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, await entry.async('nodebuffer'))
  }
}

function venvFor(stack, project) {
  const installed = stack === 'flask' ? process.env.PYTHON_TEST_FLASK : process.env.PYTHON_TEST_FASTAPI
  if (installed) return resolve(installed)
  const venv = join(workspace, `${stack}-venv`)
  run(python, ['-m', 'venv', venv], workspace)
  const interpreter = join(venv, bin, windows ? 'python.exe' : 'python')
  run(interpreter, ['-m', 'pip', 'install', '--disable-pip-version-check', '--cache-dir',
    resolve('test-results', 'python-package-cache'), '-r', 'requirements.txt'], project)
  return interpreter
}

async function ready(url, child, readOutput) {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (child.exitCode !== null) throw new Error(readOutput())
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(450) })).ok) return
    } catch { /* The server may still be starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Server did not start. ${readOutput()}`)
}


async function availablePort() {
  const server = createServer()
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close((error) => error ? reject(error) : resolve(port))
    })
  })
}

async function verify(browser, project, interpreter, stack, multi, template = 'blank') {
  const portfolio = template === 'portfolio'
  const resume = template === 'resume'
  const photo = template === 'photography'
  const dev = template === 'developer'
  const creator = template === 'creator'
  const port = await availablePort()
  const origin = `http://127.0.0.1:${port}`
  const args = stack === 'flask' ? ['-m', 'waitress', `--listen=127.0.0.1:${port}`, 'app:app'] :
    ['-m', 'uvicorn', 'app:app', '--host', '127.0.0.1', '--port', String(port)]
  const child = spawn(interpreter, args, { cwd: project, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, SITE_FORM_SECRET: randomBytes(32).toString('hex') } })
  const stopped = new Promise((resolve, reject) => { child.once('exit', resolve); child.once('error', reject) })
  let output = ''
  child.stdout.on('data', (data) => { output += data })
  child.stderr.on('data', (data) => { output += data })
  const page = await browser.newPage()
  try {
    await ready(origin, child, () => output)
    await page.goto(origin)
    if (template === 'local-features') {
      const demoPassword = page.getByLabel('Example password', { exact: false })
      await demoPassword.fill('synthetic-example')
      await page.getByRole('button', { name: 'Validate demo', exact: true }).click()
      await page.getByText('Demo validated.', { exact: true }).waitFor()
      if (await demoPassword.inputValue()) throw new Error('The form retained a password after submission.')
      if ((await page.content()).includes('synthetic-example') || page.url().includes('synthetic-example')) {
        throw new Error('A submitted password appears in the page or URL.')
      }
      await page.getByText('Page 1 of 2', { exact: true }).waitFor()
      if (await page.getByRole('heading', { name: 'Third result', exact: true }).count()) throw new Error('The initial response contains a card from the next page.')
      await page.getByRole('link', { name: 'Next page', exact: true }).click()
      await page.getByText('Page 2 of 2', { exact: true }).waitFor()
      await page.getByRole('heading', { name: 'Third result', exact: true }).waitFor()
      if ((await fetch(origin + '/_reuseme/forms/demo-form', { method: 'POST' })).status !== 403) throw new Error('A protected form accepted an unverified request.')
      if (output.includes('synthetic-example')) throw new Error('The server logged a submitted credential.')
      run(interpreter, ['-c', [
        'import os',
        'from unittest.mock import patch',
        'from site_app.form_handlers import request_origin, rate_allowed',
        'os.environ["SITE_PUBLIC_ORIGIN"] = "https://example.test"',
        'assert request_origin("https://example.test/form", "192.0.2.10") == "https://example.test"',
        'assert request_origin("http://example.test/form", "192.0.2.10") is None',
        'assert request_origin("https://other.test/form", "192.0.2.10") is None',
        'assert request_origin("http://localhost/form", "127.0.0.1") == "http://localhost"',
        'with patch("site_app.form_handlers.time.monotonic", return_value=600):',
        '    assert all(rate_allowed("192.0.2.10") for _ in range(12))',
        '    assert not rate_allowed("192.0.2.10")',
      ].join('\n')], project)
    } else if (photo) {
      await page.locator('.ph-slide.is-active img').evaluate((image) => image.decode())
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
      await page.getByRole('link', { name: portfolio ? 'Work' : resume ? 'Experience' : 'Notes', exact: true }).click()
      await page.getByRole('heading', { name: portfolio ? 'Selected work' : resume ? 'Experience' : 'Notes', exact: true }).waitFor()
    }
    if (resume) {
      await page.getByText('Associate designer', { exact: true }).click()
      await page.getByText('Supported identity and accessibility reviews.').waitFor()
      if (!(await fetch(`${origin}/static/assets/resume/resume.html`, { signal: AbortSignal.timeout(5000) })).ok) throw new Error('Printable résumé is missing.')
    }
    if (portfolio) {
      await page.setViewportSize({ width: 375, height: 800 })
      await page.getByRole('button', { name: 'Open navigation', exact: true }).click()
      const drawer = page.getByRole('dialog', { name: 'Navigation menu' })
      await drawer.getByRole('link', { name: 'Contact', exact: true }).waitFor()
      await page.keyboard.press('Escape')
      await drawer.waitFor({ state: 'hidden' })
    }
    if (!(await fetch(`${origin}/static/styles/site.css`, { signal: AbortSignal.timeout(5000) })).ok) throw new Error('The static stylesheet is missing.')
    if ((await fetch(`${origin}/missing`, { signal: AbortSignal.timeout(5000) })).status !== 404) throw new Error('The missing page did not return 404.')
  } catch (error) {
    console.error(output)
    throw error
  } finally {
    try { await bounded(page.close(), 'closing the page') }
    finally {
      if (child.exitCode === null && child.pid) {
        if (windows) spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', timeout: 7000 })
        if (child.exitCode === null) child.kill()
      }
      await bounded(stopped, 'stopping the verification server')
      child.stdout.destroy()
      child.stderr.destroy()
    }
  }
}

try {
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined })
  try {
    const editor = await browser.newPage()
    await editor.goto(new URL('studio/', editorServer.resolvedUrls.local[0]).href)
    const interpreters = new Map()
    for (const multi of [false, true]) {
      if (multi) {
        await editor.getByRole('button', { name: 'Pages', exact: true }).click()
        await editor.getByRole('button', { name: 'Add page', exact: true }).click()
        await editor.getByLabel('Page title', { exact: true }).fill('Notes')
        await editor.getByLabel('Page slug', { exact: true }).fill('notes')
      }
      for (const stack of ['flask', 'fastapi']) {
        await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
        const folder = join(workspace, `${stack}-${multi ? 'multi' : 'single'}`)
        await download(editor, folder)
        if (!interpreters.has(stack)) interpreters.set(stack, venvFor(stack, folder))
        await verify(browser, folder, interpreters.get(stack), stack, multi)
        console.log(`Verified ${stack} ${multi ? 'multipage' : 'single-page'} blank export.`)
      }
    }
    const localProject = new JSZip()
    localProject.file('project.json', JSON.stringify({ format: 'reuseme/siteproject/2', images: [], project: {
      version: 9, name: 'Local features', title: 'Local features', description: 'Bundled Python controls', stack: 'html', siteUrl: '', sourceOverrides: [], templates: [],
      layout: { home: 'home', pages: [{ id: 'home', title: 'Home', slug: 'home', description: '', inNavigation: true }] },
      builder: { insertedElements: [
        { id: 'demo-form', kind: 'FORM1', page: 'home' }, { id: 'server-rows', kind: 'GRID5', page: 'home' },
        ...['first','second','third'].map((id) => ({ id, kind: 'CARD1', parent: 'server-rows', page: 'home' })),
      ], content: {
        'demo-form': { title: 'Demo validation', action: 'Validate demo', success: 'Demo validated.', localForm: true,
          fields: [{ id: 'example-password', label: 'Example password', type: 'text', password: true, help: '', placeholder: '', required: true, options: [], limit: 60 }] },
        'server-rows': { title: 'Results', search: false, filters: false, serverPagination: true },
        first: { title: 'First result' }, second: { title: 'Second result' }, third: { title: 'Third result' },
      }, elementEdits: { 'server-rows': { pageSize: 2 } } },
    } }))
    editor.on('dialog', (dialog) => dialog.accept())
    await editor.getByLabel('Project file', { exact: true }).setInputFiles({
      name: 'local-features.siteproject', mimeType: 'application/zip', buffer: await localProject.generateAsync({ type: 'nodebuffer' }),
    })
    await editor.waitForFunction(() => document.querySelector('.project-name input').value === 'Local features')
    for (const stack of ['flask', 'fastapi']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const preview = editor.frameLocator('iframe[title="Website preview"]')
      const password = preview.getByLabel('Example password', { exact: false })
      await password.waitFor()
      if (!await password.isDisabled() || !await preview.getByRole('button', { name: 'Validate demo', exact: true }).isDisabled()) {
        throw new Error('The exported password demo is active in Studio.')
      }
      const folder = join(workspace, stack + '-local-features')
      await download(editor, folder)
      await verify(browser, folder, interpreters.get(stack), stack, false, 'local-features')
      console.log('Verified protected form handling and server pagination in ' + stack + '.')
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Personal Portfolio/ }).click()
    await editor.getByLabel('Portfolio layout').selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['flask', 'fastapi']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = join(workspace, `${stack}-portfolio`)
      await download(editor, folder)
      await verify(browser, folder, interpreters.get(stack), stack, true, 'portfolio')
      console.log(`Verified ${stack} Personal Portfolio export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Résumé \/ CV/ }).click()
    await editor.getByRole('combobox', { name: 'Résumé layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['flask', 'fastapi']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = join(workspace, `${stack}-resume`)
      await download(editor, folder)
      await verify(browser, folder, interpreters.get(stack), stack, true, 'resume')
      console.log(`Verified ${stack} Résumé export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Photography Studio/ }).click()
    await editor.getByRole('combobox', { name: 'Photography layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['flask', 'fastapi']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = join(workspace, `${stack}-photography`)
      await download(editor, folder)
      await verify(browser, folder, interpreters.get(stack), stack, true, 'photography')
      console.log(`Verified ${stack} Photography Studio export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Developer Portfolio/ }).click()
    await editor.getByRole('combobox', { name: 'Developer layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['flask', 'fastapi']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = join(workspace, `${stack}-developer`)
      await download(editor, folder)
      await verify(browser, folder, interpreters.get(stack), stack, true, 'developer')
      console.log(`Verified ${stack} Developer Portfolio export.`)
    }
    await editor.getByRole('button', { name: 'Templates', exact: true }).click()
    await editor.getByRole('button', { name: 'Portfolio and personal', exact: true }).click()
    await editor.getByRole('button', { name: /^Creator Link Page/ }).click()
    await editor.getByRole('combobox', { name: 'Creator layout' }).selectOption('multi')
    await editor.getByRole('button', { name: 'Use template', exact: true }).click()
    for (const stack of ['flask', 'fastapi']) {
      await editor.getByLabel('Export stack', { exact: true }).selectOption(stack)
      const folder = join(workspace, `${stack}-creator`)
      await download(editor, folder)
      if (!interpreters.has(stack)) interpreters.set(stack, venvFor(stack, folder))
      await verify(browser, folder, interpreters.get(stack), stack, true, 'creator')
      console.log(`Verified ${stack} Creator Link Page export.`)
    }
  } finally { await browser.close() }
} finally { await new Promise((resolve) => editorServer.httpServer.close(resolve)) }
