import { parse, serialize, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { relativeSitePath } from '../project/layout'

type Route = { filename: string; html: string }
type Variant = { encoded: string; path: string; width: number }
const widths = [480, 960, 1440]
const layoutSizes: Record<string, string> = {
  full: '(max-width: 640px) calc(100vw - 32px), 100vw',
  half: '(max-width: 640px) calc(100vw - 32px), 50vw',
  third: '(max-width: 640px) calc(100vw - 32px), (max-width: 1023px) 50vw, 33vw',
}

async function resize(data: string, path: string, originalWidth: number): Promise<Variant[]> {
  const variants: Variant[] = []
  const smaller = widths.filter((width) => width * 1.1 < originalWidth)
  if (!smaller.length) return variants
  const response = await fetch(data)
  const bitmap = await createImageBitmap(await response.blob())
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return variants
    for (const width of smaller) {
      canvas.width = width
      canvas.height = Math.max(1, Math.round(bitmap.height * width / bitmap.width))
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const encoded = canvas.toDataURL('image/webp', 0.82)
      if (!encoded.startsWith('data:image/webp;base64,')) continue
      if (encoded.length >= data.length) continue
      variants.push({ encoded: encoded.split(',')[1], width, path: `${path.replace(/\.[^/.]+$/, '')}-w${width}.webp` })
    }
  } finally {
    bitmap.close()
  }
  return variants
}

export async function addResponsiveImages(routes: Route[], assets: ReadonlyMap<string,string>, prefix: string, binary?: Map<string,string>) {
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') return
  const byPath = new Map([...assets].map(([data, path]) => [prefix + path, { path, data }]))
  const variantsByPath = new Map<string, Variant[]>()
  for (const route of routes) {
    if (!route.html.includes('data-responsive-image=')) continue
    const tree = parse(route.html)
    const targets: Tree.Element[] = []
    function find(node: Tree.Node) {
      if ('tagName' in node && node.tagName === 'img' && node.attrs.some(({ name }) => name === 'data-responsive-image')) targets.push(node)
      if ('childNodes' in node) node.childNodes.forEach(find)
    }
    find(tree)
    for (const image of targets) {
      const attribute = (key: string) => image.attrs.find(({ name }) => name === key)?.value
      const deferred = attribute('data-viewport-image')
      const source = deferred ?? attribute('src')
      const size = attribute('data-responsive-image') ?? ''
      const originalWidth = Number(attribute('width'))
      image.attrs = image.attrs.filter(({ name }) => name !== 'data-responsive-image')
      if (!source || !layoutSizes[size] || !Number.isFinite(originalWidth)) continue
      const url = new URL(source, new URL(route.filename, 'https://export.invalid/'))
      if (url.origin !== 'https://export.invalid') continue
      const original = byPath.get(url.pathname.slice(1))
      if (!original?.data.startsWith('data:image/')) continue
      let variants = variantsByPath.get(original.path)
      if (!variants) {
        try { variants = await resize(original.data, original.path, originalWidth) } catch { variants = [] }
        variantsByPath.set(original.path, variants)
      }
      if (!variants.length) continue
      for (const variant of variants) binary?.set(variant.path, variant.encoded)
      const sources = variants.map(({ path, width }) => relativeSitePath(route.filename, prefix + path) + ' ' + width + 'w')
      sources.push(source + ' ' + originalWidth + 'w')
      image.attrs.push({ name: deferred ? 'data-viewport-srcset' : 'srcset', value: sources.join(', ') },
        { name: deferred ? 'data-viewport-sizes' : 'sizes', value: (attribute('loading') === 'lazy' ? 'auto, ' : '') + layoutSizes[size] })
    }
    route.html = serialize(tree)
  }
}
