import { useRef, useState } from 'react'
import { importedContent, type CsvContent } from '../project/content-csv'
import type { Builder } from '../catalog/builder/model'

export function CsvImport({ insert, available }: { insert: (parts: Builder) => void; available: number }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<CsvContent>('products')
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<Builder>()
  function edit(value: string) { setInput(value); setPreview(undefined); setError('') }
  return <>
    <button type="button" className="inline-action" onClick={() => dialog.current?.showModal()}>Import CSV</button>
    <dialog className="export-dialog" ref={dialog} aria-labelledby="csv-name">
      <div className="dialog-heading"><h2 id="csv-name">Import content</h2>
        <button type="button" className="icon-button" aria-label="Close CSV import" onClick={() => dialog.current?.close()}>×</button></div>
      <label className="structure-field">Content type<select value={kind} onChange={(event) => { setKind(event.target.value as CsvContent); setPreview(undefined); setError('') }}>
        <option value="products">Products</option><option value="menu">Menu items</option><option value="team">Team members</option>
      </select></label>
      <p>Columns: title, description, category{kind === 'team' ? ', role' : ', price'}. {kind === 'products' ? 'Title and price are required.' : 'Title is required.'}</p>
      <label className="structure-field">CSV file<input type="file" accept=".csv,text/csv" onChange={async (event) => {
        const file = event.target.files?.[0]
        if (!file) return
        if (file.size > 256_000) { setError('Use a CSV file under 256 KB.'); return }
        try { edit(await file.text()) } catch { setError('The CSV file could not be read.') }
      }} /></label>
      <label className="structure-field">CSV text<textarea rows={6} value={input} maxLength={256_000} onChange={(event) => edit(event.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      {preview && <ul>{preview.insertedElements.filter(({ parent }) => parent).slice(0, 8).map(({ id }) => <li key={id}>{preview.content[id]?.title}</li>)}</ul>}
      <div className="dialog-actions">
        <button type="button" className="button secondary-button" disabled={!input.trim()} onClick={() => {
          try {
            const result = importedContent(input, kind)
            if (result.insertedElements.length > available) throw new Error('There is not enough room for these items in the project.')
            setPreview(result)
            setError('')
          } catch (issue) { setError(issue instanceof Error ? issue.message : 'Check the contents of this CSV.'); setPreview(undefined) }
        }}>Preview items</button>
        <button type="button" className="button primary-button" disabled={!preview} onClick={() => {
          if (preview) insert(preview)
          dialog.current?.close()
          edit('')
        }}>{preview ? 'Insert ' + (preview.insertedElements.length - 1) + ' items' : 'Insert items'}</button>
      </div>
    </dialog>
  </>
}
