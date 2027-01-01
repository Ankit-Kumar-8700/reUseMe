import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { sourceFile, type SourceFiles } from '../project/source-overrides'
import { escapeHtml as h } from './markup'
import { findElement, isElement } from './react-jsx'

const tags = new Set('a abbr article aside b blockquote br button caption code dd del details div dl dt em fieldset figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img input kbd label legend li main mark nav ol option p pre q s samp section select small span strong sub summary sup table tbody td textarea tfoot th thead time tr u ul'.split(' '))
const voidTags = new Set(['br', 'hr', 'img', 'input'])
const attributes = new Set('id class style title lang dir alt width height colspan rowspan scope open for type value placeholder checked selected datetime hidden'.split(' '))
const controls = new Set(['button', 'input', 'select', 'textarea'])
const omitted = new Set(['script', 'noscript', 'template', 'iframe', 'object', 'embed', 'svg', 'math', 'canvas', 'video', 'audio'])
const base = 'https://preview.invalid/'

function localPath(reference: string, page: string) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference.trim())) return undefined
  try {
    const url = new URL(reference, base + page)
    return url.origin === new URL(base).origin ? url.pathname.slice(1) : undefined
  } catch { return undefined }
}

export function buildSourcePreview(files: SourceFiles, page: string, images: ReadonlyMap<string, string>) {
  const document = parse(sourceFile(files, page) ?? '')
  const html = findElement(document, 'html')!
  const styles: string[] = []

  function render(node: Tree.ChildNode, depth = 0): string {
    if (!isElement(node)) return node.nodeName === '#text' ? h(node.value) : ''
    const tag = node.tagName
    if (depth > 100 || omitted.has(tag) || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') return ''
    const get = (key: string) => node.attrs.find(({ name }) => name === key)?.value ?? ''
    if (tag === 'style') styles.push(node.childNodes.map((child) => child.nodeName === '#text' && 'value' in child ? child.value : '').join(''))
    if (tag === 'link' && get('rel').toLowerCase().split(/\s+/).includes('stylesheet')) {
      const path = localPath(get('href'), page)
      const css = path?.endsWith('.css') ? sourceFile(files, path) : undefined
      if (css) styles.push(css)
    }
    if (['meta', 'link', 'base', 'style', 'title'].includes(tag)) return ''
    const children = () => node.childNodes.map((child) => render(child, depth + 1)).join('')
    if (!tags.has(tag)) return children()
    const safe = node.attrs.filter(({ name }) => attributes.has(name) || /^aria-[a-z-]+$/.test(name))
    if (tag === 'img') {
      const path = localPath(get('src'), page)
      const data = path ? images.get(path) : undefined
      if (data) safe.push({ name: 'src', value: data })
    }
    if (controls.has(tag)) safe.push({ name: 'disabled', value: '' })
    const opening = `<${tag}${safe.map(({ name, value }) => ` ${name}="${h(value)}"`).join('')}>`
    return voidTags.has(tag) ? opening : `${opening}${children()}</${tag}>`
  }

  findElement(html, 'head')?.childNodes.forEach((node) => render(node))
  const body = findElement(html, 'body')!
  const content = body.childNodes.map((node) => render(node)).join('')
  const bodyAttrs = body.attrs.filter(({ name }) => attributes.has(name)).map(({ name, value }) => ` ${name}="${h(value)}"`).join('')
  const css = styles.join('\n').replace(/<\/style/gi, '<\\/style')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <title>Static source preview</title><style>${css}</style></head><body${bodyAttrs}>${content}</body></html>`
}
