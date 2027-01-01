import { readFile, readdir, writeFile } from 'node:fs/promises'
import { renderPage } from '../.prerender/server.js'

const dist = new URL('../dist/', import.meta.url)
const entries = await readdir(dist)
const routes = ['index.html']
if (entries.includes('pages')) {
  const pages = await readdir(new URL('pages/', dist))
  routes.push(...pages.filter((entry) => entry.endsWith('.html')).map((entry) => `pages/${entry}`))
}
const placeholder = '<div id="root"></div>'

for (const route of routes) {
  const output = new URL(route, dist)
  const html = await readFile(output, 'utf8')
  if (!html.includes(placeholder)) throw new Error(`Missing React root in ${route}`)
  const content = renderPage(route)
  await writeFile(output, html.replace(placeholder, () => `<div id="root">${content}</div>`), 'utf8')
}
