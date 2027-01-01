import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'

function metadata(html: string) {
  const tree = parse(html, { sourceCodeLocationInfo: true })
  const doc = tree.childNodes.find((node): node is Tree.Element => 'tagName' in node && node.tagName === 'html')
  const head = doc?.childNodes.find((node): node is Tree.Element => 'tagName' in node && node.tagName === 'head')
  const title = head?.childNodes.find((node): node is Tree.Element => 'tagName' in node && node.tagName === 'title')
  const description = head?.childNodes.find((node): node is Tree.Element => 'tagName' in node && node.tagName === 'meta' &&
    node.attrs.some(({ name, value }) => name === 'name' && value.toLowerCase() === 'description'))
  const titleLocation = title?.sourceCodeLocation
  const descriptionLocation = description?.sourceCodeLocation
  if (!titleLocation?.startTag || !titleLocation.endTag || !descriptionLocation || !title || !description) return undefined
  const value = {
    title: title.childNodes.flatMap((node) => 'value' in node ? node.value : []).join('').trim(),
    description: description.attrs.find(({ name }) => name === 'content')?.value ?? '',
  }
  const regions = [[titleLocation.startTag.endOffset, titleLocation.endTag.startOffset],
    [descriptionLocation.startOffset, descriptionLocation.endOffset]].sort(([a], [b]) => b - a)
  let remainder = html
  for (const [start, end] of regions) remainder = remainder.slice(0, start) + remainder.slice(end)
  return { ...value, remainder, attributes: description.attrs.filter(({ name }) => name !== 'content') }
}

export function metadataSourceEdit(generated: string, edited: string) {
  const previous = metadata(generated)
  const next = metadata(edited)
  if (!next || !previous || next.remainder !== previous.remainder ||
      JSON.stringify(next.attributes) !== JSON.stringify(previous.attributes) ||
      !next.title || next.title.length > 200 || next.description.length > 240) return undefined
  return {
    title: next.title !== previous.title ? next.title : undefined,
    description: next.description !== previous.description ? next.description : undefined,
  }
}

function textRegions(html: string) {
  const regions: { id: string; key: 'title' | 'text'; value: string; start: number; end: number }[] = []
  function visit(node: Tree.Node) {
    if ('tagName' in node) {
      const attr = (name: string) => node.attrs.find((item) => item.name === name)?.value
      const id = attr('id')
      const kind = attr('data-component')
      const heading = kind === 'HEAD1' && /^h[1-6]$/.test(node.tagName)
      const body = kind === 'TEXT1' && node.childNodes.find((child): child is Tree.Element => 'tagName' in child && child.tagName === 'p')
      const target = heading ? node : body || undefined
      const location = target?.sourceCodeLocation
      if (id && target && location?.startTag && location.endTag && target.childNodes.every((child) => child.nodeName === '#text')) {
        regions.push({ id, key: heading ? 'title' : 'text', start: location.startTag.endOffset, end: location.endTag.startOffset,
          value: target.childNodes.map((child) => 'value' in child ? child.value : '').join('') })
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit)
  }
  visit(parse(html, { sourceCodeLocationInfo: true }))
  let remainder = html
  for (const { start, end } of [...regions].sort((a, b) => b.start - a.start)) {
    remainder = remainder.slice(0, start) + remainder.slice(end)
  }
  return { regions, remainder }
}

export function elementSourceEdits(generated: string, edited: string) {
  const baseline = textRegions(generated)
  const updated = textRegions(edited)
  if (baseline.remainder !== updated.remainder || baseline.regions.length !== updated.regions.length) return []
  const changes: { id: string; key: 'title' | 'text'; value: string }[] = []
  for (const [index, { id, key, value }] of updated.regions.entries()) {
    const prior = baseline.regions[index]
    if (id !== prior.id || key !== prior.key) return []
    if (value === prior.value) continue
    if (!value.trim() || value.length > (key === 'title' ? 160 : 1200) ||
        updated.regions.filter((region) => region.id === id).length !== 1) return []
    changes.push({ id, key, value })
  }
  return changes
}
