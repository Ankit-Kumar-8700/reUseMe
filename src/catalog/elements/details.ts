import { escapeHtml as h } from '../../exports/markup'

export function catalogDialog(id: string, title: string, body: string, attributes = '', closeLabel = 'Close details') {
  return `<dialog data-catalog-dialog id="${h(id)}" aria-label="${h(title)}"${attributes}>
    <button type="button" data-catalog-close autofocus>${h(closeLabel)}</button><h2>${h(title)}</h2>${body}</dialog>`
}

export function catalogBreadcrumb(back: string, title: string, marker = '') {
  return `<nav class="catalog-crumb" aria-label="Breadcrumb"${marker}>${back}<span aria-hidden="true">›</span>
    <span aria-current="page">${h(title)}</span></nav>`
}
