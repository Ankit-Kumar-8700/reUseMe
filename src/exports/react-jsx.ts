import { parseFragment, type DefaultTreeAdapterTypes as Tree } from 'parse5'

const booleanAttributes = new Set(['required', 'disabled', 'checked', 'multiple', 'readonly', 'hidden', 'download', 'open', 'inert', 'autofocus', 'controls', 'loop', 'muted', 'playsinline', 'default', 'novalidate'])
const numericAttributes = new Set(['tabindex', 'rows', 'maxlength', 'minlength', 'colspan', 'rowspan'])
const numericAriaAttributes = new Set(['aria-valuemin', 'aria-valuemax', 'aria-valuenow'])
const jsxAttributes: Record<string, string> = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', maxlength: 'maxLength', minlength: 'minLength',
  referrerpolicy: 'referrerPolicy', readonly: 'readOnly', autocomplete: 'autoComplete', enctype: 'encType', srcset: 'srcSet',
  fetchpriority: 'fetchPriority', novalidate: 'noValidate', datetime: 'dateTime',
  playsinline: 'playsInline', srclang: 'srcLang',
  colspan: 'colSpan', rowspan: 'rowSpan',
  autofocus: 'autoFocus', viewbox: 'viewBox', pathlength: 'pathLength', 'text-anchor': 'textAnchor', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin',
}
const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

export function isElement(node: Tree.Node): node is Tree.Element {
  return 'tagName' in node
}

export function findElement(parent: Tree.ParentNode, tagName: string): Tree.Element | undefined {
  return parent.childNodes.find((child): child is Tree.Element => isElement(child) && child.tagName === tagName)
}

function cssProperties(value: string) {
  return Object.fromEntries(value.split(';').filter(Boolean).map((declaration) => {
    const colon = declaration.indexOf(':')
    const name = declaration.slice(0, colon).trim()
    const key = name.startsWith('--') ? name : name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
    return [key, declaration.slice(colon + 1).trim()]
  }))
}

function toJsxAttribute({ name, value }: Tree.Element['attrs'][number], typescript: boolean): string {
  if (name === 'style') return `style={${JSON.stringify(cssProperties(value))}${typescript ? ' as CSSProperties & Record<string, string>' : ''}}`
  const key = jsxAttributes[name] ?? name
  if (name === 'download' && value) return `download={${JSON.stringify(value)}}`
  if (numericAriaAttributes.has(name) && value.trim() && Number.isFinite(Number(value))) return `${key}={${Number(value)}}`
  if (numericAttributes.has(name) && /^-?\d+$/.test(value)) return `${key}={${Number(value)}}`
  return booleanAttributes.has(name) ? key : `${key}={${JSON.stringify(value)}}`
}

export function toJsx(node: Tree.ChildNode, typescript: boolean, spaces = 0): string {
  const pad = ' '.repeat(spaces)
  if (!isElement(node)) {
    if (node.nodeName !== '#text' || !node.value.trim()) return ''
    return `${pad}{${JSON.stringify(node.value)}}`
  }
  const { tagName } = node
  // Browsers parse noscript text differently when scripts are enabled.
  if (tagName === 'noscript') {
    if (!node.attrs.some(({ name }) => name === 'data-viewport-fallback')) return ''
    const html = node.childNodes.map((child) => child.nodeName === '#text' ? (child as Tree.TextNode).value : '').join('')
    const images = parseFragment(html).childNodes.filter((child) => isElement(child) && child.tagName === 'img')
    return `${pad}<noscript>\n${images.map((image) => toJsx(image, typescript, spaces + 2)).join('\n')}\n${pad}</noscript>`
  }
  const attrs = node.attrs.map((attr) => {
    // Inputs are regular browser form controls, so authored defaults remain editable.
    if (tagName === 'input' && attr.name === 'value') return `defaultValue={${JSON.stringify(attr.value)}}`
    if (tagName === 'input' && attr.name === 'checked') return 'defaultChecked'
    return toJsxAttribute(attr, typescript)
  }).map((attribute) => ` ${attribute}`).join('')
  const start = `${pad}<${tagName}${attrs}`
  if (voidTags.has(tagName)) return `${start} />`
  const children = node.childNodes.map((child) => toJsx(child, typescript, spaces + 2)).filter(Boolean)
  if (children.length === 0) return `${start}></${tagName}>`
  if (children.length === 1 && node.childNodes.every((child) => child.nodeName === '#text')) {
    return `${start}>${children[0].trim()}</${tagName}>`
  }
  return `${start}>\n${children.join('\n')}\n${pad}</${tagName}>`
}
