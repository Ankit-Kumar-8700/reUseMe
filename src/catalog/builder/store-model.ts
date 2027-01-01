import type { Builder, BuilderContent } from './model'
import { ownerId, starterValue } from './model'
import type { Artwork } from '../../project/assets'
import type { SitePage } from '../../project/layout'
import type { InsertedElement } from '../elements/model'
import { storeExamples } from '../store/examples'
import { storeArt } from '../store/assets'

function uniqueChoices(choices: NonNullable<BuilderContent['productOptions']>) {
  const seen = new Set<string>()
  return choices.flatMap((option) => {
    const label = option.label.trim()
    if (!label || seen.has(label)) return []
    seen.add(label)
    return [{ ...option, label }]
  })
}

export function storeOptionGroups(value: BuilderContent) {
  const groups = value.productOptionGroups ?? [{ title: 'Finish', choices: value.productOptions ?? [] }]
  return groups.map(({ title, choices }) => ({ title, choices: uniqueChoices(choices) })).filter(({ choices }) => choices.length)
}

export function storeVariants(id: string, value: BuilderContent) {
  const groups = storeOptionGroups(value)
  if (!groups.length) return []
  const combinations = groups.reduce<string[][]>((rows, { choices }) =>
    rows.flatMap((row) => choices.filter(({ unavailable }) => !unavailable).map(({ label }) => [...row, label])), [[]])
  return combinations.map((choices) => ({
    id: storeVariant(id, choices.length === 1 ? choices[0] : JSON.stringify(choices)), choices,
    priceCents: groups[0].choices.find(({ label }) => label === choices[0])?.priceCents,
  }))
}

export function storeVariant(id: string, option: string) {
  return id + '~' + Array.from(new TextEncoder().encode(option), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function isStoreProduct(kind: InsertedElement['kind'], value?: BuilderContent) {
  return kind === 'CARD5' || (kind === 'CARD12' && value?.digitalProduct === true)
}

export function downloadSummary(value: BuilderContent, mode: NonNullable<BuilderContent['downloadSummary']>) {
  if (mode === 'contents') return value.details ?? []
  return [value.details?.[0], value.fileSizeLabel, value.formats?.join(' · ')].filter((entry): entry is string => !!entry)
}

export function storeProducts(builder: Builder) {
  const nodes = new Map(builder.insertedElements.map((node) => [node.id, node]))
  const products = new Map<string, BuilderContent>()
  for (const node of builder.insertedElements) {
    if (!isStoreProduct(node.kind, builder.content[node.id]) || builder.content[node.id]?.productRef) continue
    let current = node
    let excluded = false
    for (let remaining = nodes.size; remaining > 0; remaining--) {
      const edit = builder.elementEdits[current.id]
      if (edit?.removed || edit?.hidden) { excluded = true; break }
      const parent = nodes.get(ownerId(current) ?? '')
      if (!parent) break
      current = parent
    }
    if (!excluded) products.set(node.id, { ...starterValue(node.kind), ...builder.content[node.id] })
  }
  return products
}

export function storeCatalog(products: ReadonlyMap<string, BuilderContent>, picture: (source: Artwork) => string) {
  return [...products].flatMap(([id, value]) => {
    if (value.requestOnly) return []
    const name = value.title || 'Product'
    const item = { id, name, price: value.priceCents ?? 0, image: value.media?.image ? picture(value.media.image) : '' }
    return [item, ...storeVariants(id, value).map((variant) => ({
      id: variant.id, choices: variant.choices, name: name + ' · ' + variant.choices.join(' / '),
      price: variant.priceCents ?? item.price, base: id,
    }))]
  })
}

export function storePageProduct(builder: Builder | undefined, page: SitePage, products = builder && storeProducts(builder)) {
  const heading = builder?.insertedElements.find(({ id, kind, page: owner }) =>
    kind === 'HEAD1' && owner === page.id && builder.content[id]?.pageHeading && builder.content[id]?.productRef && !builder.elementEdits[id]?.removed)
  const productId = heading && builder?.content[heading.id]?.productRef
  const product = productId && products?.get(productId)
  if (!product || !productId || !heading) return
  const example = storeExamples.find(({ slug }) => page.slug === 'product-' + slug || productId === 'store-product-' + slug)
  return {
    productId, product,
    linkTitle: page.useProductSeo ?? (!!example && page.title === example.name),
    linkDescription: page.useProductSeo ?? (!!example && page.description === example.description),
  }
}

export function storeImageLink(builder: Builder, node: InsertedElement, nodes: ReadonlyMap<string, InsertedElement>, includeLocal = false) {
  if (node.kind !== 'IMG5') return
  const value = builder.content[node.id]
  if (value?.productImage === 'local' || (!includeLocal && value?.useProductImage === false)) return
  if (value?.productRef && value.productImage) return { id: value.productRef, slot: value.productImage }
  // Existing store drafts use the bundled images on their original gallery nodes.
  const gallery = nodes.get(node.parent ?? '')
  const card = gallery?.kind === 'CAR4' && nodes.get(gallery.parent ?? '')
  const id = card && builder.content[card.id]?.productRef
  const example = id && storeExamples.find(({ slug }) => id === 'store-product-' + slug)
  if (!id || !example || !value?.media?.image) return
  const source = storeArt[example.slug]
  if (value.media.image.data === source[0].data) return { id, slot: 'primary' as const }
  if (value.media.image.data === source[1].data) return { id, slot: 'alternate' as const }
}
