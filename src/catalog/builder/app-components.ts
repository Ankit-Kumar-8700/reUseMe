import { escapeHtml as h } from '../../exports/markup'
import type { AppMotion } from './model'
import type { BuilderComponentProps as Props } from './components'

function motionStyle(prefix: string, motion: AppMotion | undefined, repeat: string, easing = 'ease-in-out') {
  const count = motion?.repeat === 'continuous' ? 'infinite' : motion?.repeat ?? repeat
  return `--${prefix}-delay:${motion?.delay ?? 0}ms;--${prefix}-easing:${motion?.easing ?? easing};--${prefix}-repeat:${count};--${prefix}-strength:${(motion?.intensity ?? 100) / 100}`
}

export function appElement({ node: { kind }, value, marker, children, picture, hasPicture, heading, config, siteName, logo, homePage, link, preview }: Props) {
  const name = value.title?.trim()
  const title = name ? `<h${heading}>${h(name)}</h${heading}>` : ''
  const copy = value.text ? `<p>${h(value.text)}</p>` : ''
  const body = children.map(({ html }) => html).join('')
  switch (kind) {
    case 'IMG4': {
      const [first, second] = value.blobColors ?? ['var(--page-primary)', 'var(--page-accent)']
      return `<figure class="builder-blob"${marker} data-blob-morph="${value.blobMorph !== false}"
        style="--blob-from:${first};--blob-to:${second};--blob-time:${value.motionDuration ?? 12}s;${motionStyle('blob', value.blobMotion, 'infinite')}">
        <div class="builder-blob-shape">${hasPicture ? picture : ''}</div>
        ${name ? `<figcaption>${h(name)}</figcaption>` : ''}
      </figure>`
    }
    case 'IMG9':
      return `<figure class="builder-device"${marker} data-device-frame="${value.deviceFrame ?? 'phone'}"
        data-device-pan="${hasPicture && value.devicePan !== false}" data-device-float="${value.deviceFloat === true}"
        style="--device-hardware:${value.deviceFrameColor ?? '#222035'};--device-pan-time:${value.devicePanSeconds ?? 5}s;--device-float-time:${value.deviceFloatSeconds ?? 6}s;--device-float-distance:${value.deviceFloatDistance ?? 8}px;${motionStyle('device-float', value.deviceFloatMotion, 'infinite')};${motionStyle('device-pan', value.devicePanMotion, '1')}">
        <div class="builder-device-frame">
          <div class="builder-device-screen" data-element-layout-target${hasPicture || body ? ` role="region" aria-label="${h(name || 'Device screen')}" tabindex="0"` : ''}>
            ${hasPicture ? picture + (preview && body ? `<div hidden>${body}</div>` : '') : body || picture}
          </div>
        </div>${name ? `<figcaption>${h(name)}</figcaption>` : ''}
      </figure>`
    case 'GROUP':
      if (!value.devicePair) return
      return `<div class="builder-device-pair"${marker} data-element-layout-target
        style="--device-overlap:${value.deviceOverlap ?? 27}%">${title}${copy}${body}</div>`
    case 'INFO13':
      if (!value.explorerDevice) return
      return `<section class="builder-image-accordion builder-device-explorer"${marker}
        data-explorer-motion="${value.accordionMotion !== false}"
        style="--explorer-width:${value.explorerWidth ?? 44}%;--explorer-time:${value.transitionMs ?? 360}ms;${motionStyle('explorer', value.explorerMotion, '1', config.easing ?? 'ease-out')}">
        ${title}${copy}<div class="builder-explorer-layout">
          <div class="builder-image-accordion-items" data-element-layout-target>${body}
            ${children.every(({ hidden }) => hidden) ? `<p>${h(value.emptyMessage || 'No features to preview yet.')}</p>` : ''}
          </div><div class="builder-explorer-stage" hidden></div>
        </div>
      </section>`
    case 'TST7':
      return `<section class="builder-chat"${marker}>${title}${copy}
        <div class="builder-chat-messages" data-element-layout-target>${body}
          ${children.every(({ hidden }) => hidden) ? `<p>${h(value.emptyMessage || 'No comments yet.')}</p>` : ''}
        </div>
      </section>`
    case 'FOOT10':
      return `<div class="builder-app-footer"${marker}>
        <div class="builder-app-footer-intro">
          ${link(logo + h(value.useStudioName === false ? value.action || siteName : siteName), '#top', ' class="builder-brand"', homePage)}
          ${title}${copy}
        </div>
        <div class="builder-app-footer-items" data-element-layout-target>${body}</div>
      </div>`
  }
}
