import { escapeHtml as h } from '../../exports/markup'
import { productControls } from './store-components'
import type { BuilderComponentProps as Props } from './components'

export function fashionElement(props: Props) {
  const { node: { id, kind }, marker, value, config, picture, children } = props
  const content = children.map(({ html }) => html).join('')
  const heading = value.title ? `<h${props.heading}>${h(value.title)}</h${props.heading}>` : ''
  const description = value.text ? `<p>${h(value.text)}</p>` : ''
  switch (kind) {
    case 'HERO5': return `<section class="builder-hero builder-campaign"${marker} data-campaign
      data-campaign-zoom="${value.heroImageMotion !== false}" data-campaign-autoplay="${value.campaignAutoplay !== false}"
      style="--campaign-height:${value.heroHeight ?? 86}svh;--campaign-veil:${value.overlayShade ?? 56}%;--campaign-zoom-time:${value.heroZoomSeconds ?? 20}s;--campaign-focal-y:${value.media?.position ?? 50}%;
      --campaign-desktop-x:${value.campaignFocalX ?? 50}%;--campaign-tablet-x:${value.campaignTabletFocalX ?? value.campaignFocalX ?? 50}%;
      --campaign-phone-x:${value.campaignPhoneFocalX ?? value.campaignFocalX ?? 50}%">
      <div class="builder-campaign-media" aria-hidden="true">${picture}
        ${props.video ? `<video data-campaign-source="${h(props.video)}" width="960" height="640" muted playsinline${config.loop !== false ? ' loop' : ''} preload="none" tabindex="-1"></video>` : ''}
      </div>
      <div class="builder-campaign-copy" data-element-layout-target>${heading}${description}${content}</div>
      ${props.video ? '<button type="button" class="builder-campaign-play" data-campaign-play hidden>Play campaign video</button>' : ''}
    </section>`
    case 'GRID8': return `<section class="builder-expanding"${marker} data-expanding-collection data-panel-reveal="${value.panelReveal !== false}"
      style="--panel-height:${value.panelHeight ?? 490}px;--panel-expand:${value.panelExpand ?? 2};--panel-motion:${value.transitionMs ?? 380}ms">
      ${heading}${description}<div class="builder-expanding-rail" data-element-layout-target
        tabindex="0" role="region" aria-label="${h(value.title || 'Collections')}">${content}</div>
    </section>`
    case 'GRID6': return `<section class="builder-justified"${marker} data-lightbox-gallery="${value.galleryNavigation !== false}" style="--gallery-row:${value.galleryRowHeight ?? 245}px">
      ${heading}${description}<div class="builder-justified-photos" data-element-layout-target>${content}</div></section>`
    case 'IMG10': return `<section class="builder-look-image"${marker}>${heading || description ? `<div class="builder-look-copy">${heading}${description}</div>` : ''}
      <div class="builder-hotspot-stage" data-hotspot-stage data-element-layout-target>${picture}${content}</div></section>`
    case 'HOTSPOT': {
      const x = value.hotspotX ?? 50
      const y = value.hotspotY ?? 50
      const title = value.title || 'Hotspot'
      const key = props.productKey
      const productLink = key && props.productAvailable ? props.dialogTarget
        ? `<button type="button" class="builder-button builder-outline" data-catalog-open="${h(props.dialogTarget)}" aria-haspopup="dialog">${h(value.action || 'View item')}</button>`
        : props.link(h(value.action || 'View item'), value.url || (value.destinationPage ? '#content' : '#' + key),
          ' class="builder-button builder-outline"', value.destinationPage) : ''
      return `<details class="builder-hotspot"${marker} data-look-hotspot data-hotspot-pulse="${value.hotspotPulse !== false}"
        style="--point-x:${x}%;--point-y:${y}%;--point-tablet-x:${value.hotspotTablet?.x ?? x}%;--point-tablet-y:${value.hotspotTablet?.y ?? y}%;
        --point-phone-x:${value.hotspotPhone?.x ?? x}%;--point-phone-y:${value.hotspotPhone?.y ?? y}%"
        ${key && props.productAvailable ? `data-store-product="${h(key)}"` : ''}>
        <summary aria-label="${h(title)}"><span aria-hidden="true">${value.figure ?? props.step ?? 1}</span></summary>
        <div class="builder-hotspot-panel" data-element-layout-target>
          <h3 id="${id}-hotspot-title">${h(title)}</h3>${description}
          ${key && props.productAvailable ? `<p class="store-price"><strong>${h(props.money(value.priceCents ?? 0))}</strong></p>
            ${productControls(value, key, title, true, false)}${productLink}` : ''}
          ${content}
        </div>
      </details>`
    }
  }
}
