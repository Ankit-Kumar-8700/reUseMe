import { escapeHtml as h } from '../../exports/markup'
import { catalogDialog } from '../elements/details'
import type { BuilderComponentProps as Props } from './components'

export function libraryDialogOptions(value: Props['value']) {
  return ` data-library-exit="${value.overlayExit ?? 'fade-out'}" data-library-exit-time="${value.overlayExitDuration ?? 220}"
    data-library-close-outside="${value.overlayCloseOutside === true}"
    style="--library-overlay-time:${value.transitionMs ?? 320}ms;${value.overlayWidth ? `--library-overlay-width:${value.overlayWidth}px;` : ''}
      --library-backdrop:${(value.overlayBackdrop ?? 72) / 100};--library-backdrop-blur:${value.overlayBackdropBlur ?? 4}px"`
}

export function libraryOverlay(props: Props): string | undefined {
  const { node: { id, kind }, marker, value, heading, preview } = props
  const title = h(value.title || 'More information')
  const paragraphs = (value.text ?? '').split(/\n\s*\n/).filter((line) => line.trim()).map((line) => `<p>${h(line)}</p>`).join('')
  const content = paragraphs + props.children.map(({ html }) => html).join('')
  const button = h(value.action || 'Open')
  const side = value.overlaySide ?? 'right'
  switch (kind) {
    case 'OVR2': case 'OVR3': case 'OVR10': {
      const dialogId = id + '-overlay'
      const caption = kind === 'OVR3' ? 'Close menu' : 'Close'
      return `<div class="library-overlay library-${kind}"${marker}${kind === 'OVR10'
        ? ` data-library-one-time data-library-offer-trigger="${value.offerTrigger ?? 'interaction'}" data-library-offer-frequency="${value.offerFrequency ?? 'visit'}"` : ''}>
        <button type="button" data-catalog-open="${dialogId}" aria-haspopup="dialog">${button}</button>
        ${catalogDialog(dialogId, value.title || 'More information', `${kind === 'OVR2' ? '<div class="library-sheet-handle" aria-hidden="true" data-library-sheet-handle></div>' : ''}<div data-element-layout-target>${content}</div>`,
          ` data-library-overlay="${kind}"` + libraryDialogOptions(value), caption)}</div>`
    }
    case 'OVR4': return `<section class="library-dark-gallery"${marker} data-lightbox-gallery="true" data-lightbox-thumbnails>
      <h${heading}>${title}</h${heading}><div data-element-layout-target>${content}</div></section>`
    case 'OVR5': return `<div class="library-toast-control"${marker} data-library-toast data-toast-time="${value.noticeDuration ?? 5000}"
      data-library-target="${h(props.variantTargetAnchor ?? '')}" data-library-overlay-side="${side}">
      <button type="button" data-library-toast-open aria-controls="${id}-notice">${button}</button>
      <div id="${id}-notice" class="library-toast" data-library-toast-panel popover="manual" hidden><p role="status">${value.icon ? `<span aria-hidden="true">${h(value.icon)}</span> ` : ''}${title}</p>
        <div data-element-layout-target>${content}</div><div class="library-toast-actions">
        <button type="button" data-library-toast-undo hidden>Undo</button><button type="button" data-library-toast-close>Dismiss</button></div>
        <progress aria-label="Time remaining" max="100" value="100"></progress></div></div>`
    case 'OVR7': return `<div class="library-popover"${marker} data-library-popover data-library-overlay-side="${side}"
      data-library-popover-trigger="${h(props.variantTargetAnchor ?? '')}" data-library-overlay-vertical="${value.overlayVertical ?? 'auto'}"
      style="--library-popover-width:${value.overlayWidth ?? 320}px">
      <button type="button" popovertarget="${id}-popover" aria-controls="${id}-popover">${button}</button>
      <div id="${id}-popover" popover><h${heading}>${title}</h${heading}><div data-element-layout-target>${content}</div></div></div>`
    case 'OVR8': return `<div class="library-consent-control"${marker}>
      <button type="button" data-library-consent-manage aria-expanded="true" aria-controls="${id}-preferences" hidden>${h(value.action || 'Cookie preferences')}</button>
      <section class="library-consent" id="${id}-preferences" data-library-consent${preview ? ' data-library-consent-preview' : ''}
      aria-label="${title}">
      <h${heading}>${title}</h${heading}>${paragraphs}
      <div class="library-consent-actions"><button type="button" data-library-consent-value="optional">Accept optional</button>
        <button type="button" data-library-consent-value="essential">Reject optional</button></div>
      <details><summary>Preferences</summary><fieldset><legend>Optional cookies</legend>
      <label><input type="checkbox" data-library-consent-option="analytics"> Analytics</label>
      <label><input type="checkbox" data-library-consent-option="marketing"> Marketing</label>
      <button type="button" data-library-consent-value="custom">Save preferences</button></fieldset></details>
      <div data-element-layout-target>${props.children.map(({ html }) => html).join('')}</div></section></div>`
  }
}
