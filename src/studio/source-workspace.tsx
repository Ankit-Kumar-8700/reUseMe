import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { basicSetup } from 'codemirror'
import { Compartment, EditorState, Transaction } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { forceLinting, linter, lintGutter } from '@codemirror/lint'
import type { LanguageSupport } from '@codemirror/language'
import { diffLines } from 'diff'
import { ArrowDownToLine, Code2, Copy, FileCode2, Folder, GitCompareArrows, PanelTop, RotateCcw, X } from 'lucide-react'
import {
  normalizeSource, overrideStatus, sourceFile, sourceFileLimit, type SourceFiles, type SourceOverride,
} from '../project/source-overrides'
import { sourceDiagnostics, sourceLanguage } from '../exports/source-languages'
import { buildSourcePreview } from '../exports/source-preview'
import type { ExportStack } from '../exports/export-stacks'
import './source-workspace.css'

interface FolderNode {
  folders: Map<string, FolderNode>
  files: Array<{ name: string; path: string }>
}

function folderTree(paths: string[]) {
  const root: FolderNode = { folders: new Map(), files: [] }
  for (const path of paths) {
    const pieces = path.split('/')
    const name = pieces.pop()!
    let node = root
    for (const folder of pieces) {
      if (!node.folders.has(folder)) node.folders.set(folder, { folders: new Map(), files: [] })
      node = node.folders.get(folder)!
    }
    node.files.push({ name, path })
  }
  return root
}

function FileTree({ node, active, badges, onSelect }: {
  node: FolderNode; active: string; badges: Record<string, string>; onSelect: (path: string) => void
}) {
  return <ul className="file-tree">
    {[...node.folders].map(([name, folder]) => <li key={name}>
      <details open><summary><Folder size={13} />{name}</summary>
        <FileTree node={folder} active={active} badges={badges} onSelect={onSelect} />
      </details>
    </li>)}
    {node.files.map(({ name, path }) => <li key={path}>
      <button type="button" title={path} aria-current={active === path ? 'true' : undefined} onClick={() => onSelect(path)}>
        <FileCode2 size={13} /><span>{name}</span>{badges[path] && <i className={`file-dot ${badges[path]}`} aria-hidden="true" />}
      </button>
    </li>)}
  </ul>
}

function SourceEditor({ stack, path, value, onChange, notify }: {
  stack: ExportStack; path: string; value: string; onChange: (next: string) => void; notify: (message: string) => void
}) {
  const mount = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const callbacks = useRef({ onChange, notify })
  const start = useRef(value)

  useEffect(() => { callbacks.current = { onChange, notify } }, [onChange, notify])
  useEffect(() => {
    if (!mount.current) return
    const grammar = new Compartment()
    let language: LanguageSupport | undefined
    let destroyed = false
    const instance = new EditorView({
      parent: mount.current,
      state: EditorState.create({
        doc: normalizeSource(start.current),
        extensions: [
          basicSetup, grammar.of([]), lintGutter(),
          EditorState.tabSize.of(2),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': 'Source editor', spellcheck: 'false', autocapitalize: 'off' }),
          EditorState.changeFilter.of((transaction) => {
            if (!transaction.docChanged || transaction.annotation(Transaction.addToHistory) === false || transaction.newDoc.length <= sourceFileLimit) return true
            queueMicrotask(() => callbacks.current.notify('This edit exceeds the source file size limit.'))
            return false
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && update.transactions.some((transaction) => transaction.annotation(Transaction.addToHistory) !== false)) {
              callbacks.current.onChange(update.state.doc.toString())
            }
          }),
          linter((view) => sourceDiagnostics(stack, path, view.state.doc.toString(), language).map((issue) => ({
            ...issue, severity: path.endsWith('.json') ? 'error' : 'warning',
          }))),
        ],
      }),
    })
    editor.current = instance
    void sourceLanguage(path).then((support) => {
      if (destroyed || !support) return
      language = support
      instance.dispatch({ effects: grammar.reconfigure(support) })
      forceLinting(instance)
    }).catch(() => { if (!destroyed) callbacks.current.notify('Syntax highlighting could not be loaded for this file.') })
    return () => { destroyed = true; instance.destroy(); editor.current = null }
  }, [path, stack])

  useEffect(() => {
    const instance = editor.current
    const next = normalizeSource(value)
    if (instance && instance.state.doc.toString() !== next) instance.dispatch({
      changes: { from: 0, to: instance.state.doc.length, insert: next },
      annotations: Transaction.addToHistory.of(false),
    })
  }, [value])
  return <div className="source-editor" ref={mount} />
}

function FileDiff({ before, after, heading }: { before: string; after: string; heading: string }) {
  const changes = useMemo(() => diffLines(normalizeSource(before), normalizeSource(after), { timeout: 90 }), [before, after])
  if (!changes) return <p className="source-diff-note">This comparison is too large to display. Copy or download the file for a local comparison.</p>
  const lines: { marker: string; text: string; kind: string; oldLine?: number; newLine?: number }[] = []
  let old = 1
  let next = 1
  let omitted = 0
  for (const part of changes) {
    const changeLines = part.value.replace(/\n$/, '').split('\n')
    const kind = part.added ? 'added' : part.removed ? 'removed' : 'same'
    for (const [index, line] of changeLines.entries()) {
      const oldLine = part.added ? undefined : old++
      const newLine = part.removed ? undefined : next++
      const nearChange = index < 3 || index >= changeLines.length - 3
      if ((kind === 'same' && !nearChange) || lines.length >= 420) { omitted++; continue }
      lines.push({ marker: part.added ? '+' : part.removed ? '−' : ' ', text: line, kind, oldLine, newLine })
    }
  }
  return <section className="source-diff" aria-label={heading}>
    <h3>{heading}</h3>
    {before === after && <p className="source-diff-note">The two versions match.</p>}
    {before !== after && <pre aria-label="Line changes" tabIndex={0}>{lines.map((line, index) => <span className={`diff-line ${line.kind}`} key={index}>
      <span aria-hidden="true">{line.oldLine}</span><span aria-hidden="true">{line.newLine}</span>
      <code>{line.marker} {line.text || ' '}</code>
    </span>)}</pre>}
    {omitted > 0 && <p className="source-diff-note">{omitted} lines omitted for readability.</p>}
  </section>
}

import { mergeSource } from '../project/source-merge'
import { elementSourceEdits, metadataSourceEdit } from '../project/source-metadata'
import { useStudioText } from './studio-language'

export default function SourceWorkspace({
  stack, files, overrides, currentFile, images, onSelect, onChange, onKeep, onMerge, onMetadata, onElementText, onRestore, notify, onDownload,
}: {
  stack: ExportStack; files: SourceFiles; overrides: SourceOverride[]; currentFile: string; images: ReadonlyMap<string, string>
  onSelect: (path: string) => void; onChange: (path: string, text: string) => void
  onKeep: (path: string) => void; onRestore: (path: string) => void
  onMerge: (path: string, text: string) => void
  onMetadata: (path: string, edit: NonNullable<ReturnType<typeof metadataSourceEdit>>) => void
  onElementText: (path: string, edits: ReturnType<typeof elementSourceEdits>) => void
  notify: (message: string) => void; onDownload: (path: string, text: string) => void
}) {
  const t = useStudioText()
  const paths = useMemo(() => [...new Set([...Object.keys(files), ...overrides.map(({ path }) => path)])].sort(), [files, overrides])
  const tree = useMemo(() => folderTree(paths), [paths])
  const badges = Object.fromEntries(overrides.map((override) => [override.path, overrideStatus(override, files)]))
  const entry = overrides.find(({ path }) => path === currentFile)
  const generated = sourceFile(files, currentFile)
  const value = entry?.contents ?? generated ?? ''
  const state = entry ? overrideStatus(entry, files) : undefined
  const metadata = stack === 'html' && state === 'edited' && generated !== undefined && entry && currentFile.endsWith('.html')
    ? metadataSourceEdit(generated, entry.contents) : undefined
  const elementEdits = useMemo(() => stack === 'html' && state === 'edited' && generated !== undefined && entry && currentFile.endsWith('.html')
    ? elementSourceEdits(generated, entry.contents) : [], [stack, state, generated, entry, currentFile])
  const [tabs, setTabs] = useState<string[]>([])
  const [compare, setCompare] = useState<{ path: string; kind: 'working' | 'generated' } | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [previewChoice, setPreviewChoice] = useState('')
  const previewOpen = showPreview && stack === 'html'
  const htmlPages = useMemo(() => Object.keys(files).filter((path) => path.endsWith('.html')).sort(), [files])
  const previewPage = htmlPages.includes(previewChoice) ? previewChoice : htmlPages.includes(currentFile) ? currentFile : htmlPages[0]
  const previewOverrides = useDeferredValue(overrides)
  const previewMarkup = useMemo(() => {
    if (!previewOpen || !previewPage) return undefined
    const edited = Object.fromEntries(previewOverrides.filter(({ path }) => Object.hasOwn(files, path)).map(({ path, contents }) => [path, contents]))
    return buildSourcePreview({ ...files, ...edited }, previewPage, images)
  }, [files, images, previewOpen, previewOverrides, previewPage])
  const comparison = compare?.path === currentFile ? compare.kind : null
  const activeTabs = [...new Set([...tabs.filter((path) => paths.includes(path)), currentFile])].slice(-5)

  function openFile(path: string) {
    setTabs([...activeTabs.filter((entry) => entry !== path).slice(-4), path])
    setCompare(null)
    onSelect(path)
  }

  return <div className="code-panel source-panel">
    <div className="code-bar">
      <span><Code2 size={15} />
        <select aria-label={t('Source file')} value={currentFile} onChange={(event) => openFile(event.target.value)}>
          {paths.map((path) => <option key={path}>{path}</option>)}
        </select>
      </span>
      <div className="source-actions">
        {stack === 'html' && <button className="inline-action" aria-pressed={previewOpen} onClick={() => setShowPreview(!showPreview)}>
          <PanelTop size={14} /> {t('Source preview')}
        </button>}
        <button className="inline-action" onClick={async () => {
          try { await navigator.clipboard.writeText(value); notify(t('Source copied.')) }
          catch { notify('Clipboard unavailable. Select the text to copy it.') }
        }}><Copy size={14} /> {t('Copy source')}</button>
        <button className="icon-button" title={t('Download file')} aria-label={t('Download file')} onClick={() => onDownload(currentFile, value)}><ArrowDownToLine size={15} /></button>
      </div>
    </div>
    <div className={`source-main${previewOpen ? ' with-source-preview' : ''}`}>
      <aside className="source-tree" aria-label="Project files"><strong>Files</strong><FileTree node={tree} active={currentFile} badges={badges} onSelect={openFile} /></aside>
      <section className="source-content" aria-label="Selected source file">
        <div className="source-tabs" aria-label="Open files">{activeTabs.map((path) => <div key={path}>
          <button aria-current={path === currentFile ? 'true' : undefined} title={path} onClick={() => openFile(path)}>{path.split('/').at(-1)}</button>
          {path !== currentFile && <button className="close-source-tab" aria-label={`Close ${path}`} onClick={() => setTabs((tabs) => tabs.filter((item) => item !== path))}><X size={12} /></button>}
        </div>)}</div>
        <div className={`source-state ${state === 'changed' || state === 'missing' ? 'source-attention' : ''}`}>
          <div>
            <strong>{t(state === 'changed' ? 'Generated changes to review' : state === 'missing' ? 'File no longer generated' : state === 'edited' ? 'Source override' : 'Generated source')}</strong>
            <p>{state === 'changed' ? 'Choose whether to keep your edits or use the latest generated file before exporting.'
              : state === 'missing' ? 'Your edits are still here. Copy or download them, then restore the file in the visual editor or remove the override.'
              : 'Edits are included in the ZIP. The visual preview follows the builder.'}</p>
          </div>
          {entry && <div className="source-state-actions">
            {generated !== undefined && <button className="button secondary-button" aria-pressed={comparison !== null}
              onClick={() => setCompare(comparison ? null : { path: currentFile, kind: state === 'changed' ? 'generated' : 'working' })}>
              <GitCompareArrows size={14} /> {t(comparison ? 'Hide diff' : 'Review diff')}
            </button>}
            {state === 'changed' && generated !== undefined && <button className="button secondary-button" onClick={() => {
              const merged = mergeSource(entry.baseline, generated, entry.contents)
              if (merged === undefined) {
                notify('The edits overlap. Review the diff and resolve those lines before keeping the override.')
                setCompare({ path: currentFile, kind: 'generated' })
              } else {
                onMerge(currentFile, merged)
                setCompare(null)
                notify('Independent source edits merged.')
              }
            }}>{t('Merge independent changes')}</button>}
            {state === 'changed' && <button className="button primary-button" onClick={() => { onKeep(currentFile); setCompare(null) }}>{t('Keep override')}</button>}
            {metadata && (metadata.title !== undefined || metadata.description !== undefined) &&
              <button className="button secondary-button" onClick={() => onMetadata(currentFile, metadata)}>{t('Apply page metadata to Studio')}</button>}
            {elementEdits.length > 0 && <button className="button secondary-button" onClick={() => onElementText(currentFile, elementEdits)}>
              {t('Apply element text to Studio')}
            </button>}
            <button className="button secondary-button" onClick={() => { onRestore(currentFile); setCompare(null) }}>
              <RotateCcw size={13} /> {t(state === 'missing' ? 'Remove override' : 'Use generated')}
            </button>
          </div>}
        </div>
        {entry && comparison && generated !== undefined ? <div className="source-compare">
          {state === 'changed' && <div className="source-compare-tabs">
            <button className="inline-action" aria-pressed={comparison === 'generated'} onClick={() => setCompare({ path: currentFile, kind: 'generated' })}>Previous vs latest generated</button>
            <button className="inline-action" aria-pressed={comparison === 'working'} onClick={() => setCompare({ path: currentFile, kind: 'working' })}>Latest vs my override</button>
          </div>}
          <FileDiff before={comparison === 'generated' ? entry.baseline : generated}
            after={comparison === 'generated' ? generated : value}
            heading={comparison === 'generated' ? 'Previous vs latest generated' : 'Generated vs my override'} />
        </div> : <SourceEditor key={`${stack}:${currentFile}`} stack={stack} path={currentFile} value={value}
          onChange={(text) => onChange(currentFile, text)} notify={notify} />}
      </section>
      {previewOpen && <section className="static-source-preview" aria-label="Source preview panel">
        <label>Preview page<select value={previewPage} onChange={(event) => setPreviewChoice(event.target.value)}>
          {htmlPages.map((path) => <option key={path}>{path}</option>)}
        </select></label>
        <p>Static HTML and CSS. Run the ZIP locally to verify scripts and forms.</p>
        <iframe title="Static source preview" sandbox="" srcDoc={previewMarkup} />
      </section>}
    </div>
  </div>
}
