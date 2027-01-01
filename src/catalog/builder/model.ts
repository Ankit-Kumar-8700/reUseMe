import { z } from 'zod'
import { colorToken, easingOptions, elementMediaSchema, elementEditsSchema, insertedElementSchema, loadingVariants, type InsertableKind, type InsertedElement, type PageDesign } from '../elements/model'
import { catalogThemes, readableOn } from '../elements/themes'
import { creatorPalettes } from '../creator/model'
import { makeBookingField, photoContentSchema, type BookingField } from '../photography/model'
import { safeId } from '../../project/id'
import { isExternalImageUrl } from '../../project/assets'

export const builderLimit = 400
export const currencies = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'] as const
const interchangeableKinds: readonly (readonly InsertableKind[])[] = [
  ['HEAD1','HEAD2','HEAD3','HEAD4','HEAD5'],
  ['BTN1','BTN2','BTN3','BTN4','BTN5','BTN8','BTN9'],
  ['IMG1','IMG2','IMG3','IMG4','IMG5','IMG6','IMG8'],
  ['CARD1','CARD2','CARD3','CARD4','CARD6','CARD9','CARD12'],
  ['GRID1','GRID2','GRID3','GRID4','GRID5','GRID6','GRID7','GRID8'],
  ['NAV1','NAV2','NAV3','NAV4','NAV8','NAV9'],
  ['CAR1','CAR2','CAR3','CAR7','CAR9','CAR10'],
  ['FORM1','FORM2','FORM3','FORM8','FORM10'],
]

export function builderVariants(kind: InsertableKind) {
  return interchangeableKinds.find((group) => group.includes(kind)) ?? []
}
const phoneValue = z.string().max(28).regex(/^[+()0-9 .-]*$/)
const productChoices = z.array(z.object({
  label: z.string().min(1).max(48), color: colorToken.optional(), unavailable: z.boolean().optional(), priceCents: z.int().min(0).max(99999999).optional(),
})).max(12)
export const builderThemeNames = { portfolio: 'Personal Portfolio', resume: 'Résumé / CV', photography: 'Photography Studio',
  developer: 'Developer Portfolio', creator: 'Creator Link Page', corporate: 'Corporate Business', agency: 'Creative Agency', consultant: 'Consultant / Coach', construction: 'Construction and Home Services', firm: 'Law and Accounting Firm', store: 'Online Store', downloads: 'Digital Downloads', fashion: 'Fashion Boutique', electronics: 'Electronics and Gadgets', grocery: 'Grocery and Organic', saas: 'SaaS Landing', launch: 'Product Launch', 'mobile-app': 'Mobile App', 'developer-tool': 'Developer Tool and Docs', waitlist: 'Waitlist / Coming Soon', restaurant: 'Restaurant / Café', bakery: 'Bakery', 'fine-dining': 'Fine Dining', resort: 'Hotel and Resort', 'food-truck': 'Food Truck / Cloud Kitchen' }

export function builderPalette(design?: PageDesign) {
  const theme = design?.builderTheme ?? 'portfolio'
  if (theme === 'creator') return creatorPalettes[design?.creatorTheme ?? 'sunset']
  return catalogThemes[theme][design?.theme ?? (theme === 'photography' || theme === 'developer' ? 'ink' : 'paper')]
}

export function builderVisitorPalettes(design: PageDesign) {
  const active = { ...builderPalette(design), ...design.colors }
  const schemeOf = (paper: string) => readableOn(paper) === '#ffffff' ? 'dark' : 'light'
  const activeScheme = schemeOf(active.paper)
  const presets = design.builderTheme === 'creator'
    ? (['sunset','mint','studio'] as const).map((creatorTheme) => builderPalette({ ...design, creatorTheme }))
    : (['paper','ink','mint'] as const).map((theme) => builderPalette({ ...design, theme }))
  function palette(scheme: 'light' | 'dark') {
    const base = scheme === activeScheme ? active : presets.find(({ paper }) => schemeOf(paper) === scheme) ??
      builderPalette({ builderTheme: 'portfolio', theme: scheme === 'dark' ? 'ink' : 'paper' })
    return { ...base, ...design.visitorColors?.[scheme] }
  }
  return { light: palette('light'), dark: palette('dark') }
}
const ambientDefaults: Partial<Record<NonNullable<PageDesign['builderTheme']>, PageDesign['ambient']>> = {
  corporate: 'dots', agency: 'grain', consultant: 'waves', construction: 'grain', firm: 'grain',
  store: 'aurora', downloads: 'particles', fashion: 'grain', electronics: 'beams', grocery: 'shapes', saas: 'mesh', launch: 'beams', 'mobile-app': 'none', 'developer-tool': 'dots', waitlist: 'aurora', restaurant: 'grain', bakery: 'shapes', 'fine-dining': 'none', resort: 'none', 'food-truck': 'none',
}

export function builderAmbient(design: PageDesign) {
  return design.ambient ?? ambientDefaults[design.builderTheme ?? 'portfolio'] ?? 'none'
}
const appMotionSchema = z.object({
  delay: z.int().min(0).max(3000).optional(),
  easing: z.enum(easingOptions).optional(),
  repeat: z.union([z.literal('continuous'), z.int().min(1).max(20)]).optional(),
  intensity: z.int().min(0).max(100).optional(),
})
export type AppMotion = z.infer<typeof appMotionSchema>

const contentSchema = photoContentSchema.extend({
  localForm: z.boolean().optional(),
  serverPagination: z.boolean().optional(),
  externalImageUrl: z.string().max(1200).refine(isExternalImageUrl).optional(),
  imageDecorative: z.boolean().optional(),
  auroraMotion: z.boolean().optional(),
  auroraThird: colorToken.optional(),
  auroraTiming: appMotionSchema.optional(),
  teaserBlur: z.int().min(0).max(24).optional(),
  teaserReveal: z.boolean().optional(),
  roadmapStatus: z.enum(['planned','active','complete']).optional(),
  roadmapStatusLabel: z.string().max(60).optional(),
  roadmapDrag: z.boolean().optional(),
  roadmapControls: z.boolean().optional(),
  formConfetti: z.boolean().optional(),
  confettiDuration: z.int().min(150).max(2500).optional(),
  confettiTiming: appMotionSchema.optional(),
  countdownTiming: appMotionSchema.optional(),
  docsLayout: z.boolean().optional(),
  menuTabs: z.boolean().optional(),
  schedule: z.array(z.object({
    day: z.int().min(0).max(6), title: z.string().max(120), location: z.string().max(160),
    start: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal('')),
    end: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal('')),
    note: z.string().max(240), color: colorToken.optional(),
    track: z.string().max(50).optional(), host: z.string().max(80).optional(), level: z.string().max(50).optional(),
  })).max(35).optional(),
  scheduleToday: z.boolean().optional(),
  scheduleNext: z.boolean().optional(),
  scheduleClashes: z.boolean().optional(),
  schedulePhoneStyle: z.enum(['tabs','accordion','timeline']).optional(),
  scheduleTrackStyle: z.enum(['select','buttons']).optional(),
  feedbackIcons: z.enum(['stars','emoji']).optional(),
  feedbackField: z.string().max(80).optional(),
  liquidFill: z.boolean().optional(),
  loaderSource: z.enum(['page','media','form','manual']).optional(),
  variantTarget: safeId.optional(),
  summaryFields: z.array(safeId).max(12).optional(),
  summaryBase: z.int().min(0).max(99999999).optional(),
  summaryPrices: z.array(z.object({ field: safeId, choice: z.string().max(160), cents: z.int().min(0).max(99999999) })).max(24).optional(),
  blogCount: z.int().min(1).max(12).optional(),
  blogTopics: z.boolean().optional(),
  listingFacts: z.array(z.object({ icon: z.string().max(16), label: z.string().max(80) })).max(8).optional(),
  loaderActive: z.boolean().optional(),
  loaderCycle: z.int().min(250).max(8000).optional(),
  loaderScale: z.int().min(16).max(180).optional(),
  catalogAccent: colorToken.optional(),
  pricingChoices: z.array(z.object({ label: z.string().max(72), cents: z.int().min(0).max(9999999) })).max(12).optional(),
  pricingMin: z.int().min(1).max(1000).optional(),
  pricingMax: z.int().min(1).max(1000).optional(),
  pricingMode: z.enum(['usage','loan']).optional(),
  loanAmount: z.int().min(100).max(100000000).optional(),
  loanYears: z.int().min(1).max(50).optional(),
  loanRate: z.number().min(0).max(35).optional(),
  ticketAvailability: z.enum(['available','limited','sold-out']).optional(),
  accountMock: z.enum(['sign-in','sign-up']).optional(),
  pricingCustom: z.boolean().optional(),
  catalogListView: z.boolean().optional(),
  calendarMonthStep: z.boolean().optional(),
  variantSwitchStyle: z.enum(['system','light','dark']).optional(),
  noticeDuration: z.int().min(2000).max(30000).optional(),
  overlaySide: z.enum(['left','right','center']).optional(),
  overlayVertical: z.enum(['auto','above','below']).optional(),
  overlayWidth: z.int().min(240).max(1200).optional(),
  overlayBackdrop: z.int().min(0).max(100).optional(),
  overlayBackdropBlur: z.int().min(0).max(24).optional(),
  overlayCloseOutside: z.boolean().optional(),
  offerTrigger: z.enum(['interaction','scroll','manual']).optional(),
  offerFrequency: z.enum(['visit','page']).optional(),
  openLabel: z.string().max(80).optional(),
  overlayExit: z.enum(['none','fade-out','slide-away','shrink-out','collapse','swipe-off']).optional(),
  overlayExitDuration: z.int().min(100).max(2000).optional(),
  liquidEasing: z.enum(easingOptions).optional(),
  liquidColor: colorToken.optional(),
  galleryNavigation: z.boolean().optional(),
  lightboxZoom: z.boolean().optional(),
  lightboxDuration: z.int().min(100).max(2000).optional(),
  photoHalo: z.boolean().optional(),
  photoHaloColor: colorToken.optional(),
  photoHaloStrength: z.int().min(0).max(100).optional(),
  badgeCorner: z.enum(['inline','top-left','top-right','bottom-left','bottom-right']).optional(),
  raisedPlan: z.boolean().optional(),
  mediaTilt: z.int().min(-20).max(20).optional(),
  spiceLevel: z.int().min(0).max(3).optional(),
  addMotion: z.enum(['none','bounce','tada']).optional(),
  landscapeHero: z.boolean().optional(),
  scenicProgress: z.boolean().optional(),
  photoParallax: z.int().min(0).max(64).optional(),
  footerLandmark: z.boolean().optional(),
  stayGuestLimit: z.int().min(1).max(20).optional(),
  stayMinimumNights: z.int().min(1).max(30).optional(),
  stayPeriod: z.enum(['dates','month']).optional(),
  stayMonthLabel: z.string().max(60).optional(),
  stayDestinationLabel: z.string().max(60).optional(),
  stayAvailability: z.strictObject({
    from: z.iso.date().optional(),
    until: z.iso.date().optional(),
    guests: z.int().min(1).max(50).optional(),
  }).optional(),
  responsiveImage: z.enum(['full','half','third']).optional(),
  imagePlaceholderColor: colorToken.optional(),
  imageLoading: z.enum(['eager','defer','viewport']).optional(),
  stayMobileSheet: z.boolean().optional(),
  staySheetLabel: z.string().max(70).optional(),
  stayBarStyle: z.enum(['capsule', 'card']).optional(),
  photoOverlap: z.int().min(0).max(40).optional(),
  highlightToday: z.boolean().optional(),
  hoursTimeZone: z.string().max(80).optional(),
  hoursSource: safeId.optional(),
  heroScrollCue: z.boolean().optional(),
  bookingStaged: z.boolean().optional(),
  browseCounts: z.boolean().optional(),
  browseGlow: z.int().min(0).max(60).optional(),
  requestOnly: z.boolean().optional(),
  requestField: safeId.optional(),
  hoverCaption: z.boolean().optional(),
  stepEffect: z.enum(['none', 'fade', 'rise']).optional(),
  stepEasing: z.enum(easingOptions).optional(),
  docsArticle: z.boolean().optional(),
  docsBranch: z.boolean().optional(),
  docsDrawer: z.boolean().optional(),
  docsBreakpoint: z.int().min(480).max(1200).optional(),
  docsPalettePages: z.boolean().optional(),
  docsShortcut: z.boolean().optional(),
  docsCode: z.string().max(12000).optional(),
  docsLanguage: z.enum(['shell','javascript','typescript','json','text']).optional(),
  docsType: z.boolean().optional(),
  docsCopy: z.boolean().optional(),
  docsCopyMotion: z.boolean().optional(),
  docsCopyDuration: z.int().min(100).max(1200).optional(),
  docsTypingTiming: appMotionSchema.optional(),
  docsCopyTiming: appMotionSchema.optional(),
  docsTransitionTiming: appMotionSchema.optional(),
  docsCallout: z.enum(['note','tip','important']).optional(),
  docsRelease: z.enum(['added','changed','fixed','deprecated']).optional(),
  deviceFrame: z.enum(['phone', 'laptop', 'browser']).optional(),
  deviceFrameColor: colorToken.optional(),
  devicePair: z.boolean().optional(),
  deviceOverlap: z.int().min(0).max(50).optional(),
  devicePan: z.boolean().optional(),
  devicePanSeconds: z.int().min(1).max(15).optional(),
  devicePanMotion: appMotionSchema.optional(),
  deviceFloat: z.boolean().optional(),
  deviceFloatDistance: z.int().min(2).max(24).optional(),
  deviceFloatSeconds: z.int().min(2).max(20).optional(),
  deviceFloatMotion: appMotionSchema.optional(),
  blobColors: z.tuple([colorToken, colorToken]).optional(),
  blobMorph: z.boolean().optional(),
  blobMotion: appMotionSchema.optional(),
  explorerDevice: z.boolean().optional(),
  explorerWidth: z.int().min(30).max(65).optional(),
  explorerMotion: appMotionSchema.optional(),
  appStore: z.enum(['ios', 'android']).optional(),
  heroCutout: z.boolean().optional(),
  heroScrollScale: z.int().min(65).max(130).optional(),
  heroZoomAmount: z.int().min(1).max(20).optional(),
  heroZoomDelay: z.int().min(0).max(3000).optional(),
  heroZoomEasing: z.enum(easingOptions).optional(),
  heroZoomLoop: z.boolean().optional(),
  pinnedStory: z.boolean().optional(),
  storyBreakpoint: z.int().min(640).max(1400).optional(),
  storyOffset: z.int().min(0).max(180).optional(),
  storyScale: z.number().min(0).max(15).optional(),
  storyDuration: z.int().min(0).max(2000).optional(),
  storyDelay: z.int().min(0).max(1000).optional(),
  storyEasing: z.enum(easingOptions).optional(),
  finishGallery: z.boolean().optional(),
  finishColor: colorToken.optional(),
  finishUnavailable: z.boolean().optional(),
  finishFilter: z.enum(['original', 'silver', 'warm']).optional(),
  finishStart: z.int().min(1).max(16).optional(),
  sortableTable: z.boolean().optional(),
  mobileTableCards: z.boolean().optional(),
  tableHeight: z.int().min(200).max(900).optional(),
  launchFilm: z.boolean().optional(),
  filmPulse: z.boolean().optional(),
  filmPulseSeconds: z.int().min(1).max(12).optional(),
  offerRef: safeId.optional(),
  stageBrowser: z.boolean().optional(),
  browserLabel: z.string().max(80).optional(),
  gradientMiddle: colorToken.optional(),
  workflowAutoplay: z.boolean().optional(),
  workflowInterval: z.int().min(3).max(60).optional(),
  workflowBreakpoint: z.int().min(320).max(1200).optional(),
  chartType: z.enum(['bars','line']).optional(),
  chartPoints: z.array(z.object({ label: z.string().max(32), value: z.number().min(0).max(999999) })).max(12).optional(),
  wallDistance: z.int().min(0).max(64).optional(),
  wallColumnDuration: z.int().min(8).max(120).optional(),
  shared: z.boolean().optional(),
  autoNavigation: z.boolean().optional(),
  eager: z.boolean().optional(),
  heading: z.int().min(2).max(6).optional(),
  search: z.boolean().optional(),
  filters: z.boolean().optional(),
  priceCents: z.int().min(0).max(99999999).optional(),
  oldPriceCents: z.int().min(0).max(99999999).optional(),
  productRef: safeId.optional(),
  localProductTitle: z.boolean().optional(),
  localProductText: z.boolean().optional(),
  localProductPhoto: z.boolean().optional(),
  productQuantity: z.boolean().optional(),
  addBounce: z.boolean().optional(),
  stickyCartTotal: z.boolean().optional(),
  deliveryDemo: z.boolean().optional(),
  deliveryPrefixes: z.array(z.string().max(12)).max(20).optional(),
  deliveryUnavailable: z.string().max(180).optional(),
  collageAngle: z.int().min(0).max(18).optional(),
  collageDrift: z.boolean().optional(),
  collagePointer: z.int().min(0).max(24).optional(),
  waveMotion: z.boolean().optional(),
  alternatePrice: z.string().max(80).optional(),
  periodSavings: z.string().max(60).optional(),
  alternatePeriod: z.boolean().optional(),
  productSpecs: z.array(z.object({ label: z.string().max(48), value: z.string().max(96), group: z.string().max(80).optional() })).max(16).optional(),
  comparisonProduct: safeId.optional(),
  menuDescription: z.string().max(180).optional(),
  comparable: z.boolean().optional(),
  comparisonMode: z.enum(['plans', 'products']).optional(),
  compareLink: z.boolean().optional(),
  stageFloat: z.boolean().optional(),
  stageFloatDistance: z.int().min(0).max(28).optional(),
  stageFloatSeconds: z.int().min(2).max(18).optional(),
  stageScroll: z.boolean().optional(),
  stageTilt: z.int().min(0).max(22).optional(),
  stageScale: z.int().min(65).max(100).optional(),
  stageGlow: z.int().min(0).max(100).optional(),
  countdownEnd: z.iso.datetime({ offset: true }).optional(),
  countdownFlip: z.boolean().optional(),
  digitalProduct: z.boolean().optional(),
  fileSizeLabel: z.string().max(48).optional(),
  formats: z.array(z.string().max(24)).max(8).optional(),
  downloadSummary: z.enum(['contents', 'overview']).optional(),
  useProductSummary: z.boolean().optional(),
  bentoSpan: z.int().min(1).max(2).optional(),
  searchCategories: z.boolean().optional(),
  searchLocations: z.boolean().optional(),
  searchLocationLabel: z.string().max(80).optional(),
  browseLocation: z.string().max(120).optional(),
  searchAllLabel: z.string().max(80).optional(),
  campaignFilm: z.boolean().optional(),
  candleFilm: z.boolean().optional(),
  courseNumbers: z.boolean().optional(),
  courseReveal: z.enum(['fade', 'rise']).optional(),
  pairingNote: z.string().max(240).optional(),
  campaignAutoplay: z.boolean().optional(),
  campaignFocalX: z.int().min(0).max(100).optional(),
  campaignTabletFocalX: z.int().min(0).max(100).optional(),
  campaignPhoneFocalX: z.int().min(0).max(100).optional(),
  transparentNav: z.boolean().optional(),
  curtainReveal: z.boolean().optional(),
  curtainDirection: z.enum(['left','right','up','down']).optional(),
  curtainColor: colorToken.optional(),
  footerFill: z.boolean().optional(),
  footerFillColor: colorToken.optional(),
  newsletterCapsule: z.boolean().optional(),
  panelReveal: z.boolean().optional(),
  panelExpand: z.int().min(1).max(4).optional(),
  panelHeight: z.int().min(240).max(760).optional(),
  galleryRowHeight: z.int().min(140).max(420).optional(),
  centerScale: z.int().min(65).max(100).optional(),
  centerOpacity: z.int().min(45).max(100).optional(),
  hotspotX: z.int().min(0).max(100).optional(),
  hotspotY: z.int().min(0).max(100).optional(),
  hotspotTablet: z.object({ x: z.int().min(0).max(100), y: z.int().min(0).max(100) }).optional(),
  hotspotPhone: z.object({ x: z.int().min(0).max(100), y: z.int().min(0).max(100) }).optional(),
  hotspotPulse: z.boolean().optional(),
  spotlight: z.boolean().optional(),
  glowIntensity: z.int().min(0).max(100).optional(),
  glassSurface: z.boolean().optional(),
  glassOpacity: z.int().min(70).max(100).optional(),
  glassBlur: z.int().min(0).max(24).optional(),
  beamAngle: z.int().min(-80).max(80).optional(),
  mobileSheet: z.boolean().optional(),
  previewWidth: z.int().min(280).max(1280).optional(),
  previewPosition: z.enum(['center','top','bottom']).optional(),
  previewBackdrop: z.int().min(0).max(100).optional(),
  previewBlur: z.int().min(0).max(24).optional(),
  previewDismiss: z.boolean().optional(),
  previewTrigger: z.enum(['button','interaction']).optional(),
  previewFrequency: z.enum(['page','session']).optional(),
  scaleIn: z.boolean().optional(),
  audioUrl: z.string().max(1200).optional(),
  audioTranscript: z.string().max(12000).optional(),
  audioDuration: z.string().max(50).optional(),
  audioPlacement: z.enum(['inline','sticky','bottom']).optional(),
  audioEqualizer: z.boolean().optional(),
  audioEpisode: z.boolean().optional(),
  mapPins: z.boolean().optional(),
  mapPinMotion: z.boolean().optional(),
  mapPhoneView: z.enum(['list','map']).optional(),
  mapHeight: z.int().min(180).max(600).optional(),
  mapRoute: z.boolean().optional(),
  mapRouteDuration: z.int().min(150).max(4000).optional(),
  timelineLayout: z.enum(['alternating','stacked']).optional(),
  timelineMotion: z.boolean().optional(),
  timelineColor: colorToken.optional(),
  timelineGap: z.int().min(12).max(96).optional(),
  formFieldStyle: z.enum(['standard','float','underline']).optional(),
  formFieldMotion: z.boolean().optional(),
  deckSwipe: z.boolean().optional(),
  imageSwapDuration: z.int().min(0).max(2000).optional(),
  shapePreset: z.enum(['floating','breathing','petals']).optional(),
  mastheadShrinkAt: z.int().min(0).max(800).optional(),
  monogram: z.string().max(6).optional(),
  monogramDuration: z.int().min(150).max(3000).optional(),
  comparisonHighlight: z.int().min(-1).max(4).optional(),
  comparisonSticky: z.boolean().optional(),
  comparisonRows: z.array(z.object({
    group: z.string().max(80), title: z.string().max(100), values: z.array(z.string().max(100)).max(5),
  })).max(20).optional(),
  productImage: z.enum(['primary', 'alternate', 'local']).optional(),
  useProductImage: z.boolean().optional(),
  productDetail: z.boolean().optional(),
  productModal: z.boolean().optional(),
  productBadge: z.string().max(48).optional(),
  productOptions: productChoices.optional(),
  productOptionGroups: z.array(z.object({ title: z.string().trim().min(1).max(48), choices: productChoices })).max(2).optional(),
  browseTarget: safeId.optional(),
  imageSwap: z.boolean().optional(),
  wishlisting: z.boolean().optional(),
  quickAddMotion: z.boolean().optional(),
  shopFilters: z.boolean().optional(),
  shopControls: z.enum(['built-in', 'elements']).optional(),
  loadInBatches: z.boolean().optional(),
  skeleton: z.boolean().optional(),
  categoryRail: z.boolean().optional(),
  shopCategory: z.string().max(80).optional(),
  shopFormat: z.string().max(24).optional(),
  promotionSlides: z.boolean().optional(),
  hideCategoriesOnScroll: z.boolean().optional(),
  cartInline: z.boolean().optional(),
  cartMotion: z.boolean().optional(),
  ratingBars: z.array(z.int().min(0).max(999999)).length(5).optional(),
  dismissible: z.boolean().optional(),
  hoverMenu: z.boolean().optional(),
  overlay: z.boolean().optional(),
  example: z.boolean().optional(),
  figureSuffix: z.string().max(8).optional(),
  tilt: z.boolean().optional(),
  tiltDegrees: z.int().min(1).max(8).optional(),
  spotlightSize: z.int().min(140).max(480).optional(),
  storyLayout: z.enum(['alternating', 'stacked']).optional(),
  fadeEdges: z.boolean().optional(),
  secondMarqueeRow: z.boolean().optional(),
  lightbox: z.boolean().optional(),
  equalHeight: z.boolean().optional(),
  cardMedia: z.boolean().optional(),
  cardDetails: z.boolean().optional(),
  labelSize: z.enum(['compact', 'standard', 'large']).optional(),
  buttonShape: z.enum(['square', 'soft', 'pill']).optional(),
  sectionLayout: z.enum(['default', 'narrow', 'wide']).optional(),
  sectionDivider: z.enum(['none', 'line', 'curve']).optional(),
  sectionPattern: z.enum(['none', 'dots', 'grid']).optional(),
  textGradient: z.object({ start: colorToken, end: colorToken }).optional(),
  formLayout: z.enum(['stacked', 'columns']).optional(),
  announcementFrequency: z.enum(['page', 'session']).optional(),
  featuredPlan: z.boolean().optional(),
  featuredLabel: z.string().max(48).optional(),
  priceGlow: z.boolean().optional(),
  caseChallenge: z.string().max(600).optional(),
  caseApproach: z.string().max(600).optional(),
  caseResult: z.string().max(600).optional(),
  caseMetric: z.string().max(80).optional(),
  inlineValidation: z.boolean().optional(),
  bookingFutureOnly: z.boolean().optional(),
  downloadFile: z.object({ name: z.string().regex(/^[a-z0-9][a-z0-9-]{0,70}\.(txt|md)$/), text: z.string().max(32000) }).optional(),
  mobileOnly: z.boolean().optional(),
  floatingSide: z.enum(['left','right']).optional(),
  floatingOffset: z.int().min(8).max(96).optional(),
  glassOnScroll: z.boolean().optional(),
  leadOpacity: z.int().min(70).max(100).optional(),
  leadBlur: z.int().min(0).max(24).optional(),
  leadGlow: z.int().min(0).max(100).optional(),
  navHairline: z.boolean().optional(),
  navUnderline: z.boolean().optional(),
  brandGap: z.int().min(120).max(340).optional(),
  accordionSingle: z.boolean().optional(),
  accordionMotion: z.boolean().optional(),
  numberedFrom: z.int().min(1).max(99).optional(),
  confidentialityNote: z.string().max(400).optional(),
  linedGrid: z.boolean().optional(),
  portraitColor: z.boolean().optional(),
  restrainedHero: z.boolean().optional(),
  articlePan: z.boolean().optional(),
  publishedOn: z.iso.date().or(z.literal('')).optional(),
  useArticleCard: z.boolean().optional(),
  compareMedia: elementMediaSchema.optional(),
  compareStart: z.int().min(0).max(100).optional(),
  compareHint: z.boolean().optional(),
  cardImageZoom: z.boolean().optional(),
  cardZoomPercent: z.int().min(100).max(130).optional(),
  cardPhotoLift: z.int().min(0).max(28).optional(),
  reviewGlass: z.boolean().optional(),
  reviewRaised: z.boolean().optional(),
  dockHighlight: z.boolean().optional(),
  countDuration: z.int().min(150).max(3000).optional(),
  reviewLabel: z.string().max(50).optional(),
  nextLabel: z.string().max(50).optional(),
  backLabel: z.string().max(50).optional(),
  heroHeight: z.int().min(45).max(100).optional(),
  heroZoomSeconds: z.int().min(8).max(40).optional(),
  filterStyle: z.enum(['select','chips']).optional(),
  phone: phoneValue.optional(),
  useSitePhone: z.boolean().optional(),
  hours: z.array(z.string().max(80)).max(7).optional(),
  coordinates: z.object({ lat: z.number().min(-85).max(85), lng: z.number().min(-179.9).max(179.9) }).optional(),
  formSteps: z.array(z.string().max(50)).max(5).optional(),
  formStepConditions: z.array(z.strictObject({ step: z.int().min(2).max(5), source: safeId, value: z.string().max(160) })).max(4).optional(),
  photoLabel: z.string().max(80).optional(),
  photoStep: z.int().min(1).max(5).optional(),
  photoLimit: z.int().min(1).max(5).optional(),
  archOutline: z.boolean().optional(),
  archOffset: z.int().min(0).max(18).optional(),
  archRise: z.boolean().optional(),
  cardWipe: z.boolean().optional(),
  floatingReveal: z.enum(['intro','hover','always']).optional(),
  heroLetters: z.boolean().optional(),
  heroImageMotion: z.boolean().optional(),
  letterInterval: z.int().min(10).max(80).optional(),
  magneticStrength: z.int().min(0).max(8).optional(),
  workCursor: z.boolean().optional(),
  overlayReveal: z.boolean().optional(),
  overlayShade: z.int().min(0).max(100).optional(),
  wordReveal: z.boolean().optional(),
  menuFooter: z.boolean().optional(),
  footerSocial: z.boolean().optional(),
  footerDividerGlow: z.boolean().optional(),
  activeOnPages: z.array(safeId).max(20).optional(),
  emptyMessage: z.string().max(160).optional(),
  sendingMessage: z.string().max(160).optional(),
  hoverLabel: z.string().max(18).optional(),
  offsetGrid: z.boolean().optional(),
  scrollEffect: z.boolean().optional(),
  stackOverlap: z.int().min(0).max(48).optional(),
  gallerySize: z.int().min(220).max(720).optional(),
  accordionOpen: z.boolean().optional(),
  announcementPosition: z.enum(['above', 'below']).optional(),
})
export type BuilderContent = z.infer<typeof contentSchema>

const partsSchema = z.strictObject({
  insertedElements: z.array(insertedElementSchema).max(builderLimit),
  elementEdits: elementEditsSchema,
  content: z.record(safeId, contentSchema),
}).superRefine(({ insertedElements, content }, context) => {
  const nodes = new Map(insertedElements.map((node) => [node.id, node]))
  if (nodes.size !== insertedElements.length || Object.keys(content).some((id) => !nodes.has(id))) {
    context.addIssue({ code: 'custom', path: ['insertedElements'], message: 'Elements need unique IDs and matching content records.' })
    return
  }
  for (const node of insertedElements) {
    const seen = new Set([node.id])
    for (let owner = ownerId(node); owner; owner = ownerId(nodes.get(owner))) {
      const parent = nodes.get(owner)
      if (!parent || parent.page !== node.page || seen.has(owner)) {
        context.addIssue({ code: 'custom', path: ['insertedElements'], message: 'Element placements must point to an element on the same page without forming a loop.' })
        return
      }
      seen.add(owner)
    }
  }
})
export const builderAppearanceSchema = z.strictObject({
  palette: z.enum(['portfolio', 'resume', 'photography', 'developer', 'creator', 'corporate', 'agency', 'consultant', 'construction', 'firm', 'store', 'downloads', 'fashion', 'electronics', 'grocery', 'saas', 'launch', 'mobile-app', 'developer-tool', 'waitlist', 'restaurant','bakery','fine-dining','resort','food-truck']).optional(),
  tone: z.enum(['paper', 'ink', 'mint']).optional(),
  font: z.enum(['editorial', 'sans', 'serif']).optional(),
  scale: z.enum(['compact', 'standard', 'large']).optional(),
  radius: z.enum(['sharp', 'soft', 'rounded']).optional(),
  shadow: z.enum(['none', 'soft', 'raised']).optional(),
  spacing: z.enum(['compact', 'standard', 'spacious']).optional(),
  buttons: z.enum(['solid', 'gradient', 'outline']).optional(),
  icons: z.enum(['line', 'solid', 'minimal']).optional(),
  motion: z.enum(['none', 'subtle', 'expressive']).optional(),
})
export type BuilderAppearance = z.infer<typeof builderAppearanceSchema>
export function builderPageDesign(appearance: BuilderAppearance | undefined, overrides: PageDesign | undefined): PageDesign {
  return { ...overrides, builderTheme: overrides?.builderTheme ?? appearance?.palette,
    theme: overrides?.theme ?? appearance?.tone, font: overrides?.font ?? appearance?.font,
    motion: overrides?.motion ?? appearance?.motion, spacing: overrides?.spacing ?? appearance?.spacing }
}

export const builderSchema = partsSchema.safeExtend({
  template: z.enum(['corporate','agency','consultant','construction','firm','store','downloads','fashion','electronics','grocery','saas','launch','mobile-app','developer-tool','waitlist','restaurant','bakery','fine-dining','resort','food-truck']).optional(),
  iosStoreUrl: z.string().max(1000).optional(),
  androidStoreUrl: z.string().max(1000).optional(),
  sitePhone: phoneValue.optional(),
  appearance: builderAppearanceSchema.optional(),
  currency: z.enum(currencies).optional(),
  combinations: z.array(z.strictObject({ id: safeId, name: z.string().trim().min(1).max(80), parts: partsSchema })).max(20).optional(),
})
export type Builder = z.infer<typeof builderSchema>
export const emptyBuilder: Builder = { insertedElements: [], elementEdits: {}, content: {} }

export const navKinds = ['NAV1', 'NAV2', 'NAV3', 'NAV4', 'NAV5', 'NAV6', 'NAV8', 'NAV9', 'NAV10', 'SIDE1'] as const
export const footerKinds = ['FOOT1', 'FOOT2', 'FOOT4', 'FOOT5', 'FOOT6', 'FOOT7', 'FOOT8', 'FOOT9', 'FOOT10'] as const
export const formKinds = ['FORM1', 'FORM2', 'FORM3', 'FORM4', 'FORM5', 'FORM6', 'FORM7', 'FORM8', 'FORM9', 'FORM10'] as const
export const gridKinds = ['GRID1', 'GRID2', 'GRID3', 'GRID5'] as const
export const carouselKinds = ['CAR1', 'CAR2', 'CAR3', 'CAR5', 'CAR7', 'CAR9', 'CAR10', 'TST2', 'TST8'] as const
export const cardKinds = ['CARD1', 'CARD2', 'CARD3', 'CARD4', 'CARD5', 'CARD6', 'CARD7', 'CARD8', 'CARD9', 'CARD10', 'CARD11', 'CARD12'] as const
export const imageKinds = ['IMG1', 'IMG2', 'IMG3', 'IMG4', 'IMG5', 'IMG6', 'IMG7', 'IMG8', 'IMG9', 'IMG10'] as const
export const quoteKinds = ['TST1', 'TST4'] as const
export const buttonKinds = ['BTN1', 'BTN2', 'BTN3', 'BTN4', 'BTN5', 'BTN7', 'BTN8', 'BTN9', 'UTL2', 'UTL8'] as const

export function kindIn(kinds: readonly string[], kind: string) {
  return kinds.includes(kind)
}
export function supportsLocalForm(kind: string, value: BuilderContent) {
  return ['FORM1','FORM2','FORM3','FORM6','FORM8','FORM10'].includes(kind) &&
    !value.accountMock && !value.deliveryDemo && !value.fields?.some((field) => field.attachment || field.condition)
}
export function ownerId(node?: InsertedElement) {
  return node?.parent ?? node?.placement?.target
}
export function accordionOwner(node: InsertedElement, nodes: ReadonlyMap<string, InsertedElement>) {
  let row = node
  const seen = new Set<string>()
  while (row.placement && row.placement.position !== 'inside' && !row.parent) {
    if (seen.has(row.id)) return
    seen.add(row.id)
    const target = nodes.get(row.placement.target)
    if (!target) return
    row = target
  }
  const group = nodes.get(ownerId(row) ?? '')
  if (node.kind === 'INFO13ITEM' && group?.kind === 'INFO13') return group
  if (node.kind === 'FAQ' && group && ['INFO1', 'INFO9', 'INFO10', 'INFO16'].includes(group.kind)) return group
}
export function defaultImageAccordionRow(groupId: string, nodes: InsertedElement[], content: Builder['content']) {
  const first = nodes.find((node) => node.kind === 'INFO13ITEM' &&
    (node.parent === groupId || (node.placement?.position === 'inside' && node.placement.target === groupId)))
  return first && content[first.id]?.accordionOpen === undefined ? first.id : undefined
}
export function newElementId() {
  return 'element-' + crypto.randomUUID().slice(0, 20)
}
export function branch(nodes: InsertedElement[], root: string) {
  const ids = new Set([root])
  for (let count = 0; count !== ids.size;) {
    count = ids.size
    for (const node of nodes) if (ids.has(ownerId(node) ?? '')) ids.add(node.id)
  }
  return ids
}
export function builderImages(builder?: Builder) {
  return builder ? [builder, ...(builder.combinations ?? []).map(({ parts }) => parts)].flatMap(({ content, elementEdits }) => [
    ...Object.values(content).flatMap(({ media, compareMedia, avatar }) => [media?.image, compareMedia?.image, avatar?.image].filter((art) => art !== undefined)),
    ...Object.values(elementEdits).flatMap(({ backdrop, image }) =>
      [backdrop?.mode === 'image' ? backdrop.media.image : undefined, image?.image].filter((art) => art !== undefined)),
  ]) : []
}

export function defaultFields(kind: InsertableKind): BookingField[] {
  if (kind === 'FORM10') return [
    { ...makeBookingField('rating', 'radio', 'Rating'), options: ['1 star','2 stars','3 stars','4 stars','5 stars'] },
    { ...makeBookingField('comment', 'textarea', 'Comment'), required: false },
  ]
  if (kind === 'FORM6') return [makeBookingField('email', 'email', 'Email address')]
  if (kind === 'FORM2') return [
    makeBookingField('name', 'text', 'Your name'),
    makeBookingField('email', 'email', 'Email address'),
    { ...makeBookingField('phone', 'tel', 'Phone number'), required: false },
    { ...makeBookingField('matter', 'select', 'What would you like to discuss?'), options: ['Legal services', 'Accounting services', 'Both', 'Something else'] },
    { ...makeBookingField('message', 'textarea', 'Brief description'), required: false },
    makeBookingField('consent', 'checkbox', 'I understand this is an initial enquiry.'),
  ]
  if (kind === 'FORM4') return [
    { ...makeBookingField('job', 'select', 'Job type'), options: ['Renovation', 'New addition', 'Repair', 'Commercial work', 'Other'], formStep: 1 },
    { ...makeBookingField('details', 'textarea', 'What needs doing?'), formStep: 1, required: false },
    { ...makeBookingField('location', 'text', 'Town or postal code'), formStep: 2 },
    { ...makeBookingField('name', 'text', 'Your name'), formStep: 3 },
    { ...makeBookingField('email', 'email', 'Email address'), formStep: 3 },
    { ...makeBookingField('phone', 'tel', 'Phone number'), formStep: 3, required: false },
  ]
  if (kind === 'FORM5') return [
    makeBookingField('name', 'text', 'What is your name?'),
    makeBookingField('need', 'textarea', 'What would you like to make?'),
    { ...makeBookingField('budget', 'select', 'What budget are you working with?'), options: ['Under $5,000', '$5,000?$15,000', '$15,000+', 'Still deciding'] },
    { ...makeBookingField('timeline', 'select', 'When would you like to start?'), options: ['This month', 'Next quarter', 'Flexible'] },
    makeBookingField('email', 'email', 'Where can we reach you?'),
  ]
  if (kind === 'FORM7') return [
    { ...makeBookingField('service', 'radio', 'Choose a service'), presentation: 'service', options: ['Single session', 'Coaching programme', 'Team workshop'] },
    makeBookingField('date', 'date', 'Preferred date'),
    { ...makeBookingField('time', 'radio', 'Preferred time'), presentation: 'slot', options: ['09:00', '11:30', '14:00', '16:30'], unavailable: ['14:00'] },
    makeBookingField('name', 'text', 'Your name'),
    makeBookingField('email', 'email', 'Email address'),
    { ...makeBookingField('details', 'textarea', 'Anything else we should know?'), required: false },
  ]
  return [makeBookingField('name', 'text', 'Name'), makeBookingField('email', 'email', 'Email address'),
    makeBookingField('message', 'textarea', 'Message')]
}

export const defaultBookingSteps = ['Date and guests', 'Time', 'Your details']

export function bookingStepIndex(field: BookingField, labels: readonly string[]) {
  const fallback = field.type === 'date' || field.type === 'select' ? 1
    : field.type === 'time' || field.presentation === 'slot' ? 2 : 3
  return Math.max(0, Math.min((field.formStep ?? fallback) - 1, labels.length - 1))
}

export function starterValue(kind: InsertableKind): BuilderContent {
  if (Object.hasOwn(loadingVariants, kind)) return { title: kind === 'LOAD10' ? 'Preparing the page' : 'Loading',
    loaderSource: 'page', ...(kind === 'LOAD4' ? { figure: 50, loaderSource: 'manual', loaderActive: true } : {}),
    ...(kind === 'LOAD10' ? { details: ['Open the page', 'Load the media', 'Ready to browse'] } : {}) }
  switch (kind) {
    case 'OVR2': return { title: 'More details', action: 'Open sheet', text: 'Add content to this sheet.' }
    case 'OVR3': return { title: 'Site menu', action: 'Open full screen menu' }
    case 'OVR4': return { title: 'Photo gallery', galleryNavigation: true }
    case 'OVR5': return { title: 'Site notification', action: 'Show notification', text: 'Your change was applied.', noticeDuration: 5000 }
    case 'OVR7': return { title: 'More information', action: 'Show information', text: 'Add help or context here.' }
    case 'OVR8': return { title: 'Cookie preferences', text: 'Choose whether to allow optional cookies on this site.' }
    case 'OVR10': return { title: 'A featured offer', action: 'View offer', text: 'Add the details of your offer.' }
    case 'FORM8': return { title: 'Send a message', action: 'Send message', fields: defaultFields(kind) }
    case 'FORM9': return { title: 'Request an estimate', action: 'Send request', fields: defaultFields(kind), priceCents: 5000,
      pricingChoices: [{ label: 'Priority turnaround', cents: 1500 }, { label: 'Additional revision', cents: 1000 }] }
    case 'FORM10': return { title: 'Give feedback', action: 'Send feedback', fields: defaultFields(kind) }
    case 'AUDIO': return { title: 'Listen to the episode' }
    case 'NAV10': return { title: 'On this page', autoNavigation: false, shared: true }
    case 'SIDE2': return { title: 'Quick navigation' }
    case 'SIDE3': return { title: 'More options', action: 'Open drawer' }
    case 'SIDE4': return { title: 'Filter results', location: 'Categories' }
    case 'SIDE6': return { title: 'More from the blog' }
    case 'SIDE8': return { title: 'Your selection', price: '$25', action: 'Continue' }
    case 'SIDE10': return { title: 'Quick actions' }
    case 'CARD8': return { title: 'Completed projects', figure: 42, labels: ['12','15','18','17','22','29','42'], category: '+10 this year' }
    case 'CARD10': return { title: 'New listing', price: '$120', location: 'Sample location', details: ['First fact','Second fact','Third fact'] }
    case 'CARD11': return { title: 'Featured item', text: 'Add the details for the back of this card.', usePlaceholder: true }
    case 'TST6': return { title: 'Guest stories' }
    case 'TST8': return { title: 'Guest stories', arrows: true, dots: true }
    case 'INFO11': return { title: 'Frequently asked questions' }
    case 'INFO12': return { title: 'Explore the details' }
    case 'INFO15': return { title: 'Quick answers' }
    case 'CAR7': return { title: 'Featured work', desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2, arrows: true, dots: true }
    case 'CAR8': return { title: 'Latest notices', labels: ['First notice','Second notice','Third notice'] }
    case 'CAR9': case 'CAR10': return { title: 'Highlights', desktopSlides: 1, tabletSlides: 1, phoneSlides: 1, arrows: true, dots: true }
    case 'UTL3': return { title: 'Chat with us', text: 'Have a question? Get in touch.' }
    case 'UTL9': return { title: 'Color theme', variantSwitchStyle: 'system' }
    case 'BG7': return { title: 'Pointer glow', intensity: 42 }
    case 'BG10': return { title: 'Layered photo parallax', photoParallax: 24 }
    case 'PAGE1': case 'PAGE5': case 'PAGE8': case 'PAGE9': return { title: 'Page of results' }
    case 'PAGE3': case 'PAGE4': case 'PAGE7': return { title: 'More results', action: 'Load more' }
    case 'PAGE6': return { title: 'Browse alphabetically' }
    case 'PAGE10': return { title: 'Choose a date' }
    case 'BROWSE5': return { title: 'Filter by price' }
    case 'BROWSE6': return { title: 'Choose a layout' }
    case 'HEAD2': return { title: 'Highlight a heading' }
    case 'HEAD5': return { title: 'A new chapter', figure: 1 }
    case 'TEXT4': return { title: 'A story worth reading', text: 'Add the opening paragraph of your story.\n\nContinue with more details in a second paragraph.' }
    case 'BTN6': return { title: 'Learn more', action: 'More options' }
    case 'BTN10': return { title: 'Send request', sendingMessage: 'Sending…', success: 'Sent', error: 'Try again' }
    case 'INFO17': return { title: 'Progress', figure: 68 }
    case 'UTL6': return { title: 'Contributors', figure: 3 }
    case 'UTL10': return { title: 'Reading progress' }
    case 'PRC4': return { title: 'Estimate usage', priceCents: 1200, pricingMin: 1, pricingMax: 20 }
    case 'PRC7': return { title: 'Build a package', priceCents: 2500, pricingChoices: [{ label: 'Priority support', cents: 1000 }, { label: 'Additional seat', cents: 500 }] }
    case 'PRC8': return { title: 'General admission', price: '$25', category: 'Sample availability', details: ['Entry for one person'] }
    case 'PRC9': return { title: 'Standard plan', price: '$25', details: ['First feature', 'Second feature'] }
    case 'PRC10': return { title: 'Choose an amount', pricingChoices: [10, 25, 50].map((amount) => ({ label: 'Support the program', cents: amount * 100 })), pricingCustom: true }
  }
  if (kindIn(navKinds, kind)) return { title: 'Main navigation', autoNavigation: true, shared: true }
  if (kindIn(footerKinds, kind)) return { shared: true, useStudioName: true }
  if (kindIn(formKinds, kind)) return {
    title: kind === 'FORM6' ? 'Join the newsletter' : kind === 'FORM7' ? 'Book a session' : 'Get in touch',
    action: kind === 'FORM6' ? 'Subscribe' : kind === 'FORM7' ? 'Request a time' : 'Send message', fields: defaultFields(kind),
    ...(kind === 'FORM2' ? { formLayout: 'columns' as const, action: 'Request a consultation', confidentialityNote: 'Please leave out confidential documents and sensitive details.' } : {}),
    ...(kind === 'FORM4' ? { title: 'Request a quote', action: 'Send quote request', formSteps: ['Project', 'Location', 'Contact'] } : {}),
    ...(kind === 'FORM7' ? { text: 'Send a preferred time. We will confirm availability with you separately.' } : {}),
  }
  if (kind === 'IMG7') return { title: 'Before and after', labels: ['Before','After'], compareStart: 50, compareHint: true }
  if (kind === 'IMG10') return { title: 'Shop the look', media: { alt: '', position: 50 }, usePlaceholder: true }
  if (kindIn(imageKinds, kind)) return { media: { alt: '', position: 50 }, usePlaceholder: true }
  if (kindIn(buttonKinds, kind)) return { title: kind === 'UTL2' ? 'Back to top' : kind === 'UTL8' ? 'Download' : 'Learn more', url: kind === 'UTL2' ? '#top' : '' }
  if (kind === 'CARD5') return { title: 'New product', text: 'Describe this item.', priceCents: 1900, usePlaceholder: true }
  if (kind === 'CARD12') return { title: 'New spotlight card', text: 'Describe this item.', usePlaceholder: true, spotlight: true }
  if (kind === 'CARD6') return { title: 'Team member', location: 'Role or job title', usePlaceholder: true, ring: true }
  if (kind === 'CARD7') return { title: 'New plan', price: 'Contact for pricing', details: ['Add an included feature'], priceGlow: true }
  if (kindIn(cardKinds, kind)) return { title: 'New card', text: 'Introduce this item.', ...(kind === 'CARD1' || kind === 'CARD3' ? { usePlaceholder: true } : {}) }
  if (kindIn(quoteKinds, kind)) return { title: 'Name', text: 'Add a quote or testimonial.' }
  switch (kind) {
    case 'BG1': return { auroraMotion: true, motionDuration: 24, intensity: 55 }
    case 'HERO10': return { text: '' }
    case 'INFO18': return { title: 'Roadmap', roadmapDrag: true, roadmapControls: true }
    case 'PRC6': return { title: 'Menu', stagger: true, staggerInterval: 65 }
    case 'TEXT2': return { text: 'Add a quotation or a short statement.', location: 'Author name' }
    case 'PRCITEM': return { title: 'New menu item', text: 'Describe the dish.', price: '$12' }
    case 'BROWSE2': return { title: 'Filter by category', searchAllLabel: 'All', browseCounts: true, browseGlow: 36 }
    case 'BROWSE10': return { title: 'Plan your stay', action: 'Check availability', labels: ['Check-in', 'Check-out', 'Guests'],
      stayGuestLimit: 6, stayMinimumNights: 1, stayMobileSheet: true, staySheetLabel: 'Choose dates and guests' }
    case 'HEAD3': return { title: 'Welcome', text: 'Introduce this place or explain what visitors will find here.' }
    case 'INFO19': return { title: 'Weekly schedule', scheduleToday: true, transitionMs: 320,
      schedule: [{ day: 1, title: 'Sample stop', location: '', start: '11:00', end: '14:00', note: '' }] }
    case 'CODE': return { title: 'Example', docsLanguage: 'shell', docsCode: 'tool --help', docsCopy: true }
    case 'BROWSE7': return { title: 'Search documentation', action: 'Search', docsPalettePages: true, docsShortcut: true }
    case 'INFO2': return { title: 'Code examples', transitionMs: 250 }
    case 'SIDE9': return { title: 'Documentation', docsDrawer: true, docsBreakpoint: 899 }
    case 'SIDE5': return { title: 'On this page', docsBreakpoint: 899, transitionMs: 240 }
    case 'PAGE2': return { title: 'Continue reading' }
    case 'IMG4': return { blobMorph: true, motionDuration: 12 }
    case 'IMG9': return { deviceFrame: 'phone', devicePan: true, devicePanSeconds: 5 }
    case 'TST7': return { title: 'What people are saying', stagger: true, staggerInterval: 110, transitionMs: 500 }
    case 'FOOT10': return { title: 'Take the app with you', text: 'Find the app in your store.' }
    case 'HEAD1': return { title: 'New heading', pageHeading: true }
    case 'HEAD4': return { title: 'New gradient heading', pageHeading: true, motionDuration: 8 }
    case 'INFO14': return { title: 'How it works', workflowAutoplay: true, workflowInterval: 8 }
    case 'INFO20': return { title: 'Activity', chartType: 'bars', chartPoints: [
      { label: 'Mon', value: 25 }, { label: 'Tue', value: 48 }, { label: 'Wed', value: 36 }, { label: 'Thu', value: 64 },
    ], transitionMs: 650 }
    case 'TST3': return { title: 'What customers say', stagger: true, motionDuration: 24, wallDistance: 32 }
    case 'TEXT1': return { text: 'Add your text here.' }
    case 'GROUP': case 'SECTION': case 'GRID1': case 'GRID2': case 'GRID3': case 'CAR5': return {}
    case 'CAR2': return { desktopSlides: 3, tabletSlides: 2, phoneSlides: 1.2 }
    case 'CAR1': return { title: 'Featured offers', carouselMotion: 'smooth' }
    case 'HERO8': return { collageAngle: 7, collageDrift: true, collagePointer: 10, motionDuration: 24 }
    case 'BG8': return { intensity: 36, stagger: true }
    case 'PRC3': return { title: 'Choose your plan', labels: ['Weekly', 'Monthly'], transitionMs: 300 }
    case 'GRID4': return { stagger: true, staggerInterval: 80 }
    case 'HERO2': return { heroHeight: 84, heroImageMotion: true, heroZoomSeconds: 20, overlayShade: 62 }
    case 'HERO3': return { usePlaceholder: true, stageFloat: true, stageScroll: true }
    case 'HERO5': return { heroHeight: 86, heroImageMotion: true, heroZoomSeconds: 20, overlayShade: 56, campaignAutoplay: true }
    case 'INFO8': return { title: 'Time until the event', countdownFlip: true }
    case 'GRID8': return { title: 'Explore the collections', panelExpand: 2, panelHeight: 490 }
    case 'GRID6': return { title: 'Photo gallery', galleryRowHeight: 245 }
    case 'CAR3': return { title: 'Featured pieces', centerScale: 85, centerOpacity: 68, desktopSlides: 3, tabletSlides: 2, phoneSlides: 1 }
    case 'HOTSPOT': return { title: 'New hotspot', hotspotX: 50, hotspotY: 50, hotspotPulse: true }
    case 'NAV7': return { title: 'Quick actions', shared: true, dockHighlight: true }
    case 'UTL7': return { title: 'Find our service area', details: ['Your town'] }
    case 'HERO9': return {}
    case 'INFO1': return { title: 'Common questions', accordionMotion: true }
    case 'INFO10': return { title: 'Common questions', location: 'Search questions', emptyMessage: 'No matching questions.', accordionMotion: true }
    case 'HERO7': return {}
    case 'OVR1': return { title: 'Preview', action: 'Open preview', mobileSheet: true, scaleIn: true }
    case 'BG4': return { intensity: 42, stagger: true, motionDuration: 24 }
    case 'BG9': return { intensity: 55, stagger: true, motionDuration: 24, beamAngle: -20 }
    case 'PRC2': return { title: 'Compare plans', labels: ['Personal', 'Commercial', 'Team'], comparisonHighlight: 1, comparisonSticky: true,
      comparisonRows: [{ group: 'Usage', title: 'Personal projects', values: ['Yes', 'Yes', 'Yes'] },
        { group: 'Usage', title: 'Client projects', values: ['No', 'Yes', 'Yes'] }] }
    case 'INFO16': return { title: 'Our approach', accordionSingle: true, accordionMotion: true, numberedFrom: 1 }
    case 'INFO9': return { title: 'Questions before you book?', accordionMotion: true }
    case 'TST9': return { title: 'Sample story', example: true, caseChallenge: 'Describe the starting point.',
      caseApproach: 'Describe the work.', caseResult: 'Describe what changed.' }
    case 'BG5': return { stagger: true, intensity: 45, motionDuration: 24 }
    case 'HERO4': return { heroLetters: true, heroImageMotion: true }
    case 'GRID9': return { title: 'Studio gallery', scrollEffect: true }
    case 'GRID10': return { title: 'Our process', scrollEffect: true }
    case 'INFO13': return { title: 'What we do' }
    case 'INFO13ITEM': return { title: 'New service', text: 'Describe this service.' }
    case 'GRID5': return { title: 'Browse items', filters: true, search: true }
    case 'HERO1': case 'HERO6': return {}
    case 'TEXT5': return { labels: ['Designer', 'Creator', 'Collaborator'] }
    case 'CAR6': return { title: 'Highlights', labels: ['Design', 'Development', 'Strategy'] }
    case 'OVR9': return { text: 'Your announcement goes here.', dismissible: true, shared: true }
    case 'NAVGROUP': return { title: 'Services', hoverMenu: true, transitionMs: 250 }
    case 'TEXT3': return { details: ['First benefit', 'Second benefit', 'Third benefit'], stagger: true, staggerInterval: 70 }
    case 'INFO5': return { title: 'Our process', stagger: true, staggerInterval: 90 }
    case 'STEP': return { title: 'New step', text: 'Describe this step.' }
    case 'TST2': return { title: 'Testimonials', arrows: true, dots: true }
    case 'FOOT3': return { title: 'Let’s talk about your project', text: 'Tell us what you’re working on.' }
    case 'PRC1': return { title: 'Starter', price: '$19', details: ['First feature', 'Second feature'] }
    case 'PRC5': return { title: 'Single offer', price: '$99', details: ['First inclusion', 'Second inclusion'] }
    case 'INFO3': return { figure: 42, title: 'Projects completed' }
    case 'INFO4': return { title: 'New milestone', location: '2026', text: 'Describe the milestone.' }
    case 'INFO7': return { title: 'Skill', figure: 70 }
    case 'FAQ': return { title: 'New question', text: 'Write the answer here.' }
    case 'SIDE7': return { title: 'Shopping cart', shared: true }
    case 'NAV6': return { title: 'Store navigation', shared: true, search: true, autoNavigation: false, hideCategoriesOnScroll: true }
    case 'BROWSE1': return { title: 'Search products', location: 'Search the store' }
    case 'BROWSE3': return { title: 'Filters', location: 'Categories' }
    case 'BROWSE4': return { title: 'Sort products' }
    case 'BROWSE9': return { title: 'Active filters', location: 'Clear all' }
    case 'CAR4': return { title: 'Product photos' }
    case 'GRID7': return { title: 'Featured collections' }
    case 'TST10': return { title: 'Customer reviews', example: true, ratingBars: [0, 0, 1, 3, 12] }
    case 'FOOT5': return { title: 'Store newsletter', shared: true }
    case 'BROWSE8': return { title: 'Options' }
    case 'CHECKOUT': return { title: 'Demo checkout', text: 'Review your sample cart. No order or payment is submitted.', action: 'Complete demo' }
    case 'INFO6': return { title: 'Comparison', labels: ['Feature', 'Details'], details: ['First item | Description', 'Second item | Description'] }
    case 'TABSET': return { title: 'More information' }
    case 'TAB': return { title: 'New tab', text: 'Add content for this tab.' }
    case 'UTL5': return { title: 'New badge' }
    case 'UTL4': return { title: 'Share this page', shareOptions: ['native', 'copy', 'email'] }
    case 'UTL1': return { title: 'Breadcrumb' }
    case 'OVR6': return { title: 'Hover or focus', text: 'Add supporting information.' }
    case 'TST5': case 'VIDEO': return { title: 'Video', usePlaceholder: true }
    default: return {}
  }
}
