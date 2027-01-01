import type { SitePage } from '../../project/layout'
import { ownerId, type Builder } from './model'

export function linkedArticlePage(builder: Builder | undefined, page: SitePage) {
  if (!builder || !(page.articlePage ?? (builder.template === 'firm' && page.id.startsWith('firm-article-')))) return
  const nodes = builder.insertedElements
  const card = nodes.find(({ kind, id }) => kind === 'CARD9' && !builder.elementEdits[id]?.removed &&
    builder.content[id]?.destinationPage === page.id)
  const article = card && builder.content[card.id]
  if (!card || !article) return
  const pageNodes = nodes.filter((node) => node.page === page.id && !builder.elementEdits[node.id]?.removed)
  const heading = pageNodes.find(({ kind, id }) => kind === 'HEAD1' && builder.content[id]?.pageHeading)
  const excerpt = heading && pageNodes.find((node) => node.kind === 'TEXT1' && ownerId(node) === ownerId(heading))
  const cover = pageNodes.find((node) => node.kind === 'IMG5' && !ownerId(node))
  const headingValue = heading && builder.content[heading.id]
  const excerptValue = excerpt && builder.content[excerpt.id]
  const coverValue = cover && builder.content[cover.id]
  return {
    cardId: card.id, article,
    headingId: heading?.id, excerptId: excerpt?.id, coverId: cover?.id,
    // Previously saved article pages can contain intentionally edited page copy and images.
    linkTitle: !!heading && (headingValue?.useArticleCard ?? (page.articlePage === true || headingValue?.title === page.title)),
    linkExcerpt: !!excerpt && (excerptValue?.useArticleCard ?? (page.articlePage === true || excerptValue?.text === page.description)),
    linkCover: !!cover && (coverValue?.useArticleCard ?? page.articlePage === true),
  }
}

export function articlePageDetails(builder: Builder | undefined, page: SitePage) {
  const linked = linkedArticlePage(builder, page)
  return {
    title: linked?.linkTitle && linked.article.title?.trim() ? linked.article.title : page.title,
    description: linked?.linkExcerpt ? linked.article.text || page.description : page.description,
  }
}
