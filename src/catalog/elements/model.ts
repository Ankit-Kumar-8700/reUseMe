import { z } from 'zod'
import { safeId } from '../../project/id'
import { imageSchema } from '../../project/assets'

export const loadingVariants = {
  LOAD1: 'Gradient loading ring', LOAD2: 'Bouncing loading dots', LOAD3: 'Top loading line', LOAD4: 'Progress ring',
  LOAD5: 'Skeleton cards', LOAD6: 'Shimmer skeleton', LOAD7: 'Pulsing logo loader', LOAD8: 'Loading button',
  LOAD9: 'Morphing loader', LOAD10: 'Progress checklist',
} as const

export const elementLibrary = {
  ...loadingVariants,
  HEAD2: 'Brush underline heading', HEAD5: 'Numbered heading', TEXT4: 'Editorial columns',
  BTN3: 'Ghost glass button', BTN6: 'Split action', BTN10: 'Form status button',
  IMG1: 'Rounded zoom image', IMG6: 'Sliding caption image',
  INFO17: 'Ring meters', UTL6: 'Avatar stack', UTL10: 'Scroll progress line',
  PRC4: 'Usage slider', PRC7: 'Add-on builder', PRC8: 'Ticket stubs', PRC9: 'Expandable pricing', PRC10: 'Donation amount picker',
  PAGE1: 'Numbered pagination', PAGE3: 'Load more control', PAGE4: 'Infinite loading control', PAGE5: 'Pagination dots',
  PAGE6: 'A–Z index', PAGE7: 'Results progress', PAGE8: 'Page slider', PAGE9: 'Previous and next arrows', PAGE10: 'Calendar stepping',
  BROWSE5: 'Price range with histogram', BROWSE6: 'Grid and list switch',
  NAV8: 'Sliding indicator navigation', NAV9: 'Smart hide navigation', NAV10: 'Side rail navigation',
  SIDE2: 'Expandable icon rail', SIDE3: 'Glass drawer', SIDE4: 'Collection filters', SIDE6: 'Blog widgets', SIDE8: 'Sticky summary', SIDE10: 'Floating actions',
  CARD8: 'Stat with sparkline', CARD10: 'Listing with photos', CARD11: 'Flip card',
  TST6: 'Avatar quote picker', TST8: 'Swipeable quote deck', INFO11: 'Category FAQ', INFO12: 'Vertical tabs', INFO15: 'Chat-style FAQ',
  CAR7: 'Coverflow carousel', CAR8: 'Vertical ticker', CAR9: 'Swipeable card deck', CAR10: 'Story bars',
  FOOT9: 'Scroll-reveal footer', UTL3: 'Chat link', UTL9: 'Theme switcher', BG7: 'Pointer glow', BG10: 'Layered photo parallax',
  OVR2: 'Bottom sheet', OVR3: 'Full-screen overlay menu', OVR4: 'Dark gallery lightbox', OVR5: 'Undo toast',
  OVR7: 'Rich popover', OVR8: 'Cookie preferences', OVR10: 'Once-per-visit offer',
  FORM8: 'Modal form', FORM9: 'Quote builder', FORM10: 'Feedback form',
  NAV3: 'Floating navigation', HERO1: 'Split hero', HEAD1: 'Heading', TEXT1: 'Lead text', TEXT5: 'Rotating roles',
  BTN1: 'Gradient button', BTN2: 'Outline button', BTN4: 'Arrow link', BTN5: 'Icon button',
  IMG3: 'Arch image', IMG5: 'Offset image', CAR6: 'Skills marquee', GRID3: 'Work grid', CARD3: 'Overlay card',
  INFO4: 'Timeline', TST1: 'Quote cards', FORM3: 'Floating-label form', FOOT4: 'Oversized footer',
  UTL2: 'Back to top', UTL5: 'Badge', UTL8: 'Download link', GROUP: 'Element group',
  SIDE1: 'Profile sidebar', IMG2: 'Circular portrait', INFO7: 'Progress bar', GRID1: 'Equal grid',
  CARD1: 'Image card', CARD4: 'Horizontal card', FORM1: 'Stacked form', FOOT2: 'Centered footer',
  NAV5: 'Full-screen navigation', HERO6: 'Photo hero', CAR5: 'Fade and zoom carousel',
  GRID5: 'Filterable gallery', GRID2: 'Masonry grid', IMG8: 'Lightbox image', GRID4: 'Alternating story',
  PRC1: 'Pricing tiers', TST4: 'Giant quote', FORM7: 'Booking slots', FOOT8: 'Gallery footer',
  NAV1: 'Glass navigation', OVR6: 'Tooltip', CARD12: 'Spotlight card', INFO3: 'Count-up figures', CARD9: 'Article card',
  BTN9: 'Liquid link button', CARD2: 'Feature card', TST5: 'Video lightbox card',
  CAR2: 'Multi-card carousel', FORM6: 'Newsletter capsule', UTL4: 'Share actions', BG2: 'Gradient mesh', BG3: 'Faded dot grid', UTL1: 'Breadcrumbs',
  SECTION: 'Page section', FAQ: 'Accordion', TABSET: 'Tabs', TAB: 'Tab panel', VIDEO: 'Video', AUDIO: 'Audio player', RULE: 'Divider',
  CARD5: 'Product card', SIDE7: 'Shopping cart', INFO6: 'Data table',
  NAV4: 'Mega menu', NAVGROUP: 'Menu group', OVR9: 'Announcement bar', TEXT3: 'Checklist',
  INFO5: 'Process steps', STEP: 'Process step', CARD6: 'Team profile', TST2: 'Testimonial carousel',
  HERO9: 'Enquiry hero', CARD7: 'Pricing plan', TST9: 'Case result', INFO9: 'Two-column FAQ',
  BG5: 'Soft waves', BTN7: 'Floating action',
  HERO4: 'Editorial hero', BTN8: 'Magnetic button', GRID9: 'Horizontal gallery', GRID10: 'Sticky card stack',
  INFO13: 'Image accordion', INFO13ITEM: 'Image accordion item', FORM5: 'One-question form', BG6: 'Film grain',
  FOOT3: 'Call-to-action band', FOOT1: 'Column footer',
  NAV2: 'Centered navigation', INFO1: 'Accordion group', INFO16: 'Numbered accordion', FORM2: 'Two-column form',
  HERO2: 'Full-photo hero', IMG7: 'Before and after', FORM4: 'Multistep form',
  UTL7: 'Click-to-load map', FOOT6: 'Map and hours footer', NAV7: 'Mobile dock',
  NAV6: 'Store navigation', CAR4: 'Thumbnail gallery', GRID7: 'Promo mosaic', TST10: 'Ratings summary',
  FOOT5: 'Newsletter footer', BROWSE1: 'Search suggestions', BROWSE3: 'Filter sidebar', BROWSE4: 'Sort menu',
  BROWSE8: 'Product swatches', BROWSE9: 'Active filter chips', CHECKOUT: 'Demo checkout',
  HERO7: 'Search hero', OVR1: 'Glow modal', PRC2: 'Plan comparison table', INFO10: 'Searchable FAQ', BG4: 'Particles', BG9: 'Light beams',
  HERO3: 'Product stage', HERO5: 'Campaign video hero', HERO8: 'Collage hero', GRID8: 'Expanding collections', CAR1: 'Single-slide offers', CAR3: 'Center-focus carousel', INFO8: 'Countdown',
  PRC3: 'Pricing period switch', FOOT7: 'Wave footer', BG8: 'Floating shapes',
  IMG10: 'Shoppable image', HOTSPOT: 'Image hotspot', GRID6: 'Justified photo gallery',
  HEAD4: 'Gradient sweep heading', INFO14: 'Auto tabs', INFO20: 'Chart card', TST3: 'Scrolling testimonials', PRC5: 'Single offer',
  IMG4: 'Morphing blob', IMG9: 'Device frame', TST7: 'Chat testimonials', FOOT10: 'App download footer',
  BROWSE7: 'Command palette', INFO2: 'Sliding code tabs', SIDE9: 'Documentation tree', SIDE5: 'Table of contents',
  PAGE2: 'Previous and next pages', CODE: 'Copyable code block',
  BG1: 'Aurora backdrop', HERO10: 'Countdown hero', INFO18: 'Roadmap',
  PRC6: 'Price list', PRCITEM: 'Menu item',
  BROWSE2: 'Category filter chips', BROWSE10: 'Date and guest booking bar', TEXT2: 'Pull quote', HEAD3: 'Split heading', INFO19: 'Weekly schedule board',
} as const
export type ElementKind = keyof typeof elementLibrary

export function navbarPhoneBreakpoint(kind: ElementKind) {
  return kind === 'NAV1' || kind === 'NAV2' || kind === 'NAV4' || kind === 'NAV5' ? 639 : 720
}
export const portfolioInsertableKinds = ['NAV3', 'HERO1', 'FOOT4', 'HEAD1', 'TEXT1', 'TEXT5', 'BTN1', 'BTN2', 'BTN4', 'IMG3', 'IMG5', 'CAR6', 'GRID3', 'CARD3', 'INFO4', 'TST1', 'FORM3', 'UTL2', 'UTL5'] as const
export const resumeInsertableKinds = [
  'HEAD1', 'TEXT1', 'BTN1', 'BTN2', 'BTN4', 'SIDE1', 'IMG2', 'UTL8', 'INFO4', 'INFO7',
  'GRID1', 'CARD1', 'CARD4', 'TST1', 'FORM1', 'FOOT2', 'UTL2', 'UTL5',
] as const
export const photographyInsertableKinds = [
  'NAV5', 'HERO6', 'CAR5', 'TEXT1', 'GRID5', 'GRID2', 'IMG8', 'GRID4', 'PRC1', 'IMG5', 'TST4', 'FORM7', 'FOOT8', 'HEAD1', 'BTN4',
] as const
export const developerInsertableKinds = [
  'NAV1', 'HERO1', 'TEXT5', 'GRID1', 'OVR6', 'GRID5', 'CARD12', 'INFO3', 'INFO4', 'CARD9', 'FORM1', 'FOOT2', 'HEAD1', 'TEXT1', 'BTN4', 'UTL1',
] as const
export const creatorInsertableKinds = [
  'IMG2', 'HEAD1', 'TEXT1', 'BTN9', 'BTN5', 'GROUP', 'TST5', 'CAR2', 'CARD9', 'CARD2', 'FORM6', 'UTL4', 'FOOT2', 'BG2', 'UTL1',
] as const
export const insertableKinds = [...new Set([...portfolioInsertableKinds, ...resumeInsertableKinds, ...photographyInsertableKinds, ...developerInsertableKinds, ...creatorInsertableKinds,
  ...Object.keys(loadingVariants) as (keyof typeof loadingVariants)[],
  'HEAD2','HEAD5','TEXT4','BTN3','BTN6','BTN10','IMG1','IMG6','INFO17','UTL6','UTL10','PRC4','PRC7','PRC8','PRC9','PRC10',
  'PAGE1','PAGE3','PAGE4','PAGE5','PAGE6','PAGE7','PAGE8','PAGE9','PAGE10','BROWSE5','BROWSE6',
  'NAV8','NAV9','NAV10','SIDE2','SIDE3','SIDE4','SIDE6','SIDE8','SIDE10','CARD8','CARD10','CARD11','TST6','TST8','INFO11','INFO12','INFO15',
  'CAR7','CAR8','CAR9','CAR10','FOOT9','UTL3','UTL9','BG7','BG10',
  'OVR2','OVR3','OVR4','OVR5','OVR7','OVR8','OVR10','FORM8','FORM9','FORM10',
  'SECTION', 'HERO9', 'CARD7', 'TST9', 'INFO9', 'BG5', 'BTN7', 'BG3', 'HERO4', 'BTN8', 'GRID9', 'GRID10', 'INFO13', 'INFO13ITEM', 'FORM5', 'BG6', 'FAQ', 'TABSET', 'TAB', 'VIDEO', 'AUDIO', 'RULE', 'CARD5', 'SIDE7', 'INFO6',
  'NAV4','NAVGROUP','OVR9','TEXT3','INFO5','STEP','CARD6','TST2','FOOT3','FOOT1','HERO2','IMG7','FORM4','UTL7','FOOT6','NAV7','NAV2','INFO1','INFO16','FORM2',
  'NAV6','CAR4','GRID7','TST10','FOOT5','BROWSE1','BROWSE3','BROWSE4','BROWSE8','BROWSE9','CHECKOUT','HERO7','OVR1','PRC2','INFO10','BG4','BG9',
  'HERO3','HERO5','HERO8','GRID8','CAR1','CAR3','IMG10','HOTSPOT','GRID6','INFO8','PRC3','FOOT7','BG8',
  'HEAD4','INFO14','INFO20','TST3','PRC5','IMG4','IMG9','TST7','FOOT10','BROWSE7','INFO2','SIDE9','SIDE5','PAGE2','CODE','BG1','HERO10','INFO18','INFO19','PRC6','PRCITEM','BROWSE2','BROWSE10','TEXT2','HEAD3'] as const)]
export const defaultElementText = {
  HEAD1: 'New heading', TEXT1: 'Add your text here.', BTN1: 'Explore', BTN2: 'Learn more', BTN4: 'Learn more', UTL5: 'New badge',
} as const
export const textAnimations = ['typing','word-rise','letter-stagger','rotate-word','gradient-text','highlight-text','outline-fill','scroll-fill','scramble-text','count-text','scroll-read'] as const
export const animations = ['default', 'none', 'fade', 'rise', 'drop', 'slide-left', 'slide-right', 'zoom-in', 'zoom-out', 'blur', 'clip', 'pop', 'wobble', 'draw-line', 'bounce', 'spin', 'tada',
  'rotate-in', 'flip-x', 'flip-y', 'pulse', 'glow-breathe', 'shake', 'heartbeat', 'float', 'swing', 'curtain', 'scroll-scale', ...textAnimations] as const
export const easingOptions = ['ease', 'ease-out', 'ease-in-out', 'linear'] as const
export const exitAnimations = ['none','fade-out','slide-away','shrink-out','collapse','swipe-off'] as const
export const interactionStates = ['focus','active','disabled'] as const
export const hoverEffects = ['default', 'none', 'lift', 'grow', 'tilt', 'glow', 'fill-sweep', 'gradient-slide', 'border-trace', 'magnetic',
  'underline-grow', 'sliding-pill', 'letter-roll', 'spotlight', 'sibling-dim', 'image-pan', 'image-color', 'duotone', 'magnify',
  'icon-rotate', 'icon-draw', 'icon-bounce', 'icon-fill', 'arrow-nudge', 'icon-morph', 'focus-ring', 'underline-expand'] as const
export const clickEffects = ['default', 'none', 'press', 'pulse', 'ripple', 'heart-burst', 'spring'] as const
export const clickActions = ['default', 'link', 'page', 'scroll', 'copy', 'toggle'] as const
export const navbarModes = ['expanded', 'dropdown', 'sidebar'] as const
export const layoutDevices = ['desktop', 'tablet', 'phone'] as const
export type LayoutDevice = typeof layoutDevices[number]
export const horizontalPositions = ['left', 'center', 'right', 'stretch'] as const
export const verticalPositions = ['top', 'middle', 'bottom', 'stretch'] as const
export const responsiveSizes = {
  width: { label: 'Width (%)', min: 10, max: 100, unit: '%' },
  height: { label: 'Height (px)', min: 24, max: 1200, unit: 'px' },
  maxWidth: { label: 'Maximum width (px)', min: 40, max: 1800, unit: 'px' },
  minHeight: { label: 'Minimum height (px)', min: 0, max: 1200, unit: 'px' },
  textSize: { label: 'Text size (px)', min: 10, max: 120, unit: 'px' },
  padding: { label: 'Padding (px)', min: 0, max: 120, unit: 'px' },
  margin: { label: 'Margin (px)', min: 0, max: 120, unit: 'px' },
  gap: { label: 'Gap (px)', min: 0, max: 120, unit: 'px' },
} as const
export type ResponsiveSizeKey = keyof typeof responsiveSizes
const responsiveSizeSchema = z.strictObject(Object.fromEntries(
  Object.entries(responsiveSizes).map(([key, { min, max }]) => [key, z.int().min(min).max(max).optional()]),
) as Record<ResponsiveSizeKey, z.ZodOptional<z.ZodInt>>)
const deviceLayoutSchema = responsiveSizeSchema.extend({
  order: z.int().min(-100).max(100).optional(),
  columns: z.int().min(1).max(6).optional(),
  lineHeight: z.number().min(0.8).max(3).optional(),
  letterSpacing: z.number().min(-3).max(12).optional(),
  weight: z.enum(['400','500','600','700']).optional(),
  textCase: z.enum(['none','uppercase','lowercase','capitalize']).optional(),
  align: z.enum(['left','center','right']).optional(),
  horizontal: z.enum(horizontalPositions).optional(),
  vertical: z.enum(verticalPositions).optional(),
  widthMode: z.enum(['fit', 'fill']).optional(),
})
export type DeviceLayout = z.infer<typeof deviceLayoutSchema>
export const colorToken = z.string().regex(/^#[0-9a-f]{6}$/i)
const stateColors = z.strictObject({ color: colorToken.optional(), background: colorToken.optional(), border: colorToken.optional() })
export const elementMediaSchema = z.strictObject({
  image: imageSchema.optional(), alt: z.string().max(120), position: z.int().min(0).max(100),
  positionX: z.int().min(0).max(100).optional(),
})
export function isHttpsLink(value: string) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password } catch { return false }
}
const linkValue = z.string().max(1400).refine((value) => !value || /^#[a-z][a-z0-9-]*$/i.test(value) || isHttpsLink(value),
  'Use an HTTPS link or a page anchor such as #pf-contact.')
export const elementOptionsSchema = z.strictObject({
  hidden: z.boolean().optional(), removed: z.boolean().optional(), locked: z.boolean().optional(),
  anchor: z.string().regex(/^[a-z][a-z0-9-]{0,64}$/).optional(),
  padding: z.int().min(0).max(120).optional(), margin: z.int().min(0).max(120).optional(),
  width: z.int().min(10).max(100).optional(), height: z.int().min(24).max(1200).optional(),
  layer: z.int().min(-10).max(20).optional(),
  radius: z.int().min(0).max(120).optional(), opacity: z.int().min(10).max(100).optional(),
  fontSize: z.int().min(10).max(120).optional(), weight: z.enum(['400', '500', '600', '700']).optional(),
  lineHeight: z.number().min(0.8).max(3).optional(), letterSpacing: z.number().min(-3).max(12).optional(),
  font: z.enum(['poppins', 'system', 'serif', 'mono']).optional(),
  textCase: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
  backdrop: z.discriminatedUnion('mode', [
    z.strictObject({ mode: z.literal('gradient'), start: colorToken, end: colorToken, angle: z.int().min(0).max(360) }),
    z.strictObject({ mode: z.literal('image'), media: elementMediaSchema, fit: z.enum(['cover', 'contain', 'auto']) }),
  ]).optional(),
  align: z.enum(['left', 'center', 'right']).optional(), color: colorToken.optional(), background: colorToken.optional(),
  border: colorToken.optional(), shadow: z.enum(['none', 'soft', 'raised']).optional(),
  borderWidth: z.int().min(0).max(16).optional(), borderStyle: z.enum(['none', 'solid', 'dashed', 'dotted']).optional(),
  mobile: z.boolean().optional(), tablet: z.boolean().optional(), desktop: z.boolean().optional(),
  animation: z.enum(animations).optional(), duration: z.int().min(100).max(90000).optional(),
  delay: z.int().min(0).max(3000).optional(), easing: z.enum(easingOptions).optional(),
  animationCurve: z.tuple([z.number().min(0).max(1), z.number().min(-2).max(2), z.number().min(0).max(1), z.number().min(-2).max(2)]).optional(),
  intensity: z.int().min(0).max(200).optional(), repeat: z.int().min(1).max(12).optional(),
  trigger: z.enum(['load', 'scroll', 'hover', 'click']).optional(),
  animationOffset: z.int().min(0).max(500).optional(),
  animationDevices: z.strictObject({ desktop: z.boolean().optional(), tablet: z.boolean().optional(), phone: z.boolean().optional() }).optional(),
  animationDistance: z.int().min(0).max(300).optional(),
  animationSequence: z.int().min(0).max(1000).optional(),
  animationOrder: z.int().min(-20).max(20).optional(),
  animationScrollRange: z.int().min(120).max(2400).optional(),
  animationEdge: z.enum(['top','bottom','left','right']).optional(),
  animationColor: colorToken.optional(),
  animationWords: z.array(z.string().max(60)).max(8).optional(),
  exitAnimation: z.enum(exitAnimations).optional(),
  exitDuration: z.int().min(100).max(2000).optional(),
  hover: z.strictObject({
    effect: z.enum(hoverEffects).optional(), duration: z.int().min(0).max(2000).optional(),
    color: colorToken.optional(), background: colorToken.optional(), border: colorToken.optional(),
    magnification: z.int().min(150).max(400).optional(),
    nudgeDistance: z.int().min(0).max(24).optional(),
    morphIcon: z.enum(['menu','plus','chevron']).optional(),
  }).optional(),
  stateStyles: z.strictObject({ focus: stateColors.optional(), active: stateColors.optional(), disabled: stateColors.optional() }).optional(),
  click: z.strictObject({
    action: z.enum(clickActions).optional(), feedback: z.enum(clickEffects).optional(),
    duration: z.int().min(100).max(2000).optional(), newTab: z.boolean().optional(),
    target: z.union([z.literal(''), safeId]).optional(), page: safeId.optional(), text: z.string().max(1200).optional(),
  }).optional(),
  text: z.string().max(1200).optional(), link: linkValue.optional(),
  catalog: z.strictObject({
    detail: z.string().max(1200).optional(), date: z.string().max(120).optional(),
    value: z.int().min(0).max(100).optional(), tags: z.array(z.string().max(120)).max(8).optional(),
    status: z.boolean().optional(), spin: z.boolean().optional(),
  }).optional(),
  image: elementMediaSchema.optional(),
  imageLook: z.strictObject({
    focalX: z.int().min(0).max(100).optional(),
    zoom: z.int().min(100).max(300).optional(), rotation: z.int().min(-180).max(180).optional(),
    mask: z.enum(['none','circle','arch','soft']).optional(),
    filter: z.enum(['none','grayscale','warm','vivid']).optional(),
    tint: colorToken.optional(), opacity: z.int().min(0).max(100).optional(),
  }).optional(),
  fit: z.enum(['cover', 'contain', 'fill']).optional(),
  ratio: z.enum(['4/5', '4/3', '1/1', '16/9']).optional(),
  button: z.enum(['gradient', 'outline', 'arrow']).optional(), mobileWidth: z.boolean().optional(),
  responsive: z.strictObject({
    linked: z.boolean().optional(), desktop: deviceLayoutSchema.optional(),
    tablet: deviceLayoutSchema.optional(), phone: deviceLayoutSchema.optional(),
  }).optional(),
  navbar: z.strictObject({
    phoneMax: z.int().min(320).max(1023).optional(),
    tabletMax: z.int().min(640).max(1600).optional(),
    desktop: z.enum(navbarModes).optional(),
    tablet: z.enum(navbarModes).optional(), phone: z.enum(navbarModes).optional(),
    toggleSide: z.enum(['left', 'right']).optional(),
    drawerSide: z.enum(['left', 'right']).optional(),
    sticky: z.boolean().optional(), transparent: z.boolean().optional(),
  }).optional(),
  layout: z.strictObject({
    horizontal: z.enum(horizontalPositions).optional(),
    vertical: z.enum(verticalPositions).optional(),
    arrangement: z.enum(['row', 'stack', 'grid', 'positions']).optional(),
    contentHorizontal: z.enum(['left', 'center', 'right', 'space-between']).optional(),
    contentVertical: z.enum(['top', 'middle', 'bottom', 'stretch']).optional(),
    wrap: z.boolean().optional(), gap: z.int().min(0).max(120).optional(),
    columns: z.int().min(1).max(6).optional(),
    order: z.int().min(-100).max(100).optional(),
    widthMode: z.enum(['fit', 'fill']).optional(),
    maxWidth: z.int().min(40).max(1800).optional(), minHeight: z.int().min(0).max(1200).optional(),
    overflow: z.enum(['visible', 'hidden', 'auto']).optional(),
  }).optional(),
  pageSize: z.int().min(2).max(24).optional(),
  autoplay: z.boolean().optional(), interval: z.int().min(3).max(120).optional(), loop: z.boolean().optional(),
  controls: z.boolean().optional(), columns: z.int().min(1).max(4).optional(), gap: z.int().min(0).max(64).optional(),
}).superRefine(({ click, link }, context) => {
  if (click?.action === 'link' && !isHttpsLink(link ?? '')) {
    context.addIssue({ code: 'custom', path: ['link'], message: 'Enter an HTTPS link for the click action.' })
  }
  if ((click?.action === 'scroll' || click?.action === 'toggle') && !click.target) {
    context.addIssue({ code: 'custom', path: ['click', 'target'], message: 'Enter the target Anchor ID for the click action.' })
  }
  if (click?.action === 'page' && !click.page) {
    context.addIssue({ code: 'custom', path: ['click', 'page'], message: 'Choose a destination page.' })
  }
  if (click?.action === 'copy' && !click.text?.trim()) {
    context.addIssue({ code: 'custom', path: ['click', 'text'], message: 'Enter text to copy.' })
  }
})
export type ElementOptions = z.infer<typeof elementOptionsSchema>
export const catalogCurve = [0.2, 0.8, 0.2, 1] as const

export function animationTiming(settings: ElementOptions) {
  return settings.animationCurve ? `cubic-bezier(${settings.animationCurve.join(',')})` : settings.easing
}
export const elementEditsSchema = z.record(safeId, elementOptionsSchema).refine((entries) => Object.keys(entries).length <= 600)
export const insertedElementSchema = z.strictObject({
  id: safeId, kind: z.enum(insertableKinds), page: safeId, parent: safeId.optional(),
  placement: z.strictObject({
    target: safeId, position: z.enum(['before', 'after', 'left', 'right', 'above', 'below', 'inside']), shared: z.boolean().optional(),
  }).optional(),
})
export const insertedElementsSchema = z.array(insertedElementSchema).max(100).refine((items) => new Set(items.map(({ id }) => id)).size === items.length)
export type InsertedElement = z.infer<typeof insertedElementSchema>
export type InsertableKind = InsertedElement['kind']
export type ElementPlacement = NonNullable<InsertedElement['placement']>
export const elementSlots: Record<string, { id: string; label: string; inline?: boolean }[]> = {
  nav: [{ id: 'navbar-links', label: 'Inside navbar links', inline: true }, { id: 'navbar-actions', label: 'Inside navbar actions', inline: true }],
  hero: [{ id: 'hero-actions', label: 'Inside hero actions', inline: true }],
  footer: [{ id: 'footer-links', label: 'Inside footer links', inline: true }],
}
export const inlineKinds = new Set<InsertableKind>(['BTN1', 'BTN2', 'BTN4', 'UTL2', 'UTL5'])
export type ElementEntry = {
  id: string; kind: ElementKind; label: string; group?: string; parent?: string
  binding?: string; owner?: string
  canPlaceBeside?: boolean; canContain?: boolean
  sharedCatalog?: boolean
}

export const pagePresets = {
  paper: { paper: '#faf7f2', ink: '#1c1b1a', primary: '#e4572e', accent: '#17bebb', surface: '#fffdf8' },
  ink: { paper: '#211e1b', ink: '#faf7f2', primary: '#e4572e', accent: '#17bebb', surface: '#302a25' },
  mint: { paper: '#eff9f5', ink: '#142c28', primary: '#00766f', accent: '#17bebb', surface: '#fafffd' },
} as const
export const pageColorSchema = z.strictObject({ paper: colorToken.optional(), ink: colorToken.optional(), primary: colorToken.optional(), accent: colorToken.optional(), surface: colorToken.optional() })

export const pageDesignSchema = z.strictObject({
  builderTheme: z.enum(['portfolio', 'resume', 'photography', 'developer', 'creator', 'corporate', 'agency', 'consultant', 'construction', 'firm', 'store', 'downloads', 'fashion', 'electronics', 'grocery', 'saas', 'launch', 'mobile-app', 'developer-tool', 'waitlist', 'restaurant','bakery','fine-dining','resort','food-truck']).optional(),
  theme: z.enum(['paper', 'ink', 'mint']).optional(),
  creatorTheme: z.enum(['sunset', 'mint', 'studio']).optional(),
  pageTransition: z.enum(['none', 'fade', 'slide', 'wipe']).optional(),
  pageTransitionDuration: z.int().min(100).max(1200).optional(),
  pageTransitionEasing: z.enum(easingOptions).optional(),
  ambient: z.enum(['aurora', 'dots', 'grain', 'waves', 'particles', 'beams', 'shapes', 'mesh', 'none']).optional(),
  grainStrength: z.int().min(0).max(35).optional(),
  meshMotion: z.boolean().optional(),
  meshDuration: z.int().min(8).max(90).optional(),
  beamCycle: z.int().min(8).max(90).optional(),
  beamDirection: z.int().min(0).max(180).optional(),
  beamStrength: z.int().min(0).max(60).optional(),
  beamMotion: z.boolean().optional(),
  revealSections: z.boolean().optional(),
  colors: pageColorSchema.optional(),
  visitorColors: z.strictObject({ light: pageColorSchema.optional(), dark: pageColorSchema.optional() }).optional(),
  motion: z.enum(['none', 'subtle', 'expressive']).optional(),
  scroll: z.enum(['smooth', 'instant']).optional(),
  offset: z.int().min(0).max(320).optional(),
  width: z.int().min(320).max(1600).optional(),
  spacing: z.enum(['compact', 'standard', 'spacious']).optional(),
  font: z.enum(['editorial', 'sans', 'serif']).optional(),
})
export type PageDesign = z.infer<typeof pageDesignSchema>
