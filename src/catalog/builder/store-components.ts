import { escapeHtml as h } from '../../exports/markup'
import { catalogDialog } from '../elements/details'
import type { BuilderComponentProps as Props } from './components'
import { navbarPhoneBreakpoint } from '../elements/model'
import { storeOptionGroups, storeVariants } from './store-model'

const paragraphs = (value?: string) => (value ?? '').split(/\n\s*\n/).filter((line) => line.trim())
  .map((line) => `<p>${h(line)}</p>`).join('')

function swatches(value: Props['value']) {
  return storeOptionGroups(value).map(({ title, choices }, group) => {
    const first = choices.findIndex(({ unavailable }) => !unavailable)
    return `<fieldset class="store-swatches" data-store-swatches="${group}">
      <legend>${h(title)}</legend>${choices.map(({ label, color, unavailable }, index) => `<button type="button"
        data-store-option="${h(label)}" aria-pressed="${index === first}"${unavailable ? ' disabled' : ''}
        ${color ? ` style="--swatch-color:${h(color)}"` : ''}>${h(label)}</button>`).join('')}
    </fieldset>`
  }).join('')
}

function productLinks(props: Props, saved = false) {
  return [...(props.storeProducts ?? [])].flatMap(([key, product]) => {
    const title = product.title || 'Product'
    const dialog = product.dialogTarget && props.storeDialog?.(product.dialogTarget)
    const item = dialog
      ? `<button type="button" data-catalog-open="${h(dialog)}" aria-haspopup="dialog">${h(title)}</button>`
      : props.link(h(title), product.url || (product.destinationPage ? '#content' : '#' + key), saved ? ' data-store-saved-link' : '', product.destinationPage)
    return item.startsWith('<span aria-disabled') ? [] : [{ key, item }]
  })
}

function storeSearch(props: Props, marker = '') {
  const { node: { id }, value } = props
  const label = props.node.kind === 'BROWSE1' ? value.title || 'Search products' : 'Search products'
  const categories = [...new Set([...(props.storeProducts?.values() ?? [])].map(({ category }) => category).filter(Boolean))]
  return `<div class="store-search"${marker} data-store-search>
    <label for="${id}-search" class="builder-sr">${h(label)}</label>
    <input id="${id}-search" type="search" placeholder="${h(value.location || 'Search the store')}" autocomplete="off" aria-controls="${id}-results">
    ${value.searchCategories && categories.length ? `<select aria-label="${h(value.action || 'Search category')}" data-store-search-category>
      <option value="">${h(value.searchAllLabel || 'All categories')}</option>${categories.map((category) => `<option>${h(category!)}</option>`).join('')}</select>` : ''}
    <div class="store-search-results" id="${id}-results" hidden>
      <div data-store-recent hidden><p>Recent searches</p><ul></ul><button type="button" data-store-clear-recent>Clear recent searches</button></div>
      <ul data-store-matches>${productLinks(props).map(({ key, item }) => {
        const product = props.storeProducts?.get(key)
        return `<li data-store-search-result data-search-category="${h(product?.category ?? '')}"
          data-search-formats="${h(product?.formats?.join(' ') ?? '')}">${item}</li>`
      }).join('')}</ul>
      <p role="status" data-store-no-results hidden>${h(value.emptyMessage || 'No matching products.')}</p>
    </div>
  </div>`
}

export function storeElement(props: Props) {
  const { node: { kind, id }, value, marker, children, link, siteName, homePage, logo } = props
  const parts = children.map(({ html }) => html).join('')
  const title = value.title ?? ''
  const heading = title ? `<h2>${h(title)}</h2>` : ''
  const copy = paragraphs(value.text)
  switch (kind) {
    case 'CARD12':
      if (!value.digitalProduct) return
      // Digital products use the same cart and product model as retail cards.
    case 'CARD5': {
      const digital = kind === 'CARD12'
      const detail = value.productDetail && !value.requestOnly
      const heat = value.spiceLevel === undefined ? '' : `<p class="builder-spice" data-spice-level="${value.spiceLevel}">
        <span aria-hidden="true">${'●'.repeat(value.spiceLevel)}${'○'.repeat(3 - value.spiceLevel)}</span>
        <span>${['No heat', 'Mild', 'Medium', 'Hot'][value.spiceLevel]}</span></p>`
      const glass = digital ? value.glassSurface !== false : value.glassSurface === true
      const spotlight = digital || glass
      const key = props.productKey ?? id
      const name = title || 'Product'
      const productVariants = storeVariants(key, value)
      const customPrices = productVariants.some(({ priceCents }) => priceCents !== undefined)
      const startingPrice = productVariants[0]?.priceCents ?? value.priceCents ?? 0
      const gallery = children.filter(({ kind }) => kind === 'CAR4').map(({ html }) => html).join('')
      const image = value.cardMedia !== false && (props.hasPicture || value.usePlaceholder)
        ? productMedia(value, props.picture, props.secondaryPicture) : ''
      const info = value.cardDetails !== false ? copy : ''
      const specs = value.productSpecs?.filter(({ label, value }) => label.trim() && value.trim())
      const request = value.requestOnly && value.requestField
        ? ` data-request-field="${h(value.requestField)}" data-request-item="${h(name)}"` : ''
      const order = detail || (digital && children.some(({ kind }) => kind === 'OVR1') && !value.destinationPage) ? '' : props.dialogTarget
        ? `<button type="button" class="builder-button builder-outline" data-catalog-open="${h(props.dialogTarget)}" aria-haspopup="dialog">${h(value.action || 'View details')}</button>`
        : value.url || value.destinationPage ? link(h(value.action || 'View details'), value.url || '#content', ' class="builder-button builder-outline"' + request, value.destinationPage)
          : value.body ? `<button type="button" class="builder-button builder-outline" data-catalog-open="${id}-details" aria-haspopup="dialog">${h(value.action || 'View details')}</button>` : ''
      const fileDetails = digital && (value.formats?.length || value.fileSizeLabel) ? `<p class="builder-file-details">
        ${value.formats?.map((format) => `<span>${h(format)}</span>`).join('') ?? ''}${value.fileSizeLabel ? `<span>${h(value.fileSizeLabel)}</span>` : ''}</p>` : ''
      const card = `<article class="builder-card builder-${kind}"${marker} data-builder-item data-category="${h(value.category ?? '')}"
        ${digital && value.formats?.length ? `data-store-formats="${h(JSON.stringify(value.formats))}"` : ''}
        data-store-price="${startingPrice}" data-store-product="${h(key)}" data-store-quick-motion="${value.quickAddMotion !== false}"
        ${value.addMotion && value.addMotion !== 'none' ? ` data-store-add-motion="${value.addMotion}"` : !value.addMotion && value.addBounce ? ' data-store-add-bounce' : ''}
        ${value.productQuantity ? ' data-store-quantity-available' : ''}
        ${spotlight ? `data-builder-feature data-card-spotlight="${value.spotlight !== false}" data-card-glass="${glass}"
          data-card-tilt="${value.tilt !== false ? value.tiltDegrees ?? 4 : 0}"` : ''}
        data-store-motion-time="${value.transitionMs ?? 250}" style="--store-motion-time:${value.transitionMs ?? 250}ms;
        ${spotlight ? `--card-photo-lift:${value.cardPhotoLift ?? 14}px;--card-photo-zoom:${value.cardImageZoom === false ? 1 : (value.cardZoomPercent ?? 112) / 100};
          --spot-size:${value.spotlightSize ?? 260}px;--spot-strength:${value.glowIntensity ?? 19}%;
          --card-glass-alpha:${value.glassOpacity ?? 82}%;--card-glass-blur:${value.glassBlur ?? 14}px` : ''}"${detail ? ' data-store-detail' : ''}>
        ${gallery || image}<div class="builder-card-copy" data-element-layout-target>
          ${value.category ? `<span class="builder-category">${h(value.category)}</span>` : ''}
          <h${detail ? 2 : 3}>${h(name)}</h${detail ? 2 : 3}>${heat}${info}${fileDetails}
          ${specs?.length ? `<ul class="store-spec-chips" aria-label="Specifications">${specs.map(({ label, value }) => `<li>${h(label)} <strong>${h(value)}</strong></li>`).join('')}</ul>` : ''}
          <p class="store-price"><strong${customPrices ? ' data-store-variant-price aria-live="polite"' : ''}>${h(props.money(startingPrice))}</strong>
            ${value.oldPriceCents !== undefined && (customPrices || value.oldPriceCents > startingPrice)
              ? `<del data-store-old-price="${value.oldPriceCents}"${value.oldPriceCents <= startingPrice ? ' hidden' : ''}>${h(props.money(value.oldPriceCents))}</del>` : ''}</p>
          ${value.wishlisting && !value.requestOnly ? `<button class="store-wishlist" type="button" data-store-wishlist="${h(key)}" aria-pressed="false" aria-label="${h('Save ' + name)}">♡</button>` : ''}
          ${children.filter(({ kind }) => kind !== 'CAR4').map(({ html }) => html).join('')}
          ${value.comparable && props.productAvailable !== false ? `<label class="store-compare-check" hidden>
            <input type="checkbox" data-compare-product="${h(key)}" aria-label="${h('Compare ' + name)}"> Compare</label>` : ''}
          ${value.requestOnly ? '' : productControls(value, key, name, props.productAvailable !== false, children.some(({ kind }) => kind === 'BROWSE8'))}${order}
        </div>
        ${value.body && !value.url && !value.destinationPage && !props.dialogTarget && !detail
          ? catalogDialog(id + '-details', name, paragraphs(value.body)) : ''}</article>`
      return value.productModal ? catalogDialog(id + '-product-dialog', name, card) : card
    }
    case 'SIDE7': {
      const action = value.url || value.destinationPage ? link(h(value.action || 'Demo checkout'), value.url || '#content',
        ' class="builder-button builder-BTN1"', value.destinationPage) : '<p>Demo checkout. No orders or payments are submitted.</p>'
      const legacyCheckout = !value.cartInline && value.url === '#store-cart'
        ? link('Demo checkout', '#store-checkout', ' class="builder-button builder-BTN1"') : ''
      const total = '<p role="status">Total <strong data-cart-total></strong></p><div class="store-cart-actions" data-element-layout-target>' +
        legacyCheckout + action + parts + '</div>'
      const lines = '<div data-cart-lines></div><p data-cart-empty>Your cart is empty.</p>' +
        (value.stickyCartTotal ? '<div class="store-cart-sticky-total">' + total + '</div>' : total)
      if (value.cartInline) return `<section class="builder-cart store-cart-page"${marker} data-builder-cart>${heading}${copy}${lines}</section>`
      return `<div class="builder-cart"${marker} data-element-container="true" data-builder-cart data-store-drawer data-cart-motion="${value.cartMotion !== false}"
        data-store-motion-time="${value.transitionMs ?? 240}" style="--store-motion-time:${value.transitionMs ?? 240}ms">
        <button type="button" class="builder-button builder-outline" data-catalog-open="${id}-cart" aria-haspopup="dialog">
          ${h(title || 'Cart')} <span data-cart-count>0</span></button>${catalogDialog(id + '-cart', title || 'Cart', lines)}</div>`
    }
    case 'NAV6': {
      const desktopLinks = children.filter(({ kind, menuFooter }) => !['SIDE7','BROWSE1'].includes(kind) && !menuFooter).map(({ html }) => html).join('')
      const tools = children.filter(({ kind, menuFooter }) => kind === 'SIDE7' || menuFooter).map(({ html }) => html).join('')
      const generated = value.autoNavigation ? props.navigation.map((page) => link(h(page.title), '#content', '', page.id, true)).join('') : ''
      const search = children.find(({ kind }) => kind === 'BROWSE1')?.html ?? storeSearch(props)
      const navbar = props.config.navbar
      const phone = navbar?.phoneMax ?? navbarPhoneBreakpoint('NAV6')
      const tablet = Math.max(phone + 1, navbar?.tabletMax ?? 1023)
      return `<div class="store-navigation pf-nav"${marker} data-store-nav data-hide-categories="${value.hideCategoriesOnScroll !== false}"
        data-navbar-phone="${navbar?.phone ?? 'expanded'}" data-navbar-tablet="${navbar?.tablet ?? 'expanded'}" data-navbar-desktop="expanded"
        data-navbar-phone-max="${phone}" data-navbar-tablet-max="${tablet}" data-navbar-side="${navbar?.toggleSide ?? 'right'}" data-drawer-side="${navbar?.drawerSide ?? 'right'}">
        <div class="store-nav-top"${value.search !== false ? ' data-nav-has-search' : ''}>
          ${link(logo + h(value.useStudioName === false ? value.action || 'Store' : siteName), '#top', ' class="builder-brand"', homePage, value.activeLink)}
          ${value.search !== false ? search : ''}
          <div class="store-nav-actions">${value.wishlisting !== false ? `<button type="button" class="builder-button builder-outline" data-nav-wishlist data-catalog-open="${id}-wishlist" aria-haspopup="dialog" aria-label="Wishlist">Wishlist</button>` : ''}${tools}</div>
          <button type="button" class="pf-menu-toggle" aria-expanded="false" aria-label="Open navigation" aria-controls="${id}-menu"><span aria-hidden="true">☰</span></button>
        </div>
        <div class="pf-menu-scrim" hidden></div>
        <div class="pf-nav-panel" id="${id}-menu">
          <div class="pf-menu-heading" hidden><strong>${h(title || 'Store navigation')}</strong><button class="pf-menu-close" type="button" aria-label="Close navigation">×</button></div>
          <nav aria-label="${h(title || 'Store navigation')}" class="store-categories" data-element-layout-target>${generated}${desktopLinks}</nav>
        </div>
        ${value.wishlisting !== false ? catalogDialog(id + '-wishlist', 'Wishlist',
          '<p data-store-no-saved>No saved products on this page.</p><ul>' +
          productLinks(props, true).map(({ key, item }) => `<li data-store-saved-product="${h(key)}" hidden>${item}</li>`).join('') + '</ul>') : ''}
      </div>`
    }
    case 'BROWSE1': {
      const target = value.browseTarget || (props.browseEmbedded ? props.browseTarget : undefined)
      if (!target) return storeSearch(props, marker)
      const label = value.title || 'Search this collection'
      return `<div class="library-collection-search"${marker} data-library-search-target="${h(target)}">
        <label for="${id}-library-query">${h(label)}</label>
        <input id="${id}-library-query" data-library-query type="search" list="${id}-suggestions"
          placeholder="${h(value.location || 'Search items')}" disabled>
        <datalist id="${id}-suggestions"></datalist>
        ${value.searchCategories ? `<select aria-label="${h(value.action || 'Search category')}" data-library-search-category hidden>
          <option value="">${h(value.searchAllLabel || 'All categories')}</option></select>` : ''}
        ${value.searchLocations ? `<select aria-label="${h(value.searchLocationLabel || 'Search location')}" data-library-search-location hidden>
          <option value="">All locations</option></select>` : ''}
        <p data-library-search-unavailable>${props.preview ? 'Choose a collection on this page.' : 'Search is unavailable.'}</p>
      </div>`
    }
    case 'BROWSE2': case 'BROWSE3': case 'BROWSE4': case 'BROWSE9': case 'SIDE4':
      return `<div class="store-browse-slot"${marker} data-store-browse="${kind === 'SIDE4' ? 'BROWSE3' : kind}" data-browse-target="${h(props.browseTarget ?? '')}"
        ${kind === 'BROWSE2' ? `data-browse-counts="${value.browseCounts !== false}" data-browse-all="${h(value.searchAllLabel || 'All')}" style="--browse-glow:${value.browseGlow ?? 36}%"` : ''}
        data-browse-label="${h(title)}" data-browse-placeholder="${h(value.location ?? '')}"${props.browseEmbedded ? ' data-browse-embedded' : ''}>
        <div data-store-browse-controls></div>${parts}${props.preview && !props.browseTarget ? '<p>Choose a collection in Content.</p>' : ''}
      </div>`
    case 'CAR4': return `<div class="store-gallery"${marker} data-store-gallery data-store-motion="${value.imageSwap !== false}" data-store-motion-time="${value.transitionMs ?? 220}">
      ${title ? `<h3>${h(title)}</h3>` : ''}
      <div class="store-gallery-images" data-element-layout-target>${parts || '<p>Add product images.</p>'}</div>
      <div class="store-gallery-thumbs" role="group" aria-label="Choose product photo" hidden></div>
    </div>`
    case 'GRID7': return `<section class="store-mosaic"${marker} data-lightbox-gallery="${value.galleryNavigation !== false}">${heading}${copy}
      <div class="store-mosaic-grid" data-element-layout-target>${parts || '<p>Add promotion tiles.</p>'}</div>
    </section>`
    case 'TST10': {
      const counts = value.ratingBars ?? [0, 0, 0, 0, 0]
      const total = counts.reduce((sum, count) => sum + count, 0)
      const average = total ? (counts.reduce((sum, count, index) => sum + count * (index + 1), 0) / total).toFixed(1) : '–'
      return `<section class="store-ratings"${marker} data-store-ratings="${value.countMotion !== false}">${heading}${copy}
        ${value.example ? '<span class="builder-example">Sample reviews</span>' : ''}
        <div class="store-ratings-grid"><div><p><strong>${average}</strong> out of 5</p><p>${total} ratings</p>
          <ul>${[...counts].reverse().map((count, index) => `<li><span>${5 - index} stars</span>
            <span class="store-rating-track" aria-hidden="true"><span style="--rating-width:${total ? Math.round(count / total * 100) : 0}%"></span></span>
            <span>${count}</span></li>`).join('')}</ul></div>
          <div data-element-layout-target>${parts}</div>
        </div>
      </section>`
    }
    case 'FOOT5': return `<div class="builder-footer store-footer"${marker}>
      <div>${link(logo + h(siteName), '#top', ' class="builder-brand"', homePage)}${heading}${copy}</div>
      <div class="store-footer-links" data-element-layout-target>${parts}</div>
    </div>`
    case 'BROWSE8': return `<div class="store-option-element"${marker}>${title ? `<h3>${h(title)}</h3>` : ''}
      ${swatches(value)}${parts}
    </div>`
    case 'CHECKOUT': return `<section class="store-checkout builder-cart"${marker} data-builder-cart data-checkout-summary>${heading}${copy}
      <div data-cart-lines></div><p data-cart-empty>Your cart is empty.</p>
      <p role="status">Total <strong data-cart-total></strong></p>
      <button class="builder-button builder-BTN1" type="button" data-store-checkout disabled>${h(value.action || 'Complete demo')}</button>
      <p role="status" data-store-checkout-result data-confirmation="${h(value.success || 'Demo complete. No order was placed and no payment was taken.')}"></p>
      <div data-element-layout-target>${parts}</div>
    </section>`
  }
}

export function productControls(value: Props['value'], id: string, name: string, available: boolean, hasSwatches: boolean) {
  const variant = storeVariants(id, value)[0]
  const disabled = !available || (storeOptionGroups(value).length > 0 && !variant)
  return `${!hasSwatches ? swatches(value) : ''}
    ${value.productDetail || value.productQuantity ? `<div class="store-quantity"${value.productQuantity ? ' data-store-compact-quantity' : ''}>
      <button type="button" aria-label="Decrease quantity" data-store-step="-1">−</button>
      <label><span>Quantity</span> <input type="number" min="1" max="99" value="1" data-store-quantity></label>
      <button type="button" aria-label="Increase quantity" data-store-step="1">+</button>
    </div>` : ''}
    <button class="builder-button builder-BTN1 store-quick-add" type="button" data-builder-add="${h(variant?.id ?? id)}" aria-label="${h('Add ' + name + ' to cart')}"${disabled ? ' disabled' : ''}>${disabled ? 'Unavailable' : 'Add to cart'}</button>
    <span role="status" class="builder-sr"></span>`
}

export function productMedia(value: Props['value'], picture: string, alternate: string | undefined) {
  return `<div class="store-product-media"${value.imageSwap !== false && alternate ? ' data-store-image-swap' : ''}>
    ${picture}${alternate ? `<div aria-hidden="true" class="store-alternate">${alternate}</div>` : ''}
    ${value.productBadge ? `<span class="builder-badge store-product-badge">${h(value.productBadge)}</span>` : ''}
  </div>`
}
