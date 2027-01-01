import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { X } from 'lucide-react'
import { easingOptions, insertableKinds, isHttpsLink, loadingVariants, type ElementEntry, type ElementOptions, type ElementPlacement } from '../catalog/elements/model'
import { portfolioDefaults } from '../catalog/portfolio/model'
import { attachmentTypes, photoControlId, makeBookingField, type BookingField } from '../catalog/photography/model'
import { bookingStepIndex, defaultBookingSteps, branch, builderLimit, builderVariants, buttonKinds, cardKinds, carouselKinds, emptyBuilder, footerKinds, formKinds, gridKinds, imageKinds,
  accordionOwner, defaultImageAccordionRow, kindIn, navKinds, ownerId, quoteKinds, starterValue, supportsLocalForm, type Builder, type BuilderContent } from '../catalog/builder/model'
import { combinationName, combinations, copyBuilderNodes, saveBuilderCombination } from '../catalog/builder/combinations'
import { flatten } from '../catalog/builder/blueprint'
import { starterChildren } from '../catalog/builder/starters'
import type { InsertableKind } from '../catalog/elements/model'
import { builderSamples } from '../catalog/builder/render'
import { saasArtwork } from '../catalog/saas/assets'
import { launchArtwork, launchCaptions } from '../catalog/launch/assets'
import { docsThumbnails } from '../catalog/developer-tool/assets'
import { waitlistArtwork } from '../catalog/waitlist/assets'
import { restaurantArtwork } from '../catalog/restaurant/assets'
import { bakeryArtwork } from '../catalog/bakery/assets'
import { diningArtwork } from '../catalog/fine-dining/assets'
import { resortArtwork } from '../catalog/resort/assets'
import { truckArtwork } from '../catalog/food-truck/assets'
import { scheduleDays } from '../catalog/builder/schedule-components'
import { linkedArticlePage } from '../catalog/builder/article-page'
import { downloadSummary, isStoreProduct, storeImageLink, storeProducts } from '../catalog/builder/store-model'
import { ElementInspector } from './element-inspector'
import { elementName } from './element-library'
import { Numeric } from './layout-editor'
import { AppMotionFields } from './app-motion-fields'
import { FieldControls, ImageFields, Input, Lines, Rows } from './portfolio-editor'
import { SiteBindingsControls } from './site-bindings'
import { CsvImport } from './csv-import'
import { moveCanvasElement, placementAllowed, referencesTo } from '../catalog/builder/canvas'

type Props = Omit<ComponentProps<typeof ElementInspector>, 'portfolio' | 'commit' | 'customContent' | 'customLayout' | 'customAnimation' | 'addCombination' | 'approveRemove'> & {
  builder: Builder
  embedded?: boolean
  python?: boolean
  update: (change: (current: Builder) => Builder) => void
  insertCombination: (id: string, multi: boolean, theme: boolean, placement?: ElementPlacement) => void
}
type TextKey = 'title' | 'text' | 'category' | 'location' | 'action' | 'url' | 'endpoint' | 'success' | 'error' | 'body' | 'price' | 'videoUrl' | 'captions' | 'icon' | 'figureSuffix' | 'hoverLabel' | 'emptyMessage' | 'sendingMessage' | 'featuredLabel' | 'caseChallenge' | 'caseApproach' | 'caseResult' | 'caseMetric' | 'photoLabel' | 'reviewLabel' | 'backLabel' | 'nextLabel' | 'productBadge' | 'shopCategory' | 'docsCode' | 'roadmapStatusLabel' | 'hoursTimeZone'
type DownloadTextKey = 'audioUrl' | 'searchAllLabel' | 'fileSizeLabel' | 'shopFormat' | 'menuDescription' | 'alternatePrice' | 'periodSavings' | 'deliveryUnavailable'
const searchPresets = {
  courses: { title: 'Find a course', location: 'Search by course or subject', action: 'Subject', searchLocations: false },
  jobs: { title: 'Find a job', location: 'Search by role or employer', action: 'Job category', searchLocations: true },
  property: { title: 'Find a property', location: 'Search by name or address', action: 'Property type', searchLocations: true },
  travel: { title: 'Find a trip', location: 'Search destinations or itineraries', action: 'Trip style', searchLocations: true },
  directory: { title: 'Find a listing', location: 'Search by name or keyword', action: 'Category', searchLocations: true },
}
export function BuilderInspector({ builder, embedded, python, update, insertCombination, ...props }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [combinationsOpen, setCombinationsOpen] = useState(false)
  const [combination, setCombination] = useState(combinations[0].id)
  const [multi, setMulti] = useState(false)
  const [theme, setTheme] = useState(false)
  const [place, setPlace] = useState<'page' | ElementPlacement['position']>('page')
  const [savedName, setSavedName] = useState('')
  useEffect(() => { if (combinationsOpen) dialog.current?.showModal() }, [combinationsOpen])
  const recipe = combinations.find(({ id }) => id === combination)
  const saved = builder.combinations?.find(({ id }) => id === combination)
  const selected = props.entries.find(({ id }) => id === props.selected)
  const selectedNode = builder.insertedElements.find(({ id }) => id === props.selected)
  const canNest = (place === 'inside' ? selected?.canContain : selected?.canPlaceBeside) && !builder.elementEdits[selected?.id ?? '']?.locked
  const createsForm = saved?.parts.insertedElements.some(({ kind }) => kindIn(formKinds, kind)) || combination === 'contact'
  let withinForm = false
  for (let ancestor = place === 'inside' ? selected : props.entries.find(({ id }) => id === selected?.parent); ancestor;) {
    if (kindIn(formKinds, ancestor.kind)) withinForm = true
    const parent = ancestor.parent
    ancestor = props.entries.find(({ id }) => id === parent)
  }
  function patchContent(id: string, patch: Partial<BuilderContent> | ((previous: BuilderContent) => Partial<BuilderContent>)) {
    update((current) => {
      const previous = current.content[id] ?? {}
      const changes = typeof patch === 'function' ? patch(previous) : patch
      return { ...current, content: { ...current.content, [id]: { ...previous, ...changes } } }
    })
  }
  function patchOptions(id: string, options: Partial<ElementOptions>) {
    update((current) => ({ ...current, elementEdits: { ...current.elementEdits, [id]: { ...current.elementEdits[id], ...options } } }))
  }
  function fields(owner: string, active?: string) {
    const node = builder.insertedElements.find(({ id }) => id === owner)
    if (!node) return null
    const previous = builder.content[owner]?.fields ?? starterValue(node.kind).fields ?? []
    const storedLabels = builder.content[owner]?.formSteps ?? starterValue(node.kind).formSteps
    const stagedBooking = node.kind === 'FORM7' && builder.content[owner]?.bookingStaged
    const stepLabels = storedLabels?.length ? storedLabels : stagedBooking ? defaultBookingSteps : []
    const fieldStage = (field: BookingField) => stagedBooking ? bookingStepIndex(field, stepLabels)
      : node.kind === 'FORM4' ? Math.min(field.formStep ?? 1, stepLabels.length) - 1 : 0
    function change(update: (value: BookingField[]) => BookingField[]) {
      patchContent(owner, { fields: update(previous) })
    }
    const isChoice = (field: BookingField) => !field.attachment && ['radio','select','checkbox'].includes(field.type)
    const stepConditions = builder.content[owner]?.formStepConditions ?? []
    const canUsePassword = python && builder.content[owner]?.localForm && supportsLocalForm(node.kind, { ...builder.content[owner], fields: previous })
    return <><Rows title="Add form field" items={previous} cap={16} fresh={() =>
      ({ ...makeBookingField('field-' + crypto.randomUUID().slice(0, 12), 'text', 'New field'), required: false })}
      change={change} active={active} label={(field, index) => field.label || 'Field ' + (index + 1)}>
      {(field, save) => <>
        {canUsePassword && <label className="check-control"><input type="checkbox" checked={field.password ?? false}
          onChange={(event) => save((value) => ({ ...value, password: event.target.checked, type: 'text', attachment: undefined, options: [], placeholder: '' }))} />
          Password demonstration field</label>}
        {field.password ? <>
          <Input label="Field label" value={field.label} limit={160} change={(label) => save((value) => ({ ...value, label }))} />
          <Numeric label="Maximum length" min={1} max={2000} value={field.limit || 128} change={(limit) => save((value) => ({ ...value, limit: limit ?? 128 }))} />
          <label className="check-control"><input type="checkbox" checked={field.required}
            onChange={(event) => save((value) => ({ ...value, required: event.target.checked }))} /> Required field</label>
          <p>This field is available only in an enabled Python form. It does not create accounts or sign users in.</p>
        </> : <>
        <label className="check-control"><input type="checkbox" checked={!!field.attachment} onChange={(event) => {
          const attachment: BookingField['attachment'] = event.target.checked ? { types: ['application/pdf'], maxMB: 5 } : undefined
          save((value) => ({ ...value, attachment }))
        }} /> File upload field</label>
        {field.attachment ? <>
          <Input label="Label" value={field.label} limit={160} change={(label) => save((value) => ({ ...value, label }))} />
          <Input label="Help text" value={field.help} limit={120} change={(help) => save((value) => ({ ...value, help }))} />
          <label className="check-control"><input type="checkbox" checked={field.required}
            onChange={(event) => { const required = event.target.checked; save((value) => ({ ...value, required })) }} /> Required field</label>
          {attachmentTypes.map((type) => <label className="check-control" key={type}>
            <input type="checkbox" checked={field.attachment?.types.includes(type)}
              disabled={field.attachment?.types.length === 1 && field.attachment.types.includes(type)}
              onChange={(event) => {
                const checked = event.target.checked
                save((value) => value.attachment ? { ...value, attachment: { ...value.attachment, types: checked
                  ? [...value.attachment.types, type] : value.attachment.types.filter((item) => item !== type) } } : value)
              }} /> {{ 'image/png': 'PNG', 'image/jpeg': 'JPEG', 'image/webp': 'WebP', 'application/pdf': 'PDF' }[type]}
          </label>)}
          <Numeric label="Maximum upload (MB)" min={1} max={10} value={field.attachment.maxMB}
            change={(maxMB) => save((value) => value.attachment ? { ...value, attachment: { ...value.attachment, maxMB: maxMB ?? 5 } } : value)} />
        </> : <FieldControls field={field} labelLimit={160} maxLimit={2000} maxOptions={16} change={(patch) =>
          save((value) => ({ ...value, ...patch }))} />}
        </>}
        {(node.kind === 'FORM4' || stagedBooking) && stepLabels.length > 1 && <label className="structure-field">Form step
          <select aria-label="Form step" value={stagedBooking ? bookingStepIndex(field, stepLabels) + 1 : Math.min(field.formStep ?? 1, stepLabels.length)} onChange={(event) =>
            save((value) => ({ ...value, formStep: Number(event.target.value) }))}>
            {stepLabels.map((label, index) => <option key={index} value={index + 1}>{label || 'Step ' + (index + 1)}</option>)}
          </select>
        </label>}
        {node.kind === 'FORM7' && field.type === 'radio' && <label className="structure-field">Choice style
          <select value={field.presentation ?? 'standard'} onChange={(event) =>
            save((value) => ({ ...value, presentation: event.target.value as BookingField['presentation'] }))}>
            <option value="standard">Radio buttons</option><option value="service">Service cards</option><option value="slot">Time chips</option>
          </select>
        </label>}
        {node.kind === 'FORM7' && ['radio','select'].includes(field.type) &&
          <Lines label="Unavailable options" value={field.unavailable ?? []} limit={16}
            change={(unavailable) => save((value) => ({ ...value, unavailable }))} />}
        {(() => {
          const earlier = previous.filter((candidate, index) =>
            isChoice(candidate) &&
            (fieldStage(candidate) < fieldStage(field) ||
              (fieldStage(candidate) === fieldStage(field) && index < previous.indexOf(field))))
          const source = earlier.find((candidate) => candidate.id === field.condition?.source)
          if (!earlier.length && !field.condition) return null
          return <details className="portfolio-group"><summary>When to show</summary>
            <label className="structure-field">Show this field when
              <select value={source?.id ?? ''} onChange={(event) => {
                const next = earlier.find((candidate) => candidate.id === event.target.value)
                save((current) => ({ ...current, condition: next ? { source: next.id, value: next.options[0] ?? '' } : undefined }))
              }}>
                <option value="">Always</option>
                {earlier.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}
              </select>
            </label>
            {source?.type === 'checkbox' && <p className="panel-help">Shows when the selected checkbox is checked.</p>}
            {source && source.type !== 'checkbox' && <label className="structure-field">Selected option
              <select value={field.condition?.value ?? ''} onChange={(event) => {
                const choice = event.target.value
                save((current) => ({ ...current, condition: { source: source.id, value: choice } }))
              }}>
                <option value="">Choose an option</option>
                {source.options.filter((option) => option.trim()).map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>}
          </details>
        })()}
        {(['FORM4','FORM5','FORM7'].includes(node.kind) || builder.content[owner]?.inlineValidation) && <Input label="Invalid answer message" value={field.validationMessage ?? ''} limit={160}
          change={(validationMessage) => save((value) => ({ ...value, validationMessage }))} />}
      </>}
    </Rows>
    {(node.kind === 'FORM4' || stagedBooking) && stepLabels.slice(1).map((label, index) => {
      const step = index + 2
      const earlier = previous.filter((field) => isChoice(field) && fieldStage(field) < step - 1)
      const rule = stepConditions.find((entry) => entry.step === step)
      const source = earlier.find((field) => field.id === rule?.source)
      if (!earlier.length && !rule) return null
      function save(condition?: NonNullable<BookingField['condition']>) {
        const remaining = stepConditions.filter((entry) => entry.step !== step)
        patchContent(owner, { formStepConditions: condition ? [...remaining, { step, ...condition }] : remaining })
      }
      return <details className="portfolio-group" key={step}><summary>Branch for {label || 'step ' + step}</summary>
        <label className="structure-field">Show step {step} when
          <select aria-label={`Show step ${step} when`} value={source?.id ?? ''} onChange={(event) => {
            const next = earlier.find((field) => field.id === event.target.value)
            save(next ? { source: next.id, value: next.type === 'checkbox' ? '' : next.options.find(Boolean) ?? '' } : undefined)
          }}>
            <option value="">Always</option>
            {earlier.map((field) => <option key={field.id} value={field.id}>{field.label}</option>)}
          </select>
        </label>
        {source?.type === 'checkbox' && <p className="panel-help">Shows when the checkbox is checked.</p>}
        {source && source.type !== 'checkbox' && <label className="structure-field">Selected option
          <select aria-label={`Option for step ${step}`} value={rule?.value ?? ''} onChange={(event) => save({ source: source.id, value: event.target.value })}>
            <option value="">Choose an option</option>
            {source.options.filter((option) => option.trim()).map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>}
      </details>
    })}
    </>
  }

  function content(entry: ElementEntry) {
    if (entry.binding?.startsWith('booking-field:')) {
      const [, owner, field] = entry.binding.split(':')
      return fields(owner, field)
    }
    const node = builder.insertedElements.find(({ id }) => id === entry.id)
    if (!node) return null
    const { id, kind } = node
    const value = { ...starterValue(kind), ...builder.content[id] }
    const variants = builderVariants(kind)
    const imageLink = kind === 'IMG5' ? storeImageLink(builder, node, new Map(builder.insertedElements.map((entry) => [entry.id, entry])), true) : undefined
    const imageFromProduct = imageLink && value.useProductImage !== false
    const parentProduct = kind === 'BROWSE8' ? builder.insertedElements.find(({ id }) => id === ownerId(node)) : undefined
    const linkedProductId = kind === 'TEXT3' ? undefined : kind === 'IMG5' ? imageFromProduct ? imageLink.id : undefined : value.productRef ?? (parentProduct && isStoreProduct(parentProduct.kind, builder.content[parentProduct.id])
      ? builder.content[parentProduct.id]?.productRef ?? parentProduct.id : undefined)
    const summarySource = value.productRef && value.downloadSummary ? builder.content[value.productRef] : undefined
    const summaryItems = summarySource && value.downloadSummary ? downloadSummary(summarySource, value.downloadSummary) : []
    const useLinkedSummary = !!summarySource && value.useProductSummary !== false
    const linkedProduct = linkedProductId
      ? kind === 'CARD1' ? storeProducts(builder).get(linkedProductId) : builder.content[linkedProductId]
      : undefined
    const linkedKeys: (keyof BuilderContent)[] = kind === 'CARD1' ? [
      ...(!value.localProductTitle ? ['title' as const] : []),
      ...(!value.localProductText ? ['text' as const] : []),
      ...(!value.localProductPhoto ? ['media', 'sample', 'usePlaceholder'] as const : []),
    ] : kind === 'HOTSPOT' ? [] : kind === 'BROWSE8' ? ['productOptions','productOptionGroups'] : ['HEAD1','OVR1'].includes(kind) ? ['title']
      : kind === 'TEXT1' ? ['text'] : kind === 'IMG5' ? ['media','usePlaceholder'] : ['title','text','media','compareMedia','category','priceCents','oldPriceCents','productBadge','productOptions','productOptionGroups','usePlaceholder','formats','fileSizeLabel','details']
    const sharedKey = (key: keyof BuilderContent) => key === 'media' && imageLink?.slot === 'alternate' ? 'compareMedia' : key
    if (linkedProduct) Object.assign(value, Object.fromEntries(linkedKeys.map((key) => [key, linkedProduct[sharedKey(key)]])))
    const optionGroups = value.productOptionGroups ?? [{ title: 'Finish', choices: value.productOptions ?? [] }]
    const articlePage = linkedArticlePage(builder, props.page)
    const titleFromCard = articlePage?.headingId === id && articlePage.linkTitle
    const textFromCard = articlePage?.excerptId === id && articlePage.linkExcerpt
    const coverFromCard = articlePage?.coverId === id && articlePage.linkCover
    const articleField = articlePage?.headingId === id ? 'title' : articlePage?.excerptId === id ? 'text'
      : articlePage?.coverId === id ? 'cover photo' : undefined
    if (articlePage) {
      if (titleFromCard) value.title = articlePage.article.title || value.title
      if (textFromCard) value.text = articlePage.article.text
      if (coverFromCard) {
        value.media = articlePage.article.media
        value.sample = articlePage.article.sample
        value.usePlaceholder = articlePage.article.usePlaceholder
      }
    }
    function patch(change: Partial<BuilderContent>) {
      const changed = { ...change }
      const shared: Partial<BuilderContent> = {}
      if (titleFromCard && 'title' in changed) { shared.title = changed.title; delete changed.title }
      if (textFromCard && 'text' in changed) { shared.text = changed.text; delete changed.text }
      if (coverFromCard) {
        if ('media' in changed) { shared.media = changed.media; delete changed.media }
        if ('sample' in changed) { shared.sample = changed.sample; delete changed.sample }
        if ('usePlaceholder' in changed) { shared.usePlaceholder = changed.usePlaceholder; delete changed.usePlaceholder }
      }
      const productEdits = linkedProduct && linkedProductId
        ? Object.fromEntries(linkedKeys.filter((key) => key in changed).map((key) => [sharedKey(key), changed[key]])) : {}
      if (linkedProductId && Object.keys(productEdits).length) {
        for (const key of linkedKeys) delete changed[key]
        update((current) => ({ ...current, content: { ...current.content,
          [id]: { ...current.content[id], ...changed },
          [linkedProductId]: { ...current.content[linkedProductId], ...productEdits },
        } }))
      } else if (articlePage && Object.keys(shared).length) {
        update((current) => ({
          ...current, content: { ...current.content,
            [id]: { ...current.content[id], ...changed },
            [articlePage.cardId]: { ...current.content[articlePage.cardId], ...shared },
          },
        }))
      } else patchContent(id, changed)
    }
    const owner = builder.insertedElements.find(({ id }) => id === ownerId(node))
    const menuOwner = owner?.kind === 'NAVGROUP' || (owner && builder.insertedElements.some((entry) =>
      entry.id === ownerId(owner) && entry.kind === 'NAVGROUP'))
    const catalogProducts = builder.insertedElements.filter((item) => item.id !== id &&
      isStoreProduct(item.kind, builder.content[item.id]) && !builder.content[item.id]?.productRef && !builder.elementEdits[item.id]?.removed)
    const offers = kind === 'TEXT1' ? builder.insertedElements.filter((item) => item.kind === 'PRC5' && !builder.elementEdits[item.id]?.removed) : []
    const productHero = kind === 'HERO3' && !value.docsLayout
    const canBindProduct = productHero || ['HEAD1', 'OVR1', 'IMG5', 'TEXT1', 'TEXT3', 'HOTSPOT', 'CARD1'].includes(kind)
    function bindProduct(productRef: string | undefined) {
      if (kind === 'IMG5') {
        patchContent(id, { productRef, productImage: productRef ? imageLink?.slot ?? 'primary' : 'local',
          useProductImage: !!productRef, media: value.media, usePlaceholder: value.usePlaceholder })
      } else if (kind === 'CARD1') {
        patchContent(id, { productRef, title: value.title, text: value.text, media: value.media, sample: value.sample, usePlaceholder: value.usePlaceholder,
          localProductTitle: undefined, localProductText: undefined, localProductPhoto: undefined })
      } else if (kind === 'TEXT1') patchContent(id, { productRef, text: value.text })
      else if (kind === 'TEXT3') {
        patchContent(id, { productRef, downloadSummary: productRef ? value.downloadSummary ?? 'overview' : undefined,
          useProductSummary: !!productRef, details: useLinkedSummary ? summaryItems : value.details })
      } else if (kind === 'HOTSPOT') patchContent(id, { productRef, title: productRef && value.title === 'New hotspot' ? '' : value.title })
      else if (kind === 'HERO3') patch({ productRef, usePlaceholder: productRef ? false : value.usePlaceholder })
      else patchContent(id, { productRef, title: value.title, ...(productRef ? { useStudioName: false } : {}) })
    }
    const nav = kindIn(navKinds, kind)
    const footer = kindIn(footerKinds, kind)
    const form = kindIn(formKinds, kind)
    const button = kindIn(buttonKinds, kind)
    const card = kindIn(cardKinds, kind)
    const image = kindIn(imageKinds, kind) || kind === 'TEXT4' || kind === 'BG10'
    const loader = Object.hasOwn(loadingVariants, kind)
    const pricing = ['PRC4','PRC7','PRC8','PRC9','PRC10'].includes(kind)
    const resultsControl = ['PAGE1','PAGE3','PAGE4','PAGE5','PAGE6','PAGE7','PAGE8','PAGE9','BROWSE5','BROWSE6'].includes(kind)
    const video = ['TST5', 'VIDEO'].includes(kind)
    const carousel = kindIn(carouselKinds, kind)
    const quote = kindIn(quoteKinds, kind)
    const grid = kindIn(gridKinds, kind)
    const canHaveTitle = !['TEXT1','TEXT2','TEXT5','RULE','BG1','BG2','BG3','BG4','BG5','BG6','BG8','BG9'].includes(kind) && !footer
    const linked = !nav && (footer || kind === 'HEAD1')
    const hasCopy = pricing || card || quote || form || video || ['AUDIO','SIDE6','SIDE8','SIDE10','TST6','INFO11','INFO12','INFO15','UTL3','OVR2','OVR3','OVR5','OVR7','OVR8','OVR10','FOOT9','TEXT4','IMG6','INFO17','FOOT1','FOOT2','FOOT3','FOOT4','FOOT5','FOOT6','FOOT8','HERO1','HERO2','HERO5','HERO6','HERO9','IMG7','IMG10','HOTSPOT','UTL7','INFO1','INFO9','INFO16','GRID1','GRID2','GRID3','GRID4','GRID5','GRID6','GRID7','GRID8','TST10','CHECKOUT','SIDE7',
      'SECTION','GROUP','INFO13ITEM','TEXT1','INFO3','INFO4','INFO5','INFO8','INFO10','INFO14','INFO20','TST3',
      'STEP','PRC1','PRC2','PRC3','PRC5','PRC6','PRCITEM','GROUP','BROWSE8','FAQ','TAB','OVR1','OVR6','OVR9','IMG5','HERO3','HERO7','HERO8','HERO10','FOOT7','FOOT10','INFO13','TST7','INFO2','INFO18'].includes(kind)
    const text = (key: TextKey | DownloadTextKey, label: string, limit = 160, lines = false) => <Input key={key} label={label}
      value={value[key] ?? ''} limit={limit} lines={lines} change={(next) => patch({ [key]: next })} />
    const anchors = props.entries.filter(({ id: other }) => other !== id && builder.insertedElements.some((element) => element.id === other))
    const summaryTarget = kind === 'SIDE8' && builder.insertedElements.find(({ id }) => id === value.variantTarget)
    const summaryFields = summaryTarget ? (builder.content[summaryTarget.id]?.fields ?? starterValue(summaryTarget.kind).fields ?? [])
      .filter((field) => !field.attachment && ['radio','select','checkbox'].includes(field.type)) : []
    const requestTarget = kind === 'CARD5' && value.requestOnly && value.url?.startsWith('#')
      ? builder.insertedElements.find((item) => item.page === node.page && kindIn(formKinds, item.kind) &&
        (item.id === value.url?.slice(1) || builder.elementEdits[item.id]?.anchor === value.url?.slice(1)) &&
        !builder.elementEdits[item.id]?.removed && !builder.elementEdits[item.id]?.hidden) : undefined
    const requestFields = requestTarget
      ? builder.content[requestTarget.id]?.fields?.filter(({ type, attachment }) => !attachment && (type === 'text' || type === 'textarea')) ?? [] : []
    const opt = builder.elementEdits[id]
    const media = value.media ?? { alt: '', position: 50 }
    const comparison = value.compareMedia ?? { alt: '', position: 50 }
    const map = value.coordinates
    const formSteps = value.formSteps?.length ? value.formSteps : ['Project']
    const phoneFields = <>
      <label className="check-control"><input type="checkbox" checked={!!value.useSitePhone} onChange={(event) =>
        patch({ useSitePhone: event.target.checked, phone: event.target.checked ? undefined : builder.sitePhone })} /> Use the number from Site details</label>
      {!value.useSitePhone && <Input label="Phone number" value={value.phone ?? ''} limit={28}
        change={(phone) => patch({ phone: phone.replace(/[^+()0-9 .-]/g, '') })} />}
    </>
    function toggle(key: 'shared' | 'autoNavigation' | 'useStudioName' | 'eager' | 'search' | 'filters' | 'arrows' | 'dots' | 'sampleVideo' | 'audioEpisode' | 'audioEqualizer' | 'mapPins' | 'mapPinMotion' | 'mapRoute' | 'deckSwipe' |
      'dismissible' | 'hoverMenu' | 'overlay' | 'example' | 'fadeEdges' | 'secondMarqueeRow' | 'lightbox' | 'equalHeight' | 'cardMedia' | 'cardDetails' | 'activeLink' | 'menuFooter' | 'workCursor' | 'offsetGrid' | 'accordionOpen' | 'featuredPlan' | 'mobileOnly' | 'inlineValidation' | 'bookingFutureOnly' | 'glassOnScroll' | 'archOutline' | 'reviewGlass' | 'navHairline' | 'accordionSingle' | 'linedGrid' | 'restrainedHero' |
      'productDetail' | 'productModal' | 'imageSwap' | 'wishlisting' | 'quickAddMotion' | 'shopFilters' | 'loadInBatches' | 'skeleton' | 'categoryRail' | 'hideCategoriesOnScroll' | 'cartInline' | 'cartMotion' | 'promotionSlides' | 'countMotion' |
      'mobileSheet' | 'comparisonSticky' | 'digitalProduct' | 'searchCategories' | 'glassSurface' | 'footerSocial' | 'footerDividerGlow' | 'previewDismiss' |
      'campaignFilm' | 'campaignAutoplay' | 'transparentNav' | 'newsletterCapsule' | 'panelReveal' | 'comparable' | 'compareLink' |
      'productQuantity' | 'stickyCartTotal' | 'alternatePeriod' | 'stageBrowser' | 'heroCutout' | 'pinnedStory' |
      'finishGallery' | 'finishUnavailable' | 'sortableTable' | 'mobileTableCards' | 'devicePair' | 'explorerDevice' | 'docsLayout' |
      'docsDrawer' | 'docsPalettePages' | 'docsShortcut' | 'docsCopy' | 'roadmapDrag' | 'roadmapControls' | 'teaserReveal' | 'menuTabs' | 'highlightToday' | 'heroScrollCue' | 'bookingStaged' | 'browseCounts' | 'requestOnly' | 'scheduleNext' | 'scheduleClashes', label: string, fallback = false) {
      return <label className="check-control"><input type="checkbox" checked={value[key] ?? fallback}
        onChange={(event) => patch({ [key]: event.target.checked })} /> {label}</label>
    }
    function choice(key: keyof BuilderContent, label: string, choices: readonly string[], fallback: string) {
      return <label className="structure-field">{label}<select value={String(value[key] ?? fallback)}
        onChange={(event) => patch({ [key]: event.target.value })}>
        {choices.map((option) => <option key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</option>)}
      </select></label>
    }
    return <>
      <SiteBindingsControls value={value.siteBindings} fields={[
        ...(!value.useStudioName && canHaveTitle && !button ? ['title' as const] : []),
        ...(hasCopy ? ['text' as const] : []),
        ...(image || card || ['HERO2','HERO5'].includes(kind) ? ['media' as const] : []),
        ...(button && !value.destinationPage && !value.useSitePhone ? ['url' as const] : []),
        ...(footer || kind === 'UTL7' ? ['location' as const, 'email' as const] : []),
      ]} change={(siteBindings) => patch({ siteBindings })} />
      {articleField && <label className="check-control"><input type="checkbox"
        checked={!!(titleFromCard || textFromCard || coverFromCard)} onChange={(event) => {
          const useArticleCard = event.target.checked
          const snapshot = articleField === 'title' ? { title: value.title }
            : articleField === 'text' ? { text: value.text }
              : { media: value.media, sample: value.sample, usePlaceholder: value.usePlaceholder }
          patchContent(id, useArticleCard ? { useArticleCard } : { ...snapshot, useArticleCard })
        }} /> Use {articleField === 'text' ? 'the excerpt' : 'the ' + articleField} from the article card</label>}
      {linked && toggle('useStudioName', 'Use linked site name')}
      {linked && value.useStudioName && <Input label="Shared site name" value={props.siteName} change={props.rename} limit={100} />}
      {linked && value.useStudioName && kind === 'HEAD1' && text('title', 'Heading prefix')}
      {canHaveTitle && (!linked || !value.useStudioName) && text('title', button ? 'Button label' : kind === 'FAQ' ? 'Question' : 'Title', 160, kind === 'HEAD1' && owner?.kind === 'HERO4')}
      {!!variants.length && <label className="structure-field">Element variant
        <select aria-label="Element variant" value={kind} onChange={(event) => {
          const next = variants.find((variant) => variant === event.target.value)
          if (next && next !== kind) update((current) => {
            const title = current.content[id]?.title ?? starterValue(kind).title
            const fields = kindIn(formKinds, kind) ? current.content[id]?.fields ?? starterValue(kind).fields : undefined
            return { ...current, insertedElements: current.insertedElements.map((item) => item.id === id ? { ...item, kind: next } : item),
              content: { ...current.content, [id]: { ...current.content[id], ...(title !== undefined ? { title } : {}), ...(fields ? { fields } : {}) } } }
          })
        }}>
          {variants.map((variant) => <option key={variant} value={variant}>{elementName(variant)}</option>)}
        </select>
      </label>}
      {loader && <>
        {choice('loaderSource', 'Show loader', ['page','media','form','manual'], 'page')}
        {value.loaderSource === 'manual' && <label className="check-control"><input type="checkbox" checked={!!value.loaderActive}
          onChange={(event) => patch({ loaderActive: event.target.checked })} /> Show this loader in the exported site</label>}
        <Numeric label="Indicator size (px)" min={16} max={180} value={value.loaderScale ?? 40} change={(loaderScale) => patch({ loaderScale })} />
        <Numeric label="Loading cycle (ms)" min={250} max={8000} value={value.loaderCycle ?? 1200} change={(loaderCycle) => patch({ loaderCycle })} />
        <label className="check-control"><input type="checkbox" checked={!!value.catalogAccent}
          onChange={(event) => patch({ catalogAccent: event.target.checked ? '#5c3bcc' : undefined })} /> Use a custom indicator color</label>
        {value.catalogAccent && <label className="structure-field">Indicator color<input type="color" value={value.catalogAccent}
          onChange={(event) => patch({ catalogAccent: event.target.value })} /></label>}
        {kind === 'LOAD10' && <Lines label="Checklist steps" value={value.details ?? []} limit={16} change={(details) => patch({ details })} />}
      </>}
      {['LOAD4','LOAD10','INFO17','HEAD5','UTL6','CARD8'].includes(kind) &&
        <Numeric label={kind === 'LOAD10' ? 'Completed steps' : kind === 'HEAD5' ? 'Section number' : kind === 'UTL6' ? 'Additional members' : kind === 'CARD8' ? 'Statistic' : 'Progress (%)'}
          min={0} max={kind === 'LOAD10' ? 16 : ['UTL6','HEAD5','CARD8'].includes(kind) ? 9999 : 100}
          value={value.figure ?? 0} change={(figure) => patch({ figure })} />}
      {((loader && ['media','form'].includes(value.loaderSource ?? '')) || ['BTN10','UTL10','OVR5'].includes(kind)) && <label className="structure-field">Target element
        <select aria-label="Target element" value={value.variantTarget ?? ''} onChange={(event) => patch({ variantTarget: event.target.value || undefined })}>
          <option value="">{kind === 'UTL10' ? 'Whole page' : 'Choose an element'}</option>
          {anchors.filter((entry) => !(kind === 'BTN10' || value.loaderSource === 'form') || kindIn(formKinds, entry.kind)).map((entry) =>
            <option key={entry.id} value={entry.id}>{entry.label}</option>)}
        </select></label>}
      {kind === 'BTN10' && <>{text('sendingMessage', 'Loading label', 80)}{text('success', 'Success label', 80)}{text('error', 'Error label', 80)}</>}
      {kind === 'FORM1' && <label className="structure-field">Form purpose
        <select value={value.accountMock ?? ''} onChange={(event) => patch({
          accountMock: (event.target.value || undefined) as BuilderContent['accountMock'],
        })}>
          <option value="">Collect form submissions</option><option value="sign-in">Sign-in mockup</option><option value="sign-up">Sign-up mockup</option>
        </select>
      </label>}
      {form && !value.accountMock && choice('formFieldStyle', 'Field appearance', ['standard','float','underline'], kind === 'FORM3' ? 'float' : 'standard')}
      {kind === 'AUDIO' && <>
        {choice('audioPlacement', 'Player position', ['inline','sticky','bottom'], 'inline')}
        {toggle('audioEqualizer', 'Animate bars while playing', true)}
        <label className="structure-field">Episode collection
          <select aria-label="Episode collection" value={value.variantTarget ?? ''}
            onChange={(event) => patch({ variantTarget: event.target.value || undefined })}>
            <option value="">Play one audio file</option>
            {anchors.filter((entry) => kindIn(gridKinds, entry.kind)).map((entry) =>
              <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>
      </>}
      {card && toggle('audioEpisode', 'Use as an episode in a linked player')}
      {(kind === 'AUDIO' || (card && value.audioEpisode)) && <>
        {text('audioUrl', kind === 'AUDIO' && value.variantTarget ? 'Default episode HTTPS URL' : 'HTTPS audio URL', 1200)}
        <Input label="Duration label" value={value.audioDuration ?? ''} limit={50} change={(audioDuration) => patch({ audioDuration })} />
        <Input label="Transcript" value={value.audioTranscript ?? ''} limit={12000} lines change={(audioTranscript) => patch({ audioTranscript })} />
      </>}
      {(pricing || kind === 'BTN6') && <>
        {text('action', 'Action label', 80)}{text('url', kind === 'PRC10' ? 'Donation provider HTTPS link' : 'Action link or anchor', 1000)}
        {['PRC8','PRC9'].includes(kind) && <>{text('price', 'Price label', 80)}{text('category', 'Availability label', 80)}
          <Lines label="Included details" value={value.details ?? []} limit={16} change={(details) => patch({ details })} /></>}
      </>}
      {kind === 'PRC8' && choice('ticketAvailability', 'Ticket availability', ['available','limited','sold-out'], 'available')}
      {kind === 'PRC4' && choice('pricingMode', 'Estimate type', ['usage','loan'], 'usage')}
      {kind === 'PRC4' && value.pricingMode === 'loan' && <>
        <Numeric label="Default loan amount" min={100} max={100000000} value={value.loanAmount ?? 200000} change={(loanAmount) => patch({ loanAmount })} />
        <Numeric label="Default annual interest (%)" min={0} max={35} step={0.01} value={value.loanRate ?? 5} change={(loanRate) => patch({ loanRate })} />
        <Numeric label="Default term (years)" min={1} max={50} value={value.loanYears ?? 30} change={(loanYears) => patch({ loanYears })} />
      </>}
      {['PRC4','PRC7','FORM9'].includes(kind) && value.pricingMode !== 'loan' && <Numeric label={kind === 'PRC4' ? 'Price per unit' : 'Base price'} min={0} max={99999.99} step={0.01}
        value={(value.priceCents ?? 0) / 100} change={(next) => patch({ priceCents: Math.round((next ?? 0) * 100) })} />}
      {kind === 'PRC4' && value.pricingMode !== 'loan' && <>
        <Numeric label="Minimum quantity" min={1} max={1000} value={value.pricingMin ?? 1} change={(pricingMin) => patch({ pricingMin })} />
        <Numeric label="Maximum quantity" min={1} max={1000} value={value.pricingMax ?? 20} change={(pricingMax) => patch({ pricingMax })} />
      </>}
      {['PRC7','PRC10','FORM9'].includes(kind) && <Rows<NonNullable<BuilderContent['pricingChoices']>[number]> title="Add an amount" items={value.pricingChoices ?? []}
        cap={12} label={(option) => option.label || 'Amount'} fresh={() => ({ label: 'New amount', cents: 1000 })}
        change={(write) => patch({ pricingChoices: write(value.pricingChoices ?? []) })}>
        {(option, write) => <><Input label="Option label" limit={72} value={option.label} change={(label) => write((row) => ({ ...row, label }))} />
          <Numeric label="Amount" min={0} max={99999.99} step={0.01} value={option.cents / 100}
            change={(next) => write((row) => ({ ...row, cents: Math.round((next ?? 0) * 100) }))} /></>}
      </Rows>}
      {kind === 'PRC10' && <label className="check-control"><input type="checkbox" checked={value.pricingCustom !== false}
        onChange={(event) => patch({ pricingCustom: event.target.checked })} /> Allow a custom amount</label>}
      {(resultsControl || kind === 'PAGE10') && <label className="structure-field">{kind === 'PAGE10' ? 'Weekly schedule' : 'Collection'}
        <select aria-label={kind === 'PAGE10' ? 'Weekly schedule' : 'Collection'} value={value.variantTarget ?? ''}
          onChange={(event) => patch({ variantTarget: event.target.value || undefined })}>
          <option value="">{kind === 'PAGE10' ? 'Calendar only' : 'Use parent collection'}</option>
          {anchors.filter((entry) => kind === 'PAGE10' ? entry.kind === 'INFO19' : kindIn(gridKinds, entry.kind))
            .map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
        </select></label>}
      {['PAGE1','PAGE3','PAGE4','PAGE5','PAGE7','PAGE8','PAGE9'].includes(kind) &&
        <Numeric label="Items per page or batch" min={2} max={24} value={opt?.pageSize} placeholder="Use collection setting"
          change={(pageSize) => patchOptions(id, { pageSize })} />}
      {['PAGE3','PAGE4','PAGE7'].includes(kind) && text('action', 'Load more label', 80)}
      {kind === 'PAGE10' && <label className="check-control"><input type="checkbox" checked={!!value.calendarMonthStep}
        onChange={(event) => patch({ calendarMonthStep: event.target.checked })} /> Step by month instead of by day</label>}
      {kind === 'BROWSE6' && <label className="check-control"><input type="checkbox" checked={!!value.catalogListView}
        onChange={(event) => patch({ catalogListView: event.target.checked })} /> Start in list view</label>}
      {['CARD8','CAR8'].includes(kind) && <Lines label={kind === 'CARD8' ? 'Sparkline values' : 'Notices'} value={value.labels ?? []} limit={16} change={(labels) => patch({ labels })} />}
      {kind === 'CAR8' && <>
        <Numeric label="Seconds between notices" min={2} max={20} value={opt?.interval ?? 5}
          change={(interval) => patchOptions(id, { interval })} />
        <Numeric label="Slide duration (ms)" min={100} max={2000} value={value.transitionMs ?? 320}
          change={(transitionMs) => patch({ transitionMs })} />
        <label className="check-control"><input type="checkbox" checked={opt?.autoplay !== false}
          onChange={(event) => patchOptions(id, { autoplay: event.target.checked })} /> Play automatically</label>
        <label className="check-control"><input type="checkbox" checked={opt?.loop !== false}
          onChange={(event) => patchOptions(id, { loop: event.target.checked })} /> Repeat notices</label>
      </>}
      {kind === 'CARD10' && <>
        {text('location', 'Listing location', 120)}{text('price', 'Price label', 80)}{toggle('wishlisting', 'Show save button', true)}
        <Rows title="Add listing fact" items={value.listingFacts ?? []} cap={8} label={(item) => item.label || 'Listing fact'}
          fresh={() => ({ icon: '◇', label: 'New fact' })} change={(edit) => patch({ listingFacts: edit(value.listingFacts ?? []) })}>
          {(item, edit) => <>
            <Input label="Fact label" value={item.label} limit={80} change={(label) => edit((fact) => ({ ...fact, label }))} />
            <Input label="Fact icon" value={item.icon} limit={16} change={(icon) => edit((fact) => ({ ...fact, icon }))} />
          </>}
        </Rows>
      </>}
      {card && <Input label="Location used in collection filters" value={value.browseLocation ?? ''} limit={120}
        change={(browseLocation) => patch({ browseLocation })} />}
      {card && <details className="portfolio-group"><summary>Travel availability</summary>
        {(['from','until'] as const).map((key) => <label className="structure-field" key={key}>
          {key === 'from' ? 'First available date' : 'Last available date'}
          <input type="date" value={value.stayAvailability?.[key] ?? ''} onChange={(event) =>
            patch({ stayAvailability: { ...value.stayAvailability, [key]: event.target.value || undefined } })} />
        </label>)}
        <Numeric label="Guest limit for this listing" min={1} max={50} value={value.stayAvailability?.guests}
          change={(guests) => patch({ stayAvailability: { ...value.stayAvailability, guests } })} />
      </details>}
      {kind === 'CARD11' && text('hoverLabel', 'Reveal label', 80)}
      {kind === 'SIDE6' && <>
        <label className="structure-field">Article collection
          <select value={value.variantTarget ?? ''} onChange={(event) => patch({ variantTarget: event.target.value || undefined })}>
            <option value="">No linked collection</option>
            {anchors.filter((entry) => kindIn(gridKinds, entry.kind)).map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>
        <Numeric label="Featured article count" min={1} max={12} value={value.blogCount ?? 4} change={(blogCount) => patch({ blogCount })} />
        <label className="check-control"><input type="checkbox" checked={value.blogTopics !== false}
          onChange={(event) => patch({ blogTopics: event.target.checked })} /> Show topic filters</label>
      </>}
      {kind === 'SIDE8' && <>
        {text('price', 'Summary price', 80)}
        <label className="structure-field">Form to summarize
          <select value={value.variantTarget ?? ''} onChange={(event) => patch({ variantTarget: event.target.value || undefined, summaryFields: [], summaryPrices: [] })}>
            <option value="">No linked form</option>
            {anchors.filter((entry) => kindIn(formKinds, entry.kind)).map((entry) =>
              <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>
        {summaryFields.map((field) =>
          <label key={field.id} className="check-control"><input type="checkbox" checked={value.summaryFields?.includes(field.id) ?? false}
            onChange={(event) => patch({ summaryFields: event.target.checked ? [...(value.summaryFields ?? []), field.id].slice(0, 12)
              : value.summaryFields?.filter((fieldId) => fieldId !== field.id) })} /> Show {field.label}</label>)}
        <Numeric label="Starting estimate" min={0} max={999999.99} step={0.01} value={value.summaryBase === undefined ? undefined : value.summaryBase / 100}
          change={(next) => patch({ summaryBase: next === undefined ? undefined : Math.round(next * 100) })} />
        {!!summaryFields.length && <Rows title="Add a choice price" items={value.summaryPrices ?? []} cap={24}
          label={(row) => row.choice || summaryFields.find((field) => field.id === row.field)?.label || 'Choice price'}
          fresh={() => ({ field: summaryFields[0].id, choice: summaryFields[0].options[0] ?? '', cents: 0 })}
          change={(edit) => patch({ summaryPrices: edit(value.summaryPrices ?? []) })}>
          {(row, edit) => {
            const field = summaryFields.find((item) => item.id === row.field)
            return <>
              <label className="structure-field">Field<select value={row.field} onChange={(event) => {
                const next = summaryFields.find((item) => item.id === event.target.value)
                if (next) edit((price) => ({ ...price, field: next.id, choice: next.options[0] ?? '' }))
              }}>
                {!field && <option value={row.field}>Field unavailable</option>}
                {summaryFields.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select></label>
              {field && field.type !== 'checkbox' && <label className="structure-field">Choice
                <select value={row.choice} onChange={(event) => edit((price) => ({ ...price, choice: event.target.value }))}>
                  {!field.options.includes(row.choice) && <option value={row.choice}>Choose an option</option>}
                  {field.options.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
                </select></label>}
              <Numeric label="Additional price" min={0} max={999999.99} step={0.01} value={row.cents / 100}
                change={(next) => edit((price) => ({ ...price, cents: Math.round((next ?? 0) * 100) }))} />
            </>
          }}
        </Rows>}
      </>}
      {['SIDE8','CARD10','CARD11','UTL3'].includes(kind) && <>{text('action', 'Action label', 80)}{text('url', 'Action link or anchor', 1000)}</>}
      {kind === 'UTL9' && choice('variantSwitchStyle', 'Initial color mode', ['system','light','dark'], 'system')}
      {kind === 'BG7' && <Numeric label="Glow opacity (%)" min={0} max={100} value={value.intensity ?? 42} change={(intensity) => patch({ intensity })} />}
      {kind === 'BG10' && <>
        <ImageFields label="Second photo layer" value={comparison} error={props.notice} change={(next) => patch({ compareMedia: { ...comparison, ...next } })} />
        <Numeric label="Layer travel distance (px)" min={0} max={64} value={value.photoParallax ?? 24}
          change={(photoParallax) => patch({ photoParallax })} />
        <Numeric label="Second layer opacity (%)" min={0} max={100} value={value.intensity ?? 50} change={(intensity) => patch({ intensity })} />
      </>}
      {['SIDE3','OVR2','OVR3','OVR5','OVR7','OVR10'].includes(kind) && text('action', 'Open button label', 80)}
      {kind === 'SIDE3' && choice('overlaySide', 'Drawer opens from', ['left','right'], 'right')}
      {kind === 'OVR5' && text('icon', 'Notification icon', 16)}
      {kind === 'OVR8' && text('action', 'Preferences button label', 80)}
      {kind === 'FORM8' && <Input label="Open form label" value={value.openLabel ?? ''} limit={80} change={(openLabel) => patch({ openLabel })} />}
      {kind === 'FORM10' && <>
        {choice('feedbackIcons', 'Rating icons', ['stars','emoji'], 'stars')}
        <label className="structure-field">Rating field
          <select value={value.feedbackField ?? ''} onChange={(event) => patch({ feedbackField: event.target.value || undefined })}>
            <option value="">First radio field</option>
            {value.fields?.filter(({ type }) => type === 'radio').map((field) => <option key={field.id} value={field.id}>{field.label}</option>)}
          </select>
        </label>
      </>}
      {['OVR2','OVR3','OVR10','FORM8'].includes(kind) && <>
        {choice('overlayExit', 'Exit animation', ['none','fade-out','slide-away','shrink-out','collapse','swipe-off'], 'fade-out')}
        <Numeric label="Exit duration (ms)" min={100} max={2000} value={value.overlayExitDuration ?? 220} change={(overlayExitDuration) => patch({ overlayExitDuration })} />
        {kind !== 'OVR3' && <Numeric label="Maximum dialog width (px)" min={240} max={1200} value={value.overlayWidth ?? 720} change={(overlayWidth) => patch({ overlayWidth })} />}
        <Numeric label="Backdrop darkness (%)" min={0} max={100} value={value.overlayBackdrop ?? 72} change={(overlayBackdrop) => patch({ overlayBackdrop })} />
        <Numeric label="Backdrop blur (px)" min={0} max={24} value={value.overlayBackdropBlur ?? 4} change={(overlayBackdropBlur) => patch({ overlayBackdropBlur })} />
        {kind !== 'OVR3' && <label className="check-control"><input type="checkbox" checked={!!value.overlayCloseOutside}
          onChange={(event) => patch({ overlayCloseOutside: event.target.checked })} /> Close when clicking the backdrop</label>}
      </>}
      {kind === 'OVR10' && <>
        {choice('offerTrigger', 'Show offer on', ['interaction','scroll','manual'], 'interaction')}
        {choice('offerFrequency', 'Automatic display frequency', ['visit','page'], 'visit')}
      </>}
      {['OVR5','OVR7'].includes(kind) && choice('overlaySide', 'Placement', ['left','center','right'], 'right')}
      {kind === 'OVR7' && <>
        {choice('overlayVertical', 'Vertical placement', ['auto','above','below'], 'auto')}
        <Numeric label="Popover width (px)" min={240} max={1200} value={value.overlayWidth ?? 320} change={(overlayWidth) => patch({ overlayWidth })} />
        <label className="structure-field">Additional popover trigger
          <select aria-label="Additional popover trigger" value={value.variantTarget ?? ''} onChange={(event) => patch({ variantTarget: event.target.value || undefined })}>
            <option value="">Use this element’s button</option>
            {anchors.filter((entry) => kindIn(buttonKinds, entry.kind)).map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>
      </>}
      {kind === 'OVR6' && <>
        {choice('overlayVertical', 'Tooltip placement', ['above','below'], 'below')}
        <Numeric label="Pointer delay (ms)" min={0} max={2000} value={value.tooltipDelay ?? 300} change={(tooltipDelay) => patch({ tooltipDelay })} />
      </>}
      {kind === 'OVR5' && <Numeric label="Display time (ms)" min={2000} max={30000} value={value.noticeDuration ?? 5000} change={(noticeDuration) => patch({ noticeDuration })} />}
      {footer && (kind === 'FOOT10' ? text('title', 'Download headline') : !value.useStudioName && text('title', 'Footer name'))}
      {kind === 'FOOT2' && toggle('footerDividerGlow', 'Glow along the footer divider')}
      {kind === 'FOOT3' && <>
        <label className="check-control"><input type="checkbox" checked={!!value.footerLandmark}
          onChange={(event) => patch({ footerLandmark: event.target.checked })} /> Use as the page footer</label>
        {value.footerLandmark && toggle('shared', 'Show this footer on all pages')}
      </>}
      {kind === 'HERO6' && <label className="check-control"><input type="checkbox" checked={!!value.landscapeHero}
        onChange={(event) => patch({ landscapeHero: event.target.checked })} /> Use the full-width scenery layout</label>}
      {kind === 'HEAD3' && <>
        {text('text', 'Summary', 1200, true)}
        <label className="check-control"><input type="checkbox" checked={!!value.pageHeading}
          onChange={(event) => patch({ pageHeading: event.target.checked })} /> Use as the page heading</label>
      </>}
      {kind === 'GROUP' && <label className="check-control"><input type="checkbox" checked={!!value.photoHalo}
        onChange={(event) => patch({ photoHalo: event.target.checked })} /> Show a soft halo behind this group</label>}
      {kind === 'UTL5' && <label className="structure-field">Position inside parent group
        <select aria-label="Position inside parent group" value={value.badgeCorner ?? 'inline'} onChange={(event) =>
          patch({ badgeCorner: event.target.value as BuilderContent['badgeCorner'] })}>
          <option value="inline">Inline</option><option value="top-left">Top left</option><option value="top-right">Top right</option>
          <option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option>
        </select>
      </label>}
      {kind === 'INFO19' && <>
        {text('text', 'Schedule introduction', 600, true)}
        {text('hoursTimeZone', 'Schedule time zone', 80)}
        {text('emptyMessage', 'Message for days without stops', 160)}
        {choice('schedulePhoneStyle', 'Phone layout', ['tabs','accordion','timeline'], 'tabs')}
        {choice('scheduleTrackStyle', 'Track or stage filter style', ['select','buttons'], 'select')}
        {toggle('scheduleNext', 'Highlight the upcoming session')}
        {toggle('scheduleClashes', 'Mark overlapping sessions')}
        <label className="check-control"><input type="checkbox" checked={value.scheduleToday !== false}
          onChange={(event) => patch({ scheduleToday: event.target.checked })} /> Open and mark today’s tab</label>
        <Rows<NonNullable<BuilderContent['schedule']>[number]> title="Add schedule entry" items={value.schedule ?? []} cap={35}
          label={(entry) => entry.title || 'Schedule entry'}
          fresh={() => ({ title: 'New stop', day: 1, start: '11:00', end: '14:00', location: '', note: '' })}
          change={(updateEntries) => patch({ schedule: updateEntries(value.schedule ?? []) })}>
          {(entry, write) => <>
            <Input label="Stop or session name" limit={120} value={entry.title}
              change={(title) => write((item) => ({ ...item, title }))} />
            <label className="structure-field">Day of the week
              <select value={entry.day} onChange={(event) => {
                const day = Number(event.target.value)
                write((item) => ({ ...item, day }))
              }}>
                {scheduleDays.map((day, index) => <option key={day} value={(index + 1) % 7}>{day}</option>)}
              </select>
            </label>
            {(['start','end'] as const).map((key) => <label className="structure-field" key={key}>{key === 'start' ? 'Start time' : 'End time'}
              <input type="time" value={entry[key]} onChange={(event) => {
                const next = event.target.value
                write((item) => ({ ...item, [key]: next }))
              }} /></label>)}
            <Input label="Stop address or location" limit={160} value={entry.location}
              change={(location) => write((item) => ({ ...item, location }))} />
            <Input label="Stop note" limit={240} value={entry.note}
              change={(note) => write((item) => ({ ...item, note }))} />
            <Input label="Track or stage" limit={50} value={entry.track ?? ''}
              change={(track) => write((item) => ({ ...item, track }))} />
            <Input label="Host or coach" limit={80} value={entry.host ?? ''}
              change={(host) => write((item) => ({ ...item, host }))} />
            <Input label="Level" limit={50} value={entry.level ?? ''}
              change={(level) => write((item) => ({ ...item, level }))} />
            <label className="check-control"><input type="checkbox" checked={!!entry.color}
              onChange={(event) => write((item) => ({ ...item, color: event.target.checked ? '#ee4266' : undefined }))} /> Set a session color</label>
            {entry.color && <label className="structure-field">Session color<input type="color" value={entry.color}
              onChange={(event) => write((item) => ({ ...item, color: event.target.value }))} /></label>}
          </>}
        </Rows>
      </>}
      {['GRID2','GRID6','GRID7'].includes(kind) && <label className="check-control"><input type="checkbox" checked={value.galleryNavigation !== false}
        onChange={(event) => patch({ galleryNavigation: event.target.checked })} /> Browse photos together in the lightbox</label>}
      {kind === 'BTN9' && <label className="check-control"><input type="checkbox" checked={value.liquidFill !== false}
        onChange={(event) => patch({ liquidFill: event.target.checked })} /> Fill with a wave on hover and focus</label>}
      {kind === 'BTN9' && value.liquidFill !== false && <>
        <label className="check-control"><input type="checkbox" checked={!!value.liquidColor}
          onChange={(event) => patch({ liquidColor: event.target.checked ? '#ee4266' : undefined })} /> Use a custom wave color</label>
        {value.liquidColor && <label className="structure-field">Wave color<input type="color" value={value.liquidColor}
          onChange={(event) => patch({ liquidColor: event.target.value })} /></label>}
      </>}
      {kind === 'GROUP' && value.photoHalo && <>
        <Numeric label="Halo strength (%)" min={0} max={100} value={value.photoHaloStrength ?? 45}
          change={(photoHaloStrength) => patch({ photoHaloStrength })} />
        <label className="check-control"><input type="checkbox" checked={!!value.photoHaloColor}
          onChange={(event) => patch({ photoHaloColor: event.target.checked ? '#ee4266' : undefined })} /> Use a custom halo color</label>
        {value.photoHaloColor && <label className="structure-field">Halo color<input type="color" value={value.photoHaloColor}
          onChange={(event) => patch({ photoHaloColor: event.target.value })} /></label>}
      </>}
      {kind === 'CARD5' && <label className="structure-field">Spice level
        <select value={value.spiceLevel ?? ''} onChange={(event) => patch({ spiceLevel: event.target.value === '' ? undefined : Number(event.target.value) })}>
          <option value="">Hide indicator</option><option value="0">No heat</option><option value="1">Mild</option>
          <option value="2">Medium</option><option value="3">Hot</option>
        </select>
      </label>}
      {kind === 'BROWSE10' && <>
        <label className="structure-field">Collection for stay results
          <select aria-label="Collection for stay results" value={value.variantTarget ?? ''} onChange={(event) =>
            patch({ variantTarget: event.target.value || undefined })}>
            <option value="">Booking provider or demo</option>
            {anchors.filter((entry) => kindIn(gridKinds, entry.kind)).map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>
        {text('text', 'Booking introduction', 600, true)}
        {text('action', 'Search button label', 70)}
        <label className="structure-field">Desktop booking style
          <select value={value.stayBarStyle ?? 'capsule'} onChange={(event) =>
            patch({ stayBarStyle: event.target.value === 'card' ? 'card' : 'capsule' })}>
            <option value="capsule">Compact capsule</option><option value="card">Card</option>
          </select>
        </label>
        {choice('stayPeriod', 'Search by', ['dates','month'], 'dates')}
        {(value.variantTarget || value.stayPeriod === 'month') && <Input label="Destination field label" limit={60}
          value={value.stayDestinationLabel ?? ''} change={(stayDestinationLabel) => patch({ stayDestinationLabel })} />}
        {value.stayPeriod === 'month' && <Input label="Month field label" limit={60}
          value={value.stayMonthLabel ?? ''} change={(stayMonthLabel) => patch({ stayMonthLabel })} />}
        {(['Check-in', 'Check-out', 'Guests'] as const).map((label, index, defaults) => index < 2 && value.stayPeriod === 'month' ? null :
          <Input key={label} label={label + ' field label'} limit={60} value={value.labels?.[index] ?? label}
            change={(next) => patch({ labels: defaults.map((fallback, i) => i === index ? next : value.labels?.[i] ?? fallback) })} />)}
        <Numeric label="Maximum guests" min={1} max={20} value={value.stayGuestLimit ?? 6}
          change={(stayGuestLimit) => patch({ stayGuestLimit })} />
        {value.stayPeriod !== 'month' && <Numeric label="Minimum nights" min={1} max={30} value={value.stayMinimumNights ?? 1}
          change={(stayMinimumNights) => patch({ stayMinimumNights })} />}
        {text('hoursTimeZone', 'Booking time zone', 80)}
        <label className="check-control"><input type="checkbox" checked={value.stayMobileSheet !== false}
          onChange={(event) => patch({ stayMobileSheet: event.target.checked })} /> Open a bottom sheet on phones</label>
        {value.stayMobileSheet !== false && <Input label="Mobile booking button label" limit={70} value={value.staySheetLabel ?? ''}
          change={(staySheetLabel) => patch({ staySheetLabel })} />}
        {!value.variantTarget && text('url', 'Booking provider HTTPS URL', 1200)}
        <p className="panel-help">{value.url && !isHttpsLink(value.url) ? 'Enter a valid HTTPS provider URL. Until then, the export stays in demo mode.'
          : 'Studio previews the demo. A configured export sends dates and guest count to your booking provider.'}</p>
      </>}
      {kind === 'FOOT10' && value.useStudioName === false && text('action', 'Brand label')}
      {hasCopy && text('text', value.offerRef ? 'Text before linked price' : quote ? 'Quote' : kind === 'FAQ' ? 'Answer' : 'Content', 1200, true)}
      {kind === 'TEXT2' && <>{text('text', 'Quote', 1200, true)}{text('location', 'Quote attribution', 160)}</>}
      {kind === 'HERO10' && text('location', 'Venue (optional)', 160)}
      {kind === 'BTN4' && toggle('heroScrollCue', 'Style as a scroll cue')}
      {(kind === 'UTL5' || kind === 'FORM7' || (kind === 'FORM4' && value.bookingFutureOnly)) && <>
        <label className="structure-field">Opening hours source
          <select aria-label="Opening hours source" value={value.hoursSource ?? ''} onChange={(event) =>
            patch({ hoursSource: event.target.value || undefined })}>
            <option value="">{kind === 'UTL5' ? 'Use the badge text' : 'Use the form time zone'}</option>
            {builder.insertedElements.filter((entry) => entry.kind === 'FOOT6' && !builder.elementEdits[entry.id]?.removed)
              .map((entry) => <option key={entry.id} value={entry.id}>{builder.content[entry.id]?.title || 'Map and hours footer'}</option>)}
          </select>
        </label>
        {kind !== 'UTL5' && !value.hoursSource && text('hoursTimeZone', 'Booking time zone', 80)}
      </>}
      {kind === 'PRCITEM' && <>
        {text('price', 'Display price', 80)}
        <Input label="Pairing note" limit={240} value={value.pairingNote ?? ''} change={(pairingNote) => patch({ pairingNote })} />
        <Lines label="Dietary tags" value={value.details ?? []} limit={12} change={(details) => patch({ details })} />
      </>}
      {kind === 'PRC6' && <>
        {text('price', 'Menu price or pricing note', 80)}
        <label className="check-control"><input type="checkbox" checked={!!value.courseNumbers}
          onChange={(event) => patch({ courseNumbers: event.target.checked })} /> Number the courses in order</label>
      </>}
      {kind === 'INFO2' && toggle('menuTabs', 'Use scrollable menu tabs')}
      {kind === 'TEXT1' && (offers.length > 0 || value.offerRef) && <label className="structure-field">Linked offer price
        <select value={value.offerRef ?? ''} onChange={(event) => patch({ offerRef: event.target.value || undefined })}>
          <option value="">Use local text</option>
          {offers.map((offer) => <option key={offer.id} value={offer.id}>{builder.content[offer.id]?.title || 'Single offer'}</option>)}
        </select>
      </label>}
      {(kind === 'FOOT1' || kind === 'FOOT7') && text('location', 'Copyright or legal text')}
      {kind === 'FOOT6' && <>
        {text('location', 'Address or location')}{phoneFields}
        <Input label="Office email" value={value.email ?? ''} limit={150} change={(email) => patch({ email })} />
        <details className="portfolio-group"><summary>Business hours</summary>
          {toggle('highlightToday', 'Highlight today’s opening hours', true)}
          {value.highlightToday !== false && <>
            {text('hoursTimeZone', 'Local time zone', 80)}
            <p className="panel-help">Use a name such as America/Los_Angeles. Leave blank to use the visitor’s time zone.</p>
          </>}
          {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day, index) =>
            <Input key={day} label={day} value={value.hours?.[index] ?? ''} limit={80} change={(hours) =>
              patch({ hours: Array.from({ length: 7 }, (_, at) => at === index ? hours : value.hours?.[at] ?? '') })} />)}
        </details>
      </>}
      {kind === 'UTL7' && <Lines label="Service towns" value={value.details ?? []} limit={16} change={(details) => patch({ details })} />}
      {(card || ['UTL7','FOOT6'].includes(kind)) && <details className="portfolio-group"><summary>Map location</summary>
        {kind === 'UTL7' && <label className="structure-field">Collection for map locations
          <select aria-label="Collection for map locations" value={value.variantTarget ?? ''} onChange={(event) => patch({ variantTarget: event.target.value || undefined })}>
            <option value="">A single location</option>
            {anchors.filter((entry) => kindIn(gridKinds, entry.kind)).map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>}
        {kind === 'UTL7' && value.variantTarget && <>
          {toggle('mapPins', 'Show all visible locations as pins', true)}
          {value.mapPins !== false && <>
            {choice('mapPhoneView', 'First view on phones', ['list','map'], 'list')}
            {toggle('mapPinMotion', 'Animate the selected pin', true)}
            <Numeric label="Pin overview height (px)" min={180} max={600} value={value.mapHeight ?? 270}
              change={(mapHeight) => patch({ mapHeight })} />
            {toggle('mapRoute', 'Draw a route between visible locations')}
            {value.mapRoute && <Numeric label="Route draw duration (ms)" min={150} max={4000} value={value.mapRouteDuration ?? 1000}
              change={(mapRouteDuration) => patch({ mapRouteDuration })} />}
          </>}
        </>}
        <label className="check-control"><input type="checkbox" checked={!!map} onChange={(event) =>
          patch({ coordinates: event.target.checked ? { lat: 47.61, lng: -122.33 } : undefined })} /> {card ? 'Include this listing on a collection map' : 'Set a map location'}</label>
        {map && <>
          <Numeric label="Latitude" value={map.lat} min={-85} max={85} step={0.0001} change={(lat) => patch({ coordinates: { ...map, lat: lat ?? 0 } })} />
          <Numeric label="Longitude" value={map.lng} min={-179.9} max={179.9} step={0.0001} change={(lng) => patch({ coordinates: { ...map, lng: lng ?? 0 } })} />
        </>}
      </details>}
      {(image || card || /^HERO[1-9]$/.test(kind)) && <details className="portfolio-group"><summary>Image loading</summary>
        <label className="structure-field">Loading behavior
          <select aria-label="Loading behavior" value={value.imageLoading ?? ''} onChange={(event) =>
            patch({ imageLoading: (event.target.value || undefined) as BuilderContent['imageLoading'] })}>
            <option value="">Automatic</option><option value="eager">Load immediately</option><option value="defer">Lazy load</option>
            <option value="viewport">Load near the viewport</option>
          </select>
        </label>
        <label className="structure-field">Export responsive image sizes
          <select aria-label="Export responsive image sizes" value={value.responsiveImage ?? ''} onChange={(event) =>
            patch({ responsiveImage: (event.target.value || undefined) as BuilderContent['responsiveImage'] })}>
            <option value="">Original image only</option><option value="full">Full-width image</option>
            <option value="half">Half-width column</option><option value="third">Card or third-width column</option>
          </select>
        </label>
        <label className="check-control"><input type="checkbox" checked={!!value.imagePlaceholderColor} onChange={(event) =>
          patch({ imagePlaceholderColor: event.target.checked ? '#eeeaf0' : undefined })} /> Color behind the loading image</label>
        {value.imagePlaceholderColor && <label className="structure-field">Loading placeholder color
          <input type="color" value={value.imagePlaceholderColor} onChange={(event) => patch({ imagePlaceholderColor: event.target.value })} />
        </label>}
      </details>}
      {kind === 'HEAD4' && <details className="portfolio-group"><summary>Gradient colors</summary>
        <div className="portfolio-colors">{(['gradientStart','gradientMiddle','gradientEnd'] as const).map((key, index) =>
          <label className="structure-field" key={key}>{['Start color','Middle color','End color'][index]}
            <input type="color" value={value[key] ?? ['#101828','#4d4de3','#12775e'][index]}
              onChange={(event) => patch({ [key]: event.target.value })} />
          </label>)}</div>
        <button type="button" className="inline-action" onClick={() =>
          patch({ gradientStart: undefined, gradientMiddle: undefined, gradientEnd: undefined })}>Use page colors</button>
      </details>}
      {kind === 'HERO2' && <div className="element-two-columns">
        <Numeric label="Hero viewport height (%)" min={45} max={100} value={value.heroHeight ?? 84} change={(heroHeight) => patch({ heroHeight })} />
        <Numeric label="Photo overlay (%)" min={0} max={100} value={value.overlayShade ?? 62} change={(overlayShade) => patch({ overlayShade })} />
      </div>}
      {kind === 'IMG7' && <>
        <Input label="Before label" value={value.labels?.[0] ?? 'Before'} limit={80} change={(label) => patch({ labels: [label, value.labels?.[1] ?? 'After'] })} />
        <Input label="After label" value={value.labels?.[1] ?? 'After'} limit={80} change={(label) => patch({ labels: [value.labels?.[0] ?? 'Before', label] })} />
        <Numeric label="Starting amount of after image (%)" min={0} max={100} value={value.compareStart ?? 50} change={(compareStart) => patch({ compareStart })} />
        <ImageFields label="After image" value={comparison} error={props.notice} change={(next) => patch({ compareMedia: { ...comparison, ...next } })} />
      </>}
      {kind === 'OVR9' && <>
        {toggle('dismissible', 'Show a dismiss button', true)}
        {choice('announcementPosition', 'Position relative to navbar', ['above','below'], 'above')}
        {value.dismissible !== false && choice('announcementFrequency', 'Show again on a new', ['page','session'], 'page')}
      </>}
      {kind === 'NAVGROUP' && <>{toggle('hoverMenu', 'Open on desktop hover', true)}
        <Numeric label="Menu reveal (ms)" min={100} max={2000} value={value.transitionMs ?? 250} change={(transitionMs) => patch({ transitionMs })} /></>}
      {kind === 'GROUP' && toggle('overlay', 'Layer the second item over the first')}
      {kind === 'GROUP' && <details className="portfolio-group"><summary>Overlapping photos</summary>
        <label className="check-control"><input type="checkbox" checked={value.photoOverlap !== undefined}
          onChange={(event) => patch({ photoOverlap: event.target.checked ? 15 : undefined })} /> Use an overlapping photo pair</label>
        {value.photoOverlap !== undefined && <Numeric label="Photo overlap (%)" min={0} max={40} value={value.photoOverlap}
          change={(photoOverlap) => patch({ photoOverlap: photoOverlap ?? 15 })} />}
      </details>}
      {(kind === 'CARD2' || button) && text('icon', 'Icon symbol', 16)}
      {kind === 'BTN4' && (menuOwner || value.menuDescription) && text('menuDescription', 'Menu link description', 180)}
      {button && <>
        {choice('labelSize', 'Button size', ['compact','standard','large'], 'standard')}
        <label className="structure-field">Button shape<select value={value.buttonShape ?? ''}
          onChange={(event) => patch({ buttonShape: (event.target.value || undefined) as BuilderContent['buttonShape'] })}>
          <option value="">Site default</option><option value="square">Square</option><option value="soft">Soft</option><option value="pill">Pill</option>
        </select></label>
      </>}
      {(kind === 'HEAD1' || kind === 'TEXT1') && <details className="portfolio-group"><summary>Text gradient</summary>
        <label className="check-control"><input type="checkbox" checked={!!value.textGradient}
          onChange={(event) => patch({ textGradient: event.target.checked ? { start: '#1e5eff', end: '#0f766e' } : undefined })} /> Use a gradient</label>
        {value.textGradient && <div className="portfolio-colors">{(['start','end'] as const).map((key) =>
          <label className="structure-field" key={key}>{key === 'start' ? 'Start color' : 'End color'}
            <input type="color" value={value.textGradient?.[key]} onChange={(event) =>
              patch({ textGradient: { ...value.textGradient!, [key]: event.target.value } })} />
          </label>)}</div>}
      </details>}
      {kind === 'GROUP' && owner?.kind === 'NAV5' && toggle('menuFooter', 'Place at the bottom of the menu')}
      {kind === 'CARD3' && <>
        <Numeric label="Overlay shade (%)" min={0} max={100} value={value.overlayShade ?? 84}
          change={(overlayShade) => patch({ overlayShade })} />
        {toggle('workCursor', 'Show a label beside the pointer')}
        {value.workCursor && text('hoverLabel', 'Pointer label', 18)}
      </>}
      {kind === 'GRID1' && toggle('offsetGrid', 'Offset the second column')}
      {kind === 'HERO3' && toggle('docsLayout', 'Use a documentation hero')}
      {kind === 'GROUP' && <label className="structure-field">Documentation layout
        <select aria-label="Documentation layout" value={value.docsLayout ? 'layout' : value.docsBranch ? 'branch' : value.docsArticle ? 'article' : value.docsCallout ?? ''}
          onChange={(event) => {
            const selected = event.target.value
            patch({ docsLayout: selected === 'layout', docsBranch: selected === 'branch', docsArticle: selected === 'article',
              docsCallout: ['note','tip','important'].includes(selected) ? selected as BuilderContent['docsCallout'] : undefined })
          }}>
          <option value="">Standard group</option><option value="layout">Docs columns</option><option value="branch">Expandable tree branch</option>
          <option value="article">Docs article</option><option value="note">Note callout</option><option value="tip">Tip callout</option><option value="important">Important callout</option>
        </select>
      </label>}
      {kind === 'GROUP' && value.docsBranch && toggle('accordionOpen', 'Open the tree branch by default', true)}
      {['SECTION','GROUP'].includes(kind) && <details className="portfolio-group"><summary>Timeline</summary>
        <label className="structure-field">Timeline layout
          <select aria-label="Timeline layout" value={value.timelineLayout ?? ''}
            onChange={(event) => patch({ timelineLayout: (event.target.value || undefined) as BuilderContent['timelineLayout'] })}>
            <option value="">Standard section</option><option value="alternating">Alternating milestones</option><option value="stacked">Stacked milestones</option>
          </select>
        </label>
        {value.timelineLayout && <>
          <label className="check-control"><input type="checkbox" checked={value.timelineMotion !== false}
            onChange={(event) => patch({ timelineMotion: event.target.checked })} /> Draw the rail as you scroll</label>
          <label className="structure-field">Rail and marker color
            <input type="color" value={value.timelineColor ?? '#5b48aa'} onChange={(event) => patch({ timelineColor: event.target.value })} />
          </label>
          {value.timelineColor && <button type="button" className="inline-action" onClick={() => patch({ timelineColor: undefined })}>Use theme color</button>}
          <Numeric label="Milestone spacing (px)" min={12} max={96} value={value.timelineGap ?? 32} change={(timelineGap) => patch({ timelineGap })} />
          <p className="panel-help">Place Timeline milestones inside this section.</p>
        </>}
      </details>}
      {kind === 'CODE' && <>
        {choice('docsLanguage', 'Code language', ['shell','javascript','typescript','json','text'], 'shell')}
        {text('docsCode', 'Code or command', 12000, true)}
        {toggle('docsCopy', 'Show copy button', true)}
      </>}
      {kind === 'BROWSE7' && <>
        {text('action', 'Search button label')}
        {text('location', 'Search placeholder')}
        {toggle('docsPalettePages', 'Include all pages', true)}
        {toggle('docsShortcut', 'Enable Ctrl or Command + K shortcut', true)}
      </>}
      {kind === 'SIDE9' && <>
        {toggle('docsDrawer', 'Use a drawer at smaller widths', true)}
        {text('action', 'Drawer button label')}
      </>}
      {((kind === 'SIDE9' && value.docsDrawer !== false) || kind === 'SIDE5') && <Numeric label="Collapse at widths up to (px)"
        min={480} max={1200} value={value.docsBreakpoint} placeholder="899" change={(docsBreakpoint) => patch({ docsBreakpoint })} />}
      {kind === 'INFO4' && <label className="structure-field">Release badge
        <select aria-label="Release badge" value={value.docsRelease ?? ''} onChange={(event) =>
          patch({ docsRelease: (event.target.value || undefined) as BuilderContent['docsRelease'] })}>
          <option value="">No badge</option><option value="added">Added</option><option value="changed">Changed</option>
          <option value="fixed">Fixed</option><option value="deprecated">Deprecated</option>
        </select>
      </label>}
      {kind === 'GROUP' && <>
        {toggle('devicePair', 'Overlap device frames')}
        {value.devicePair && <Numeric label="Device overlap (%)" min={0} max={50} value={value.deviceOverlap}
          placeholder="27" change={(deviceOverlap) => patch({ deviceOverlap })} />}
      </>}
      {kind === 'IMG9' && <>
        {choice('deviceFrame', 'Device frame', ['phone','laptop','browser'], 'phone')}
        <label className="structure-field">Frame color
          <input type="color" value={value.deviceFrameColor ?? '#222035'}
            onChange={(event) => patch({ deviceFrameColor: event.target.value })} />
        </label>
      </>}
      {kind === 'IMG4' && <details className="portfolio-group"><summary>Blob colors</summary>
        {([0, 1] as const).map((index) => <label className="structure-field" key={index}>{index === 0 ? 'Start color' : 'End color'}
          <input type="color" value={value.blobColors?.[index] ?? ['#6d4aff','#ff7aa2'][index]} onChange={(event) => {
            const blobColors: [string, string] = value.blobColors ? [...value.blobColors] : ['#6d4aff','#ff7aa2']
            blobColors[index] = event.target.value
            patch({ blobColors })
          }} />
        </label>)}
        {value.blobColors && <button type="button" className="inline-action" onClick={() => patch({ blobColors: undefined })}>Use theme colors</button>}
      </details>}
      {kind === 'INFO13' && <>
        {toggle('explorerDevice', 'Show the selected device beside the list')}
        {value.explorerDevice && <Numeric label="Desktop preview width (%)" min={30} max={65}
          value={value.explorerWidth} placeholder="44" change={(explorerWidth) => patch({ explorerWidth })} />}
      </>}
      {kind === 'GRID1' && toggle('linedGrid', 'Show a border around each item')}
      {kind === 'HERO4' && toggle('restrainedHero', 'Use restrained editorial layout')}
      {kind === 'NAV2' && <>
        {toggle('navHairline', 'Show a thin accent border', true)}
        {toggle('transparentNav', 'Overlay the campaign hero')}
        <Numeric label="Brand space (px)" min={120} max={340} value={value.brandGap ?? 230} change={(brandGap) => patch({ brandGap })} />
        <Input label="Monogram initials" limit={6} value={value.monogram ?? ''} change={(monogram) => patch({ monogram })} />
        {value.monogram?.trim() && <Numeric label="Monogram draw duration (ms)" min={150} max={3000} value={value.monogramDuration ?? 1200}
          change={(monogramDuration) => patch({ monogramDuration })} />}
        <Numeric label="Compact masthead after scrolling (px)" min={0} max={800} placeholder="Off"
          value={value.mastheadShrinkAt} change={(mastheadShrinkAt) => patch({ mastheadShrinkAt })} />
      </>}
      {['INFO1','INFO9','INFO10','INFO16'].includes(kind) && toggle('accordionSingle', 'Keep only one panel open', kind === 'INFO16')}
      {kind === 'INFO10' && text('location', 'Search field label')}
      {kind === 'OVR1' && <>
        {text('action', 'Open button label')}{text('backLabel', 'Close button label', 50)}
        {text('audioUrl', 'Optional audio sample HTTPS URL', 1200)}
        {value.audioUrl && <p>Describe the sample in the paragraph or add a transcript inside the preview.</p>}
        {toggle('mobileSheet', 'Open as a bottom sheet on phones', true)}
        <details className="portfolio-group"><summary>Preview appearance and behavior</summary>
          <Numeric label="Maximum width (px)" min={280} max={1280} value={value.previewWidth ?? 704} change={(previewWidth) => patch({ previewWidth })} />
          {choice('previewPosition', 'Desktop position', ['center','top','bottom'], 'center')}
          <Numeric label="Backdrop darkness (%)" min={0} max={100} value={value.previewBackdrop ?? 72} change={(previewBackdrop) => patch({ previewBackdrop })} />
          <Numeric label="Backdrop blur (px)" min={0} max={24} value={value.previewBlur ?? 8} change={(previewBlur) => patch({ previewBlur })} />
          {toggle('previewDismiss', 'Close when visitors click outside', true)}
          <label className="structure-field">Automatic preview<select value={value.previewTrigger ?? 'button'} onChange={(event) =>
            patch({ previewTrigger: event.target.value === 'interaction' ? 'interaction' : 'button' })}>
            <option value="button">Open using the button</option><option value="interaction">After an interaction with the page</option>
          </select></label>
          {value.previewTrigger === 'interaction' && <label className="structure-field">Automatic preview frequency
            <select value={value.previewFrequency ?? 'page'} onChange={(event) => patch({ previewFrequency: event.target.value === 'session' ? 'session' : 'page' })}>
              <option value="page">Once per page load</option><option value="session">Once per tab</option>
            </select></label>}
        </details>
      </>}
      {kind === 'PRC2' && <>
        {choice('comparisonMode', 'Compare', ['plans', 'products'], 'plans')}
        {text('location', 'Feature column label')}
        {toggle('comparisonSticky', 'Keep comparison labels visible while scrolling', true)}
        {value.comparisonMode === 'products' ? <>
          {text('emptyMessage', 'Empty selection message')}
          <label className="structure-field">Highlight product<select value={value.comparisonProduct ?? ''} onChange={(event) =>
            patch({ comparisonProduct: event.target.value || undefined })}>
            <option value="">No highlight</option>
            {catalogProducts.filter(({ id }) => builder.content[id]?.comparable).map(({ id }) =>
              <option key={id} value={id}>{builder.content[id]?.title || 'New product'}</option>)}
          </select></label>
        </> : <>
        <Lines label="Plan names" value={value.labels ?? []} limit={5} change={(labels) => patch({ labels })} />
        <label className="structure-field">Highlight plan<select value={value.comparisonHighlight ?? -1} onChange={(event) =>
          patch({ comparisonHighlight: Number(event.target.value) })}>
          <option value={-1}>No highlight</option>{(value.labels ?? []).map((label, index) => <option key={index} value={index}>{label || 'Plan ' + (index + 1)}</option>)}
        </select></label>
        <Rows title="Add feature" items={value.comparisonRows ?? []} cap={20} label={(row, index) => row.title || 'Feature ' + (index + 1)}
          fresh={() => ({ group: '', title: 'New feature', values: [] })} change={(updateRows) => patch({ comparisonRows: updateRows(value.comparisonRows ?? []) })}>
          {(row, write) => <>
            <Input label="Feature name" limit={100} value={row.title} change={(title) => write((item) => ({ ...item, title }))} />
            <Input label="Group heading" limit={80} value={row.group} change={(group) => write((item) => ({ ...item, group }))} />
            {(value.labels ?? []).map((plan, index) => <Input key={index} label={plan || 'Plan ' + (index + 1)} limit={100}
              value={row.values[index] ?? ''} change={(next) => write((item) => ({ ...item,
                values: (value.labels ?? []).map((_, at) => at === index ? next : item.values[at] ?? '') }))} />)}
          </>}
        </Rows>
        </>}
      </>}
      {kind === 'INFO8' && <>
        <label className="structure-field">End date and time (UTC)
          <input type="datetime-local" step="1" min="1970-01-01T00:00" max="9999-12-31T23:59"
            value={value.countdownEnd ? new Date(value.countdownEnd).toISOString().slice(0, 19) : ''}
            onChange={(event) => {
              const date = new Date(event.target.value + 'Z')
              patch({ countdownEnd: Number.isFinite(date.valueOf()) ? date.toISOString() : undefined })
            }} />
        </label>
        {text('success', 'Message when countdown ends')}
        {text('emptyMessage', 'Message when no date is set')}
      </>}
      {productHero && !value.productRef && <Numeric label="Price (in cents)" min={0} max={99999999}
        value={value.priceCents} change={(priceCents) => patch({ priceCents })} />}
      {kind === 'HERO2' && toggle('heroCutout', 'Show an isolated product above the background')}
      {kind === 'GRID10' && <>
        {toggle('pinnedStory', 'Pin a product image beside the story')}
        {value.pinnedStory && <>
          <p className="panel-help">Place an Image inside this section, followed by one Group per story step.</p>
          <Numeric label="Pin at viewport width (px)" min={640} max={1400} value={value.storyBreakpoint}
            placeholder="980" change={(storyBreakpoint) => patch({ storyBreakpoint })} />
          <Numeric label="Pinned image top offset (px)" min={0} max={180} value={value.storyOffset}
            placeholder="100" change={(storyOffset) => patch({ storyOffset })} />
        </>}
      </>}
      {kind === 'BROWSE8' && !(parentProduct && isStoreProduct(parentProduct.kind, builder.content[parentProduct.id])) && <>
        {toggle('finishGallery', 'Show a standalone image for each finish')}
        {value.finishGallery && <>
          <p className="panel-help">Add an Image inside this element for each finish. Use each image’s title as the swatch label.</p>
          <Numeric label="Starting finish position" min={1} max={16} value={value.finishStart}
            placeholder="1" change={(finishStart) => patch({ finishStart })} />
        </>}
      </>}
      {kind === 'IMG5' && owner?.kind === 'BROWSE8' && builder.content[owner.id]?.finishGallery && <>
        <label className="structure-field">Swatch color<input type="color" value={value.finishColor ?? '#8694aa'}
          onChange={(event) => patch({ finishColor: event.target.value })} /></label>
        {choice('finishFilter', 'Finish preview tint', ['original','silver','warm'], 'original')}
        {toggle('finishUnavailable', 'Mark this finish unavailable')}
      </>}
      {productHero && <>
        {toggle('stageBrowser', 'Frame the image as a browser window')}
        {value.stageBrowser && <Input label="Browser frame label" value={value.browserLabel ?? ''} limit={80}
          change={(browserLabel) => patch({ browserLabel })} />}
      </>}
      {kind === 'INFO20' && <>
        {choice('chartType', 'Chart type', ['bars','line'], 'bars')}
        {text('figureSuffix', 'Value suffix', 16)}
        <Rows title="Add chart point" items={value.chartPoints ?? []} cap={12} fresh={() => ({ label: 'New point', value: 0 })}
          label={(item, index) => item.label.trim() || 'Point ' + (index + 1)}
          change={(edit) => patch({ chartPoints: edit(value.chartPoints ?? []) })}>
          {(item, write) => <>
            <Input label="Point label" value={item.label} limit={32} change={(label) => write((row) => ({ ...row, label }))} />
            <Numeric label="Point value" min={0} max={999999} step={0.1} value={item.value}
              change={(next) => write((row) => ({ ...row, value: next ?? 0 }))} />
          </>}
        </Rows>
        <label className="structure-field">Chart color
          <input type="color" value={value.gradientStart ?? '#5b5bf7'} onChange={(event) => patch({ gradientStart: event.target.value })} />
        </label>
        <button type="button" className="inline-action" onClick={() => patch({ gradientStart: undefined })}>Use page color</button>
      </>}
      {kind === 'INFO16' && <Numeric label="First step number" min={1} max={99} value={value.numberedFrom ?? 1}
        change={(numberedFrom) => patch({ numberedFrom })} />}
      {kind === 'UTL1' && text('text', 'Current breadcrumb label')}
      {(kind === 'FAQ' || kind === 'INFO13ITEM') && (() => {
        const byId = new Map(builder.insertedElements.map((item) => [item.id, item]))
        const group = accordionOwner(node, byId)
        const rows = group ? builder.insertedElements.filter((item) =>
          !builder.elementEdits[item.id]?.removed && accordionOwner(item, byId)?.id === group.id) : []
        const open = rows.find((item) => builder.content[item.id]?.accordionOpen)?.id ??
          (group?.kind === 'INFO13' ? defaultImageAccordionRow(group.id, rows, builder.content) : undefined)
        return <label className="check-control">
          <input type="checkbox" checked={group?.kind === 'INFO13' ? open === id : !!value.accordionOpen} onChange={(event) => {
            const accordionOpen = event.target.checked
            const onlyOne = group && (group.kind === 'INFO13' || (builder.content[group.id]?.accordionSingle ?? group.kind === 'INFO16'))
            if (!accordionOpen || !onlyOne || !group) { patch({ accordionOpen }); return }
            update((current) => {
              const content = { ...current.content }
              for (const member of rows) content[member.id] = { ...content[member.id], accordionOpen: member.id === id }
              return { ...current, content }
            })
          }} /> Open by default
        </label>
      })()}
      {kind === 'CARD9' && <details className="portfolio-group"><summary>Article details</summary>
        <label className="structure-field">Publication date<input type="date" value={value.publishedOn ?? ''}
          onChange={(event) => patch({ publishedOn: event.target.value })} /></label>
        <Input label="Author" limit={160} value={value.author ?? ''} change={(author) => patch({ author })} />
        <Input label="Reading time" limit={160} value={value.readingTime ?? ''} change={(readingTime) => patch({ readingTime })} />
        <ImageFields label="Author photo" value={value.avatar ?? { alt: '', position: 50 }} error={props.notice} change={(next) =>
          patch({ avatar: { alt: '', position: 50, ...value.avatar, ...next } })} />
      </details>}
      {kind === 'BG6' && <Numeric label="Grain intensity (%)" min={0} max={100} value={value.intensity ?? 25} change={(intensity) => patch({ intensity })} />}
      {kind === 'CARD7' && <>
        {text('price', 'Price or session length')}
        {toggle('featuredPlan', 'Feature this plan')}
        {value.featuredPlan && text('featuredLabel', 'Featured plan badge', 48)}
      </>}
      {kind === 'TST9' && <>
        {toggle('example', 'Mark as a sample case story', true)}
        {text('caseMetric', 'Highlighted result', 80)}
        {text('caseChallenge', 'Starting point', 600, true)}
        {text('caseApproach', 'Approach', 600, true)}
        {text('caseResult', 'Change', 600, true)}
      </>}
      {kind === 'BTN7' && <>
        {toggle('mobileOnly', 'Show on phones only')}
        {choice('floatingSide', 'Screen edge', ['left','right'], 'right')}
        <Numeric label="Distance from bottom (px)" min={8} max={96} value={value.floatingOffset ?? 16}
          change={(floatingOffset) => patch({ floatingOffset })} />
      </>}
      {kind === 'NAV1' && toggle('glassOnScroll', 'Use glass surface after scrolling')}
      {kind === 'HERO9' && <details className="portfolio-group"><summary>Form glass appearance</summary>
        <Numeric label="Surface opacity (%)" min={70} max={100} value={value.leadOpacity ?? 88} change={(leadOpacity) => patch({ leadOpacity })} />
        <Numeric label="Background blur (px)" min={0} max={24} value={value.leadBlur ?? 14} change={(leadBlur) => patch({ leadBlur })} />
        <Numeric label="Border glow (%)" min={0} max={100} value={value.leadGlow ?? 58} change={(leadGlow) => patch({ leadGlow })} />
      </details>}
      {kind === 'IMG3' && <>
        {toggle('archOutline', 'Show offset outline', true)}
        {value.archOutline !== false && <Numeric label="Outline offset (px)" min={0} max={18} value={value.archOffset ?? 7}
          change={(archOffset) => patch({ archOffset })} />}
      </>}
      {kind === 'CARD4' && text('price', 'Price or offer label')}
      {kind === 'UTL8' && <details className="portfolio-group"><summary>Download attachment</summary>
        {value.downloadFile ? <>
          <Input label="File name" value={value.downloadFile.name.replace(/\.(md|txt)$/, '')} limit={70} change={(name) => {
            const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
            patch({ downloadFile: { ...value.downloadFile!, name: (base || 'guide') + (value.downloadFile!.name.endsWith('.md') ? '.md' : '.txt') } })
          }} />
          <label className="structure-field">File format<select value={value.downloadFile.name.split('.').at(-1)}
            onChange={(event) => patch({ downloadFile: { ...value.downloadFile!, name: value.downloadFile!.name.replace(/\.(md|txt)$/, '.' + event.target.value) } })}>
            <option value="txt">Plain text (.txt)</option><option value="md">Markdown (.md)</option>
          </select></label>
          <Input label="File contents" value={value.downloadFile.text} limit={32000} lines
            change={(text) => patch({ downloadFile: { ...value.downloadFile!, text } })} />
          <button type="button" className="inline-action" onClick={() => patch({ downloadFile: undefined })}>Remove attachment</button>
        </> : <button type="button" className="inline-action" onClick={() => patch({ downloadFile: { name: 'guide.txt', text: 'Replace this text with your guide.' } })}>Create a text attachment</button>}
        <label className="structure-field">Import a text or Markdown file<input type="file" accept=".txt,.md" onChange={async (event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          const extension = /\.(txt|md)$/i.exec(file.name)?.[1].toLowerCase()
          if (!extension || file.size > 128000) { props.notice('Choose a .txt or .md file up to 128 KB.'); return }
          try {
            const text = await file.text()
            if (text.length > 32000 || text.includes('\0')) { props.notice('Choose a text file up to 32,000 characters.'); return }
            const name = file.name.slice(0, -(extension.length + 1)).toLowerCase().replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '').slice(0, 70)
            update((current) => current.insertedElements.some((item) => item.id === id) ? {
              ...current, content: { ...current.content, [id]: { ...current.content[id], downloadFile: { name: (name || 'guide') + '.' + extension, text } } },
            } : current)
          } catch { props.notice('The attachment could not be read.') }
        }} /></label>
        <p className="panel-help">The attachment downloads from the exported site.</p>
      </details>}
      {kind === 'TST1' && <>
        {toggle('example', 'Mark as a sample testimonial')}
        {toggle('reviewGlass', 'Use a glass review card', true)}
        <label className="structure-field">Review placement<select value={value.reviewRaised === undefined ? 'auto' : String(value.reviewRaised)}
          onChange={(event) => patch({ reviewRaised: event.target.value === 'auto' ? undefined : event.target.value === 'true' })}>
          <option value="auto">Raise the middle card</option><option value="true">Raised</option><option value="false">Level</option>
        </select></label>
        <Numeric label="Star rating" min={0} max={5} value={value.figure} change={(figure) => patch({ figure })} />
      </>}
      {kind === 'CAR6' && <>
        {toggle('example', 'Show the sample label')}{toggle('fadeEdges', 'Fade the edges', true)}
        {toggle('secondMarqueeRow', 'Add a second row moving the other way')}
      </>}
      {canBindProduct && (catalogProducts.length > 0 || value.productRef) && <label className="structure-field">Catalog product source
        <select aria-label="Catalog product source" value={value.productRef ?? imageLink?.id ?? ''} onChange={(event) => bindProduct(event.target.value || undefined)}>
          <option value="">Use local content</option>
          {value.productRef && !catalogProducts.some((item) => item.id === value.productRef) &&
            <option value={value.productRef}>Source unavailable</option>}
          {catalogProducts.map((item) => <option key={item.id} value={item.id}>{builder.content[item.id]?.title || 'Product'}</option>)}
        </select>
      </label>}
      {kind === 'CARD1' && linkedProduct && <>
        <p className="panel-help">Linked edits update the catalog product. Use a local value to edit just this card.</p>
        <label className="check-control"><input type="checkbox" checked={!!value.localProductTitle}
          onChange={(event) => patchContent(id, { localProductTitle: event.target.checked, title: value.title })} /> Use a local title</label>
        <label className="check-control"><input type="checkbox" checked={!!value.localProductText}
          onChange={(event) => patchContent(id, { localProductText: event.target.checked, text: value.text })} /> Use a local description</label>
        <label className="check-control"><input type="checkbox" checked={!!value.localProductPhoto}
          onChange={(event) => patchContent(id, { localProductPhoto: event.target.checked, media: value.media,
            sample: value.sample, usePlaceholder: value.usePlaceholder })} /> Use a local photo</label>
      </>}
      {kind === 'IMG5' && imageLink && <label className="structure-field">Product photo slot
        <select aria-label="Product photo slot" value={imageLink.slot} onChange={(event) =>
          patchContent(id, { productRef: imageLink.id, productImage: event.target.value === 'alternate' ? 'alternate' : 'primary', useProductImage: true })}>
          <option value="primary">Primary photo</option><option value="alternate">Alternate photo</option>
        </select>
      </label>}
      {kind === 'TEXT3' && <>
        {summarySource && <label className="structure-field">File details to show
          <select aria-label="File details to show" value={value.downloadSummary} onChange={(event) =>
            patch({ downloadSummary: event.target.value === 'contents' ? 'contents' : 'overview', useProductSummary: true })}>
            <option value="overview">Featured overview</option><option value="contents">Full contents</option>
          </select>
        </label>}
        {summarySource && <label className="check-control"><input type="checkbox" checked={useLinkedSummary}
          onChange={(event) => patch({ useProductSummary: event.target.checked,
            details: event.target.checked ? value.details : summaryItems })} /> Follow the product's file details</label>}
        {useLinkedSummary ? <p className="panel-help">Edit the file details on the product card.</p>
          : <Lines label="Checklist items" value={value.details ?? []} limit={16} change={(details) => patch({ details })} />}
      </>}
      {kind === 'STEP' && <Numeric label="Step number override" min={1} max={99} value={value.figure} change={(figure) => patch({ figure })} />}
      {kind === 'INFO18' && <>
        {toggle('roadmapDrag', 'Drag the roadmap with a mouse', true)}
        {toggle('roadmapControls', 'Show roadmap arrows', true)}
      </>}
      {kind === 'STEP' && (owner?.kind === 'INFO18' || value.roadmapStatus) && <>
        {choice('roadmapStatus', 'Phase status', ['planned','active','complete'], 'planned')}
        {text('roadmapStatusLabel', 'Custom status label', 60)}
        {text('location', 'Phase label or date', 80)}
      </>}
      {kind === 'CARD12' && <>
        <Numeric label="Teaser blur (px)" min={0} max={24} value={value.teaserBlur}
          change={(teaserBlur) => patch({ teaserBlur })} />
        {!!value.teaserBlur && toggle('teaserReveal', 'Let visitors reveal the preview')}
      </>}
      {kind === 'INFO3' && text('figureSuffix', 'Suffix (e.g. % or +)', 8)}
      {nav && <>{toggle('autoNavigation', 'Include pages from the navigation list', kind !== 'NAV6')}
        {toggle('useStudioName', 'Use linked site name', true)}
        {value.useStudioName === false ? text('action', 'Brand label') : <Input label="Shared site name" value={props.siteName} change={props.rename} limit={100} />}
        <label className="structure-field">Sidebar placement<select value={opt?.navbar?.drawerSide ?? 'right'} onChange={(event) =>
          patchOptions(id, { navbar: { ...opt?.navbar, drawerSide: event.target.value as 'left' | 'right' } })}>
          <option value="left">Left</option><option value="right">Right</option>
        </select></label>
      </>}
      {(kind === 'HEAD1' || kind === 'HEAD4') && <label className="structure-field">Heading level<select value={value.pageHeading ? '1' : value.heading ?? 2}
        onChange={(event) => patch({ pageHeading: event.target.value === '1', heading: event.target.value === '1' ? undefined : Number(event.target.value) })}>
        <option value="1">H1 · Page title</option>{[2,3,4,5,6].map((level) => <option key={level} value={level}>H{level}</option>)}
      </select></label>}
      {button && <label className="structure-field">Store button
        <select aria-label="Store button" value={value.appStore ?? ''} onChange={(event) => {
          const appStore = event.target.value as BuilderContent['appStore'] | ''
          patch({ appStore: appStore || undefined })
        }}>
          <option value="">Standard button</option><option value="ios">App Store</option><option value="android">Google Play</option>
        </select>
      </label>}
      {value.appStore && button && text('url', 'Override store URL (HTTPS)', 1000)}
      {!value.appStore && (button || card || ['PRC1','PRC5','IMG5','OVR9','INFO9'].includes(kind)) && <details className="portfolio-group"><summary>Link destination</summary>
        {!button && text('action', 'Link label')}
        {kind.startsWith('BTN') && phoneFields}
        {!(value.useSitePhone || value.phone) && <>
        <label className="structure-field">Destination page<select value={value.destinationPage ?? ''} onChange={(event) =>
          patch({ destinationPage: event.target.value || undefined, url: event.target.value ? '' : value.url })}>
          <option value="">Use link or section below</option>{props.pages.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label className="structure-field">Destination element<select value={anchors.some(({ id }) => value.url === '#' + id || value.url === '#' + builder.elementEdits[id]?.anchor) ? value.url : ''}
          onChange={(event) => patch({ url: event.target.value || undefined, destinationPage: undefined })}>
          <option value="">Choose an element</option>{anchors.map(({ id, label }) =>
            <option key={id} value={'#' + (builder.elementEdits[id]?.anchor || id)}>{label}</option>)}
        </select></label>
        {text('url', 'HTTPS link or section anchor', 1200)}
        {button && (owner?.kind === 'NAV5' || owner?.kind === 'NAV7' || Boolean(value.activeLink) || Boolean(value.activeOnPages?.length)) && <>
          {toggle('activeLink', 'Highlight on destination page')}
          {props.pages.length > 1 && <details className="portfolio-group"><summary>Highlight on related pages</summary>
            {props.pages.map(({ id: related, title }) => <label key={related} className="check-control">
              <input type="checkbox" checked={value.activeOnPages?.includes(related) ?? false}
                onChange={(event) => patch({ activeOnPages: event.target.checked
                  ? [...(value.activeOnPages ?? []), related] : value.activeOnPages?.filter((entry) => entry !== related) })} /> {title}
            </label>)}
          </details>}
        </>}
        {(button || (card && value.digitalProduct)) && <label className="structure-field">Open a details dialog<select value={value.dialogTarget ?? ''} onChange={(event) =>
          patch({ dialogTarget: event.target.value || undefined, url: undefined, destinationPage: undefined })}>
          <option value="">No dialog</option>{builder.insertedElements.filter((node) => node.page === props.page.id &&
            (node.kind === 'OVR1' || (kindIn(cardKinds, node.kind) && builder.content[node.id]?.body && !builder.content[node.id]?.url && !builder.content[node.id]?.destinationPage)))
            .map((node) => <option key={node.id} value={node.id}>{combinationName(node, builder)}</option>)}
        </select></label>}
        </>}
      </details>}
      {kind === 'HERO5' && <>
        <label className="structure-field">Bundled background video
          <select value={value.candleFilm ? 'candle' : value.campaignFilm ? 'campaign' : ''}
            onChange={(event) => patch({ candleFilm: event.target.value === 'candle', campaignFilm: event.target.value === 'campaign' })}>
            <option value="">None</option><option value="candle">Candlelit dining</option><option value="campaign">Fashion campaign</option>
          </select>
        </label>
        {text('videoUrl', 'HTTPS campaign video', 1200)}
        {toggle('campaignAutoplay', 'Play the muted campaign automatically', true)}
        <Numeric label="Campaign height (% of viewport)" min={45} max={100} value={value.heroHeight ?? 86} change={(heroHeight) => patch({ heroHeight })} />
        <Numeric label="Campaign overlay (%)" min={0} max={100} value={value.overlayShade ?? 56} change={(overlayShade) => patch({ overlayShade })} />
        <details className="portfolio-group"><summary>Campaign crop by device</summary>
          <Numeric label="Desktop horizontal focus (%)" min={0} max={100} value={value.campaignFocalX ?? 50} change={(campaignFocalX) => patch({ campaignFocalX })} />
          <Numeric label="Tablet horizontal focus (%)" min={0} max={100} value={value.campaignTabletFocalX}
            placeholder={String(value.campaignFocalX ?? 50)} change={(campaignTabletFocalX) => patch({ campaignTabletFocalX })} />
          <Numeric label="Phone horizontal focus (%)" min={0} max={100} value={value.campaignPhoneFocalX}
            placeholder={String(value.campaignFocalX ?? 50)} change={(campaignPhoneFocalX) => patch({ campaignPhoneFocalX })} />
        </details>
        <label className="check-control"><input type="checkbox" checked={opt?.loop !== false} onChange={(event) =>
          patchOptions(id, { loop: event.target.checked })} /> Loop the campaign video</label>
      </>}
      {kind === 'GRID8' && <>
        {toggle('panelReveal', 'Reveal descriptions on hover or focus', true)}
        <Numeric label="Collection panel height (px)" min={240} max={760} value={value.panelHeight ?? 490} change={(panelHeight) => patch({ panelHeight })} />
        <Numeric label="Expanded panel width multiplier" min={1} max={4} value={value.panelExpand ?? 2} change={(panelExpand) => patch({ panelExpand })} />
      </>}
      {kind === 'GRID6' && <Numeric label="Target photo row height (px)" min={140} max={420} value={value.galleryRowHeight ?? 245}
        change={(galleryRowHeight) => patch({ galleryRowHeight })} />}
      {kind === 'HOTSPOT' && <>
        <Numeric label="Marker number" min={1} max={99} value={value.figure} change={(figure) => patch({ figure })} />
        {text('action', 'Item link label', 80)}
      </>}
      {(kind === 'IMG5' || productHero) && <label className="structure-field">Sample dashboard image
        <select value="" onChange={(event) => {
          const variant = event.target.value as keyof typeof saasArtwork
          const screenshot = saasArtwork[variant]
          if (screenshot) patch({ media: { image: screenshot, alt: 'Example workspace ' + variant.replace('saas-', ''), position: 50 },
            sample: undefined, usePlaceholder: false })
        }}><option value="">Choose a dashboard screenshot</option>{Object.keys(saasArtwork).map((key) =>
          <option key={key} value={key}>{key.replace('saas-', '')}</option>)}</select>
      </label>}
      {(kind === 'IMG5' || kind === 'HERO2' || video) && <button type="button" className="inline-action"
        onClick={() => patch({ media: { image: launchArtwork, alt: 'Graphite portable speaker with a woven front grille', position: 50 }, usePlaceholder: false, sample: undefined })}>Use the sample speaker image</button>}
      {kind === 'CARD4' && owner?.kind === 'PAGE2' && <label className="structure-field">Documentation thumbnail
        <select aria-label="Documentation thumbnail" value="" onChange={(event) => {
          const data = docsThumbnails[event.target.value as keyof typeof docsThumbnails]
          if (data) patch({ media: { image: { data, width: 840, height: 475 }, alt: '', position: 50 }, usePlaceholder: false, sample: undefined, cardMedia: true })
        }}>
          <option value="">Choose a sample thumbnail</option>
          <option value="home">Home</option><option value="features">Features</option>
          <option value="docs">Documentation</option><option value="changelog">Changelog</option>
        </select>
      </label>}
      {kind === 'CARD12' && <label className="structure-field">Waitlist teaser artwork
        <select aria-label="Waitlist teaser artwork" value="" onChange={(event) => {
          const name = event.target.value as keyof typeof waitlistArtwork
          const data = waitlistArtwork[name]
          if (data) patch({ media: { image: { data, width: 800, height: 480 }, alt: 'Sample workspace ' + name, position: 50 },
            usePlaceholder: false, sample: undefined, cardMedia: true })
        }}>
          <option value="">Choose a sample preview</option>
          <option value="inbox">Inbox</option><option value="board">Board</option><option value="brief">Brief</option>
        </select>
      </label>}
      {(image || card || video || productHero || kind === 'TST1' || kind === 'HERO2' || kind === 'HERO5') && <>
        <label className="structure-field">Food Truck sample photograph
          <select value="" onChange={(event) => {
            const media = truckArtwork[event.target.value as keyof typeof truckArtwork]
            if (media) patch({ media, sample: undefined, usePlaceholder: false, ...(card ? { cardMedia: true } : {}) })
          }}>
            <option value="">Choose a sample photo</option>
            <option value="burger">Smash burger cut-out</option><option value="burgerAngle">Smash burger overhead</option><option value="wrap">Chicken wrap</option>
            <option value="fries">Loaded fries</option><option value="drink">Lime soda</option><option value="truck">Food truck</option>
          </select>
        </label>
        <label className="structure-field">Hotel and Resort sample photograph
          <select value="" onChange={(event) => {
            const media = resortArtwork[event.target.value as keyof typeof resortArtwork]
            if (media) patch({ media, sample: undefined, usePlaceholder: false, ...(card ? { cardMedia: true } : {}) })
          }}>
            <option value="">Choose a sample photo</option>
            <option value="coast">Coastal lodge</option><option value="pool">Clifftop pool</option>
            <option value="trails">Coastal trail</option><option value="king">King room</option><option value="suite">Family suite</option>
          </select>
        </label>
        <label className="structure-field">Fine Dining sample photograph
          <select value="" onChange={(event) => {
            const media = diningArtwork[event.target.value as keyof typeof diningArtwork]
            if (media) patch({ media, sample: undefined, usePlaceholder: false, ...(card ? { cardMedia: true } : {}) })
          }}>
            <option value="">Choose a sample photo</option>
            <option value="candlelight">Candlelit table</option><option value="chef">Chef portrait</option>
            <option value="room">Main dining room</option><option value="privateRoom">Private dining room</option>
          </select>
        </label>
        <label className="structure-field">Restaurant sample photograph
          <select aria-label="Restaurant sample photograph" value="" onChange={(event) => {
            const media = restaurantArtwork[event.target.value as keyof typeof restaurantArtwork]
            if (media) patch({ media, sample: undefined, usePlaceholder: false, ...(card ? { cardMedia: true } : {}) })
          }}>
            <option value="">Choose a sample photo</option>
            <option value="dish">Mushroom and sage gnocchi</option><option value="room">Dining room</option><option value="prep">Sourdough worktable</option>
            <option value="espresso">Espresso by the window</option><option value="table">A table for two</option>
          </select>
        </label>
        <label className="structure-field">Bakery sample photograph
          <select aria-label="Bakery sample photograph" value="" onChange={(event) => {
            const media = bakeryArtwork[event.target.value as keyof typeof bakeryArtwork]
            if (media) patch({ media, sample: undefined, usePlaceholder: false, ...(card ? { cardMedia: true } : {}) })
          }}>
            <option value="">Choose a sample photo</option>
            <option value="sourdough">Country sourdough</option><option value="pastry">Butter croissants</option>
            <option value="cake">Strawberry cake</option><option value="celebration">Chocolate celebration cake</option>
            <option value="lemon">Lemon buttercream cake</option>
          </select>
        </label>
        <label className="structure-field">Sample or placeholder<select value={media.image ? 'upload' : value.usePlaceholder ? 'placeholder' : value.sample ?? 'none'}
          onChange={(event) => {
            const sample = Object.hasOwn(builderSamples, event.target.value) ? event.target.value as BuilderContent['sample'] : undefined
            patch({ sample, usePlaceholder: event.target.value === 'placeholder', media: { alt: sample ? 'Sample ' + sample.replaceAll('-', ' ') : '', position: 50 } })
          }}>
          {media.image && <option value="upload">Uploaded image</option>}
          <option value="none">No image</option><option value="placeholder">Placeholder</option>
          {Object.keys(builderSamples).map((sample) => <option key={sample} value={sample}>{sample.replaceAll('-', ' ')}</option>)}
        </select></label>
        <ImageFields label={kind === 'IMG7' ? 'Before image' : kind === 'IMG9' ? 'Screen image' : kind === 'TST1' ? 'Reviewer photo' : kind === 'HERO2' ? 'Hero photo' : kind === 'HERO5' ? 'Campaign poster' : 'Image'}
          value={media} decorative={value.imageDecorative} error={props.notice} external={image || card ? { url: value.externalImageUrl, change: (externalImageUrl) => patch({ externalImageUrl }) } : undefined}
          change={(changes) => {
          if (kind === 'CARD1') patch({
            media: { ...media, ...changes },
            ...('image' in changes ? { usePlaceholder: !changes.image, sample: undefined } : {}),
          })
          else patchContent(id, (previous) => ({
            media: { alt: '', position: 50, ...previous.media, ...changes },
            ...('image' in changes ? { usePlaceholder: !changes.image, sample: undefined } : {}),
          }))
        }} />
        <label className="check-control"><input type="checkbox" checked={value.imageDecorative ?? false}
          onChange={(event) => patch({ imageDecorative: event.target.checked })} /> This image is decorative</label>
        {toggle('eager', 'Load immediately (above the fold)')}
        {image && <Numeric label="Photo tilt (degrees)" min={-20} max={20} value={value.mediaTilt ?? 0}
          change={(mediaTilt) => patch({ mediaTilt })} />}
        {['IMG1','IMG2','IMG3','IMG5','IMG6','IMG8'].includes(kind) && <details className="portfolio-group">
          <summary>Alternate photo</summary>
          {toggle('imageSwap', 'Show a second photo on hover or keyboard focus')}
          {value.imageSwap && <>
            <ImageFields label="Alternate photo" value={comparison} error={props.notice}
              change={(next) => patch({ compareMedia: { ...comparison, ...next } })} />
            <Numeric label="Crossfade duration (ms)" min={0} max={2000} value={value.imageSwapDuration ?? 260}
              change={(imageSwapDuration) => patch({ imageSwapDuration })} />
          </>}
        </details>}
        {kind === 'IMG8' && <label className="check-control"><input type="checkbox" checked={!!value.hoverCaption}
          onChange={(event) => patch({ hoverCaption: event.target.checked })} /> Reveal caption on hover or keyboard focus</label>}
        {image && !['IMG4','IMG7','IMG8','IMG9','IMG10'].includes(kind) && toggle('lightbox', 'Open image in a lightbox')}
        {card && toggle('cardMedia', 'Show image', true)}
      </>}
      {(image || card || kind === 'INFO3' || kind === 'PRC1') && text('category', 'Category')}
      {(card || quote || kind === 'INFO4') && text('location', kind === 'INFO4' ? 'Date or range' : kind === 'CARD6' ? 'Role or job title' : 'Attribution or date')}
      {(card || kind === 'INFO4' || kind === 'PRC1' || kind === 'PRC5') && <Lines label="Details" value={value.details ?? []} limit={16} change={(details) => patch({ details })} />}
      {card && toggle('cardDetails', 'Show the detail list', true)}
      {card && text('body', 'Details dialog content', 1200, true)}
      {kind === 'CARD12' && toggle('digitalProduct', 'Sell a digital item')}
      {kind === 'CARD12' && value.digitalProduct && <>
        <Lines label="File formats" value={value.formats ?? []} limit={8} change={(formats) => patch({ formats: formats.map((format) => format.slice(0, 24)) })} />
        {text('fileSizeLabel', 'File size', 48)}
      </>}
      {isStoreProduct(kind, value) && <>
        {kind === 'CARD5' && toggle('requestOnly', 'Use a request link instead of cart controls')}
        {kind === 'CARD5' && value.requestOnly && requestFields.length > 0 && <label className="structure-field">Fill a field with the product name
          <select value={requestFields.some(({ id }) => id === value.requestField) ? value.requestField : ''}
            onChange={(event) => patch({ requestField: event.target.value || undefined })}>
            <option value="">Leave the form blank</option>
            {requestFields.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}
          </select>
        </label>}
        <label className="structure-field">Catalog product<select value={value.productRef ?? ''}
          onChange={(event) => patchContent(id, { productRef: event.target.value || undefined })}>
          <option value="">This is a catalog product</option>
          {catalogProducts
            .map((item) => <option key={item.id} value={item.id}>{builder.content[item.id]?.title || 'Product'}</option>)}
        </select></label>
        {linkedProduct && <p>Product edits also update its other cards.</p>}
        <Numeric label="Price" min={0} max={999999.99} step={0.01}
          value={(value.priceCents ?? 0) / 100} change={(next) => patch({ priceCents: Math.round((next ?? 0) * 100) })} />
        <Numeric label="Previous price" min={0} max={999999.99} step={0.01}
          value={value.oldPriceCents === undefined ? undefined : value.oldPriceCents / 100}
          change={(next) => patch({ oldPriceCents: next === undefined ? undefined : Math.round(next * 100) })} />
        {text('productBadge', 'Product badge', 48)}{toggle('wishlisting', 'Show save button')}
        {toggle('productDetail', 'Show product options and quantity')}
        {value.productDetail && toggle('productModal', 'Open as a product dialog')}
        <ImageFields label="Alternate product photo" value={comparison} error={props.notice}
          change={(next) => patch({ compareMedia: { ...comparison, ...next } })} />
        <label className="structure-field">Sample alternate product photo
          <select value="" onChange={(event) => {
            const compareMedia = truckArtwork[event.target.value as 'burger' | 'burgerAngle']
            if (compareMedia) patch({ compareMedia, imageSwap: true })
          }}>
            <option value="">Choose a sample photo</option><option value="burger">Smash burger cut-out</option>
            <option value="burgerAngle">Smash burger overhead</option>
          </select>
        </label>
      </>}
      {kind === 'IMG5' && imageLink && <label className="check-control"><input type="checkbox" checked={!!imageFromProduct}
        onChange={(event) => patchContent(id, { productRef: imageLink.id, productImage: imageLink.slot,
          useProductImage: event.target.checked, media: value.media, usePlaceholder: value.usePlaceholder })} />
        Use the {imageLink.slot} product photo</label>}
      {kind === 'CARD5' && !value.productRef && <details className="portfolio-group"><summary>Specifications and comparison</summary>
        {toggle('comparable', 'Include in product comparison')}
        <Rows<NonNullable<BuilderContent['productSpecs']>[number]> title="Add specification" items={value.productSpecs ?? []} cap={16}
          label={(spec) => spec.label || 'Specification'} fresh={() => ({ label: 'New specification', value: '' })}
          change={(updateRows) => patch({ productSpecs: updateRows(value.productSpecs ?? []) })}>
          {(spec, write) => <>
            <Input label="Specification name" limit={48} value={spec.label} change={(label) => write((item) => ({ ...item, label }))} />
            <Input label="Specification value" limit={96} value={spec.value} change={(value) => write((item) => ({ ...item, value }))} />
            <Input label="Comparison group" limit={80} value={spec.group ?? ''} change={(group) => write((item) => ({ ...item, group }))} />
          </>}
        </Rows>
      </details>}
      {button && (value.compareLink || builder.insertedElements.some((item) => builder.content[item.id]?.comparisonMode === 'products')) &&
        toggle('compareLink', 'Show the comparison selection count')}
      {(isStoreProduct(kind, value) || (kind === 'BROWSE8' && !value.finishGallery)) && <details className="portfolio-group"><summary>Product options</summary>
        {optionGroups.map((group, groupIndex) => {
          const changeGroup = (next: typeof group) => patch({ productOptionGroups: optionGroups.map((item, i) => i === groupIndex ? next : item) })
          return <fieldset className="portfolio-group" key={groupIndex}>
            <legend>Option group {groupIndex + 1}</legend>
            <Input label="Group name" limit={48} value={group.title} change={(title) => changeGroup({ ...group, title })} />
            {group.choices.map((option, index) => {
              const change = (next: typeof option) => changeGroup({ ...group, choices: group.choices.map((item, i) => i === index ? next : item) })
              return <div className="structure-field" key={index}>
                <Input label={`Option ${index + 1}`} limit={48} value={option.label} change={(label) => change({ ...option, label })} />
                <label className="check-control"><input type="checkbox" checked={!!option.color} onChange={(event) => change({ ...option, color: event.target.checked ? '#2540d9' : undefined })} /> Use a color swatch</label>
                {option.color && <input type="color" aria-label={`Option ${index + 1} color`} value={option.color} onChange={(event) => change({ ...option, color: event.target.value })} />}
                <label className="check-control"><input type="checkbox" checked={!!option.unavailable} onChange={(event) => change({ ...option, unavailable: event.target.checked })} /> Unavailable</label>
                {kind === 'CARD5' && !value.productRef && groupIndex === 0 &&
                  <Numeric label="Option price" min={0} max={999999.99} step={0.01}
                    value={option.priceCents === undefined ? undefined : option.priceCents / 100}
                    change={(next) => change({ ...option, priceCents: next === undefined ? undefined : Math.round(next * 100) })} />}
                <button className="inline-action" type="button" onClick={() => changeGroup({ ...group, choices: group.choices.filter((_, i) => i !== index) })}>Remove option</button>
              </div>
            })}
            <button className="inline-action" type="button" disabled={group.choices.length >= 12}
              onClick={() => changeGroup({ ...group, choices: [...group.choices, { label: 'New option' }] })}>Add option</button>
            <button className="inline-action" type="button"
              onClick={() => patch({ productOptionGroups: optionGroups.filter((_, i) => i !== groupIndex) })}>Remove group</button>
          </fieldset>
        })}
        <button className="inline-action" type="button" disabled={optionGroups.length >= 2}
          onClick={() => patch({ productOptionGroups: [...optionGroups, { title: 'Size', choices: [{ label: 'Standard' }] }] })}>Add option group</button>
      </details>}
      {kind === 'NAV6' && <>{toggle('search', 'Show product search', true)}{toggle('wishlisting', 'Show wishlist', true)}{toggle('hideCategoriesOnScroll', 'Hide categories when scrolling down', true)}{text('location', 'Search placeholder')}</>}
      {kind === 'BROWSE1' && <>
        <label className="structure-field">Collection to search
          <select value={value.browseTarget ?? ''} onChange={(event) => patch({ browseTarget: event.target.value || undefined })}>
            <option value="">Enclosing collection or store search</option>
            {anchors.filter((entry) => kindIn(gridKinds, entry.kind)).map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        </label>
        <label className="structure-field">Apply search preset
          <select value="" onChange={(event) => {
            const preset = searchPresets[event.target.value as keyof typeof searchPresets]
            if (preset) patch({ ...preset, searchCategories: true })
          }}>
            <option value="">Choose a preset</option>
            <option value="courses">Courses</option><option value="jobs">Jobs</option><option value="property">Property</option>
            <option value="travel">Travel</option><option value="directory">Local directory</option>
          </select>
        </label>
        {text('location', 'Search placeholder')}{text('emptyMessage', 'No matches message')}
        {toggle('searchCategories', 'Show category selector')}{value.searchCategories && <>{text('action', 'Category selector label')}{text('searchAllLabel', 'All categories label', 80)}</>}
        <label className="check-control"><input type="checkbox" checked={value.searchLocations ?? false}
          onChange={(event) => patch({ searchLocations: event.target.checked })} /> Show location selector for a linked collection</label>
        {value.searchLocations && <Input label="Location selector label" value={value.searchLocationLabel ?? ''} limit={80}
          change={(searchLocationLabel) => patch({ searchLocationLabel })} />}
      </>}
      {['BROWSE2','BROWSE3','BROWSE4','BROWSE9','SIDE4'].includes(kind) && <>
        <label className="structure-field">Collection<select value={value.browseTarget ?? ''} onChange={(event) => patch({ browseTarget: event.target.value || undefined })}>
          <option value="">Automatic collection</option>
          {props.entries.filter(({ kind }) => kindIn(gridKinds, kind)).map((entry) =>
            <option key={entry.id} value={entry.id}>{builder.content[entry.id]?.title || entry.id}</option>)}
        </select></label>
        {kind === 'BROWSE2' && <>
          {text('searchAllLabel', 'All categories label', 80)}
          {toggle('browseCounts', 'Show category counts', true)}
          <Numeric label="Selected chip glow (%)" min={0} max={60} value={value.browseGlow ?? 36}
            change={(browseGlow) => patch({ browseGlow })} />
        </>}
        {['BROWSE3','SIDE4'].includes(kind) && text('location', 'Category group label')}
        {kind === 'BROWSE9' && text('location', 'Clear all label')}
      </>}
      {(button || kind === 'OVR1') && owner?.kind === 'NAV6' && toggle('menuFooter', 'Place beside the cart')}
      {owner?.kind === 'FOOT1' && toggle('footerSocial', 'Place under the footer brand')}
      {kind === 'GROUP' && owner?.kind === 'FOOT2' && toggle('footerSocial', 'Use a separate row for these icons')}
      {(kind === 'CARD12' || kind === 'CARD5' || kind === 'CARD2' || kind === 'HERO1' || owner?.kind === 'GRID3') && toggle('glassSurface', 'Use a frosted surface', kind === 'CARD12')}
      {(kind === 'CARD12' && value.glassSurface !== false || ['CARD5','CARD2','HERO1'].includes(kind) && value.glassSurface) && <>
        <Numeric label="Glass opacity (%)" min={70} max={100} value={value.glassOpacity ?? 82} change={(glassOpacity) => patch({ glassOpacity })} />
        <Numeric label="Glass blur (px)" min={0} max={24} value={value.glassBlur ?? 14} change={(glassBlur) => patch({ glassBlur })} />
      </>}
      {kind === 'CARD5' && toggle('productQuantity', 'Show the quantity stepper')}
      {kind === 'SIDE7' && <>{toggle('cartInline', 'Show cart on the page')}{toggle('stickyCartTotal', 'Keep the total visible on phones')}{text('action', 'Cart link label')}</>}
      {kind === 'CHECKOUT' && <>{text('action', 'Demo button label')}{text('success', 'Demo confirmation')}</>}
      {kind === 'TST10' && <>{toggle('example', 'Mark as sample reviews', true)}
        <details className="portfolio-group"><summary>Rating counts</summary>
          {[...Array(5).keys()].reverse().map((index) => <Numeric key={index} label={`${index + 1} star ratings`} min={0} max={999999}
            value={value.ratingBars?.[index] ?? 0} change={(next) => patch({ ratingBars: Array.from({ length: 5 }, (_, i) => i === index ? next ?? 0 : value.ratingBars?.[i] ?? 0) })} />)}
        </details>
      </>}
      {(button || card || image) && (builder.template === 'store' || !!value.shopCategory || builder.insertedElements.some((item) =>
        item.kind === 'BROWSE3' || builder.content[item.id]?.shopFilters)) && text('shopCategory', 'Shop category to open', 80)}
      {button && (builder.template === 'downloads' || !!value.shopFormat || builder.insertedElements.some((item) => builder.content[item.id]?.digitalProduct)) &&
        text('shopFormat', 'File format to open', 24)}
      {kind === 'INFO6' && <>
        <Lines label="Column headers" value={value.labels ?? []} limit={12} change={(labels) => patch({ labels })} />
        <Lines label="Rows, with cells separated by |" value={value.details ?? []} limit={16} change={(details) => patch({ details })} />
        {toggle('sortableTable', 'Let visitors sort the specifications')}
        {toggle('mobileTableCards', 'Stack rows as cards on phones')}
        <Numeric label="Scrollable table height (px)" min={200} max={900} value={value.tableHeight} change={(tableHeight) => patch({ tableHeight })} />
      </>}
      {kind === 'PRC5' && <>{text('price', 'Offer price')}{text('action', 'Offer button label')}</>}
      {['CAR6','TEXT5'].includes(kind) && <Lines label="Items" value={value.labels ?? []} limit={16} change={(labels) => patch({ labels })} />}
      {kind === 'PRC1' && <>{text('price', 'Price label')}
        {toggle('featuredPlan', 'Feature this plan')}
        {value.featuredPlan && <>{text('featuredLabel', 'Featured plan badge', 48)}
          <label className="check-control"><input type="checkbox" checked={!!value.raisedPlan}
            onChange={(event) => patch({ raisedPlan: event.target.checked })} /> Raise the featured card on larger screens</label>
        </>}
        {owner?.kind === 'PRC3' && <>
        {text('alternatePrice', 'Second period price', 80)}{text('periodSavings', 'Second period badge', 60)}
      </>}</>}
      {kind === 'PRC3' && <>
        {['First period', 'Second period'].map((label, index) => <Input key={label} label={label} limit={32}
          value={value.labels?.[index] ?? (index ? 'Monthly' : 'Weekly')} change={(next) => {
            const labels = [value.labels?.[0] ?? 'Weekly', value.labels?.[1] ?? 'Monthly']
            labels[index] = next
            patch({ labels })
          }} />)}
        {toggle('alternatePeriod', 'Start on the second period')}
        {toggle('featuredPlan', 'Show the featured plan first on phones')}
      </>}
      {['INFO3','INFO7'].includes(kind) && <Numeric label={kind === 'INFO7' ? 'Progress (%)' : 'Count'} min={0}
        max={kind === 'INFO7' ? 100 : 999999} value={value.figure} change={(figure) => patch({ figure })} />}
      {grid && <>
        {toggle('equalHeight', 'Match card heights', true)}
        <Numeric label="Items per page or batch" min={2} max={24} value={opt?.pageSize} placeholder="9" change={(pageSize) => patchOptions(id, { pageSize })} />
        {python && !value.shopFilters && <label className="check-control"><input type="checkbox" checked={value.serverPagination ?? false}
          onChange={(event) => patch(event.target.checked ? { serverPagination: true, search: false, filters: false } : { serverPagination: false })} />
          Paginate on the exported Python server</label>}
        {python && value.serverPagination && <p className="panel-help">Use built-in pagination with search and filters off. Collections with custom browsing controls use browser pagination.</p>}
        {toggle('search', 'Show text search', kind === 'GRID5')}{toggle('filters', 'Filter by category', kind === 'GRID5')}
        {!value.shopFilters && (value.filters ?? (kind === 'GRID5')) && choice('filterStyle', 'Category filter style', ['select','chips'], 'select')}
        <details className="portfolio-group"><summary>Shop collection</summary>
          {toggle('shopFilters', 'Show shop filters and sorting')}{toggle('loadInBatches', 'Use Load more')}{toggle('categoryRail', 'Scroll categories on phones')}
          {value.shopFilters && choice('shopControls', 'Shop controls', ['built-in','elements'], 'built-in')}
        </details>
      </>}
      {carousel && <>{toggle('arrows', 'Show previous and next', true)}{toggle('dots', 'Show slide navigation', true)}
        {['CAR9','TST8'].includes(kind) && toggle('deckSwipe', 'Drag or swipe to change cards', true)}
        {kind === 'CAR5' && toggle('promotionSlides', 'Use promotion progress and text reveal')}
        {kind === 'CAR5' && <label className="check-control"><input type="checkbox" checked={!!value.scenicProgress}
          onChange={(event) => patch({ scenicProgress: event.target.checked })} /> Show scenery progress bars and re-enter text</label>}
        {kind !== 'CAR1' && (['desktopSlides','tabletSlides','phoneSlides'] as const).map((key) => <Numeric key={key} label={key.replace('Slides', ' slides per view')}
          min={1} max={4} step={kind === 'CAR2' && key === 'phoneSlides' ? 0.1 : 1} value={value[key]} change={(next) => patch({ [key]: next })} />)}
        <label className="structure-field">Slide transition<select value={value.carouselMotion ?? 'smooth'} onChange={(event) =>
          patch({ carouselMotion: event.target.value as BuilderContent['carouselMotion'] })}>
          <option value="smooth">Smooth</option><option value="instant">Instant</option>
        </select></label>
        {['CAR5','TST2'].includes(kind) && <>
          {kind === 'CAR5' && <>
            <label className="check-control"><input type="checkbox" checked={value.zoom !== false} onChange={(event) => patch({ zoom: event.target.checked })} /> Slowly zoom the active photo</label>
            {value.zoom !== false && <Numeric label="Photo zoom duration (seconds)" min={8} max={40} value={value.heroZoomSeconds ?? 12}
              change={(heroZoomSeconds) => patch({ heroZoomSeconds })} />}
          </>}
          <Numeric label="Fade duration (ms)" min={100} max={2000} value={value.transitionMs}
            change={(transitionMs) => patch({ transitionMs })} />
        </>}
      </>}
      {form && !(kind === 'FORM1' && value.accountMock) && <>{kind === 'FORM6' && toggle('newsletterCapsule', 'Use a capsule for one email field', true)}
        {kind === 'FORM6' && <label className="check-control"><input type="checkbox" checked={!!value.deliveryDemo} onChange={(event) => {
          const deliveryDemo = event.target.checked
          patch({ deliveryDemo, ...(deliveryDemo && !value.fields?.some(({ type }) => type === 'text')
            ? { fields: [{ ...makeBookingField('postcode', 'text', 'Postcode'), placeholder: 'e.g. 10001', limit: 12 }] } : {}) })
        }} /> Check sample postcodes in the browser</label>}
        {!['FORM4','FORM5'].includes(kind) && choice('formLayout', 'Field layout', ['stacked','columns'], kind === 'FORM2' ? 'columns' : 'stacked')}{text('action', 'Submit label')}
        {value.deliveryDemo && kind === 'FORM6' ? <>
          <Lines label="Sample postcode prefixes" value={value.deliveryPrefixes ?? []} limit={20}
            change={(prefixes) => patch({ deliveryPrefixes: prefixes.map((prefix) => prefix.slice(0, 12)) })} />
          {text('deliveryUnavailable', 'Outside sample area message', 180)}
        </> : <>
          {python && <label className="check-control"><input type="checkbox" checked={value.localForm ?? false}
            disabled={!supportsLocalForm(kind, value) && !value.localForm}
            onChange={(event) => patch({ localForm: event.target.checked })} /> Use the exported Python form handler</label>}
          {python && value.localForm && <p className="panel-help">{supportsLocalForm(kind, value)
            ? 'The local handler validates and discards form values. Configure the form secret in the exported project.' : 'This layout or field type uses an external endpoint.'}</p>}
          {(!python || !value.localForm || !supportsLocalForm(kind, value)) && text('endpoint', 'Form HTTPS endpoint', 1200)}
          <p className="panel-help">An endpoint you configure handles form submissions in the export. Preview entries stay in the preview.</p>
        </>}
        {['FORM1','FORM2'].includes(kind) && toggle('inlineValidation', 'Show validation beside fields')}
        {kind === 'FORM5' && <>
          {toggle('bookingFutureOnly', 'Use today as the earliest date')}
          {value.bookingFutureOnly && text('hoursTimeZone', 'Booking time zone', 80)}
          {text('backLabel', 'Back button label', 50)}{text('nextLabel', 'Continue button label', 50)}
        </>}
        {kind === 'FORM2' && <Input label="Confidentiality note" value={value.confidentialityNote ?? ''} limit={400} lines
          change={(confidentialityNote) => patch({ confidentialityNote })} />}
        {kind === 'FORM7' && <>
          {toggle('bookingFutureOnly', 'Use today as the earliest date', true)}
          {toggle('bookingStaged', 'Show booking in steps')}
          {value.bookingStaged && <Lines label="Booking steps in order" value={value.formSteps?.length ? value.formSteps : defaultBookingSteps}
            limit={5} change={(steps) => patch({ formSteps: steps.map((label) => label.slice(0, 50)) })} />}
        </>}
        {kind === 'FORM4' && <details className="portfolio-group"><summary>Steps and photo</summary>
          {toggle('bookingFutureOnly', 'Use today as the earliest date')}
          <Lines label="Step names in order" value={formSteps} limit={5} change={(steps) => patch({ formSteps: steps.map((label) => label.slice(0, 50)) })} />
          {text('backLabel', 'Back button label', 50)}{text('nextLabel', 'Next button label', 50)}{text('reviewLabel', 'Review step label', 50)}
          {text('photoLabel', 'Optional photo field label', 80)}
          {value.photoLabel?.trim() && <>
            <label className="structure-field">Photo field step<select value={Math.min(value.photoStep ?? 1, formSteps.length)} onChange={(event) =>
              patch({ photoStep: Number(event.target.value) })}>
              {formSteps.map((label, index) => <option key={index} value={index + 1}>{label || 'Step ' + (index + 1)}</option>)}
            </select></label>
            <Numeric label="Maximum photo size (MB)" min={1} max={5} value={value.photoLimit ?? 5} change={(photoLimit) => patch({ photoLimit })} />
            <p className="panel-help">The endpoint must accept multipart form data to receive the photo.</p>
          </>}
        </details>}
        {fields(id)}{(kind === 'FORM4' || kind === 'FORM5' || kind === 'FORM7' || value.inlineValidation) && text('sendingMessage', 'Sending message')}{text('success', 'Success message')}{text('error', 'Error message')}
      </>}
      {(form || grid || carousel || ['CAR6','INFO1','INFO2','INFO9','INFO10','INFO13','INFO16','INFO18','GRID9','GRID10','TST7','CODE','PRC6'].includes(kind)) && text('emptyMessage', 'Empty state message')}
      {kind === 'GRID4' && choice('storyLayout', 'Story layout', ['alternating','stacked'], 'alternating')}
      {kind === 'SECTION' && <details className="portfolio-group"><summary>Section appearance</summary>
        {choice('sectionLayout', 'Container', ['default','narrow','wide'], 'default')}
        {choice('sectionDivider', 'Top divider', ['none','line','curve'], 'none')}
        {choice('sectionPattern', 'Background pattern', ['none','dots','grid'], 'none')}
        {text('videoUrl', 'Decorative background video (HTTPS)', 1200)}
      </details>}
      {video && <>{text('videoUrl', 'HTTPS video file', 1200)}{toggle('sampleVideo', 'Use sample video')}
        <label className="check-control"><input type="checkbox" checked={!!value.launchFilm} onChange={(event) => {
          const launchFilm = event.target.checked
          patch({ launchFilm, ...(launchFilm ? { sampleVideo: false, captions: value.captions?.trim() ? value.captions : launchCaptions } : {}) })
        }} /> Use the sample product film</label>
        {text('captions', 'English WebVTT captions', 8000, true)}</>}
      {kind === 'UTL4' && <>{(['native','copy','email'] as const).map((key) =>
        <label key={key} className="check-control"><input type="checkbox" checked={value.shareOptions?.includes(key) ?? false}
          onChange={(event) => patch({ shareOptions: event.target.checked ? [...(value.shareOptions ?? []), key] : value.shareOptions?.filter((option) => option !== key) })} /> {key}</label>)}</>}
      {kind === 'BG3' && <>
        {choice('sectionPattern', 'Pattern', ['dots','grid'], 'dots')}
        <Numeric label="Pattern strength (%)" min={0} max={100} value={value.intensity ?? 70} change={(intensity) => patch({ intensity })} />
      </>}
      {kind === 'BG9' && <Numeric label="Beam angle (degrees)" min={-80} max={80} value={value.beamAngle ?? -20} change={(beamAngle) => patch({ beamAngle })} />}
      {kind === 'BG1' && <label className="structure-field">Third aurora color
        <input type="color" value={value.auroraThird ?? '#8b5cf6'} onChange={(event) => patch({ auroraThird: event.target.value })} />
      </label>}
      {['BG1','BG2','BG4','BG5','BG8','BG9'].includes(kind) && <div className="portfolio-colors">{(['gradientStart','gradientEnd'] as const).map((key) =>
        <label key={key} className="structure-field">{key === 'gradientStart' ? 'First background color' : 'Second background color'}
          <input type="color" value={value[key] ?? '#8155d9'} onChange={(event) => patch({ [key]: event.target.value })} />
        </label>)}</div>}
    </>
  }

  function componentAnimation({ id, kind }: ElementEntry) {
    if (kind === 'INFO19') return <Numeric label="Day transition duration (ms)" min={100} max={2000}
      value={builder.content[id]?.transitionMs ?? 320} change={(transitionMs) => patchContent(id, { transitionMs })} />
    if (kind === 'BTN9' && builder.content[id]?.liquidFill !== false) return <>
      <Numeric label="Wave duration (ms)" min={100} max={2000} value={builder.content[id]?.transitionMs ?? 340}
        change={(transitionMs) => patchContent(id, { transitionMs })} />
      <label className="structure-field">Wave easing<select aria-label="Wave easing" value={builder.content[id]?.liquidEasing ?? ''}
        onChange={(event) => patchContent(id, { liquidEasing: (event.target.value || undefined) as BuilderContent['liquidEasing'] })}>
        <option value="">Default wave</option>{easingOptions.map((option) => <option key={option}>{option}</option>)}
      </select></label>
    </>
    if (kind === 'PRC1' && builder.content[id]?.featuredPlan) return <label className="check-control">
      <input type="checkbox" checked={!!builder.content[id]?.priceGlow}
        onChange={(event) => patchContent(id, { priceGlow: event.target.checked })} /> Glow around the featured card
    </label>
    if (kind === 'FORM4' || kind === 'FORM5') {
      const { stepEffect = kind === 'FORM5' ? 'rise' : 'none', stepEasing, transitionMs } = builder.content[id] ?? {}
      return <>
        <label className="structure-field">Step transition
          <select aria-label="Step transition" value={stepEffect ?? 'none'} onChange={(event) =>
            patchContent(id, { stepEffect: event.target.value as BuilderContent['stepEffect'] })}>
            <option value="none">None</option><option value="fade">Fade</option><option value="rise">Fade up</option>
          </select>
        </label>
        {stepEffect && stepEffect !== 'none' && <>
          <Numeric label="Step transition (ms)" min={100} max={2000} value={transitionMs} placeholder="280"
            change={(transitionMs) => patchContent(id, { transitionMs })} />
          <label className="structure-field">Step easing
            <select aria-label="Step easing" value={stepEasing ?? 'ease-out'} onChange={(event) =>
              patchContent(id, { stepEasing: event.target.value as BuilderContent['stepEasing'] })}>
              {easingOptions.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </>}
      </>
    }
    const node = builder.insertedElements.find((node) => node.id === id)
    if (!node) return null
    const value = { ...starterValue(node.kind), ...builder.content[id] }
    if (kind === 'BG1') return <>
      <label className="check-control"><input type="checkbox" checked={value.auroraMotion !== false}
        onChange={(event) => patchContent(id, { auroraMotion: event.target.checked })} /> Animate aurora</label>
      <Numeric label="Aurora opacity (%)" min={0} max={100} value={value.intensity} placeholder="55"
        change={(intensity) => patchContent(id, { intensity })} />
      {value.auroraMotion !== false && <>
        <Numeric label="Aurora cycle (seconds)" min={8} max={90} value={value.motionDuration} placeholder="24"
          change={(motionDuration) => patchContent(id, { motionDuration })} />
        <AppMotionFields name="Aurora" value={value.auroraTiming} continuous
          change={(auroraTiming) => patchContent(id, { auroraTiming })} />
      </>}
    </>
    if (kindIn(formKinds, kind) && !value.deliveryDemo && !value.accountMock) return <>
      <label className="check-control"><input type="checkbox" checked={value.formFieldMotion !== false}
        onChange={(event) => patchContent(id, { formFieldMotion: event.target.checked })} /> Animate field and status feedback</label>
      <label className="check-control"><input type="checkbox" checked={value.formConfetti === true}
        onChange={(event) => patchContent(id, { formConfetti: event.target.checked })} /> Celebrate a successful submission</label>
      {value.formConfetti && <>
        <Numeric label="Confetti duration (ms)" min={150} max={2500} value={value.confettiDuration} placeholder="680"
          change={(confettiDuration) => patchContent(id, { confettiDuration })} />
        <AppMotionFields name="Confetti" value={value.confettiTiming} continuous={false} easing="ease-out"
          change={(confettiTiming) => patchContent(id, { confettiTiming })} />
      </>}
    </>
    const toggle = (key: 'ring' | 'stagger' | 'countMotion' | 'spotlight' | 'tilt' | 'heroLetters' | 'heroImageMotion' | 'scrollEffect' | 'wordReveal' | 'overlayReveal' | 'priceGlow' | 'archRise' | 'cardWipe' | 'compareHint' | 'filterMotion' | 'cardImageZoom' | 'dockHighlight' | 'navUnderline' | 'accordionMotion' | 'portraitColor' | 'articlePan' | 'imageSwap' | 'quickAddMotion' | 'skeleton' | 'cartMotion' | 'scaleIn' | 'hotspotPulse' | 'footerFill' | 'deviceFloat' | 'devicePan' | 'blobMorph' | 'docsType' | 'docsCopyMotion', label: string, fallback: boolean) =>
      <label className="check-control"><input type="checkbox" checked={value[key] ?? fallback}
        onChange={(event) => patchContent(id, { [key]: event.target.checked })} /> {label}</label>
    if (kind === 'CODE') return <>
      {toggle('docsType', 'Type a single-line command on entry', false)}
      {value.docsType && <>
        <Numeric label="Typing duration (ms)" min={100} max={4000} value={builder.elementEdits[id]?.duration}
          placeholder="950" change={(duration) => patchOptions(id, { duration })} />
        <AppMotionFields name="Typing" continuous={false} easing="linear"
          value={{ delay: builder.elementEdits[id]?.delay, ...value.docsTypingTiming }}
          change={(docsTypingTiming) => patchContent(id, { docsTypingTiming })} />
      </>}
      {value.docsCopy !== false && toggle('docsCopyMotion', 'Animate the copied checkmark', true)}
      {value.docsCopy !== false && value.docsCopyMotion !== false && <>
        <Numeric label="Checkmark duration (ms)" min={100} max={1200}
          value={value.docsCopyDuration} placeholder="260" change={(docsCopyDuration) => patchContent(id, { docsCopyDuration })} />
        <AppMotionFields name="Checkmark" value={value.docsCopyTiming} continuous={false} easing="ease-out"
          change={(docsCopyTiming) => patchContent(id, { docsCopyTiming })} />
      </>}
    </>
    if (kind === 'INFO2' || kind === 'SIDE5') return <>
      {kind === 'SIDE5' && toggle('scrollEffect', 'Show the active section marker', true)}
      {(kind === 'INFO2' || value.scrollEffect !== false) && <>
        <Numeric label={kind === 'INFO2' ? 'Tab transition (ms)' : 'Contents marker transition (ms)'} min={100} max={2000}
          value={value.transitionMs} placeholder={kind === 'INFO2' ? '250' : '240'} change={(transitionMs) => patchContent(id, { transitionMs })} />
        <AppMotionFields name={kind === 'INFO2' ? 'Tab transition' : 'Contents marker'}
          value={value.docsTransitionTiming} continuous={false}
          easing={builder.elementEdits[id]?.easing ?? 'ease-out'}
          change={(docsTransitionTiming) => patchContent(id, { docsTransitionTiming })} />
      </>}
    </>
    if (kind === 'HERO3' && value.docsLayout) return null
    if (kind === 'HEAD4' || kind === 'TST3') return <>
      {toggle('stagger', kind === 'HEAD4' ? 'Animate the gradient sweep' : 'Drift testimonial columns', true)}
      {value.stagger !== false && <Numeric label="Cycle duration (seconds)" min={8} max={90} value={value.motionDuration ?? (kind === 'HEAD4' ? 8 : 24)}
        change={(motionDuration) => patchContent(id, { motionDuration })} />}
      {kind === 'TST3' && <Numeric label="Column drift (px)" min={0} max={64} value={value.wallDistance ?? 32}
        change={(wallDistance) => patchContent(id, { wallDistance })} />}
      {kind === 'TST3' && value.stagger !== false && props.entries.some((entry) => entry.parent === id) &&
        <details className="portfolio-group"><summary>Individual column speeds</summary>
          {props.entries.filter((entry) => entry.parent === id).map((column, index) =>
            <Numeric key={column.id} label={`Column ${index + 1} cycle (seconds)`} min={8} max={120}
              value={builder.content[column.id]?.wallColumnDuration} placeholder="Use wall speed"
              change={(wallColumnDuration) => patchContent(column.id, { wallColumnDuration })} />)}
        </details>}
    </>
    if (kind === 'INFO14') return <>
      <Numeric label="Accordion below (px)" min={320} max={1200} value={value.workflowBreakpoint} placeholder="720"
        change={(workflowBreakpoint) => patchContent(id, { workflowBreakpoint })} />
      <label className="check-control"><input type="checkbox" checked={value.workflowAutoplay !== false}
        onChange={(event) => patchContent(id, { workflowAutoplay: event.target.checked })} /> Advance tabs automatically on larger screens</label>
      {value.workflowAutoplay !== false && <Numeric label="Time per tab (seconds)" min={3} max={60} value={value.workflowInterval ?? 8}
        change={(workflowInterval) => patchContent(id, { workflowInterval })} />}
      <Numeric label="Tab fade (ms)" min={100} max={2000} value={value.transitionMs ?? 280}
        change={(transitionMs) => patchContent(id, { transitionMs })} />
    </>
    if (kind === 'INFO20') return <>
      {toggle('stagger', 'Draw the chart when it enters view', true)}
      {value.stagger !== false && <Numeric label="Chart draw duration (ms)" min={100} max={2000} value={value.transitionMs ?? 650}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
    </>
    if (['NAV2','INFO1','INFO9','INFO10','INFO16','CARD9'].includes(kind)) {
      const nav = kind === 'NAV2'
      const article = kind === 'CARD9'
      return <>
        {nav ? toggle('navUnderline', 'Draw link underlines', true) : article
          ? toggle('articlePan', 'Pan the photo on hover or focus', true) : toggle('accordionMotion', 'Animate opening and closing', true)}
        {(nav ? value.navUnderline : article ? value.articlePan : value.accordionMotion) !== false &&
          <Numeric label="Transition duration (ms)" min={100} max={2000} value={value.transitionMs ?? (nav ? 240 : article ? 350 : 260)}
            change={(transitionMs) => patchContent(id, { transitionMs })} />}
      </>
    }
    if (kind === 'OVR1') return <>
      {toggle('scaleIn', 'Scale in when opening', true)}
      <Numeric label="Preview transition (ms)" min={100} max={2000} value={value.transitionMs ?? 280} change={(transitionMs) => patchContent(id, { transitionMs })} />
      <Numeric label="Halo intensity (%)" min={0} max={100} value={value.glowIntensity ?? 35} change={(glowIntensity) => patchContent(id, { glowIntensity })} />
    </>
    if (kind === 'BG9' || kind === 'BG4') return <>
      {toggle('stagger', kind === 'BG4' ? 'Move the particles' : 'Move the light beams', true)}
      <Numeric label={kind === 'BG4' ? 'Particle intensity (%)' : 'Beam intensity (%)'} min={0} max={100} value={value.intensity ?? (kind === 'BG4' ? 42 : 55)} change={(intensity) => patchContent(id, { intensity })} />
      <Numeric label="Cycle duration (seconds)" min={8} max={60} value={value.motionDuration ?? 24} change={(motionDuration) => patchContent(id, { motionDuration })} />
    </>
    if (kind === 'CARD12') return <>
      {toggle('spotlight', 'Show spotlight on pointer and focus', true)}
      {toggle('tilt', 'Tilt the preview image on pointer movement', true)}
      {value.tilt !== false && <Numeric label="Preview tilt (degrees)" min={1} max={8} value={value.tiltDegrees ?? 4}
        change={(tiltDegrees) => patchContent(id, { tiltDegrees })} />}
      <Numeric label="Spotlight size (px)" min={140} max={480} value={value.spotlightSize ?? 260} change={(spotlightSize) => patchContent(id, { spotlightSize })} />
      <Numeric label="Spotlight intensity (%)" min={0} max={100} value={value.glowIntensity ?? 19} change={(glowIntensity) => patchContent(id, { glowIntensity })} />
      {toggle('cardImageZoom', 'Zoom the preview image on hover or focus', true)}
      {value.cardImageZoom !== false && <Numeric label="Preview zoom (%)" min={100} max={130} value={value.cardZoomPercent ?? 112}
        change={(cardZoomPercent) => patchContent(id, { cardZoomPercent })} />}
      <Numeric label="Preview lift (px)" min={0} max={28} value={value.cardPhotoLift ?? 14} change={(cardPhotoLift) => patchContent(id, { cardPhotoLift })} />
      <Numeric label="Motion duration (ms)" min={100} max={2000} value={value.transitionMs ?? 250} change={(transitionMs) => patchContent(id, { transitionMs })} />
      {value.digitalProduct && <>
        {toggle('imageSwap', 'Swap to alternate image on hover or focus', true)}
        {toggle('quickAddMotion', 'Animate the add-to-cart action', true)}
      </>}
    </>
    if (kind === 'NAV5') return <>
      {toggle('stagger', 'Reveal menu links in sequence', true)}
      <Numeric label="Panel reveal (ms)" min={100} max={2000} value={value.transitionMs ?? 420}
        change={(transitionMs) => patchContent(id, { transitionMs })} />
      {value.stagger !== false && <Numeric label="Delay between menu links (ms)" min={0} max={400} value={value.staggerInterval ?? 80}
        change={(staggerInterval) => patchContent(id, { staggerInterval })} />}
    </>
    if (kind === 'HERO3') return <>
      <label className="check-control"><input type="checkbox" checked={value.stageFloat !== false}
        onChange={(event) => patchContent(id, { stageFloat: event.target.checked })} /> Float the product</label>
      {value.stageFloat !== false && <>
        <Numeric label="Float distance (px)" min={0} max={28} value={value.stageFloatDistance ?? 8}
          change={(stageFloatDistance) => patchContent(id, { stageFloatDistance })} />
        <Numeric label="Float cycle (seconds)" min={2} max={18} value={value.stageFloatSeconds ?? 4}
          change={(stageFloatSeconds) => patchContent(id, { stageFloatSeconds })} />
      </>}
      <label className="check-control"><input type="checkbox" checked={value.stageScroll !== false}
        onChange={(event) => patchContent(id, { stageScroll: event.target.checked })} /> Flatten and enlarge while scrolling</label>
      {value.stageScroll !== false && <>
        <Numeric label="Starting tilt (degrees)" min={0} max={22} value={value.stageTilt ?? 12}
          change={(stageTilt) => patchContent(id, { stageTilt })} />
        <Numeric label="Starting size (%)" min={65} max={100} value={value.stageScale ?? 80}
          change={(stageScale) => patchContent(id, { stageScale })} />
      </>}
      <Numeric label="Stage glow (%)" min={0} max={100} value={value.stageGlow ?? 28}
        change={(stageGlow) => patchContent(id, { stageGlow })} />
    </>
    if (kind === 'INFO8') return <>
      <label className="check-control"><input type="checkbox" checked={value.countdownFlip !== false}
        onChange={(event) => patchContent(id, { countdownFlip: event.target.checked })} /> Flip digits when they change</label>
      {value.countdownFlip !== false && <Numeric label="Flip duration (ms)" min={100} max={900} value={value.transitionMs ?? 320}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
      {value.countdownFlip !== false && <AppMotionFields name="Digit flip" value={value.countdownTiming} continuous={false} easing="ease-out"
        change={(countdownTiming) => patchContent(id, { countdownTiming })} />}
    </>
    if (kind === 'IMG9') return <>
      {toggle('deviceFloat', 'Float the device', false)}
      {value.deviceFloat && <>
        <Numeric label="Float cycle (seconds)" min={2} max={20} value={value.deviceFloatSeconds} placeholder="6"
          change={(deviceFloatSeconds) => patchContent(id, { deviceFloatSeconds })} />
        <Numeric label="Float distance (px)" min={2} max={24} value={value.deviceFloatDistance} placeholder="8"
          change={(deviceFloatDistance) => patchContent(id, { deviceFloatDistance })} />
        <AppMotionFields name="Float" value={value.deviceFloatMotion} continuous strength={false}
          change={(deviceFloatMotion) => patchContent(id, { deviceFloatMotion })} />
      </>}
      {toggle('devicePan', 'Pan tall screenshots on hover', true)}
      {value.devicePan !== false && <>
        <Numeric label="Screen pan duration (seconds)" min={1} max={15} value={value.devicePanSeconds}
          placeholder="5" change={(devicePanSeconds) => patchContent(id, { devicePanSeconds })} />
        <AppMotionFields name="Screen pan" value={value.devicePanMotion}
          change={(devicePanMotion) => patchContent(id, { devicePanMotion })} />
      </>}
    </>
    if (kind === 'IMG4') return <>
      {toggle('blobMorph', 'Morph the blob', true)}
      {value.blobMorph !== false && <>
        <Numeric label="Blob morph duration (seconds)" min={8} max={90} value={value.motionDuration}
          placeholder="12" change={(motionDuration) => patchContent(id, { motionDuration })} />
        <AppMotionFields name="Blob morph" value={value.blobMotion} continuous
          change={(blobMotion) => patchContent(id, { blobMotion })} />
      </>}
    </>
    if (kind === 'TST7') return <>
      {toggle('stagger', 'Pop bubbles in as they appear', true)}
      {value.stagger !== false && <>
        <Numeric label="Bubble duration (ms)" min={100} max={2000} value={value.transitionMs} placeholder="500"
          change={(transitionMs) => patchContent(id, { transitionMs })} />
        <Numeric label="Delay between bubbles (ms)" min={0} max={400} value={value.staggerInterval} placeholder="110"
          change={(staggerInterval) => patchContent(id, { staggerInterval })} />
      </>}
    </>
    if (kind === 'INFO13' && value.explorerDevice) return <>
      {toggle('accordionMotion', 'Fade in the selected screen', true)}
      {value.accordionMotion !== false && <>
        <Numeric label="Screen fade duration (ms)" min={100} max={2000} value={value.transitionMs}
          placeholder="360" change={(transitionMs) => patchContent(id, { transitionMs })} />
        <AppMotionFields name="Screen fade" value={value.explorerMotion} continuous={false}
          easing={builder.elementEdits[id]?.easing ?? 'ease-out'} change={(explorerMotion) => patchContent(id, { explorerMotion })} />
      </>}
    </>
    if (kind === 'HERO2' && value.heroCutout) return <>
      {toggle('scrollEffect', 'Scale the product as the page scrolls', true)}
      {value.scrollEffect !== false && <Numeric label="Opening scale (%)" min={65} max={130}
        value={value.heroScrollScale} placeholder="116" change={(heroScrollScale) => patchContent(id, { heroScrollScale })} />}
      {toggle('heroImageMotion', 'Slowly zoom the product image', false)}
      {value.heroImageMotion && <>
        <Numeric label="Product zoom duration (seconds)" min={8} max={40} value={value.heroZoomSeconds}
          placeholder="20" change={(heroZoomSeconds) => patchContent(id, { heroZoomSeconds })} />
        <Numeric label="Product zoom amount (%)" min={1} max={20} value={value.heroZoomAmount}
          placeholder="6" change={(heroZoomAmount) => patchContent(id, { heroZoomAmount })} />
        <Numeric label="Product zoom delay (ms)" min={0} max={3000} value={value.heroZoomDelay}
          placeholder="0" change={(heroZoomDelay) => patchContent(id, { heroZoomDelay })} />
        <label className="structure-field">Product zoom easing
          <select aria-label="Product zoom easing" value={value.heroZoomEasing ?? 'ease-out'} onChange={(event) =>
            patchContent(id, { heroZoomEasing: event.target.value as BuilderContent['heroZoomEasing'] })}>
            {easingOptions.map((easing) => <option key={easing}>{easing}</option>)}
          </select>
        </label>
        <label className="check-control"><input type="checkbox" checked={value.heroZoomLoop ?? false}
          onChange={(event) => patchContent(id, { heroZoomLoop: event.target.checked })} /> Repeat the zoom</label>
      </>}
    </>
    if (kind === 'GRID10' && value.pinnedStory) return <>
      {toggle('scrollEffect', 'Pin the image while scrolling', true)}
      {value.scrollEffect !== false && <>
        <Numeric label="Image scale change per step (%)" min={0} max={15} step={0.5} value={value.storyScale}
          placeholder="4.5" change={(storyScale) => patchContent(id, { storyScale })} />
        <Numeric label="Story transition duration (ms)" min={0} max={2000} value={value.storyDuration}
          placeholder="650" change={(storyDuration) => patchContent(id, { storyDuration })} />
        <Numeric label="Story transition delay (ms)" min={0} max={1000} value={value.storyDelay}
          placeholder="0" change={(storyDelay) => patchContent(id, { storyDelay })} />
        <label className="structure-field">Story transition easing
          <select aria-label="Story transition easing" value={value.storyEasing ?? 'ease-out'} onChange={(event) =>
            patchContent(id, { storyEasing: event.target.value as BuilderContent['storyEasing'] })}>
            {easingOptions.map((easing) => <option key={easing}>{easing}</option>)}
          </select>
        </label>
      </>}
    </>
    if (kind === 'BROWSE8' && value.finishGallery) return <>
      {toggle('imageSwap', 'Crossfade finish images', true)}
      {value.imageSwap !== false && <Numeric label="Finish fade duration (ms)" min={100} max={2000}
        value={value.transitionMs} placeholder="300" change={(transitionMs) => patchContent(id, { transitionMs })} />}
    </>
    if (kind === 'TST5') return <>
      <label className="check-control"><input type="checkbox" checked={!!(value.filmPulse ?? value.launchFilm)}
        onChange={(event) => patchContent(id, { filmPulse: event.target.checked })} /> Pulse the play button</label>
      {(value.filmPulse ?? value.launchFilm) && <Numeric label="Play pulse cycle (seconds)" min={1} max={12}
        value={value.filmPulseSeconds} placeholder="3" change={(filmPulseSeconds) => patchContent(id, { filmPulseSeconds })} />}
    </>
    if (kind === 'HERO2' || kind === 'HERO5') return <>
      {kind === 'HERO2' && <Numeric label="Scroll parallax distance (px)" min={0} max={64} value={value.photoParallax ?? 0}
        change={(photoParallax) => patchContent(id, { photoParallax })} />}
      {toggle('heroImageMotion', 'Slowly zoom the photo', true)}
      {value.heroImageMotion !== false && <Numeric label="Photo zoom duration (seconds)" min={8} max={40} value={value.heroZoomSeconds ?? 20}
        change={(heroZoomSeconds) => patchContent(id, { heroZoomSeconds })} />}
    </>
    if (kind === 'HOTSPOT') return toggle('hotspotPulse', 'Pulse the marker', true)
    if (kind === 'GRID8') return <Numeric label="Panel transition (ms)" min={100} max={2000} value={value.transitionMs ?? 380}
      change={(transitionMs) => patchContent(id, { transitionMs })} />
    if (kind === 'HERO8') return <>
      <label className="check-control"><input type="checkbox" checked={value.collageDrift !== false}
        onChange={(event) => patchContent(id, { collageDrift: event.target.checked })} /> Drift the collage photos</label>
      <Numeric label="Photo tilt (degrees)" min={0} max={18} value={value.collageAngle ?? 7} change={(collageAngle) => patchContent(id, { collageAngle })} />
      <Numeric label="Pointer movement (px)" min={0} max={24} value={value.collagePointer ?? 10} change={(collagePointer) => patchContent(id, { collagePointer })} />
      <Numeric label="Drift cycle (seconds)" min={8} max={90} value={value.motionDuration ?? 24} change={(motionDuration) => patchContent(id, { motionDuration })} />
    </>
    if (kind === 'BG8' || kind === 'FOOT7') return <>
      {kind === 'BG8' && <label className="structure-field">Shape preset
        <select aria-label="Shape preset" value={value.shapePreset ?? 'floating'} onChange={(event) =>
          patchContent(id, { shapePreset: event.target.value as BuilderContent['shapePreset'] })}>
          <option value="floating">Floating shapes</option><option value="breathing">Breathing circle</option><option value="petals">Falling petals</option>
        </select>
      </label>}
      <label className="check-control"><input type="checkbox" checked={kind === 'FOOT7' ? value.waveMotion !== false : value.stagger !== false}
        onChange={(event) => patchContent(id, kind === 'FOOT7' ? { waveMotion: event.target.checked } : { stagger: event.target.checked })} />
        {kind === 'FOOT7' ? 'Move the footer waves' : 'Move the shapes'}</label>
      <Numeric label="Cycle duration (seconds)" min={8} max={90} value={value.motionDuration ?? (kind === 'BG8' && value.shapePreset === 'breathing' ? 8 : 24)} change={(motionDuration) => patchContent(id, { motionDuration })} />
      {kind === 'BG8' && <Numeric label="Shape intensity (%)" min={0} max={100} value={value.intensity ?? 36} change={(intensity) => patchContent(id, { intensity })} />}
    </>
    if (kind === 'PRC3') return <Numeric label="Price transition (ms)" min={100} max={2000} value={value.transitionMs ?? 300}
      change={(transitionMs) => patchContent(id, { transitionMs })} />
    if (kind === 'CAR1' || kind === 'CAR2' || kind === 'CAR3') return <>
      {kind === 'CAR3' && <>
        <Numeric label="Side cards scale (%)" min={65} max={100} value={value.centerScale ?? 85} change={(centerScale) => patchContent(id, { centerScale })} />
        <Numeric label="Side cards opacity (%)" min={45} max={100} value={value.centerOpacity ?? 68} change={(centerOpacity) => patchContent(id, { centerOpacity })} />
      </>}
      <Numeric label="Slide transition (ms)" min={100} max={2000} value={value.transitionMs ?? 800} change={(transitionMs) => patchContent(id, { transitionMs })} />
      <label className="structure-field">Slide easing<select value={builder.elementEdits[id]?.easing ?? 'ease-out'} onChange={(event) =>
        patchOptions(id, { easing: event.target.value as ElementOptions['easing'] })}>
        {easingOptions.map((easing) => <option key={easing}>{easing}</option>)}
      </select></label>
    </>
    if (kind === 'FOOT4') return <>
      {toggle('footerFill', 'Fill the wordmark with color on scroll', true)}
      {value.footerFill !== false && <>
        <Numeric label="Wordmark fill duration (ms)" min={100} max={2000} value={value.transitionMs ?? 720}
          change={(transitionMs) => patchContent(id, { transitionMs })} />
        <label className="structure-field">Wordmark fill color<input type="color" value={value.footerFillColor ?? '#a4533b'}
          onChange={(event) => patchContent(id, { footerFillColor: event.target.value })} /></label>
        {value.footerFillColor && <button className="inline-action" type="button"
          onClick={() => patchContent(id, { footerFillColor: undefined })}>Use theme fill color</button>}
      </>}
    </>
    if (kind === 'IMG7') return <>
      {toggle('compareHint', 'Hint that the divider can move', true)}
      {value.compareHint !== false && <Numeric label="Divider hint duration (ms)" min={100} max={2000} value={value.transitionMs ?? 850}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
    </>
    if (kind === 'CARD1') return <>
      {toggle('cardImageZoom', 'Zoom the photo on hover or focus', true)}
      {value.cardImageZoom !== false && <>
        <Numeric label="Photo zoom (%)" min={100} max={130} value={value.cardZoomPercent ?? 112}
          change={(cardZoomPercent) => patchContent(id, { cardZoomPercent })} />
        <Numeric label="Photo zoom duration (ms)" min={100} max={2000} value={value.transitionMs ?? 280}
          change={(transitionMs) => patchContent(id, { transitionMs })} />
      </>}
    </>
    if (kind === 'NAV7') return <>
      {toggle('dockHighlight', 'Highlight the active link', true)}
      {value.dockHighlight !== false && <Numeric label="Highlight slide duration (ms)" min={100} max={2000} value={value.transitionMs ?? 240}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
    </>
    const storeTiming = (fallback: number) => <Numeric label="Motion duration (ms)" min={100} max={2000} value={value.transitionMs ?? fallback}
      change={(transitionMs) => patchContent(id, { transitionMs })} />
    if (kind === 'CARD5') return <>
      {toggle('imageSwap', 'Swap to alternate photo on hover or focus', true)}
      {toggle('quickAddMotion', 'Animate quick add and fly to cart', true)}
      {toggle('skeleton', 'Show a loading skeleton', false)}
      <label className="structure-field">After adding to the cart
        <select value={value.addMotion ?? (value.addBounce ? 'bounce' : 'none')} onChange={(event) =>
          patchContent(id, { addMotion: event.target.value as BuilderContent['addMotion'] })}>
          <option value="none">No animation</option><option value="bounce">Bounce</option><option value="tada">Tada</option>
        </select>
      </label>
      {value.glassSurface && <>
        {toggle('spotlight', 'Show a pointer spotlight', true)}
        {value.spotlight !== false && <>
          <Numeric label="Spotlight width (px)" min={140} max={480} value={value.spotlightSize ?? 260} change={(spotlightSize) => patchContent(id, { spotlightSize })} />
          <Numeric label="Spotlight opacity (%)" min={0} max={100} value={value.glowIntensity ?? 19} change={(glowIntensity) => patchContent(id, { glowIntensity })} />
        </>}
        {toggle('tilt', 'Tilt toward the pointer', true)}
        {value.tilt !== false && <Numeric label="Maximum tilt (degrees)" min={1} max={8} value={value.tiltDegrees ?? 4}
          change={(tiltDegrees) => patchContent(id, { tiltDegrees })} />}
        {toggle('cardImageZoom', 'Zoom the photo on hover or focus', true)}
        {value.cardImageZoom !== false && <Numeric label="Photo zoom (%)" min={100} max={130} value={value.cardZoomPercent ?? 112}
          change={(cardZoomPercent) => patchContent(id, { cardZoomPercent })} />}
        <Numeric label="Photo lift (px)" min={0} max={28} value={value.cardPhotoLift ?? 14}
          change={(cardPhotoLift) => patchContent(id, { cardPhotoLift })} />
      </>}
      {storeTiming(250)}
    </>
    if (kind === 'CAR4') return <>{toggle('imageSwap', 'Fade between gallery photos', true)}{storeTiming(220)}</>
    if (kind === 'SIDE7') return <>{toggle('cartMotion', 'Animate the drawer and cart count', true)}{storeTiming(240)}</>
    if (kind === 'TST10') return toggle('countMotion', 'Draw the rating bars', true)
    if (kind === 'IMG5') return toggle('skeleton', 'Show a loading skeleton', false)
    if (kind === 'GRID5' && (value.shopFilters || value.filterStyle === 'chips')) return <>
      {toggle('filterMotion', 'Animate filtering', true)}
      {value.filterMotion !== false && <Numeric label="Filter transition (ms)" min={100} max={1000} value={value.transitionMs ?? 240}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
    </>
    if (kind === 'HERO4') return <>
      {toggle('heroLetters', 'Reveal letters one by one', true)}
      {value.heroLetters !== false && <Numeric label="Delay between letters (ms)" min={10} max={80} value={value.letterInterval ?? 25}
        change={(letterInterval) => patchContent(id, { letterInterval })} />}
      {toggle('heroImageMotion', 'Loop a slow image zoom', true)}
      {value.heroImageMotion !== false && <Numeric label="Image loop (seconds)" min={8} max={90} value={value.motionDuration ?? 24}
        change={(motionDuration) => patchContent(id, { motionDuration })} />}
    </>
    if (kind === 'TST4') return <>
      {toggle('wordReveal', 'Reveal the quote word by word', true)}
      {value.wordReveal !== false && <Numeric label="Delay between words (ms)" min={0} max={400} value={value.staggerInterval ?? 60}
        change={(staggerInterval) => patchContent(id, { staggerInterval })} />}
    </>
    if (kind === 'CARD3') return toggle('overlayReveal', 'Reveal details on hover or tap', true)
    if (kind === 'BTN8') return <Numeric label="Magnetic pull (px)" min={0} max={8} value={value.magneticStrength ?? 8}
      change={(magneticStrength) => patchContent(id, { magneticStrength })} />
    if (kind === 'GRID9' || kind === 'GRID10') return <>
      {toggle('scrollEffect', kind === 'GRID9' ? 'Travel sideways while scrolling' : 'Stack cards while scrolling', true)}
      {kind === 'GRID9' ? <Numeric label="Desktop panel width (px)" min={220} max={720} value={value.gallerySize ?? 440}
        change={(gallerySize) => patchContent(id, { gallerySize })} /> :
        <Numeric label="Offset between stacked cards (px)" min={0} max={48} value={value.stackOverlap ?? 20}
          change={(stackOverlap) => patchContent(id, { stackOverlap })} />}
    </>
    if (kind === 'INFO3') return <>
      {toggle('countMotion', 'Count up when visible', true)}
      {value.countMotion !== false && <Numeric label="Count-up duration (ms)" min={150} max={3000} value={value.countDuration ?? 850}
        change={(countDuration) => patchContent(id, { countDuration })} />}
    </>
    if (kind === 'CARD2') return <>
      {toggle('spotlight', 'Pointer and keyboard spotlight', true)}
      {value.spotlight !== false && <>
        <Numeric label="Spotlight size (px)" min={140} max={480} value={value.spotlightSize ?? 260}
          change={(spotlightSize) => patchContent(id, { spotlightSize })} />
        <Numeric label="Spotlight opacity (%)" min={0} max={100} value={value.glowIntensity}
          change={(glowIntensity) => patchContent(id, { glowIntensity })} />
      </>}
      {toggle('tilt', 'Tilt toward the pointer', true)}
      {value.tilt !== false && <Numeric label="Tilt angle" min={1} max={8} value={value.tiltDegrees ?? 4}
        change={(tiltDegrees) => patchContent(id, { tiltDegrees })} />}
    </>
    if (kind === 'CARD6') return <>
      {toggle('portraitColor', 'Reveal portrait color on hover or focus', false)}
      {value.portraitColor && <Numeric label="Portrait color fade (ms)" min={100} max={2000} value={value.transitionMs ?? 300}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
      {toggle('ring', 'Rotate the portrait ring', true)}
      {toggle('stagger', 'Reveal profile links', true)}
      {value.stagger !== false && <Numeric label="Delay between links (ms)" min={0} max={400} value={value.staggerInterval ?? 100}
        change={(staggerInterval) => patchContent(id, { staggerInterval })} />}
    </>
    if (kind === 'IMG3' || kind === 'CARD4') {
      const arch = kind === 'IMG3'
      const enabled = arch ? value.archRise !== false : value.cardWipe !== false
      return <>
        {arch ? toggle('archRise', 'Rise into the image frame', true) : toggle('cardWipe', 'Sweep accent over the image', true)}
        {enabled && <Numeric label={arch ? 'Image reveal (ms)' : 'Image wipe (ms)'} min={100} max={2000}
          value={value.transitionMs ?? (arch ? 620 : 300)} change={(transitionMs) => patchContent(id, { transitionMs })} />}
      </>
    }
    if (kind === 'BTN7') return <>
      <label className="structure-field">Reveal floating label<select value={value.floatingReveal ?? 'intro'} onChange={(event) =>
        patchContent(id, { floatingReveal: event.target.value as BuilderContent['floatingReveal'] })}>
        <option value="intro">Expand on first view</option><option value="hover">Expand on hover or focus</option><option value="always">Always expanded</option>
      </select></label>
      {value.floatingReveal !== 'always' && <Numeric label="Label reveal (ms)" min={100} max={2000} value={value.transitionMs ?? 300}
        change={(transitionMs) => patchContent(id, { transitionMs })} />}
    </>
    if (kind === 'CARD7' && value.featuredPlan) return toggle('priceGlow', 'Animate featured border', true)
    if (kind === 'BG5') return <>
      {toggle('stagger', 'Drift the waves', true)}
      <Numeric label="Wave cycle (seconds)" min={8} max={90} value={value.motionDuration ?? 24} change={(motionDuration) => patchContent(id, { motionDuration })} />
      <Numeric label="Wave strength (%)" min={0} max={100} value={value.intensity ?? 45} change={(intensity) => patchContent(id, { intensity })} />
    </>
    if (kind === 'BG2') return <>
      {toggle('stagger', 'Drift the gradient', true)}
      <Numeric label="Drift cycle (seconds)" min={8} max={90} value={value.motionDuration ?? 24}
        change={(motionDuration) => patchContent(id, { motionDuration })} />
      <Numeric label="Glow intensity (%)" min={0} max={100} value={value.intensity ?? 70}
        change={(intensity) => patchContent(id, { intensity })} />
    </>
    if (kindIn(gridKinds, kind) || ['TEXT3','INFO5','GRID4','GROUP','PRC6'].includes(kind)) return <>
      {toggle('stagger', 'Reveal items in sequence', ['TEXT3','INFO5','GRID4','PRC6'].includes(kind))}
      {kind === 'PRC6' && value.stagger !== false && <>
        <label className="structure-field">Course reveal
          <select value={value.courseReveal ?? 'rise'} onChange={(event) =>
            patchContent(id, { courseReveal: event.target.value as BuilderContent['courseReveal'] })}>
            <option value="rise">Fade up</option><option value="fade">Fade in</option>
          </select>
        </label>
        <Numeric label="Course reveal duration (ms)" min={100} max={2000} value={value.transitionMs}
          change={(transitionMs) => patchContent(id, { transitionMs })} />
      </>}
      <Numeric label="Delay between items (ms)" min={0} max={400} value={value.staggerInterval ?? 80}
        change={(staggerInterval) => patchContent(id, { staggerInterval })} />
    </>
    return null
  }

  return <>
    <CsvImport available={builderLimit - builder.insertedElements.length}
      insert={(source) => update((current) => copyBuilderNodes(source, current, source.insertedElements, new Map([['home', props.page.id]])).builder)} />
    {combinationsOpen && <dialog ref={dialog} className="export-dialog combination-dialog" aria-labelledby="combination-heading" onClose={() => setCombinationsOpen(false)}>
      <div className="dialog-heading"><h2 id="combination-heading">Use a combination</h2>
        <button type="button" className="icon-button" aria-label="Close combinations" onClick={() => dialog.current?.close()}><X size={19} /></button>
      </div>
      <label className="structure-field">Combination<select value={combination} onChange={(event) => setCombination(event.target.value)}>
        <optgroup label="Sections">{combinations.filter(({ site }) => !site).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</optgroup>
        <optgroup label="Website layouts">{combinations.filter(({ site }) => site).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</optgroup>
        {!!builder.combinations?.length && <optgroup label="Saved combinations">{builder.combinations.map(({ id, name }) =>
          <option key={id} value={id}>{name}</option>)}</optgroup>}
      </select></label>
      {recipe?.site ? <>
        <label className="check-control"><input type="checkbox" checked={multi}
          onChange={(event) => setMulti(event.target.checked)} /> Add separate pages for this layout</label>
        <label className="check-control"><input type="checkbox" checked={theme}
          onChange={(event) => setTheme(event.target.checked)} /> Apply the layout’s color palette</label>
      </> : selectedNode && <label className="structure-field">Combination placement<select value={place}
        onChange={(event) => setPlace(event.target.value as typeof place)}>
        <option value="page">On this page</option>
        <option value="inside" disabled={!selected?.canContain}>Inside selected element</option>
        {(['above','below','left','right'] as const).map((position) =>
          <option key={position} disabled={!selected?.canPlaceBeside} value={position}>{position} of selected element</option>)}
      </select></label>}
      <button className="button primary-button" type="button" disabled={!recipe?.site && place !== 'page' && (!canNest || !selectedNode || (createsForm && withinForm))}
        onClick={() => {
          dialog.current?.close()
          insertCombination(combination, !!recipe?.site && multi, !!recipe?.site && theme,
            !recipe?.site && place !== 'page' && selectedNode ? { position: place, target: selectedNode.id } : undefined)
        }}>Insert combination</button>
      {saved && <button className="inline-action" type="button" onClick={() => {
        setCombination(combinations[0].id)
        update((current) => ({ ...current, combinations: current.combinations?.filter(({ id }) => id !== saved.id) }))
      }}>Remove saved combination</button>}
    </dialog>}
    <ElementInspector {...props} blank customOnly limit={builderLimit} kinds={insertableKinds} customContent={content}
      approveRemove={(id) => {
        const references = referencesTo(builder, id)
        return !references.length || window.confirm('Delete this element? It is referenced by ' + references.join(', ') + '.')
      }}
      customAnimation={(entry) => {
        const value = builder.content[entry.id]
        const settings = builder.elementEdits[entry.id] ?? {}
        const supportsCurtain = kindIn(imageKinds, entry.kind) || ['SECTION','GROUP','HERO5','GRID6','GRID8','GRID9'].includes(entry.kind)
        return <>
          {(entry.kind === 'IMG8' || (kindIn(imageKinds, entry.kind) && value?.lightbox)) && <details className="portfolio-group"><summary>Lightbox</summary>
            <label className="check-control"><input type="checkbox" checked={value?.lightboxZoom !== false}
              onChange={(event) => patchContent(entry.id, { lightboxZoom: event.target.checked })} /> Expand the photo from its thumbnail</label>
            {value?.lightboxZoom !== false && <Numeric label="Lightbox zoom duration (ms)" min={100} max={2000}
              value={value?.lightboxDuration ?? 360} change={(lightboxDuration) => patchContent(entry.id, { lightboxDuration })} />}
          </details>}
          {supportsCurtain && <details className="portfolio-group"><summary>Curtain reveal</summary>
            <label className="check-control"><input type="checkbox" checked={value?.curtainReveal ?? false} onChange={(event) =>
              patchContent(entry.id, { curtainReveal: event.target.checked })} /> Reveal with a curtain on scroll</label>
            {value?.curtainReveal && <>
              <label className="structure-field">Curtain direction<select value={value.curtainDirection ?? 'right'} onChange={(event) =>
                patchContent(entry.id, { curtainDirection: event.target.value as BuilderContent['curtainDirection'] })}>
                <option value="right">Right</option><option value="left">Left</option><option value="up">Up</option><option value="down">Down</option>
              </select></label>
              <Numeric label="Curtain duration (ms)" min={100} max={3000} value={settings.duration ?? 680} change={(duration) => patchOptions(entry.id, { duration })} />
              <Numeric label="Curtain delay (ms)" min={0} max={3000} value={settings.delay ?? 0} change={(delay) => patchOptions(entry.id, { delay })} />
              <label className="structure-field">Curtain easing<select value={settings.easing ?? 'ease-out'} onChange={(event) =>
                patchOptions(entry.id, { easing: event.target.value as ElementOptions['easing'] })}>
                {easingOptions.map((easing) => <option key={easing}>{easing}</option>)}
              </select></label>
              <Numeric label="Curtain opacity (%)" min={0} max={100} value={settings.intensity ?? 100} change={(intensity) => patchOptions(entry.id, { intensity })} />
              <Numeric label="Curtain passes" min={1} max={12} value={settings.repeat ?? 1} change={(repeat) => patchOptions(entry.id, { repeat })} />
              <label className="structure-field">Curtain color<input type="color" value={value.curtainColor ?? '#191716'}
                onChange={(event) => patchContent(entry.id, { curtainColor: event.target.value })} /></label>
              {value.curtainColor && <button className="inline-action" type="button"
                onClick={() => patchContent(entry.id, { curtainColor: undefined })}>Use theme curtain color</button>}
            </>}
          </details>}
          {componentAnimation(entry)}
        </>
      }}
      addCombination={() => { setPlace('page'); setCombinationsOpen(true) }}
      customLayout={(entry) => {
        const node = builder.insertedElements.find(({ id }) => id === entry.id)
        if (!node) return null
        const relativeTo = node.placement?.position === 'inside' ? node : builder.insertedElements.find(({ id }) => id === node.placement?.target) ?? node
        const bento = builder.insertedElements.some(({ id, kind }) => id === ownerId(relativeTo) && kind === 'GRID3')
        const config = builder.content[node.id]
        return <>
          {entry.kind === 'HOTSPOT' && <fieldset className="portfolio-group"><legend>Marker position on the image</legend>
            <Numeric label="Horizontal position (%)" min={0} max={100} value={config?.hotspotX ?? 50} change={(hotspotX) => patchContent(node.id, { hotspotX })} />
            <Numeric label="Vertical position (%)" min={0} max={100} value={config?.hotspotY ?? 50} change={(hotspotY) => patchContent(node.id, { hotspotY })} />
            {(['hotspotTablet','hotspotPhone'] as const).map((key) => {
              const device = key === 'hotspotTablet' ? 'Tablet' : 'Phone'
              const position = config?.[key]
              return <div key={key}>
                <label className="check-control"><input type="checkbox" checked={!!position} onChange={(event) => patchContent(node.id,
                  { [key]: event.target.checked ? { x: config?.hotspotX ?? 50, y: config?.hotspotY ?? 50 } : undefined })} /> Use a different position on {device.toLowerCase()}</label>
                {position && <>
                  <Numeric label={device + ' horizontal position (%)'} min={0} max={100} value={position.x} change={(x) =>
                    patchContent(node.id, { [key]: { ...position, x: x ?? 50 } })} />
                  <Numeric label={device + ' vertical position (%)'} min={0} max={100} value={position.y} change={(y) =>
                    patchContent(node.id, { [key]: { ...position, y: y ?? 50 } })} />
                </>}
              </div>
            })}
          </fieldset>}
          {bento && <label className="structure-field">Featured grid width<select value={builder.content[node.id]?.bentoSpan ?? ''}
            onChange={(event) => patchContent(node.id, { bentoSpan: event.target.value === '1' ? 1 : event.target.value === '2' ? 2 : undefined })}>
            <option value="">Automatic</option><option value="1">One column</option><option value="2">Two columns</option>
          </select></label>}
          {!ownerId(node) && <label className="check-control"><input type="checkbox"
            checked={builder.content[node.id]?.shared ?? starterValue(node.kind).shared ?? false}
            onChange={(event) => patchContent(node.id, { shared: event.target.checked })} /> Show on all pages</label>}
          <MoveElement key={node.id} entry={entry} builder={builder} entries={props.entries} page={props.page.id} update={update} />
          <details className="portfolio-group"><summary>Save as a combination</summary>
            <Input label="Combination name" value={savedName} limit={80} change={setSavedName} />
            <button className="button secondary-button" type="button" disabled={(builder.combinations?.length ?? 0) >= 20} onClick={() => {
              const name = savedName.trim() || combinationName(node, builder)
              update((current) => saveBuilderCombination(current, node.id, name))
              setSavedName('')
            }}>Save combination</button>
          </details>
        </>
      }}
      portfolio={{ ...portfolioDefaults, insertedElements: builder.insertedElements, elementEdits: builder.elementEdits }}
      commit={(change, operation) => update((current) => {
        const changed = change({ ...portfolioDefaults, insertedElements: current.insertedElements, elementEdits: current.elementEdits })
        let nodes = changed.insertedElements ?? []
        let edits = changed.elementEdits ?? {}
        const values = { ...current.content }
        if (operation?.action === 'remove') {
          const family = branch(current.insertedElements, operation.id)
          nodes = nodes.filter(({ id }) => !family.has(id))
          edits = Object.fromEntries(Object.entries(edits).filter(([id]) => !Array.from(family).some((owner) => id === owner || id.startsWith(owner + '-'))))
          for (const id of family) delete values[id]
        }
        if (operation?.action === 'insert') {
          const root = nodes.find(({ id }) => id === operation.id)
          if (!root) return current
          const origin = operation.duplicate
          if (origin && current.insertedElements.some(({ id }) => id === origin.id)) {
            const original = current.insertedElements.find(({ id }) => id === origin.id)!
            const members = branch(current.insertedElements, original.id)
            if (current.insertedElements.length + members.size > builderLimit) return current
            const cloned = copyBuilderNodes(current, emptyBuilder, current.insertedElements.filter(({ id }) => members.has(id)),
              new Map([[original.page, root.page]]), new Map([[original.id, root.id]])).builder
            Object.assign(values, cloned.content)
            edits = { ...edits, ...cloned.elementEdits, [root.id]: {
              ...edits[root.id], ...cloned.elementEdits[root.id], hidden: undefined, removed: undefined,
            } }
            nodes = [...nodes.filter(({ id }) => id !== root.id), ...cloned.insertedElements.map((item) => item.id === root.id ? root : item)]
          } else {
            const sample = starterValue(root.kind)
            if (root.kind === 'HEAD1' || root.kind === 'HEAD4') sample.pageHeading = !embedded && !nodes.some(({ id, page, kind }) =>
              id !== root.id && page === root.page && (kind === 'HEAD1' || kind === 'HEAD4') && (values[id]?.pageHeading ?? true))
            const defaults = starterChildren[root.kind]
            if (defaults) {
              const starter = flatten({ [root.page]: defaults })
              if (nodes.length + starter.insertedElements.length <= builderLimit) {
                nodes = [...nodes, ...starter.insertedElements.map((node) => ({ ...node, parent: node.parent ?? root.id }))]
                Object.assign(values, starter.content)
              }
            }
            values[root.id] = sample
          }
        }
        return { ...current, insertedElements: nodes, elementEdits: edits, content: values }
      })} />
  </>
}

function MoveElement({ entry, builder, entries, page, update }: {
  entry: ElementEntry; builder: Builder; entries: ElementEntry[]; page: string; update: Props['update']
}) {
  const [target, setTarget] = useState('')
  const [position, setPosition] = useState<ElementPlacement['position']>('inside')
  const family = branch(builder.insertedElements, entry.id)
  const source = builder.insertedElements.find(({ id }) => id === entry.id)
  if (!source) return null
  const options = entries.filter((item) => !family.has(item.id) &&
    builder.insertedElements.some(({ id, page: owner }) => item.id === id && owner === source.page) &&
    !builder.elementEdits[item.id]?.locked && (item.canContain || item.canPlaceBeside))
  const selected = options.find(({ id }) => id === target)
  const possible = position === 'inside' ? selected?.canContain : selected?.canPlaceBeside
  const containsForm = builder.insertedElements.some(({ id, kind }) => family.has(id) && kindIn(formKinds, kind))
  let parent = position === 'inside' ? selected : entries.find(({ id }) => id === selected?.parent)
  let nestedForm = false
  while (parent) {
    if (kindIn(formKinds, parent.kind)) nestedForm = true
    const parentId = parent.parent
    parent = entries.find(({ id }) => id === parentId)
  }
  function move() {
    const placement = selected && possible ? { target, position } : undefined
    update((current) => placementAllowed(current, family, placement) ? moveCanvasElement(current, entry.id, page, placement) : current)
  }
  return <details className="portfolio-group"><summary>Move to another location</summary>
    <label className="structure-field">Target element<select value={target} onChange={(event) => setTarget(event.target.value)}>
      <option value="">Top level of this page</option>{options.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
    </select></label>
    {selected && <label className="structure-field">Relative placement<select value={position} onChange={(event) =>
      setPosition(event.target.value as ElementPlacement['position'])}>
      {(['inside','above','below','left','right'] as const).map((value) => <option key={value} value={value}
        disabled={value === 'inside' ? !selected.canContain : !selected.canPlaceBeside}>{value}</option>)}
    </select></label>}
    <button type="button" className="inline-action" disabled={!!target && (!possible || (containsForm && nestedForm))}
      onClick={move}>Move element</button>
  </details>
}
