import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { isPythonStack, publicDirectory, type ExportStack } from './export-stacks'
import type { SourceFiles } from '../project/source-overrides'

export type FileIssue = { path: string; message: string; severity: 'error' | 'warning' }
const origin = 'https://project.invalid'
const extensions = ['', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.json', '/index.js', '/index.jsx', '/index.ts', '/index.tsx']

export function checkFinalFiles(stack: ExportStack, files: SourceFiles, assets: Iterable<string>, overrides: Iterable<string>,
  baseline?: SourceFiles): FileIssue[] {
  const issues: FileIssue[] = []
  const prefix = publicDirectory(stack)
  const bundled = new Set([...Object.keys(files), ...assets])
  const documents = new Map<string, Set<string>>()
  const issue = (path: string, message: string, severity: FileIssue['severity'] = 'error') => {
    if (!issues.some((entry) => entry.path === path && entry.message === message)) issues.push({ path, message, severity })
  }
  const required = isPythonStack(stack) ? ['app.py','requirements.txt','templates/index.html','README.md']
    : stack === 'html' ? ['index.html','styles/site.css','README.md']
      : ['index.html','package.json','package-lock.json','vite.config.js','README.md']
  for (const path of required) if (!files[path]?.trim()) issue(path, 'Required export file is missing or empty.')
  function anchorsOf(path: string) {
    if (!documents.has(path)) {
      const anchors = new Set<string>(['top'])
      function visit(node: Tree.Node) {
        if ('tagName' in node) {
          const id = node.attrs.find(({ name }) => name === 'id')?.value
          if (id) anchors.add(id)
        }
        if ('childNodes' in node) node.childNodes.forEach(visit)
      }
      visit(parse(files[path]))
      documents.set(path, anchors)
    }
    return documents.get(path)!
  }
  for (const path of overrides) {
    const source = files[path]
    if (source === undefined) continue
    function resolve(reference: string, allowExtensions = false, link = false) {
      if (!reference || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference) || !link && reference.startsWith('#') ||
        /[{}]/.test(reference)) return
      try {
        const base = isPythonStack(stack) && path.startsWith('templates/') ? path.slice('templates/'.length) : path
        const url = new URL(reference, origin + '/' + base)
        const local = decodeURIComponent(url.pathname.slice(1)) || 'index.html'
        const candidates = allowExtensions ? extensions.map((extension) => local + extension) : [local]
        const found = candidates.flatMap((candidate) => [candidate, prefix + candidate,
          ...(isPythonStack(stack) ? ['templates/' + candidate] : [])]).find((candidate) => bundled.has(candidate))
        if (found) {
          if (link && url.hash.length > 1 && (stack === 'html' || isPythonStack(stack)) && found.endsWith('.html') &&
              Object.hasOwn(files, found) && !anchorsOf(found).has(decodeURIComponent(url.hash.slice(1)))) {
            issue(path, 'Missing anchor ' + reference + '.', 'warning')
          }
          return
        }
        if (baseline?.[path]?.includes(reference) && /\.(?:woff2?|ttf|otf)$/i.test(local)) return
        issue(path, 'Missing local reference ' + reference + '.')
      } catch { issue(path, 'Invalid local reference ' + reference + '.') }
    }
    if (/\.(?:js|jsx|ts|tsx|mjs)$/.test(path)) {
      for (const [, specifier] of source.matchAll(/^\s*(?:import(?:\s+[^'";]*?\s+from)?|export\s+[^'";]*?\s+from)\s+['"]([^'"]+)['"]/gm)) {
        if (specifier.startsWith('.')) resolve(specifier, true)
      }
      if (/\.[jt]sx$/.test(path)) {
        for (const [, doubleQuoted, singleQuoted] of source.matchAll(/\b(?:src|poster)=(?:"([^"]*)"|'([^']*)')/g)) {
          const reference = doubleQuoted ?? singleQuoted
          if (baseline?.[path]?.includes(reference)) continue
          const asset = /^(?:\.\.\/|\.\/|\/)*(assets\/.*)$/.exec(reference)?.[1]
          if (!asset || !bundled.has(prefix + asset)) resolve(reference)
        }
      }
    }
    if (path.endsWith('.css')) {
      for (const [, reference] of source.matchAll(/url\(\s*['"]?([^\s'")]+)['"]?\s*\)/gi)) resolve(reference)
    }
    if (path.endsWith('.html')) {
      let headings = 0
      function visit(node: Tree.Node) {
        if ('tagName' in node) {
          const attr = (name: string) => node.attrs.find((item) => item.name === name)?.value
          if (node.tagName === 'h1') headings++
          if (node.tagName === 'img' && attr('alt') === undefined) issue(path, 'An image needs an alt attribute.', 'warning')
          for (const name of ['src','poster']) {
            const reference = attr(name)
            if (reference) resolve(reference)
          }
          const href = attr('href')
          if (href && ['link','a'].includes(node.tagName)) resolve(href, false, node.tagName === 'a')
        }
        if ('childNodes' in node) node.childNodes.forEach(visit)
      }
      visit(parse(source))
      if (stack === 'html' && !headings) issue(path, 'The edited page needs a main heading.', 'warning')
    }
    if (path.endsWith('.json')) {
      try { JSON.parse(source) } catch { issue(path, 'This file contains invalid JSON.') }
    }
  }
  return issues
}
