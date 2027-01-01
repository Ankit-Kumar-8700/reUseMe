import '@fontsource-variable/inter'
import { lazy, Suspense, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useShallow } from 'zustand/react/shallow'
import {
  ArrowDownToLine, ArrowLeft, ArrowUpRight, Braces, Check, CircleAlert,
  Code2, Columns2, FolderOpen, Globe2, Layers3, ListTree, Maximize, Monitor, PanelTop,
  Redo2, Save, Smartphone, Tablet, Undo2, X,
} from 'lucide-react'
import { ImageFields } from './portfolio-editor'
import { editorSpanish, StudioLanguage, useStudioText } from './studio-language'
import { applyDesign, initialProject, projectSchema, saveTemplate, useProject, type Project, type SavedTemplate } from '../project/project'
import { createZip, projectWarnings, renderSite, siteAssets, websiteSource } from '../exports/export'
import { projectDiagnostics } from '../exports/project-diagnostics'
import { checkFinalFiles, type FileIssue } from '../exports/file-checks'
import { reviewSourceOverrides, type SourceReview } from '../exports/source-review'
import { exportStacks, isPythonStack, pageSourcePath, publicDirectory, stackNames, type ExportStack } from '../exports/export-stacks'
import { newId, pageFile } from '../project/layout'
import { personalLayer } from '../project/personal-layout'
import { isPersonalSection, personalReferences, placePersonalElement } from '../project/personal-canvas'
import { linkedArticlePage } from '../catalog/builder/article-page'
import {
  acceptSourceOverride, activeOverrides, saveSourceOverride, sourceFile, withoutSourceOverride, type SourceFiles,
} from '../project/source-overrides'
import { PageEditor } from './structure-editor'
import { readElementEntries } from '../catalog/elements/render'
import type { BuiltInTemplate } from './template-picker'
import { portfolioDesign } from '../catalog/portfolio/template'
import { resumeDesign } from '../catalog/resume/template'
import { photographyDesign } from '../catalog/photography/template'
import { newCanvasContent } from '../catalog/builder/starters'
import { BuilderInspector } from './builder-inspector'
import { copyBuilderNodes } from '../catalog/builder/combinations'
import { moveCanvasElement, placementAllowed } from '../catalog/builder/canvas'
import { insertableKinds, elementLibrary, type InsertableKind, type ElementPlacement } from '../catalog/elements/model'
import { builderThemeNames, emptyBuilder } from '../catalog/builder/model'
import { appendCombination } from '../catalog/builder/combinations'
import { storeProducts, storeVariants } from '../catalog/builder/store-model'
import { developerDesign } from '../catalog/developer/template'
import { creatorDesign } from '../catalog/creator/template'
import { consultantDesign } from '../catalog/consultant/template'
import { constructionDesign } from '../catalog/construction/template'
import { firmDesign } from '../catalog/firm/template'
import { agencyDesign } from '../catalog/agency/template'
import { corporateDesign } from '../catalog/corporate/template'
import { storeDesign } from '../catalog/store/template'
import { downloadDesign } from '../catalog/downloads/template'
import { fashionDesign } from '../catalog/fashion/template'
import { electronicsDesign } from '../catalog/electronics/template'
import { groceryDesign } from '../catalog/grocery/template'
import { saasDesign } from '../catalog/saas/template'
import { launchDesign } from '../catalog/launch/template'
import { mobileAppDesign } from '../catalog/mobile-app/template'
import { developerToolDesign } from '../catalog/developer-tool/template'
import { waitlistDesign } from '../catalog/waitlist/template'
import { restaurantDesign } from '../catalog/restaurant/template'
import { bakeryDesign } from '../catalog/bakery/template'
import { fineDiningDesign } from '../catalog/fine-dining/template'
import { resortDesign } from '../catalog/resort/template'
import { foodTruckDesign } from '../catalog/food-truck/template'
import './studio.css'
import { PreviewSettings, type PreviewSize, type PreviewStyleState } from './preview-settings'
import { SessionTools } from './session-tools'

const devices = [
  { name: 'Desktop', layout: 'desktop', icon: Monitor, width: undefined },
  { name: 'Tablet', layout: 'tablet', icon: Tablet, width: 820 },
  { name: 'Mobile', layout: 'phone', icon: Smartphone, width: 375 },
] as const
type Device = typeof devices[number]['name']
type Panel = 'details' | 'pages' | 'layers'
const spanish: Record<string,string> = {
  'Browser session': 'Sesión del navegador', 'Unsaved edits': 'Cambios sin guardar', 'Template draft': 'Borrador de plantilla',
  'Choose a template': 'Elegir una plantilla', 'Edit site details': 'Editar datos del sitio', 'Manage pages': 'Gestionar páginas',
  'Browse elements': 'Ver elementos', 'Open source code': 'Abrir el código fuente', 'Show visual preview': 'Mostrar vista previa',
  'Save project file': 'Guardar archivo del proyecto', 'Export ZIP': 'Exportar ZIP', 'Undo last edit': 'Deshacer el último cambio',
  'Redo last edit': 'Rehacer el último cambio', 'Site details': 'Datos del sitio', 'Elements': 'Elementos', 'Pages': 'Páginas',
  'Preview': 'Vista previa', 'Code': 'Código', 'Place on canvas': 'Colocar en el lienzo',
  'Open project file': 'Abrir archivo del proyecto', 'Undo': 'Deshacer', 'Redo': 'Rehacer',
  'Search Studio commands': 'Buscar comandos de Studio', 'Session snapshots': 'Capturas de la sesión',
  'Studio commands': 'Comandos de Studio', 'Close session tools': 'Cerrar herramientas de sesión',
  'Search commands': 'Buscar comandos', 'No matching commands.': 'No hay comandos que coincidan.',
  'Snapshots stay in this tab. Save a project file to keep a copy on your device.':
    'Las capturas se conservan en esta pestaña. Guarda el archivo del proyecto para conservar una copia en tu dispositivo.',
  'Snapshot name': 'Nombre de la captura', 'Save snapshot': 'Guardar captura', 'Restore': 'Restaurar',
  'Remove snapshot': 'Eliminar captura', 'No snapshots in this session.': 'No hay capturas en esta sesión.',
  'Snapshot restored. Use Undo to return to the previous project.':
    'Captura restaurada. Usa Deshacer para volver al proyecto anterior.',
}
type Draft = { original: Project; past: Project[]; future: Project[]; page: string; panel: Panel; baseline: Project; id: string; name: string; originalName: string }
const SourceWorkspace = lazy(() => import('./source-workspace'))
const TemplatePicker = lazy(() => import('./template-picker'))
const ElementInspector = lazy(() => import('./element-inspector').then(({ ElementInspector }) => ({ default: ElementInspector })))
const PhotographyInspector = lazy(() => import('./photography-inspector').then(({ PhotographyInspector }) => ({ default: PhotographyInspector })))
const ResumeInspector = lazy(() => import('./resume-inspector').then(({ ResumeInspector }) => ({ default: ResumeInspector })))
const previewDelay = 2000

function Field({ label, value, onChange, multiline = false, limit = multiline ? 240 : 1500 }: {
  label: string; value: string; onChange: (value: string) => void; multiline?: boolean; limit?: number
}) {
  const id = useId()
  const t = useStudioText()
  return <div className="field"><div className="field-label"><label htmlFor={id}>{t(label)}</label></div>
    {multiline
      ? <textarea id={id} value={value} maxLength={limit} onChange={(event) => onChange(event.target.value)} rows={3} />
      : <input id={id} value={value} onChange={(event) => onChange(event.target.value)} />}</div>
}

function download(bytes: Uint8Array, name: string, type = 'application/zip') {
  const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes).buffer], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Studio() {
  const { project, edit, past, future, undo, redo } = useProject()
  const visualProject = useProject(useShallow(({ project }) => ({ ...project, sourceOverrides: initialProject.sourceOverrides, templates: initialProject.templates })))
  const [panel, setPanel] = useState<Panel>('layers')
  const [sharedCatalog, setSharedCatalog] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [pageId, select] = useState('home')
  const [selectedElement, setSelectedElement] = useState('')
  const [saved, setSaved] = useState(initialProject)
  const [choosingTemplate, setChoosingTemplate] = useState(false)
  const [device, setDevice] = useState<Device>(() => matchMedia('(max-width: 620px)').matches ? 'Mobile' : 'Desktop')
  const [previewSize, setPreviewSize] = useState<PreviewSize>()
  const [previewRotated, setPreviewRotated] = useState(false)
  const [previewZoom, setPreviewZoom] = useState(100)
  const [previewStyle, setPreviewStyle] = useState<PreviewStyleState>('normal')
  const [mode, setMode] = useState<'preview' | 'code' | 'split'>('preview')
  const [sourceSnapshot, setSourceSnapshot] = useState<{ model: Project; files?: SourceFiles } | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportReview, setExportReview] = useState<{ project: Project; result: SourceReview } | null>(null)
  const [fileChoice, setFileChoice] = useState<{ scope: string; filename: string } | null>(null)
  const [full, setFull] = useState(false)
  const [notice, setNotice] = useState('')
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const [language, setLanguage] = useState<'en' | 'es'>('en')
  const translate = (key: string) => language === 'es' ? spanish[key] ?? editorSpanish[key] ?? key : key
  const [canvasTool, setCanvasTool] = useState<'add' | 'move'>()
  const [canvasKind, setCanvasKind] = useState<InsertableKind>('HEAD1')
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const showPreview = mode !== 'code'
  const showCode = mode !== 'preview'
  const preset = devices.find(({ name }) => name === device)!
  const previewDefaults = { width: preset.width ?? 1280, height: device === 'Desktop' ? 800 : device === 'Tablet' ? 1040 : 812 }
  const requestedSize = previewSize ?? (previewRotated ? previewDefaults : undefined)
  const viewport = requestedSize && {
    width: Math.min(2560, Math.max(280, previewRotated ? requestedSize.height : requestedSize.width)),
    height: Math.min(2560, Math.max(240, previewRotated ? requestedSize.width : requestedSize.height)),
  }
  const previewLayout = viewport ? viewport.width < 640 ? 'phone' : viewport.width < 1024 ? 'tablet' : 'desktop' : preset.layout
  function choosePreset(name: Device) {
    setDevice(name)
    setPreviewRotated(false)
    setPreviewSize(undefined)
  }
  const frame = useRef<HTMLIFrameElement>(null)
  const pendingAnchor = useRef<string | undefined>(undefined)
  const pendingStoreCategory = useRef<string | undefined>(undefined)
  const previewScroll = useRef({ page: '', y: 0 })
  const previewCart = useRef<{ scope: number; entries: Array<[string, number]> }>({ scope: 0, entries: [] })
  const previewWishlist = useRef<{ scope: number; entries: string[] }>({ scope: 0, entries: [] })
  const previewComparison = useRef<{ scope: number; entries: string[] }>({ scope: 0, entries: [] })
  const previewSearchHistory = useRef<{ scope: number; entries: string[] }>({ scope: 0, entries: [] })
  const revealSelection = useRef(false)
  const scope = useRef(0)
  const editorScope = scope.current
  const draftChanged = !!draft && (project !== draft.baseline || draft.name !== draft.originalName)
  const dirty = (draft?.original ?? project) !== saved || draftChanged
  const page = project.layout.pages.find(({ id }) => id === pageId)
    ?? project.layout.pages.find(({ id }) => id === project.layout.home)!
  const [previewSnapshot, setPreviewSnapshot] = useState(() => ({ model: visualProject, pageId: page.id, scope: editorScope }))
  const samePreviewPage = previewSnapshot.pageId === page.id && previewSnapshot.scope === editorScope
  const previewModel = samePreviewPage ? previewSnapshot.model : visualProject
  const previewPending = previewModel !== visualProject
  const preview = useMemo(() => renderSite(previewModel, { preview: true, pageId: page.id }), [previewModel, page.id])
  const hasTemplate = !!(project.portfolio || project.resume || project.photography || project.developer || project.creator)
  const composition = project.creator ?? project.developer ?? project.photography
  const elements = useMemo(() => readElementEntries(preview), [preview])
  const nativeEntries = hasTemplate ? elements.filter((entry) => !entry.sharedCatalog) : elements
  const nativeModel = personalLayer(project)?.model
  const nativeNodes = nativeModel?.insertedElements ?? []
  const canMoveSelected = (project.builder?.insertedElements.some(({ id }) => id === selectedElement) ||
    nativeNodes.some(({ id }) => id === selectedElement) || isPersonalSection(project, selectedElement)) && !(project.builder?.elementEdits[selectedElement]?.locked ||
    nativeModel?.elementEdits?.[selectedElement]?.locked)
  const canvasTargets = useMemo(() => {
    const nodes = new Set(project.builder?.insertedElements.map(({ id }) => id))
    return elements.filter(({ id, sharedCatalog }) => {
      if (sharedCatalog || !hasTemplate) return nodes.has(id) && !project.builder?.elementEdits[id]?.locked &&
        !project.builder?.elementEdits[id]?.hidden
      const edit = nativeModel?.elementEdits?.[id]
      return !edit?.locked && !edit?.hidden && !edit?.removed
    }).map(({ id, canContain, canPlaceBeside, sharedCatalog }) => ({
      id, inside: !!canContain, beside: !!canPlaceBeside, native: hasTemplate && !sharedCatalog,
    }))
  }, [elements, project.builder, nativeModel, hasTemplate])
  function configureCanvas(channel: Window | null | undefined) {
    channel?.postMessage({ type: 'reuseme:canvas-tool', mode: canvasTool, targets: canvasTargets, selected: selectedElement }, '*')
  }
  const sourceFiles = sourceSnapshot?.model === visualProject ? sourceSnapshot.files : undefined
  const sourceError = sourceSnapshot?.model === visualProject && sourceSnapshot.files === undefined
  const sourceImages = useMemo(() => showCode
    ? new Map([...siteAssets(visualProject)].map(([data, path]) => [path, data])) : undefined, [showCode, visualProject])
  const overrides = useMemo(() => activeOverrides(project.stack, project.sourceOverrides), [project.stack, project.sourceOverrides])
  const sourceScope = `${project.stack}:${page.id}`
  const currentFile = fileChoice?.scope === sourceScope && (
    (sourceFiles && Object.hasOwn(sourceFiles, fileChoice.filename)) || overrides.some(({ path }) => path === fileChoice.filename)
  ) ? fileChoice.filename : pageSourcePath(project.stack, pageFile(project.layout, page))
  const checks = useMemo(() => exportOpen ? projectSchema.safeParse(project) : undefined, [exportOpen, project])
  const readyReview = exportReview?.project === project ? exportReview.result : undefined
  const reviewNeeded = checks?.success && overrides.length > 0
  const errors = [
    ...(checks && !checks.success ? checks.error.issues.map((issue) => `${issue.path.join(' ? ')}: ${issue.message}`) : []),
    ...(readyReview?.errors ?? []),
    ...(reviewNeeded && sourceError ? ['Source files are unavailable for review.'] : []),
  ]
  const warnings = exportOpen ? [...projectWarnings(project), ...(readyReview?.warnings ?? [])] : []
  const fileErrors = readyReview?.fileIssues?.filter(({ severity }) => severity === 'error') ?? []
  const fileWarnings = readyReview?.fileIssues?.filter(({ severity }) => severity === 'warning') ?? []
  const diagnostics = useMemo(() => checks?.success ? projectDiagnostics(checks.data) : [], [checks])

  useLayoutEffect(() => {
    const next = { model: visualProject, pageId: page.id, scope: editorScope }
    if (!samePreviewPage) {
      setPreviewSnapshot(next)
    } else if (previewPending) {
      const timer = window.setTimeout(() => setPreviewSnapshot(next), previewDelay)
      return () => window.clearTimeout(timer)
    }
  }, [visualProject, page.id, editorScope, samePreviewPage, previewPending])

  useEffect(() => {
    if (!showCode && !reviewNeeded) return
    let cancelled = false
    void websiteSource(visualProject).then((files) => {
      if (!cancelled) setSourceSnapshot({ model: visualProject, files })
    }).catch(() => {
      if (!cancelled) setSourceSnapshot({ model: visualProject })
    })
    return () => { cancelled = true }
  }, [showCode, reviewNeeded, visualProject])

  useEffect(() => {
    if (!reviewNeeded || !sourceFiles) return
    let cancelled = false
    void reviewSourceOverrides(project.stack, sourceFiles, overrides).then((result) => {
      if (!cancelled) {
        const assets = Array.from(siteAssets(project).values(), (path) => publicDirectory(project.stack) + path)
        const fileIssues = checkFinalFiles(project.stack, result.files, assets, overrides.filter(({ path }) =>
          !result.conflicts.includes(path)).map(({ path }) => path), sourceFiles)
        setExportReview({ project, result: { ...result, fileIssues } })
      }
    }).catch(() => {
      if (!cancelled) setExportReview({ project, result: {
        files: {}, errors: ['Could not check the source overrides.'], warnings: [], conflicts: [],
      } })
    })
    return () => { cancelled = true }
  }, [reviewNeeded, sourceFiles, project, overrides])

  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => {
    function navigate(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== 'null') return
      if (event.data?.type === 'reuseme:navigate' && project.layout.pages.some(({ id }) => id === event.data.page)) {
        pendingAnchor.current = typeof event.data.anchor === 'string' ? event.data.anchor : undefined
        pendingStoreCategory.current = typeof event.data.category === 'string' ? event.data.category : undefined
        select(event.data.page)
      }
      if (canvasTool && event.data?.type === 'reuseme:canvas-cancel') setCanvasTool(undefined)
      if (canvasTool && event.data?.type === 'reuseme:canvas-place') {
        const target = canvasTargets.find(({ id }) => id === event.data.target)
        const position = event.data.position
        if (event.data.target && (!target || !(position === 'inside' ? target.inside :
          (position === 'above' || position === 'below') && target.beside))) return
        const placement: ElementPlacement | undefined = target ? { target: target.id, position } : undefined
        const builder = project.builder ?? emptyBuilder
        const sourceId = typeof event.data.source === 'string' ? event.data.source : selectedElement
        const nativeMove = canvasTool === 'move' && (nativeNodes.some(({ id }) => id === sourceId) || isPersonalSection(project, sourceId))
        if ((target?.native && canvasTool === 'add') || nativeMove) {
          if (target && !target.native) { setNotice('Choose a destination in the template for this element.'); return }
          const id = nativeMove ? sourceId : 'element-' + crypto.randomUUID().slice(0, 20)
          const placed = placePersonalElement(project, nativeEntries, page.id, { id, kind: nativeMove ? undefined : canvasKind }, placement)
          if (placed === project) { setNotice('Choose a compatible template element and an unlocked destination.'); return }
          edit(() => placed)
          selectElement(id, true)
          setSharedCatalog(false)
          setPanel('layers')
          setCanvasTool(undefined)
          return
        }
        if (target?.native) { setNotice('Choose a destination in the shared library section.'); return }
        if (canvasTool === 'move') {
          const id = sourceId
          const moved = moveCanvasElement(builder, id, page.id, placement, true)
          if (moved === builder) { setNotice('Choose a destination outside the element, with room for its content.'); return }
          edit((item) => ({ ...item, builder: moved }))
          selectElement(id, true)
        } else {
          const source = newCanvasContent(canvasKind)
          const added = copyBuilderNodes(source, builder, source.insertedElements, new Map([['home', page.id]]))
          if (!added.first) { setNotice('This project has reached its element limit.'); return }
          const id = added.first
          const family = new Set(added.builder.insertedElements.slice(builder.insertedElements.length).map((node) => node.id))
          if (!placementAllowed(added.builder, family, placement, true)) { setNotice('Choose a destination outside the form or locked element.'); return }
          edit((item) => ({ ...item, builder: { ...added.builder, insertedElements: added.builder.insertedElements.map((node) =>
            node.id === id ? { ...node, placement } : node) } }))
          selectElement(id, true)
          setSharedCatalog(hasTemplate)
        }
        setPanel('layers')
        setCanvasTool(undefined)
      }
      if (event.data?.type === 'reuseme:select') {
        if (event.data.pageSettings) setPanel('pages')
        else {
          const entry = elements.find(({ id }) => id === event.data.element)
          if (entry) {
            setSharedCatalog(!!entry.sharedCatalog)
            setSelectedElement(entry.id)
            setPanel('layers')
          }
        }
      }
      if (event.data?.type === 'reuseme:scroll' && typeof event.data.y === 'number' && Number.isFinite(event.data.y)) {
        previewScroll.current = { page: page.id, y: Math.max(0, event.data.y) }
      }
      if (event.data?.type === 'reuseme:cart-change' && project.builder && Array.isArray(event.data.entries)) {
        const products = new Set([...storeProducts(project.builder)].flatMap(([id, product]) => [
          id, ...storeVariants(id, product).map((variant) => variant.id),
        ]))
        const entries: Array<[string, number]> = event.data.entries.slice(0, products.size).filter((entry: unknown) =>
          Array.isArray(entry) && products.has(entry[0]) && Number.isInteger(entry[1]) && entry[1] > 0 && entry[1] <= 99)
        previewCart.current = { scope: editorScope, entries }
      }
      if (event.data?.type === 'reuseme:wishlist-change' && project.builder && Array.isArray(event.data.entries)) {
        const products = storeProducts(project.builder)
        const entries = event.data.entries.slice(0, products.size).filter((id: unknown): id is string =>
          typeof id === 'string' && products.has(id))
        previewWishlist.current = { scope: editorScope, entries }
      }
      if (event.data?.type === 'reuseme:compare-change' && project.builder && Array.isArray(event.data.entries)) {
        const products = storeProducts(project.builder)
        const entries = event.data.entries.slice(0, 3).filter((id: unknown): id is string =>
          typeof id === 'string' && products.get(id)?.comparable === true)
        previewComparison.current = { scope: editorScope, entries }
      }
      if (event.data?.type === 'reuseme:store-search-history' && project.builder && Array.isArray(event.data.entries)) {
        const entries = event.data.entries.slice(0, 5).filter((value: unknown): value is string =>
          typeof value === 'string' && value.trim().length > 0 && value.length <= 80)
        previewSearchHistory.current = { scope: editorScope, entries }
      }
    }
    window.addEventListener('message', navigate)
    return () => window.removeEventListener('message', navigate)
  }, [project, elements, page.id, editorScope, canvasTool, canvasKind, canvasTargets, hasTemplate, nativeEntries, nativeNodes, selectedElement, edit])

  function approvePersonalRemoval(id: string) {
    const references = personalReferences(project, nativeEntries, id)
    return !references.length || window.confirm('Other elements link to this item: ' + references.join(', ') + '. Remove it?')
  }

  function reviewFile({ path, message }: FileIssue) {
    return <li key={path + message}>{message}{' '}
      <button type="button" className="inline-action" onClick={() => {
        setFileChoice({ scope: sourceScope, filename: path })
        setMode('code')
        dialog.current?.close()
      }}>{path}</button>
    </li>
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || event.defaultPrevented) return
      if (event.key === 'Escape') {
        setFull(false)
        setCanvasTool(undefined)
      }
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z' ||
        (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'))) return
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [undo, redo])

  function selectElement(id: string, scroll = false) {
    const entry = elements.find((item) => item.id === id)
    if (entry) setSharedCatalog(!!entry.sharedCatalog)
    revealSelection.current = scroll
    setSelectedElement(id)
    frame.current?.contentWindow?.postMessage({ type: 'reuseme:selection', element: id, scroll }, '*')
  }

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: 'reuseme:selection', element: selectedElement }, '*')
  }, [selectedElement])
  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: 'reuseme:style-state', state: previewStyle }, '*')
  }, [previewStyle])
  useEffect(() => {
    configureCanvas(frame.current?.contentWindow)
  }, [canvasTool, canvasTargets, selectedElement, showPreview])

  function builtIn(source: BuiltInTemplate) {
    const blank = { ...initialProject, stack: project.stack }
    if (source === 'blank') return blank
    const multi = source.endsWith('multipage')
    if (source.startsWith('store')) return storeDesign(blank, multi)
    if (source.startsWith('downloads')) return downloadDesign(blank, multi)
    if (source.startsWith('fashion')) return fashionDesign(blank, multi)
    if (source.startsWith('electronics')) return electronicsDesign(blank, multi)
    if (source.startsWith('grocery')) return groceryDesign(blank, multi)
    if (source.startsWith('saas')) return saasDesign(blank, multi)
    if (source.startsWith('launch')) return launchDesign(blank, multi)
    if (source.startsWith('app')) return mobileAppDesign(blank, multi)
    if (source.startsWith('tool')) return developerToolDesign(blank, multi)
    if (source.startsWith('waitlist')) return waitlistDesign(blank, multi)
    if (source.startsWith('restaurant')) return restaurantDesign(blank, multi)
    if (source.startsWith('bakery')) return bakeryDesign(blank, multi)
    if (source.startsWith('fine-dining')) return fineDiningDesign(blank, multi)
    if (source.startsWith('resort')) return resortDesign(blank, multi)
    if (source.startsWith('food-truck')) return foodTruckDesign(blank, multi)
    if (source.startsWith('firm')) return firmDesign(blank, multi)
    if (source.startsWith('construction')) return constructionDesign(blank, multi)
    if (source.startsWith('consultant')) return consultantDesign(blank, multi)
    if (source.startsWith('agency')) return agencyDesign(blank, multi)
    if (source.startsWith('corporate')) return corporateDesign(blank, multi)
    if (source.startsWith('photography')) return photographyDesign(blank, multi, source === 'photography-empty')
    if (source.startsWith('developer')) return developerDesign(blank, multi, source === 'developer-empty')
    if (source.startsWith('creator')) return creatorDesign(blank, multi, source === 'creator-empty')
    return source.startsWith('resume') ? resumeDesign(blank, multi) : portfolioDesign(blank, multi)
  }

  function beginDraft(source: 'current' | BuiltInTemplate | SavedTemplate) {
    const template = typeof source === 'object' ? source : undefined
    const design = typeof source === 'object' ? source.design : source === 'current' ? project : builtIn(source)
    const baseline = { ...applyDesign(project, design), siteUrl: '', sourceOverrides: [] }
    const name = template?.name ?? (source === 'blank' ? 'Untitled template' : source === 'current' ? project.title.slice(0, 80) :
      design.builder?.template ? builderThemeNames[design.builder.template] : design.creator ? 'Creator Link Page' : design.developer ? 'Developer Portfolio' : design.photography ? 'Photography Studio' : design.resume ? 'Résumé / CV' : 'Personal Portfolio')
    setDraft({ original: project, past, future, page: page.id, panel, baseline, id: template?.id ?? newId('template'), name, originalName: name })
    scope.current++
    setSelectedElement('')
    setSharedCatalog(false)
    useProject.setState({ project: baseline, past: [], future: [] })
    select(baseline.layout.home)
    setPanel('layers')
    setMode('preview')
    setChoosingTemplate(false)
  }

  function leaveDraft(save: boolean) {
    if (!draft || (!save && draftChanged && !window.confirm('Discard edits to this template draft?'))) return
    try {
      const entry = save ? saveTemplate(project, draft.name, draft.id) : undefined
      const restored = entry ? { ...draft.original, templates: entry.templates } : draft.original
      scope.current++
      setSharedCatalog(false)
      useProject.setState({ project: restored, past: entry ? [...draft.past.slice(-49), draft.original] : draft.past, future: entry ? [] : draft.future })
      select(draft.page)
      setPanel(draft.panel)
      setDraft(null)
      if (entry) setNotice('Template saved to the project library.')
    } catch { setNotice('Check the template name, page settings, and available library space.') }
  }

  async function saveFile() {
    const before = scope.current
    try {
      const { saveProjectFile } = await import('../project/project-file')
      const result = await saveProjectFile(project)
      download(result.bytes, result.filename)
      if (scope.current === before) setSaved(project)
      setNotice('Project file downloaded.')
    } catch (error) {
      setNotice(error instanceof Error && error.name !== 'ZodError' ? error.message : 'Fix the required project fields before saving.')
    }
  }

  async function openFile(file: File) {
    const before = scope.current
    try {
      const { openProjectFile } = await import('../project/project-file')
      const loaded = await openProjectFile(file)
      if (scope.current !== before) return
      if (useProject.getState().project !== saved && !window.confirm('Replace the current session with this project file? Unsaved edits will be lost.')) return
      scope.current++
      setSharedCatalog(false)
      setSelectedElement('')
      useProject.setState({ project: loaded, past: [], future: [] })
      setSaved(loaded)
      select(loaded.layout.home)
      setPanel('details')
      setMode('preview')
      setFileChoice(null)
      setNotice('Project file opened.')
    } catch (error) {
      setNotice(error instanceof Error && !['ZodError', 'SyntaxError'].includes(error.name) ? error.message : 'The project file contains invalid data.')
    }
  }

  async function exportProject() {
    setBusy(true)
    try {
      const result = await createZip(project)
      download(result.bytes, result.filename)
      dialog.current?.close()
      setNotice('Website source downloaded.')
    } catch (error) {
      setNotice(error instanceof Error && error.name !== 'ZodError' ? error.message.split('\n')[0] : 'Review your project settings before exporting.')
    } finally { setBusy(false) }
  }

  return <StudioLanguage.Provider value={translate}><div className="app" lang={language}>
    <header className="topbar">
      <a className="brand" href="../" aria-label="reUseMe home">
        <span className="brand-icon"><Layers3 size={18} strokeWidth={2.35} /></span><strong>reUseMe<span>.</span></strong>
      </a>
      <span className="top-divider" />
      <label className="project-name"><span className="sr-only">{translate('Project name')}</span>
        <input value={project.title} maxLength={100} onChange={(event) => edit((item) => ({ ...item, title: event.target.value }))} />
      </label>
      <div className="top-actions">
        <span className="session"><i className={dirty ? 'unsaved' : ''} /> {translate(draft ? 'Template draft' : dirty ? 'Unsaved edits' : 'Browser session')}</span>
        <label className="studio-language"><span className="sr-only">Studio language · Idioma</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value === 'es' ? 'es' : 'en')}>
            <option value="en">English</option><option value="es">Español</option>
          </select>
        </label>
        {!draft && <div className="file-actions">
          <button className="icon-button" title={translate('Open project file')} aria-label={translate('Open project file')} onClick={() => fileInput.current?.click()}><FolderOpen size={17} /></button>
          <button className="icon-button" title={translate('Save project file')} aria-label={translate('Save project file')} onClick={saveFile}><Save size={17} /></button>
          <SessionTools project={project} enabled={!draft} translate={translate} restore={(snapshot) => {
            edit(() => snapshot)
            scope.current++
            select(snapshot.layout.home)
            setSelectedElement('')
            setSharedCatalog(false)
            setNotice(translate('Snapshot restored. Use Undo to return to the previous project.'))
          }} commands={[
            { name: 'Edit site details', run: () => setPanel('details') },
            { name: 'Manage pages', run: () => setPanel('pages') },
            { name: 'Browse elements', run: () => setPanel('layers') },
            { name: 'Open project file', run: () => fileInput.current?.click() },
            { name: 'Choose a template', run: () => setChoosingTemplate(true) },
            { name: 'Open source code', run: () => setMode('code') },
            { name: 'Show visual preview', run: () => setMode('preview') },
            { name: 'Save project file', run: saveFile },
            { name: 'Export ZIP', run: () => { setAck(false); setExportOpen(true); dialog.current?.showModal() } },
            ...(past.length ? [{ name: 'Undo last edit', run: undo }] : []),
            ...(future.length ? [{ name: 'Redo last edit', run: redo }] : []),
          ].map((command) => ({ ...command, name: translate(command.name) }))} />
          <input ref={fileInput} type="file" accept=".siteproject" aria-label="Project file" hidden onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void openFile(file)
          }} />
        </div>}
        <div className="undo-actions">
          <button className="icon-button" title={translate('Undo')} aria-label={translate('Undo')} onClick={undo} disabled={!past.length}><Undo2 size={17} /></button>
          <button className="icon-button" title={translate('Redo')} aria-label={translate('Redo')} onClick={redo} disabled={!future.length}><Redo2 size={17} /></button>
        </div>
        {draft ? <>
          <button className="button secondary-button" onClick={() => leaveDraft(false)}>Back to project</button>
          <button className="button primary-button" onClick={() => leaveDraft(true)}><Save size={16} /> Save template</button>
        </> : <button className="button primary-button" onClick={() => { setAck(false); setExportOpen(true); dialog.current?.showModal() }}>
          <ArrowDownToLine size={16} /> {translate('Export ZIP')}
        </button>}
      </div>
    </header>
    <main className="workspace">
      <aside className="sidebar" aria-label="Website editor">
        <div className="sidebar-intro">
          <div className="template-label"><span className="template-icon"><PanelTop size={18} /></span>
            <div><h1>{draft ? 'Template draft' : project.builder?.template ? builderThemeNames[project.builder.template] : project.creator ? 'Creator Link Page' : project.developer ? 'Developer Portfolio' : project.photography ? 'Photography Studio' : project.resume ? 'Résumé / CV' : project.portfolio ? 'Personal Portfolio' : 'Blank site'}</h1><p>{project.layout.pages.length === 1 ? 'Single page' : 'Multipage'}</p></div>
          </div>
          {!draft && <button className="inline-action" onClick={() => setChoosingTemplate(true)}>{translate('Templates')}</button>}
        </div>
        <div className="panel-tabs" aria-label="Editor panels">
          <button className={panel === 'details' ? 'selected' : ''} aria-pressed={panel === 'details'} onClick={() => setPanel('details')}><Globe2 size={15} /> {translate('Site details')}</button>
          <button className={panel === 'pages' ? 'selected' : ''} aria-pressed={panel === 'pages'} onClick={() => setPanel('pages')}><PanelTop size={15} /> {translate('Pages')}</button>
          <button className={panel === 'layers' ? 'selected' : ''} aria-pressed={panel === 'layers'} onClick={() => setPanel('layers')}><ListTree size={15} /> {translate('Elements')}</button>
        </div>
        <div className="panel-content">
          <details key={panel} className="portfolio-group">
            <summary>{translate('Help with this panel')}</summary>
            <p className="panel-help">{translate(panel === 'layers'
              ? 'Select an element in the preview to edit it. Use Layout for device sizes, Style for appearance, and Actions for click or hover behavior.'
              : panel === 'pages'
                ? 'Select a page to change its theme, scrolling, or search description. Use Add page to give a section its own route.'
                : 'Edit shared content here. In an element’s settings, use Link to Site details to reuse those values.')}</p>
          </details>
          {draft && <Field label="Template name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />}
          {panel === 'layers' && hasTemplate && <div className="panel-tabs element-library-tabs" role="group" aria-label="Element libraries">
            <button aria-pressed={!sharedCatalog} className={!sharedCatalog ? 'selected' : ''}
              onClick={() => { setSharedCatalog(false); setSelectedElement('') }}>Template elements</button>
            <button aria-pressed={sharedCatalog} className={sharedCatalog ? 'selected' : ''}
              onClick={() => { setSharedCatalog(true); setSelectedElement('') }}>All elements</button>
          </div>}
          {panel === 'details' ? <>
            <Field label="Site name" value={project.name} onChange={(name) => edit((item) => ({ ...item, name }))} />
            {(!hasTemplate || sharedCatalog || project.builder) && <Field label="Site phone number" value={project.builder?.sitePhone ?? ''} onChange={(phone) =>
              edit((item) => ({ ...item, builder: { ...(item.builder ?? emptyBuilder), sitePhone: phone.replace(/[^+()0-9 .-]/g, '').slice(0, 28) } }))} />}
            <Field label="Site description" value={project.description} multiline onChange={(description) => edit((item) => ({ ...item, description }))} />
            <details className="portfolio-group"><summary>{translate('Shared site content')}</summary>
              {([['headline','Shared headline',160],['about','Shared about text',1200],['email','Shared email address',150],
                ['address','Shared address',160],['social','Shared social HTTPS URL',1200]] as const).map(([key, label, limit]) =>
                <Field key={key} label={label} value={project.details?.[key] ?? ''} multiline={key === 'about'} limit={limit}
                  onChange={(value) => edit((item) => ({ ...item, details: { ...item.details, [key]: value.slice(0, limit) } }))} />)}
              <ImageFields key={editorScope} label="Shared site photo" value={project.details?.photo ?? { alt: '', position: 50 }}
                error={(message) => { if (scope.current === editorScope) setNotice(message) }}
                change={(value) => { if (scope.current === editorScope) edit((item) => ({
                  ...item, details: { ...item.details, photo: { alt: '', position: 50, ...item.details?.photo, ...value } },
                })) }} />
            </details>
            {project.builder?.insertedElements.some(({ id }) => project.builder?.content[id]?.appStore) && <>
              <Field label="App Store URL" value={project.builder.iosStoreUrl ?? ''} onChange={(value) =>
                edit((item) => item.builder ? { ...item, builder: { ...item.builder, iosStoreUrl: value.slice(0, 1000) } } : item)} />
              <Field label="Google Play URL" value={project.builder.androidStoreUrl ?? ''} onChange={(value) =>
                edit((item) => item.builder ? { ...item, builder: { ...item.builder, androidStoreUrl: value.slice(0, 1000) } } : item)} />
            </>}
            <Field label="Public site URL" value={project.siteUrl} onChange={(siteUrl) => edit((item) => ({ ...item, siteUrl }))} />
            <ImageFields key={editorScope} label="Site logo" value={{ image: project.logo, alt: '', position: 50 }}
              decorative focusControl={false} error={(message) => { if (scope.current === editorScope) setNotice(message) }}
              change={({ image: logo }) => { if (scope.current === editorScope) edit((item) => ({ ...item, logo })) }} />
            <details className="portfolio-group"><summary>{translate('Favicon')}</summary>
              <ImageFields key={editorScope} label="Favicon" value={{ image: project.favicon, alt: '', position: 50 }}
                decorative focusControl={false} error={(message) => { if (scope.current === editorScope) setNotice(message) }}
                change={({ image: favicon }) => { if (scope.current === editorScope) edit((item) => ({ ...item, favicon })) }} />
            </details>
          </> : panel === 'pages' ? <PageEditor project={project} page={page} edit={edit} select={select} /> :
            <Suspense fallback={<p className="panel-help" role="status">{translate('Loading element controls…')}</p>}>
            {composition && !sharedCatalog ?
            <PhotographyInspector key={editorScope} photography={composition} creator={!!project.creator} developer={!!project.developer} entries={nativeEntries} selected={selectedElement}
              approveRemove={approvePersonalRemoval}
              device={previewLayout}
              chooseDevice={(layout) => choosePreset(devices.find((entry) => entry.layout === layout)!.name)}
              choose={selectElement} page={page} pages={project.layout.pages} siteName={project.name}
              rename={(name) => edit((item) => ({ ...item, name }))}
              notice={(message) => { if (scope.current === editorScope) setNotice(message) }}
              update={(change) => {
                if (scope.current === editorScope) edit((item) => item.creator ? { ...item, creator: change(item.creator) } : item.developer ? { ...item, developer: change(item.developer) }
                  : item.photography ? { ...item, photography: change(item.photography) } : item)
              }} /> :
            project.resume && !sharedCatalog ?
            <ResumeInspector key={editorScope} resume={project.resume} entries={nativeEntries} selected={selectedElement}
              approveRemove={approvePersonalRemoval}
              device={previewLayout}
              chooseDevice={(layout) => choosePreset(devices.find((entry) => entry.layout === layout)!.name)}
              choose={selectElement} page={page} pages={project.layout.pages} siteName={project.name}
              rename={(name) => edit((item) => ({ ...item, name }))}
              notice={(message) => { if (scope.current === editorScope) setNotice(message) }}
              update={(change) => { if (scope.current === editorScope) edit((item) => item.resume ? { ...item, resume: change(item.resume) } : item) }} /> :
            project.portfolio && !sharedCatalog ?
            <ElementInspector key={editorScope} portfolio={project.portfolio} entries={nativeEntries} selected={selectedElement}
              approveRemove={approvePersonalRemoval}
              device={previewLayout}
              chooseDevice={(layout) => choosePreset(devices.find((entry) => entry.layout === layout)!.name)}
              choose={selectElement} page={page} pages={project.layout.pages} siteName={project.name} rename={(name) => edit((item) => ({ ...item, name }))} notice={(message) => {
              if (scope.current === editorScope) setNotice(message)
            }} commit={(change) => {
              if (scope.current === editorScope) edit((item) => item.portfolio ? { ...item, portfolio: change(item.portfolio) } : item)
            }} /> :
            <BuilderInspector key={editorScope} builder={project.builder ?? emptyBuilder} embedded={hasTemplate} python={isPythonStack(project.stack)}
              entries={hasTemplate ? elements.filter((entry) => entry.sharedCatalog) : elements} selected={selectedElement}
              device={previewLayout}
              chooseDevice={(layout) => choosePreset(devices.find((entry) => entry.layout === layout)!.name)}
              choose={selectElement} page={page} pages={project.layout.pages} siteName={project.name}
              rename={(name) => edit((item) => ({ ...item, name }))}
              notice={(message) => { if (scope.current === editorScope) setNotice(message) }}
              update={(change) => {
                if (scope.current === editorScope) edit((item) => ({ ...item, builder: change(item.builder ?? emptyBuilder) }))
              }}
              insertCombination={(id, multi, theme, placement) => {
                const result = appendCombination(project, page.id, id, multi, theme, placement)
                if (!result.first) { setNotice('The combination exceeds the project limit for pages or elements.'); return }
                edit(() => result.project)
                selectElement(result.first, true)
              }} />}</Suspense>}
        </div>
        <div className="sidebar-footer">
          <Braces size={16} />
          <select aria-label={translate(draft ? 'Recommended export stack' : 'Export stack')} value={project.stack}
            onChange={(event) => edit((item) => ({ ...item, stack: event.target.value as ExportStack }))}>
            {exportStacks.map((stack) => <option key={stack} value={stack}>{stackNames[stack]}</option>)}
          </select>
        </div>
      </aside>
      <section className={`canvas ${full ? 'is-full' : ''}`} aria-label="Website preview and source">
        <div className="canvas-toolbar">
          <div className="view-tabs">
            <button aria-pressed={mode === 'preview'} onClick={() => setMode('preview')}><PanelTop size={15} /> {translate('Preview')}</button>
            {!draft && <button aria-pressed={mode === 'code'} onClick={() => setMode('code')}><Code2 size={16} /> {translate('Code')}</button>}
            {!draft && <button aria-pressed={mode === 'split'} onClick={() => setMode('split')} aria-label="Side by side" title="Side by side"><Columns2 size={16} /></button>}
          </div>
          {showPreview && <details className="canvas-placement">
            <summary>{translate('Place on canvas')}</summary>
            <div className="canvas-placement-panel">
            <label className="structure-field">Canvas element type<select value={canvasKind}
              onChange={(event) => setCanvasKind(event.target.value as InsertableKind)}>
              {insertableKinds.map((kind) => <option key={kind} value={kind}>{elementLibrary[kind]}</option>)}
            </select></label>
            <button type="button" className="inline-action" onClick={() => setCanvasTool('add')} draggable
              onDragStart={(event) => {
                event.dataTransfer.setData('application/x-reuseme-placement', 'new')
                event.dataTransfer.effectAllowed = 'copy'
                setCanvasTool('add')
              }}>Place or drag element</button>
            <button type="button" className="inline-action" disabled={!canMoveSelected}
              onClick={() => setCanvasTool('move')}>Move selected on canvas</button>
            {canvasTool && <p role="status">Click or drop on the canvas. With a keyboard, tab into the preview, then press Enter on a target. Shift places above, and Alt places below.</p>}
            {canvasTool && <button type="button" className="inline-action" onClick={() => setCanvasTool(undefined)}>Cancel placement</button>}
            </div>
          </details>}
          {showPreview && <div className="device-buttons" aria-label="Preview device">
            {devices.map(({ name, icon: Icon }) => <button key={name} className="icon-button" title={name} aria-label={name}
              aria-pressed={device === name && !viewport} onClick={() => choosePreset(name)}><Icon size={16} /></button>)}
            <PreviewSettings size={previewSize} defaults={previewDefaults} setSize={setPreviewSize}
              rotated={previewRotated} setRotated={setPreviewRotated} zoom={previewZoom} setZoom={setPreviewZoom}
              styleState={previewStyle} setStyleState={setPreviewStyle} />
          </div>}
          <div className="expand">
            <button className="icon-button" onClick={() => setFull(!full)} title={full ? 'Exit full screen' : 'Full screen'}
              aria-label={full ? 'Exit full screen' : 'Full screen'}>{full ? <X size={17} /> : <Maximize size={16} />}</button>
          </div>
        </div>
        <div className={mode === 'split' ? 'canvas-workspace is-split' : 'canvas-workspace'}>
        {showPreview && <div className={device === 'Desktop' && !viewport && !hasTemplate && !project.builder ? 'preview-stage' : 'preview-stage device-preview-stage'}>
          <div className="browser" data-device={viewport ? 'Custom' : device} style={{ width: viewport ? viewport.width + 2 : preset.width ?? '100%',
            height: viewport ? viewport.height + 38 : undefined, zoom: previewZoom / 100,
            minWidth: !viewport && device === 'Desktop' && (hasTemplate || project.builder) ? 1026 : undefined }}>
            <div className="browser-bar"><div className="dots"><i /><i /><i /></div>
              <span><Globe2 size={12} /> {project.layout.pages.length === 1 ? 'Website preview' : pageFile(project.layout, page)}</span>
              {project.layout.pages.length > 1 && <select aria-label="Preview page" value={page.id} onChange={(event) => select(event.target.value)}>
                {project.layout.pages.map((item) => <option key={item.id} value={item.id}>{item.title || 'Untitled'}</option>)}
              </select>}
            </div>
            <iframe ref={frame} title="Website preview" sandbox="allow-scripts" srcDoc={preview} onLoad={() => {
              const channel = frame.current?.contentWindow
              if (!channel) return
              configureCanvas(channel)
              if (!pendingAnchor.current && previewScroll.current.page === page.id) {
                channel.postMessage({ type: 'reuseme:restore-scroll', y: previewScroll.current.y }, '*')
              }
              channel.postMessage({ type: 'reuseme:selection', element: selectedElement, scroll: revealSelection.current && !pendingAnchor.current }, '*')
              channel.postMessage({ type: 'reuseme:style-state', state: previewStyle }, '*')
              if (project.builder && previewCart.current.scope === editorScope) {
                channel.postMessage({ type: 'reuseme:cart-state', entries: previewCart.current.entries }, '*')
              }
              if (project.builder && previewWishlist.current.scope === editorScope) {
                channel.postMessage({ type: 'reuseme:wishlist-state', entries: previewWishlist.current.entries }, '*')
              }
              if (project.builder && previewComparison.current.scope === editorScope) {
                channel.postMessage({ type: 'reuseme:compare-state', entries: previewComparison.current.entries }, '*')
              }
              if (project.builder && previewSearchHistory.current.scope === editorScope) {
                channel.postMessage({ type: 'reuseme:store-search-state', entries: previewSearchHistory.current.entries }, '*')
              }
              revealSelection.current = false
              if (pendingAnchor.current) channel.postMessage({ type: 'reuseme:anchor', anchor: pendingAnchor.current }, '*')
              pendingAnchor.current = undefined
              if (pendingStoreCategory.current) channel.postMessage({ type: 'reuseme:store-category', category: pendingStoreCategory.current }, '*')
              pendingStoreCategory.current = undefined
            }} />
          </div>
        </div>}
        {showCode && <div className="preview-stage">
          <Suspense fallback={<p role="status">Loading the source editor…</p>}>
            {sourceError ? <p role="alert">Source files are unavailable. Check your project settings.</p>
              : sourceFiles && sourceImages ? <SourceWorkspace stack={project.stack} files={sourceFiles} overrides={overrides} images={sourceImages}
                currentFile={currentFile} onSelect={(filename) => setFileChoice({ scope: sourceScope, filename })}
                onChange={(path, text) => edit((item) => {
                  const next = saveSourceOverride(project.stack, path, text, sourceFile(sourceFiles, path), item.sourceOverrides)
                  return next === item.sourceOverrides ? item : { ...item, sourceOverrides: next }
                })}
                onKeep={(path) => edit((item) => ({
                  ...item, sourceOverrides: acceptSourceOverride(project.stack, path, sourceFiles[path], item.sourceOverrides),
                }))}
                onMerge={(path, text) => edit((item) => ({
                  ...item, sourceOverrides: saveSourceOverride(item.stack, path, text, sourceFiles[path],
                    acceptSourceOverride(item.stack, path, sourceFiles[path], item.sourceOverrides)),
                }))}
                onMetadata={(path, fields) => {
                  const destination = project.layout.pages.find((entry) => pageFile(project.layout, entry) === path)
                  if (!destination || linkedArticlePage(project.builder, destination) || destination.useProductSeo) {
                    setNotice('For linked pages, edit metadata in the page or the linked content card.')
                    return
                  }
                  const home = destination.id === project.layout.home
                  const suffix = ` | ${project.title}`
                  const title = home ? fields.title : fields.title?.endsWith(suffix) ? fields.title.slice(0, -suffix.length).trim() : undefined
                  if ((fields.title !== undefined && (!title || title.length > (home ? 100 : 80))) ||
                      (!home && fields.description === '' && !!project.description)) {
                    setNotice(home ? 'Use a site title up to 100 characters.' : 'Use the page title followed by the existing site suffix, and enter a page description.')
                    return
                  }
                  edit((item) => ({
                    ...item,
                    ...(home && title ? { title } : {}),
                    ...(home && fields.description !== undefined ? { description: fields.description } : {}),
                    layout: { ...item.layout, pages: item.layout.pages.map((entry) => entry.id === destination.id
                      ? { ...entry, ...(!home && title ? { title } : {}),
                          ...(fields.description !== undefined ? { description: home ? '' : fields.description } : {}) }
                      : entry) },
                    sourceOverrides: withoutSourceOverride(item.stack, path, item.sourceOverrides),
                  }))
                  setNotice('Page metadata applied to Studio.')
                }}
                onElementText={(path, edits) => {
                  const builder = project.builder
                  const destination = project.layout.pages.find((entry) => pageFile(project.layout, entry) === path)
                  if (!builder || !destination) return
                  const article = linkedArticlePage(builder, destination)
                  const content = { ...builder.content }
                  for (const { id, key, value } of edits) {
                    const matches = builder.insertedElements.filter((entry) => (builder.elementEdits[entry.id]?.anchor ?? entry.id) === id)
                    const node = matches.length === 1 ? matches[0] : undefined
                    const entry = node && content[node.id]
                    if (!node || (key === 'title' ? node.kind !== 'HEAD1' : node.kind !== 'TEXT1') || entry?.useStudioName ||
                      entry?.productRef || entry?.offerRef || entry?.useArticleCard || entry?.siteBindings?.[key] ||
                      (key === 'title' ? article?.linkTitle && article.headingId === node.id : article?.linkExcerpt && article.excerptId === node.id) ||
                      builder.elementEdits[node.id]?.locked || builder.elementEdits[node.id]?.text !== undefined) {
                      setNotice('Edit linked, locked, or ambiguous elements in Studio, or keep this file as a source override.')
                      return
                    }
                    content[node.id] = { ...entry, [key]: value }
                  }
                  edit((item) => ({ ...item, builder: { ...builder, content },
                    sourceOverrides: withoutSourceOverride(item.stack, path, item.sourceOverrides) }))
                  setNotice('Element text applied to Studio.')
                }}
                onRestore={(path) => edit((item) => ({
                  ...item, sourceOverrides: withoutSourceOverride(project.stack, path, item.sourceOverrides),
                }))}
                notify={setNotice} onDownload={(path, text) => {
                  download(new TextEncoder().encode(text), path.split('/').at(-1) ?? 'source.txt', 'text/plain;charset=utf-8')
                }} /> : <p role="status">Preparing source files…</p>}
          </Suspense>
        </div>}
        </div>
        <div className="canvas-footer"><span role="status"><i /> {showPreview
          ? (previewPending ? `Preview updates ${previewDelay / 1000} seconds after your last edit` : overrides.length ? 'Visual preview without source overrides' : 'Live preview')
          : (`${overrides.length} source override${overrides.length === 1 ? '' : 's'}`)}</span>
          <span>{showPreview ? (viewport ? `${viewport.width} × ${viewport.height}` : device) : stackNames[project.stack]}</span></div>
      </section>
    </main>
    {choosingTemplate && <Suspense fallback={null}><TemplatePicker templates={project.templates} close={() => setChoosingTemplate(false)} editDraft={beginDraft}
      remove={(id) => edit((item) => ({ ...item, templates: item.templates.filter((template) => template.id !== id) }))}
      apply={(template) => {
        const next = applyDesign(project, typeof template === 'object' ? template.design : builtIn(template))
        scope.current++
        setSelectedElement('')
        setSharedCatalog(false)
        edit(() => next)
        select(next.layout.home)
        setPanel('layers')
        setMode('preview')
        setChoosingTemplate(false)
      }} /></Suspense>}

    <dialog ref={dialog} className="export-dialog" aria-labelledby="export-heading" onClose={() => setExportOpen(false)}>
      <div className="dialog-heading"><span className="template-icon"><ArrowDownToLine size={19} /></span>
        <button className="icon-button" aria-label="Close export" onClick={() => dialog.current?.close()}><X size={19} /></button></div>
      <h2 id="export-heading">{translate('Export website')}</h2>
      <p>Download {stackNames[project.stack]} source, styles, assets, and local setup instructions.</p>
      {(errors.length > 0 || fileErrors.length > 0) && <div className="check-list error"><strong><CircleAlert size={16} /> {translate('Fix before exporting')}</strong>
        <ul>{errors.map((error) => <li key={error}>{error}</li>)}{fileErrors.map(reviewFile)}</ul></div>}
      {readyReview?.conflicts.length ? <button className="button secondary-button" onClick={() => {
        setFileChoice({ scope: sourceScope, filename: readyReview.conflicts[0] })
        setMode('code')
        dialog.current?.close()
      }}>Review source changes</button> : null}
      {(warnings.length > 0 || diagnostics.length > 0 || fileWarnings.length > 0) && <div className="check-list warning"><strong><CircleAlert size={16} /> Review warnings</strong><ul>{warnings.map((warning) => <li key={warning}>{warning}</li>)}{fileWarnings.map(reviewFile)}
        {diagnostics.map((issue) => <li key={JSON.stringify(issue)}>{issue.message}{' '}
          <button type="button" className="inline-action" onClick={() => {
            if (issue.anchor) {
              if (page.id === issue.page && showPreview && frame.current?.contentWindow) {
                frame.current.contentWindow.postMessage({ type: 'reuseme:anchor', anchor: issue.anchor }, '*')
              } else pendingAnchor.current = issue.anchor
            }
            setMode('preview')
            select(issue.page)
            setPanel(issue.anchor ? 'layers' : 'pages')
            dialog.current?.close()
          }}>Review {project.layout.pages.find(({ id }) => id === issue.page)?.title ?? 'page'}</button></li>)}
        </ul>
        <label><input type="checkbox" checked={ack} disabled={reviewNeeded && !readyReview && !sourceError}
          onChange={(event) => setAck(event.target.checked)} /> I’ve reviewed these warnings.</label></div>}
      {reviewNeeded && !readyReview && !sourceError && <p role="status">Checking source overrides…</p>}
      {!errors.length && !warnings.length && !diagnostics.length && !fileErrors.length && !fileWarnings.length && (!reviewNeeded || readyReview) && <div className="check-list success"><strong><Check size={16} /> Project checks passed</strong></div>}
      <div className="dialog-actions">
        <button className="button secondary-button" onClick={() => dialog.current?.close()}><ArrowLeft size={15} /> {translate('Back to editor')}</button>
        <button className="button primary-button" onClick={exportProject} disabled={busy || errors.length > 0 || fileErrors.length > 0 || (reviewNeeded && !readyReview) || ((warnings.length > 0 || diagnostics.length > 0 || fileWarnings.length > 0) && !ack)}>
          <ArrowDownToLine size={15} />{translate(busy ? 'Packaging…' : 'Download ZIP')}
        </button>
      </div>
    </dialog>
    {notice && <div role="status" className="toast"><ArrowUpRight size={16} /> {notice}</div>}
  </div></StudioLanguage.Provider>
}

createRoot(document.getElementById('root')!).render(<Studio />)
