import { escapeHtml as h } from '../../exports/markup'
import type { SitePage } from '../../project/layout'
import { isHttpsLink, navbarPhoneBreakpoint, type ElementOptions, type InsertedElement } from '../elements/model'
import { catalogDialog } from '../elements/details'
import { readableOn } from '../elements/themes'
import { bookingField } from '../elements/photography-components'
import { progressBar } from '../elements/resume-components'
import { bookingStepIndex, defaultBookingSteps, buttonKinds, cardKinds, carouselKinds, footerKinds, formKinds, gridKinds, imageKinds, kindIn, navKinds, quoteKinds,
  supportsLocalForm, type BuilderAppearance, type BuilderContent } from './model'
import { editorialElement, editorialText, editorialQuote } from './editorial-components'
import { consultingElement } from './consulting-components'
import { builderIcon as icon, buttonAppearance } from './button-markup'
import { businessElement } from './business-components'
import { constructionElement, phoneLink } from './construction-components'
import { storeElement } from './store-components'
import { downloadElement } from './download-components'
import { fashionElement } from './fashion-components'
import { countdown, productStage } from './product-components'
import { groceryElement } from './grocery-components'
import { techElement } from './tech-components'
import { launchElement } from './launch-components'
import { appElement } from './app-components'
import { docsElement } from './docs-components'
import { waitlistElement, waitlistTiming } from './waitlist-components'
import { restaurantElement } from './restaurant-components'
import { stayElement } from './stay-components'
import { scheduleElement } from './schedule-components'
import { libraryVariant, pictureSwap } from './library-variants'
import { libraryLayout } from './library-layouts'
import { libraryDialogOptions, libraryOverlay } from './library-overlays'

export type BuilderComponentProps = {
  python?: boolean
  node: InsertedElement; value: BuilderContent; config: ElementOptions; heading: number; picture: string; marker: string
  link: (label: string, url: string, marker?: string, page?: string, announce?: boolean, related?: boolean, shopCategory?: string, shopFormat?: string) => string
  children: { html: string; id: string; title?: string; category?: string; kind: InsertedElement['kind']; hidden?: boolean; menuFooter?: boolean; footerSocial?: boolean;
    finish?: { color?: string; filter?: BuilderContent['finishFilter']; unavailable?: boolean } }[]
  siteName: string; logo: string; page: SitePage; anchor: string
  navigation: SitePage[]; preview: boolean; video?: string; captions?: string
  sitePages?: SitePage[]
  roadmapPhase?: boolean
  homePage: string; step?: number
  money: (amount: number) => string
  currencyCode?: string
  variantTargetAnchor?: string
  dialogTarget?: string
  hasPicture: boolean
  secondaryPicture?: string
  avatarPicture?: string
  articleByline?: BuilderContent
  accordion?: { single: boolean; group: string; open: boolean; number?: number }
  downloadHref?: string
  letters?: number
  iconSet?: BuilderAppearance['icons']
  productKey?: string
  productAvailable?: boolean
  storeProducts?: ReadonlyMap<string, BuilderContent>
  storeDialog?: (id: string) => string | undefined
  browseTarget?: string
  browseEmbedded?: boolean
}
type Props = BuilderComponentProps
const title = (value?: string, level = 2) => value?.trim() ? `<h${level}>${h(value)}</h${level}>` : ''
const text = (value?: string) => (value ?? '').split(/\n\s*\n/).filter((line) => line.trim()).map((line) => `<p>${h(line)}</p>`).join('')
const list = (values?: string[]) => values?.length ? '<ul>' + values.filter(Boolean).map((line) => '<li>' + h(line) + '</li>').join('') + '</ul>' : ''
const closed = ' data-element-container="false"'
function articleByline(value: BuilderContent, avatar?: string, page = false) {
  const date = value.publishedOn ? new Date(value.publishedOn + 'T00:00:00Z') : undefined
  const formattedDate = date && Number.isFinite(date.valueOf())
    ? `<time datetime="${h(value.publishedOn!)}">${new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(date)}</time>` : ''
  if (!value.author && !value.readingTime && !formattedDate && !avatar && !(page && value.category)) return ''
  return `<div class="builder-article-byline${page ? ' builder-article-page-byline' : ''}">
    ${page && value.category ? `<span>${h(value.category)}</span>` : ''}${avatar ?? ''}
    ${value.author ? `<span>${h(value.author)}</span>` : ''}${formattedDate}
    ${value.readingTime ? `<span>${h(value.readingTime)}</span>` : ''}</div>`
}
function navigation({ marker, value, node, config, siteName, logo, link, navigation, children, homePage }: Props) {
  const id = node.id + '-menu'
  const settings = config.navbar
  const phoneMax = settings?.phoneMax ?? navbarPhoneBreakpoint(node.kind)
  const tabletMax = Math.max(phoneMax + 1, settings?.tabletMax ?? 1023)
  const brand = value.useStudioName === false ? value.action ?? '' : siteName
  const initials = node.kind === 'NAV2' && value.monogram?.trim()
  const brandContent = initials ? `<span class="builder-sr">${h(brand || initials)}</span>
    <svg class="builder-monogram" aria-hidden="true" viewBox="0 0 160 44" focusable="false">
      <text x="80" y="32" text-anchor="middle">${h(initials)}</text>
    </svg>` : logo + h(brand)
  return `<div class="builder-nav pf-nav builder-${node.kind}"${marker}
    ${node.kind === 'NAV8' ? ' data-library-indicator' : node.kind === 'NAV9' ? ' data-library-smart-nav' : ''}
    ${node.kind === 'NAV2' ? `data-centered-hairline="${value.navHairline !== false}" data-centered-underline="${value.navUnderline !== false}"${(settings?.transparent ?? value.transparentNav) ? ' data-campaign-nav' : ''}
      ${value.mastheadShrinkAt ? `data-masthead-shrink-at="${value.mastheadShrinkAt}"` : ''}
      style="--centered-nav-gap:${value.brandGap ?? 230}px;--centered-nav-time:${value.transitionMs ?? 240}ms;--monogram-time:${value.monogramDuration ?? 1200}ms"` : ''}
    ${node.kind === 'NAV5' ? `data-full-menu-reveal="${value.stagger !== false}" style="--full-menu-duration:${value.transitionMs ?? 420}ms;--full-menu-step:${value.staggerInterval ?? 80}ms"` : ''}
    ${node.kind === 'NAV1' && value.glassOnScroll ? 'data-glass-scroll' : ''}
    data-navbar-desktop="${node.kind === 'NAV5' ? settings?.desktop ?? 'sidebar' : 'expanded'}" data-navbar-tablet="${settings?.tablet ?? (node.kind === 'NAV5' ? 'sidebar' : 'dropdown')}" data-navbar-phone="${settings?.phone ?? 'sidebar'}" data-navbar-side="${settings?.toggleSide ?? 'right'}" data-drawer-side="${settings?.drawerSide ?? 'right'}"
    data-navbar-phone-max="${phoneMax}" data-navbar-tablet-max="${tabletMax}">
    ${link(brandContent, '#top', ' class="builder-brand"', homePage)}
    <button type="button" class="pf-menu-toggle" aria-expanded="false" aria-label="Open navigation" aria-controls="${id}"><span aria-hidden="true">☰</span></button>
    <div class="pf-menu-scrim" hidden></div>
    <div class="pf-nav-panel" id="${id}">
      <div class="pf-menu-heading" hidden><strong>${h(value.title ?? 'Menu')}</strong><button class="pf-menu-close" type="button" aria-label="Close navigation">×</button></div>
      <nav aria-label="${h(value.title || 'Main navigation')}" data-element-layout-target data-element-zone="navbar">
        ${value.autoNavigation ? navigation.map((entry) => link(h(entry.title), '#content', '', entry.id, true)).join('') : ''}
        ${children.map(({ html }) => html).join('')}
      </nav>
    </div></div>`
}

function form({ node, marker, value, preview, python, money, currencyCode }: Props, children: string) {
  if (node.kind === 'FORM1' && value.accountMock) {
    const signingUp = value.accountMock === 'sign-up'
    const label = signingUp ? 'Sign up' : 'Sign in'
    return `<section class="builder-form builder-FORM1"${marker} data-account-mock>
      ${title(value.title || label)}${text(value.text)}
      <p class="builder-badge">Demo only</p>
      <fieldset disabled><legend>${label} preview</legend>
      ${signingUp ? '<label>Name<input type="text" autocomplete="off"></label>' : ''}
      <label>Email<input type="email" autocomplete="off"></label>
      <label>Password<input type="password" autocomplete="off"></label>
      <button type="button" disabled>${h(value.action || label)}</button></fieldset>${children}</section>`
  }
  const questions = node.kind === 'FORM5'
  const validation = questions || node.kind === 'FORM7' || value.inlineValidation === true
  const local = !!(value.localForm && python && supportsLocalForm(node.kind, value))
  const entries = (value.fields ?? []).filter((field) => !field.password || local)
  const demo = node.kind === 'FORM6' && value.deliveryDemo === true
  const capsule = node.kind === 'FORM6' && value.newsletterCapsule !== false && entries.length === 1 &&
    !entries[0].attachment && (entries[0].type === 'email' || (demo && entries[0].type === 'text'))
  if (!entries.length) return `<section class="builder-form builder-${node.kind}"${marker}>${title(value.title)}${text(value.text)}
    ${emptyContent(value.emptyMessage, preview ? 'Add a field to make this form available.' : 'This form is currently unavailable.')}${children}</section>`
  const incomplete = entries.some(({ type, required, options, unavailable, attachment }) =>
    !attachment && required && ['radio', 'select'].includes(type) && !options.some((option) => option.trim() && !unavailable?.includes(option)))
  const endpoint = !demo && !preview && !incomplete
    ? local ? '/_reuseme/forms/' + node.id : isHttpsLink(value.endpoint ?? '') ? value.endpoint : undefined : undefined
  const status = demo ? 'Demo only. This check uses sample postcodes.' : preview ? 'Preview form. Entries stay in this preview.' : incomplete ? 'Complete the required choice fields.' :
    endpoint ? '' : 'This form is inactive until a submission endpoint is configured.'
  const labels = value.formSteps?.length ? value.formSteps : defaultBookingSteps
  const groups = node.kind === 'FORM7' && value.bookingStaged ? labels.map((label, index) => ({
    label: label || 'Step ' + (index + 1), entries: entries.filter((field) => bookingStepIndex(field, labels) === index),
    condition: value.formStepConditions?.find(({ step }) => step === index + 1),
  })).filter((group) => group.entries.length) : []
  const steps = (questions && entries.length > 1) || groups.length > 1
  const ratingField = node.kind === 'FORM10' ? value.feedbackField ?? entries.find(({ type }) => type === 'radio')?.id : undefined
  const fieldStyle = value.formFieldStyle ?? (node.kind === 'FORM3' && !capsule ? 'float' : 'standard')
  const renderField = (field: (typeof entries)[number]) => {
    const markup = field.password
      ? `<label class="ph-booking-field">${h(field.label)}<input type="password" name="${h(field.id)}" maxlength="${field.limit || 128}" autocomplete="new-password"${field.required ? ' required' : ''}${preview ? ' disabled' : ''}>
        <small>Demonstration only. This field does not create an account or sign you in.</small></label>`
      : bookingField(node.id, capsule && !field.placeholder ? { ...field, placeholder: field.label } : field,
        field.id === ratingField ? value.feedbackIcons ?? 'stars' : undefined, fieldStyle === 'float')
    return validation ? `<div data-question-step>${markup}<p class="builder-field-error" id="${node.id}-${field.id}-error"
      role="alert" data-question-error data-error-message="${h(field.validationMessage ?? '')}" hidden></p></div>` : markup
  }
  const fields = groups.length > 1
    ? groups.map(({ label, entries, condition }) => `<fieldset class="builder-booking-stage" data-booking-stage${condition
      ? ` data-stage-condition="${h(JSON.stringify(condition))}"` : ''}><legend tabindex="-1">${h(label)}</legend>${entries.map(renderField).join('')}</fieldset>`)
    : entries.map(renderField)
  const submit = `<button class="builder-button" type="submit"${endpoint ? '' : ' disabled'}>${h(value.action || 'Submit')}</button>`
  const confetti = !demo && value.formConfetti === true
  const quote = node.kind === 'FORM9' ? `<fieldset data-library-quote-estimator data-library-base="${value.priceCents ?? 0}" data-library-currency="${currencyCode ?? 'USD'}">
    <legend>Build your estimate</legend>${(value.pricingChoices ?? []).map(({ label, cents }) => `<label><input type="checkbox" name="quote_options" value="${h(label)}" data-library-quote-choice="${cents}"> ${h(label)} · ${h(money(cents))}</label>`).join('')}
    <p>Estimated total <output data-library-quote-total>${h(money(value.priceCents ?? 0))}</output></p></fieldset>` : ''
  const formMarkup = `${node.kind === 'FORM8' ? '' : title(value.title)}${text(value.text)}
    <form class="pf-form" method="post" data-form-field-style="${fieldStyle}" data-form-field-motion="${value.formFieldMotion !== false}"${endpoint ? ` action="${h(endpoint)}" data-endpoint="${h(endpoint)}"` : ''}${endpoint && local ? ` data-local-form="${h(node.id)}"` : ''}
      ${entries.some(({ attachment }) => !!attachment) ? ' enctype="multipart/form-data" data-form-multipart' : ''}
      ${confetti ? `data-waitlist-confetti style="--confetti-time:${value.confettiDuration ?? 680}ms;${waitlistTiming('confetti', value.confettiTiming)}"` : ''}
      ${demo ? ` data-delivery-demo data-delivery-prefixes="${h(JSON.stringify(value.deliveryPrefixes ?? []))}"
        data-delivery-unavailable="${h(value.deliveryUnavailable || 'Outside the sample delivery area.')}"` : ''}
      data-form-layout="${questions ? 'stacked' : value.formLayout ?? (node.kind === 'FORM2' ? 'columns' : 'stacked')}"${validation ? ' data-question-validation' : ''}${steps ? ' data-question-form' : ''}
      ${(node.kind === 'FORM7' && value.bookingFutureOnly !== false) || (questions && value.bookingFutureOnly) ? ' data-future-booking' : ''}
      ${(node.kind === 'FORM7' || questions) && value.hoursTimeZone?.trim() ? ` data-hours-time-zone="${h(value.hoursTimeZone.trim())}"` : ''}
      ${questions ? `data-question-effect="${value.stepEffect ?? 'rise'}" style="--question-time:${value.transitionMs ?? 320}ms;--question-easing:${value.stepEasing ?? 'ease-out'}"` : ''}
      data-sending="${h(value.sendingMessage || 'Sending…')}"
      data-success="${h(value.success || (demo ? 'This postcode matches the sample area.' : local ? 'Demo validated.' : 'Message sent.'))}"
      data-error="${h(value.error || (demo ? 'Use a postcode with 2 to 12 letters or numbers.' : 'The message could not be sent.'))}"
      aria-label="${h(value.title || 'Form')}"${node.kind === 'FORM2' && value.confidentialityNote?.trim() ? ` aria-describedby="${node.id}-privacy-note"` : ''}>
      ${node.kind === 'FORM2' && value.confidentialityNote?.trim() ? `<p class="builder-form-note" id="${node.id}-privacy-note">${h(value.confidentialityNote)}</p>` : ''}
      ${endpoint && local ? '<p class="builder-form-note">Demo only. The server validates and discards these entries.</p>' : ''}
      ${quote}${endpoint && local ? '<div hidden inert><label>Leave blank<input name="__reuseme_trap" type="text" tabindex="-1" autocomplete="off"></label></div>' : ''}
      ${steps ? '<div class="builder-question-meter" hidden><progress aria-label="Form progress"></progress><span data-question-position></span></div>' : ''}
      ${capsule ? `<div class="builder-newsletter-capsule">${fields.join('')}${submit}</div>` : fields.join('')}
      ${steps ? `<div class="builder-question-controls" hidden><button type="button" data-question-back>${h(value.backLabel?.trim() || 'Back')}</button><button type="button" data-question-next>${h(value.nextLabel?.trim() || 'Continue')}</button></div>` : ''}
      ${capsule ? '' : submit}
      <p role="status" data-form-status>${h(status)}</p></form>${children}`
  if (node.kind === 'FORM8') return `<section class="builder-form builder-FORM8"${marker}>
    <button type="button" data-catalog-open="${node.id}-form-dialog" aria-haspopup="dialog">${h(value.openLabel || 'Open form')}</button>
    ${catalogDialog(node.id + '-form-dialog', value.title || 'Form', formMarkup, ' data-library-form-dialog' + libraryDialogOptions(value), 'Close form')}</section>`
  return `<section class="builder-form builder-${node.kind}"${marker}>${formMarkup}</section>`
}

function emptyContent(message: string | undefined, fallback: string) {
  return `<p class="builder-empty-message">${h(message?.trim() || fallback)}</p>`
}

function collection({ node, marker, value, config, children, python, preview }: Props) {
  const cols = config.layout?.columns ?? config.columns
  const style = cols ? ` style="--builder-columns:${cols}"` : ''
  const browse = children.filter(({ kind }) => ['BROWSE1','BROWSE2','BROWSE3','BROWSE4','BROWSE5','BROWSE6','BROWSE9','PAGE6','SIDE4'].includes(kind))
  const pages = children.filter(({ kind }) => ['PAGE1','PAGE3','PAGE4','PAGE5','PAGE7','PAGE8','PAGE9'].includes(kind))
  const rows = children.filter((child) => !browse.includes(child) && !pages.includes(child))
  const server = python && !preview && value.serverPagination && !value.shopFilters && !browse.length && !pages.length &&
    value.search === false && value.filters === false && rows.length > 0
  const items = rows.map(({ html }, index) => server
    ? '<!--reuseme-row:' + node.id + ':' + index + '-->' + html + '<!--reuseme-end-row-->' : html).join('')
  return `<section class="builder-collection builder-${node.kind}"${marker}${style} data-offset-grid="${!!value.offsetGrid}" data-equal-height="${value.equalHeight !== false}"
    ${node.kind === 'GRID2' ? ` data-lightbox-gallery="${value.galleryNavigation !== false}"` : ''}
    ${value.linedGrid && node.kind === 'GRID1' ? ' data-lined-grid' : ''} data-builder-collection="${h(node.id)}"
    ${server ? 'data-python-pagination="' + rows.length + '"' : ''}
    data-search="${value.search ?? (node.kind === 'GRID5')}" data-filters="${value.filters ?? (node.kind === 'GRID5')}" data-size="${config.pageSize ?? 9}"
    data-filter-style="${value.filterStyle ?? 'select'}" data-filter-motion="${value.filterMotion !== false}" data-filter-duration="${value.transitionMs ?? 240}" data-empty-message="${h(value.emptyMessage ?? 'No matching items.')}"
    ${value.shopFilters ? ' data-store-shop' : ''}${value.shopControls === 'elements' ? ' data-store-explicit-controls' : ''}${value.loadInBatches ? ' data-load-in-batches' : ''}${value.categoryRail ? ' data-store-category-rail' : ''}>
    ${title(value.title)}${text(value.text)}${browse.map(({ html }) => html).join('')}
    <div class="builder-grid" data-element-layout-target>${items}</div>
    ${server ? '<!--reuseme-pager:' + node.id + '-->' : ''}${pages.map(({ html }) => html).join('')}${items ? '' : emptyContent(value.emptyMessage, 'No items to show yet.')}</section>`
}

function mediaPlayer({ value, video, captions, marker, node, picture, config }: Props, children: string) {
  const player = video ? `<video controls${config.loop ? ' loop' : ''} preload="none" width="1280" height="720" playsinline src="${h(video)}">
    ${captions ? `<track kind="captions" srclang="en" label="English" default src="${h(captions)}">` : ''}</video>`
    : '<p>Choose a video in the element settings.</p>'
  if (node.kind === 'VIDEO') return `<section class="builder-video"${marker}>${title(value.title)}${player}${text(value.text)}${children}</section>`
  return `<article class="builder-card builder-video-card"${marker}${value.filmPulse ?? value.launchFilm
    ? ` data-film-pulse="true" style="--film-pulse-time:${value.filmPulseSeconds ?? 3}s"` : ''}>${title(value.title, 3)}${text(value.text)}
    <button type="button" data-catalog-open="${node.id}-video" aria-haspopup="dialog"
      aria-label="${h(value.action || 'Play video')}">${picture}<span>${h(value.action || 'Play video')}</span></button>
    ${catalogDialog(node.id + '-video', value.title || 'Video', player)}${children}</article>`
}

export function builderComponent(props: Props): string {
  const { node: { id, kind }, value, config, marker, picture, heading, link, siteName, logo, page } = props
  const name = value.useStudioName ? (kind === 'HEAD1' && value.title ? value.title + ' ' : '') + siteName : value.title
  const children = props.children.map(({ html }) => html).join('')
  const copy = text(value.text)
  const cardAttrs = ` data-builder-item data-category="${h(value.category ?? '')}"`
  const arrow = kind === 'CARD4' ? '<span class="builder-horizontal-arrow" aria-hidden="true">&rarr;</span>' : ''
  const action = value.action && (value.url || value.destinationPage)
    ? link(h(value.action) + arrow, value.url ?? '', value.workCursor
      ? ' class="builder-button builder-outline builder-work-view"' : ' class="builder-button builder-outline"', value.destinationPage, !!value.activeLink, false, value.shopCategory) : ''
  const category = value.category ? `<span class="builder-category">${h(value.category)}</span>` : ''
  const variant = libraryVariant(props)
  if (variant !== undefined) return variant
  const feature = libraryLayout(props)
  if (feature !== undefined) return feature
  const overlay = libraryOverlay(props)
  if (overlay !== undefined) return overlay
  const restaurant = kind === 'GROUP' && value.timelineLayout ? undefined : restaurantElement(props)
  if (restaurant !== undefined) return restaurant
  const stay = stayElement(props)
  if (stay !== undefined) return stay
  const schedule = scheduleElement(props)
  if (schedule !== undefined) return schedule
  const waitlist = waitlistElement(props)
  if (waitlist !== undefined) return waitlist
  const docs = kind === 'GROUP' && value.timelineLayout ? undefined : docsElement(props)
  if (docs !== undefined) return docs
  if (kind === 'HERO3') return productStage(props)
  if (kind === 'INFO8') return countdown(props)
  const app = kind === 'GROUP' && value.timelineLayout ? undefined : appElement(props)
  if (app !== undefined) return app
  const launch = launchElement(props)
  if (launch !== undefined) return launch
  const tech = techElement(props)
  if (tech !== undefined) return tech
  const grocery = groceryElement(props)
  if (grocery !== undefined) return grocery
  const consulting = consultingElement(props)
  if (consulting !== undefined) return consulting
  const construction = constructionElement(props)
  if (construction !== undefined) return construction
  const editorial = editorialElement(props)
  if (editorial !== undefined) return editorial
  const business = businessElement(props)
  if (business !== undefined) return business
  const store = storeElement(props)
  if (store !== undefined) return store
  const download = downloadElement(props)
  if (download !== undefined) return download
  const fashion = fashionElement(props)
  if (fashion !== undefined) return fashion

  if (kindIn(navKinds, kind)) return navigation(props)
  if (kindIn(footerKinds, kind)) return `<div class="builder-footer builder-${kind}"${marker}${kind === 'FOOT2' && value.footerDividerGlow ? ' data-footer-divider-glow' : ''}>
    ${kind === 'FOOT4' ? `<div class="builder-oversized-brand">${link(
      logo + `<span data-footer-fill="${value.footerFill !== false}" style="--footer-fill-color:${value.footerFillColor ?? 'color-mix(in srgb,var(--page-ink) 62%,var(--page-accent))'};
        --footer-fill-time:${value.transitionMs ?? 720}ms">${h(name ?? siteName)}</span>`,
      '#top', ' class="builder-brand"', props.homePage)}</div>` : `<div class="builder-brand">${logo}${h(name ?? '')}</div>`}${copy}
      <div class="builder-links" data-element-layout-target>${children}</div></div>`
  if (kindIn(buttonKinds, kind)) {
    if (value.appStore) {
      const store = value.appStore === 'ios' ? 'App Store' : 'Google Play'
      const available = isHttpsLink(value.url ?? '')
      const label = `<span class="builder-app-store-icon" aria-hidden="true">${value.appStore === 'ios' ? '&#8595;' : '&#9655;'}</span>
        <span>${h(name || store)}${available ? '' : '<small>Link not set</small>'}</span>`
      return link(label, available ? value.url! : '', ` class="builder-button builder-${kind} builder-app-store"${marker}${buttonAppearance(value)}`)
    }
    const menuDescription = kind === 'BTN4' && value.menuDescription?.trim() ? value.menuDescription.trim() : undefined
    const menuAttrs = menuDescription ? ` aria-label="${h(name || 'Link')}" aria-describedby="${id}-menu-description"` : ''
    const suffix = kind === 'BTN7' ? ' ↗' : kind === 'BTN4' ? '↗' : kind === 'UTL2' ? '↑' : kind === 'UTL8' ? '↓' : ''
    const buttonAttrs = buttonAppearance(value) + (kind === 'BTN9' && value.liquidFill !== false
      ? ` data-liquid-fill style="--liquid-duration:${value.transitionMs ?? 340}ms;--liquid-easing:${value.liquidEasing ?? 'cubic-bezier(.2,.75,.28,1)'};${value.liquidColor ? `--liquid-color:${value.liquidColor};--liquid-text:${readableOn(value.liquidColor)};` : ''}"` : '') + (value.heroScrollCue ? ' data-hero-scroll-cue' : '') + (value.compareLink ? ' data-compare-link' : '') + (kind === 'BTN5' && name ? ' title="' + h(name) + '"' : '') +
      (kind === 'BTN8' ? ` data-magnetic="${value.magneticStrength ?? 8}"` : '') +
      (kind === 'BTN7' ? ` data-floating-action="${value.mobileOnly ? 'phone' : 'all'}" data-floating-side="${value.floatingSide ?? 'right'}"
        data-floating-reveal="${value.floatingReveal ?? 'intro'}" style="--floating-offset:${value.floatingOffset ?? 16}px;--floating-duration:${value.transitionMs ?? 300}ms"` : '')
    const buttonText = menuDescription
      ? `<span class="builder-mega-icon" aria-hidden="true">${icon(value.icon || '↗', props.iconSet)}</span>
        <span class="builder-mega-link-copy"><strong>${h(name || 'Link')}</strong><small id="${id}-menu-description">${h(menuDescription)}</small></span>`
      : kind === 'BTN5' && value.icon
      ? `<span aria-hidden="true" data-library-rail-icon>${icon(value.icon, props.iconSet)}</span><span class="builder-sr">${h(name || 'Social profile')}</span>`
      : kind === 'BTN7'
        ? `<span class="builder-floating-icon" aria-hidden="true">${icon(value.icon || suffix.trim(), props.iconSet)}</span>
          <span class="builder-floating-label">${h(name || 'Open')}</span>`
        : h(name ?? 'Link') + (value.icon || suffix ? `<span aria-hidden="true"${value.icon ? ' data-library-rail-icon' : ''}>${icon(value.icon || suffix, props.iconSet)}</span>` : '')
    if (value.phone || value.useSitePhone) {
      const attrs = ` class="builder-button builder-${kind}"${marker}${buttonAttrs}`
      const label = name ? buttonText : h(value.phone || 'Call') +
        (value.icon ? `<span aria-hidden="true">${icon(value.icon, props.iconSet)}</span>` : '')
      return phoneLink(value.phone, label, attrs) || `<span data-element-linkable${attrs} aria-disabled="true">${label}</span>`
    }
    if (props.dialogTarget && !value.url && !value.destinationPage) return `<button type="button" class="builder-button builder-${kind}"
      ${marker}${buttonAttrs} data-catalog-open="${h(props.dialogTarget)}" aria-haspopup="dialog">${kind === 'BTN7' ? buttonText : h(name || 'Read details')}</button>`
    return link(buttonText, value.url ?? '',
      ` class="builder-button builder-${kind}"${marker}${buttonAttrs}${menuAttrs}`, value.destinationPage, !!value.activeLink, value.activeOnPages?.includes(page.id), value.shopCategory, value.shopFormat)
  }
  if (kindIn(gridKinds, kind)) return collection(props)
  if (kindIn(formKinds, kind)) return form(props, children)
  if (kindIn(carouselKinds, kind)) return `<div class="builder-carousel builder-${kind}"${marker} role="region" aria-label="${h(name || 'Carousel')}"
    ${props.children.every(({ hidden }) => hidden) ? 'data-carousel-empty' : ''}
    data-builder-carousel data-label="${h(name || 'Carousel')}" data-auto="${config.autoplay ?? (['CAR1','TST2','CAR3','CAR10'].includes(kind))}" data-loop="${config.loop !== false}" data-interval="${config.interval ?? (['CAR1','TST2','CAR3','CAR10'].includes(kind) ? 5 : 7)}"
    ${['CAR3','CAR7'].includes(kind) ? `data-center-carousel data-center-easing="${config.easing ?? 'ease-out'}"` : ''}
    ${kind === 'CAR1' || kind === 'CAR2' ? `data-timed-carousel data-center-easing="${config.easing ?? 'ease-out'}"` : ''}
    ${kind === 'CAR5' && value.scenicProgress ? 'data-scenic-progress' : ''}
    data-arrows="${value.arrows !== false}" data-dots="${value.dots !== false}" data-play="${config.controls !== false}" data-smooth="${value.carouselMotion !== 'instant'}"
    ${kind === 'CAR10' ? 'data-store-promotions' : ''}${kind === 'CAR9' || kind === 'TST8' ? ` data-library-carousel-deck data-deck-swipe="${value.deckSwipe !== false}"` : ''}
    data-fade="${['CAR5','CAR9','CAR10','TST2','TST8'].includes(kind)}"
    data-zoom="${kind === 'CAR5' && value.zoom !== false}" data-duration="${value.transitionMs ?? 800}"
    style="--slides-desktop:${kind === 'CAR1' ? 1 : value.desktopSlides ?? (kind === 'CAR2' ? 3 : 1)};--slides-tablet:${kind === 'CAR1' ? 1 : value.tabletSlides ?? (kind === 'CAR2' ? 2 : 1)};--slides-phone:${kind === 'CAR1' ? 1 : value.phoneSlides ?? (kind === 'CAR2' ? 1.2 : 1)};
    --side-scale:${(value.centerScale ?? 85) / 100};--side-opacity:${(value.centerOpacity ?? 68) / 100};--center-time:${value.transitionMs ?? 800}ms;${kind === 'CAR5' ? `--slide-zoom-time:${value.heroZoomSeconds ?? 12}s` : ''}">
    ${title(name)}<p class="builder-carousel-empty">${h(value.emptyMessage || 'No slides to show yet.')}</p>
    <div class="builder-slides"${props.children.filter(({ hidden }) => !hidden).length > 1 ? ' tabindex="0"' : ''} aria-label="Slides" data-element-layout-target>${props.children.map(({ html }) =>
      `<div class="builder-slide">${html}</div>`).join('')}</div><div class="builder-carousel-actions"></div>
      ${kind === 'CAR1' || kind === 'TST2' || kind === 'CAR3' || (kind === 'CAR2' && config.autoplay) || ((value.promotionSlides || value.scenicProgress) && value.dots === false) ? '<div class="builder-quote-progress" aria-hidden="true"><span></span></div>' : ''}</div>`
  if (kindIn(imageKinds, kind)) {
    const wrap = props.hasPicture ? 'span' : 'div'
    const opensLightbox = props.hasPicture && (kind === 'IMG8' || value.lightbox)
    const media = pictureSwap(props, !opensLightbox)
    const art = kind === 'IMG3' ? `<${wrap} class="builder-arch-frame"><${wrap} class="builder-arch-mask">${media}</${wrap}></${wrap}>` : media
    const tilt = value.mediaTilt ? `--media-tilt:${value.mediaTilt}deg;` : ''
    const arch = (kind === 'IMG3' ? ` data-arch-outline="${value.archOutline !== false}" data-arch-rise="${props.hasPicture && value.archRise !== false}"
      style="${tilt}--arch-offset:${value.archOffset ?? 7}px;--arch-duration:${value.transitionMs ?? 620}ms"` : tilt ? ` style="${tilt}"` : '') +
      (tilt ? ' data-media-tilt' : '')
    const libraryStyle = kind === 'IMG1' || kind === 'IMG6' ? ` library-photo library-${kind}` : ''
    if (opensLightbox) return `<figure class="builder-image builder-${kind} builder-lightbox${libraryStyle}"${marker}${cardAttrs}${arch}${value.hoverCaption ? ' data-hover-caption' : ''}${kind === 'IMG5' ? ' data-element-container="true"' : closed} data-builder-lightbox>
      <button type="button" data-catalog-open="${id}-lightbox" aria-label="${h('Enlarge ' + (name || 'image'))}" aria-haspopup="dialog">${art}<span class="builder-photo-zoom-icon" aria-hidden="true"></span></button>
      ${name || copy || children || action ? `<figcaption data-element-layout-target>${name ? `<strong>${h(name)}</strong>` : ''}${copy}${action}${children}</figcaption>` : ''}
      ${catalogDialog(id + '-lightbox', name || 'Image', `<figure class="builder-lightbox-photo"><div data-lightbox-image>${picture}</div>
        <figcaption data-lightbox-caption${copy ? '' : ' hidden'}>${copy}</figcaption></figure>
        <div class="builder-lightbox-controls" hidden><button type="button" data-lightbox-step="-1">Previous photo</button>
        <span data-lightbox-count role="status" aria-atomic="true"></span><button type="button" data-lightbox-step="1">Next photo</button></div>`,
        ` data-lightbox-dialog data-lightbox-zoom="${value.lightboxZoom !== false}" data-lightbox-duration="${value.lightboxDuration ?? 360}"`)}</figure>`
    return `<figure class="builder-image builder-${kind}"${marker}${arch}${kind === 'IMG5' ? ' data-element-container="true"' : closed}>${art}
      ${name || value.text || children || action ? `<figcaption data-element-layout-target>${category}
        ${name ? `<strong>${h(name)}</strong>` : ''}${value.location ? `<small>${h(value.location)}</small>` : ''}
        ${copy}${action}${children}</figcaption>` : ''}</figure>`
  }
  if (kindIn(cardKinds, kind)) {
    const media = value.cardMedia !== false && (props.hasPicture || value.usePlaceholder) ? picture : ''
    const wipe = kind === 'CARD4' && !!media && value.cardWipe !== false
    const teaser = kind === 'CARD12' && value.teaserBlur !== undefined && !!media
    const illustration = teaser ? `<div class="waitlist-teaser-media" id="${id}-teaser">${media}</div>`
      : kind === 'CARD4' && media ? `<div class="builder-horizontal-media">${media}</div>`
      : (kind === 'CARD1' || kind === 'CARD9') && media ? `<div class="builder-image-card-media">${media}</div>` : media
    const interactive = kind === 'CARD2' ? ` data-builder-feature data-card-spotlight="${value.spotlight !== false}"
      data-card-tilt="${value.tilt !== false ? value.tiltDegrees ?? 4 : 0}" style="--spot-size:${value.spotlightSize ?? 260}px;
        ${value.glowIntensity === undefined ? '' : `--spot-strength:${value.glowIntensity}%;`}
        ${value.glassSurface ? `--card-glass-alpha:${value.glassOpacity ?? 82}%;--card-glass-blur:${value.glassBlur ?? 14}px;` : ''}"`
      : kind === 'CARD12' ? ` data-builder-feature data-card-spotlight="${value.spotlight !== false}" data-card-tilt="${value.tilt !== false ? value.tiltDegrees ?? 4 : 0}"
        data-card-glass="${value.glassSurface !== false}" style="--spot-size:${value.spotlightSize ?? 260}px;--spot-strength:${value.glowIntensity ?? 19}%;
        --card-glass-alpha:${value.glassOpacity ?? 82}%;--card-glass-blur:${value.glassBlur ?? 14}px;
        --store-motion-time:${value.transitionMs ?? 250}ms;--card-photo-lift:${value.cardPhotoLift ?? 14}px;
        --card-photo-zoom:${value.cardImageZoom === false ? 1 : (value.cardZoomPercent ?? 112) / 100};--teaser-blur:${value.teaserBlur ?? 0}px"${teaser ? ` data-waitlist-teaser data-teaser-reveal="${value.teaserReveal === true}"` : ''}`
      : kind === 'CARD1' ? ` data-card-image-zoom="${value.cardImageZoom !== false}" style="--card-image-scale:${(value.cardZoomPercent ?? 112) / 100};--card-image-time:${value.transitionMs ?? 280}ms"`
      : kind === 'CARD9' ? ` data-article-pan="${value.articlePan !== false}" style="--article-pan-time:${value.transitionMs ?? 350}ms"` : ''
    const detailLink = action || (value.body ? `
      <button type="button" class="builder-button builder-outline${value.workCursor ? ' builder-work-view' : ''}" data-catalog-open="${id}-details" aria-haspopup="dialog">${h(value.action || 'Read details')}</button>` : '')
    const dialog = !action && value.body ? catalogDialog(id + '-details', name || 'Details', text(value.body)) : ''
    const overlay = kind === 'CARD3' && !!illustration
    const attribution = value.cardDetails !== false && value.location ? `<small>${h(value.location)}</small>` : ''
    const details = value.cardDetails !== false ? copy + (overlay ? '' : attribution) + list(value.details) : ''
    const byline = kind === 'CARD9' ? articleByline(value, props.avatarPicture) : ''
    const reveal = overlay && value.overlayReveal !== false && !!(details || detailLink || children)
    const content = details + byline + detailLink + (teaser && value.teaserReveal ? `<button type="button" data-teaser-toggle aria-expanded="false" aria-controls="${id}-teaser" hidden>Show preview</button>` : '') + children
    return `<article class="builder-card builder-${kind}"${marker}${cardAttrs}${interactive}${wipe ? ` data-horizontal-wipe style="--wipe-duration:${value.transitionMs ?? 300}ms"` : ''}${overlay ? ` data-card-overlay style="--card-veil:${value.overlayShade ?? 84}%"` : ''}
      ${reveal ? ' data-card-reveal' : ''}${kind === 'CARD3' && value.workCursor ? ' data-work-cursor="' + h(value.hoverLabel || 'View') + '"' : ''}>
      ${illustration}<div class="builder-card-copy"${reveal ? '' : ' data-element-layout-target'}>${kind === 'CARD2' && value.icon ? `<span class="builder-service-icon" aria-hidden="true">${icon(value.icon, props.iconSet)}</span>` : ''}${category}${title(name, 3)}${overlay ? attribution : ''}${kind === 'CARD4' && value.price?.trim() ? `<strong>${h(value.price)}</strong>` : ''}
      ${reveal ? `<button type="button" class="builder-card-disclosure" data-card-disclosure aria-controls="${id}-card-detail" hidden>Show details</button>
        <div class="builder-card-reveal-grid" id="${id}-card-detail"><div data-element-layout-target>${content}</div></div>` : content}</div>${dialog}</article>`
  }
  if (kindIn(quoteKinds, kind)) {
    const reveal = kind === 'TST4' && value.wordReveal !== false && !!value.text?.trim()
    return `<figure class="builder-quote builder-${kind}"${marker}${reveal ? ' data-word-quote' : ''}
      ${kind === 'TST1' ? ` data-review-glass="${value.reviewGlass !== false}"${value.reviewRaised === undefined ? '' : ` data-review-raised="${value.reviewRaised}"`}` : ''}>
      ${value.example ? '<span class="builder-example">Sample testimonial</span>' : ''}
      ${kind === 'TST1' && value.figure ? `<div class="builder-review-stars" role="img" aria-label="${Math.min(5, value.figure)} out of 5 stars">${'&#9733;'.repeat(Math.min(5, value.figure))}${'&#9734;'.repeat(Math.max(0, 5 - value.figure))}</div>` : ''}
      <blockquote>${reveal ? editorialQuote(value.text!, value.staggerInterval ?? 60) : copy}</blockquote>
      ${name ? `<figcaption>${props.avatarPicture || (value.media?.image ? picture : '')}<span>${h(name)}${value.location ? ' &#183; ' + h(value.location) : ''}</span></figcaption>` : ''}${children}</figure>`
  }

  const gradient = value.textGradient ? ` data-text-gradient style="--text-start:${value.textGradient.start};--text-end:${value.textGradient.end}"` : ''
  switch (kind) {
    case 'HEAD1': {
      const line = name ?? ''
      const animated = props.letters !== undefined
      return `<h${heading} class="builder-heading"${marker}${gradient}${animated ? ` data-editorial-letters aria-label="${h(line.replace(/\s+/g, ' '))}"` : ''}>${animated ? editorialText(line, props.letters!) : h(line)}</h${heading}>
        ${props.articleByline ? articleByline(props.articleByline, props.avatarPicture, true) : ''}`
    }
    case 'TEXT1': return `<div class="builder-text"${marker}${gradient}>${copy}${children}</div>`
    case 'TEXT2': return `<figure class="builder-pull-quote"${marker}>
      <span aria-hidden="true">“</span><blockquote>${copy}</blockquote>${children}
      ${value.location?.trim() ? `<figcaption>${h(value.location)}</figcaption>` : ''}</figure>`
    case 'SECTION': case 'GROUP': {
      const tag = kind === 'SECTION' && name ? 'section' : 'div'
      const settings = kind === 'SECTION' ? ` data-section-layout="${value.sectionLayout ?? 'default'}"
        data-section-divider="${value.sectionDivider ?? 'none'}" data-section-pattern="${value.sectionPattern ?? 'none'}"` : ''
      const backgroundVideo = kind === 'SECTION' && props.video && isHttpsLink(props.video)
        ? `<video class="builder-section-video" aria-hidden="true" playsinline muted loop preload="none" data-decorative-video="${h(props.video)}"></video>` : ''
      const halo = kind === 'GROUP' && value.photoHalo
        ? ` data-photo-halo style="--halo-color:${value.photoHaloColor ?? 'var(--page-primary)'};--halo-strength:${(value.photoHaloStrength ?? 45) / 100}"` : ''
      const content = value.timelineLayout ? `<div class="catalog-timeline" data-timeline-layout="${value.timelineLayout}"
        data-timeline-motion="${value.timelineMotion !== false}" data-element-layout-target
        style="--timeline-ink:${value.timelineColor ?? 'var(--page-primary)'};--timeline-gap:${value.timelineGap ?? 32}px">${children}</div>` : children
      return `<${tag} class="builder-group"${marker}${settings}${halo}${value.overlay ? ' data-builder-overlay' : ''}${kind === 'GROUP' && value.menuFooter ? ' data-menu-footer' : ''}${kind === 'GROUP' && value.footerSocial ? ' data-footer-icons' : ''}>${backgroundVideo}${title(name)}${copy}${content}</${tag}>`
    }
    case 'HERO1': case 'HERO6': return `<div class="builder-hero builder-${kind}"${marker}
      ${kind === 'HERO6' && value.landscapeHero ? 'data-landscape-hero' : ''}
      ${value.glassSurface ? `style="--card-glass-alpha:${value.glassOpacity ?? 82}%;--card-glass-blur:${value.glassBlur ?? 14}px"` : ''}>${title(name)}${copy}
      ${props.children.filter((child) => ['BG2','BG3','BG5'].includes(child.kind)).map((child) => child.html).join('')}
      <div class="builder-hero-content" data-element-layout-target>${props.children.filter((child) => !['BG2','BG3','BG5'].includes(child.kind)).map((child) => child.html).join('')}</div></div>`
    case 'GRID4': return `<div class="builder-stories"${marker}>${title(name)}${copy}<div class="builder-story-rows"
      data-story-layout="${value.storyLayout ?? 'alternating'}" data-element-layout-target>${children}</div></div>`
    case 'CAR6': {
      const labels = value.labels?.filter((label) => label.trim()) ?? []
      if (!labels.length) return `<div class="builder-marquee"${marker}>${title(name || 'Highlights')}${emptyContent(value.emptyMessage, 'No highlights to show yet.')}${children}</div>`
      return `<div class="builder-marquee pf-skills"${marker}${value.example ? ' data-sample-marquee' : ''}>
      ${value.example ? `<span class="builder-example">${h(name || 'Sample names')}</span>` : ''}
      <div class="pf-skip-scroll" tabindex="0" aria-label="${h(name || 'Highlights')}" data-marquee-fade="${value.fadeEdges !== false}">
        <div class="pf-marquee">${list(labels)}${list(labels).replace('<ul>', '<ul aria-hidden="true" class="pf-marquee-copy">')}</div>
        ${value.secondMarqueeRow ? `<div class="pf-marquee builder-reverse-marquee" aria-hidden="true">${list(labels.slice().reverse())}${list(labels.slice().reverse()).replace('<ul>', '<ul class="pf-marquee-copy">')}</div>` : ''}
      </div>
      <button hidden type="button" data-marquee-toggle aria-label="Pause highlights">Pause</button>${children}</div>`
    }
    case 'TEXT5': {
      const labels = value.labels?.filter(Boolean) ?? []
      return `<div class="builder-roles"${marker}><span class="builder-sr">${h(labels.join(', '))}</span>
        <span aria-hidden="true" data-role-word data-roles="${h(JSON.stringify(labels))}">${h(labels[0] || '')}</span>
        ${labels.length > 1 ? '<button hidden type="button" data-role-toggle aria-label="Pause rotating text">Pause</button>' : ''}${children}</div>`
    }
    case 'INFO3': return `<div class="builder-stat"${marker}${cardAttrs}>
      <strong><span${value.countMotion === false ? '' : ` data-builder-count="${value.figure ?? 0}" data-count-duration="${value.countDuration ?? 850}"`}>${value.figure ?? 0}</span>${h(value.figureSuffix ?? '')}</strong>
      ${title(name, 3)}${copy}${children}</div>`
    case 'INFO4': return `<article class="builder-timeline"${marker}>${value.location ? `<small>${h(value.location)}</small>` : ''}
      ${title(name, 3)}${category}${copy}${list(value.details)}${children}</article>`
    case 'INFO7': return progressBar(name || 'Progress', Math.min(100, value.figure ?? 0), marker + closed)
    case 'PRC1': return `<article class="builder-price"${marker}${cardAttrs}${value.featuredPlan ? ' data-plan-featured' : ''}${value.featuredPlan && value.raisedPlan ? ' data-plan-raised' : ''}${value.featuredPlan && value.priceGlow ? ' data-tier-glow' : ''} data-period-plan>
      ${value.featuredPlan ? `<span class="builder-badge">${h(value.featuredLabel || 'Most popular')}</span>` : ''}${title(name, 3)}${copy}
      ${value.price || value.alternatePrice ? `<strong${value.alternatePrice ? ` data-period-price data-primary-price="${h(value.price || '')}" data-alternate-price="${h(value.alternatePrice)}"` : ''}>${h(value.price || value.alternatePrice || '')}</strong>` : ''}
      ${value.periodSavings && value.alternatePrice ? `<span class="builder-badge" data-period-savings hidden>${h(value.periodSavings)}</span>` : ''}
      ${list(value.details)}${action}${children}</article>`
    case 'FAQ': return props.accordion
      ? `<details class="builder-accordion-row"${marker}${props.accordion.single ? ` name="${h(props.accordion.group)}"` : ''}${props.accordion.open ? ' open' : ''}>
          <summary>${props.accordion.number === undefined ? '' : `<span class="builder-accordion-number" aria-hidden="true">${String(props.accordion.number).padStart(2,'0')}</span>`}${h(name || 'Question')}<span class="builder-accordion-symbol" aria-hidden="true"></span></summary>
          <div class="builder-accordion-answer" data-element-layout-target>${copy}${children}</div></details>`
      : `<div class="builder-faq"${marker}><details${value.accordionOpen ? ' open' : ''}><summary>${h(name || 'Question')}</summary>${copy}</details>${children}</div>`
    case 'INFO1':
    case 'INFO16': return `<section class="builder-accordion"${marker} data-numbered-accordion="${kind === 'INFO16'}"
      data-accordion-motion="${value.accordionMotion !== false}" style="--accordion-time:${value.transitionMs ?? 260}ms">${title(name)}${copy}
      <div class="builder-accordion-list" data-element-layout-target>${children || emptyContent(value.emptyMessage, 'Add a question or step.')}</div></section>`
    case 'TABSET': return `<section class="builder-tabset"${marker} data-builder-tabs aria-label="${h(name || 'Tabs')}">
      ${title(name)}<div data-builder-tab-panels data-element-layout-target>${children}</div></section>`
    case 'TAB': return `<section class="builder-tab"${marker} data-builder-tab="${h(name || 'Tab')}">${title(name, 3)}${copy}${children}</section>`
    case 'VIDEO': case 'TST5': return mediaPlayer(props, children)
    case 'AUDIO': {
      const audio = isHttpsLink(value.audioUrl ?? '') ? value.audioUrl : undefined
      const linked = props.variantTargetAnchor
      const playable = Boolean(audio)
      return `<section class="builder-audio"${marker} data-episode-player data-audio-placement="${value.audioPlacement ?? 'inline'}"
        ${linked ? `data-episode-collection="${h(linked)}"` : ''}>
        <div class="builder-audio-controls">
          ${title(name || 'Listen', heading)}
          <p data-episode-status role="status"${playable ? ' hidden' : ''}>${linked ? 'Choose an episode to listen.' : 'Add an HTTPS audio URL to enable playback.'}</p>
          <p data-episode-duration${value.audioDuration?.trim() ? '' : ' hidden'}>${h(value.audioDuration ?? '')}</p>
          ${value.audioEqualizer !== false ? '<span class="builder-audio-equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' : ''}
          <audio controls preload="none" aria-label="${h(name || 'Audio')}"${audio ? ` src="${h(audio)}"` : ' hidden'}></audio>
        </div>${copy}
        <details data-episode-transcript${value.audioTranscript?.trim() ? '' : ' hidden'}><summary>Transcript</summary><p>${h(value.audioTranscript ?? '')}</p></details>
        <div data-element-layout-target>${children}</div></section>`
    }
    case 'UTL1': {
      const separator = '<span class="library-crumb-separator" aria-hidden="true">›</span>'
      const [first, ...middle] = props.children
      return `<nav class="catalog-crumb"${marker} data-library-breadcrumb aria-label="${h(name || 'Breadcrumb')}">
        ${first ? first.html + separator : ''}
        ${middle.length ? `<details class="library-crumb-middle" open><summary><span aria-hidden="true">…</span>
          <span class="builder-sr">Parent pages</span></summary><div>${middle.map(({ html }) => html).join(separator)}</div></details>${separator}` : ''}
        <span aria-current="page">${h(value.text || page.title)}</span></nav>`
    }
    case 'UTL4': return `<div class="builder-share"${marker}${closed}>${title(name, 3)}
      ${(value.shareOptions ?? []).map((key) => `<button type="button" data-builder-share="${key}">${key === 'copy' ? 'Copy link' : key === 'email' ? 'Email link' : 'Share'}</button>`).join('')}
      <span role="status"></span></div>`
    case 'UTL5': return `<span class="builder-badge"${marker}${value.badgeCorner ? ` data-badge-corner="${value.badgeCorner}"` : ''}${value.hoursSource && value.hours?.some((hour) => hour.trim())
      ? ` data-venue-hours="${h(JSON.stringify(value.hours))}" data-hours-time-zone="${h(value.hoursTimeZone ?? '')}"` : ''}>${h(name ?? '')}</span>`
    case 'OVR6': return `<div class="builder-tip"${marker} data-tooltip-delay="${value.tooltipDelay ?? 300}" data-tooltip-side="${value.overlayVertical === 'above' ? 'above' : 'below'}"><button type="button" aria-describedby="${id}-tip">${h(name || 'Info')}</button>
      <span role="tooltip" id="${id}-tip">${h(value.text ?? '')}</span>${children}</div>`
    case 'BG2': return `<div class="builder-mesh"${marker} aria-hidden="true"${closed} data-mesh-motion="${value.stagger !== false}"
      style="--mesh-start:${value.gradientStart ?? 'var(--page-primary)'};--mesh-end:${value.gradientEnd ?? 'var(--page-accent)'};--mesh-time:${value.motionDuration ?? 24}s;--mesh-opacity:${(value.intensity ?? 70) / 100}"></div>`
    case 'BG3': return `<div class="builder-dot-grid"${marker} aria-hidden="true"${closed}
      data-section-pattern="${value.sectionPattern ?? 'dots'}" style="--pattern-opacity:${(value.intensity ?? 70) / 100}"></div>`
    case 'RULE': return `<hr${marker}>`
    default: return ''
  }
}
