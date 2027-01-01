import { useEffect, useRef, useState } from 'react'
import { History, Search, X } from 'lucide-react'
import type { Project } from '../project/project'

type Command = { name: string; run: () => void }
type Snapshot = { id: string; name: string; model: Project }

export function SessionTools({ project, restore, commands, enabled, translate }: {
  project: Project; restore: (snapshot: Project) => void; commands: Command[]; enabled: boolean; translate: (key: string) => string
}) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [tab, setTab] = useState<'commands' | 'snapshots'>('commands')
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  function open(next: typeof tab) {
    setSearch('')
    setTab(next)
    if (!dialog.current?.open) dialog.current?.showModal()
    requestAnimationFrame(() => dialog.current?.querySelector('input')?.focus())
  }
  useEffect(() => {
    if (!enabled) return
    function shortcut(event: KeyboardEvent) {
      if ((!event.ctrlKey && !event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
      if (document.querySelector('dialog[open]') && !dialog.current?.open) return
      event.preventDefault()
      open('commands')
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [enabled])
  if (!enabled) return null
  const matches = commands.filter(({ name }) => name.toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    <button type="button" className="icon-button" title={translate('Search Studio commands')} aria-label={translate('Search Studio commands')} onClick={() => open('commands')}><Search size={17} /></button>
    <button type="button" className="icon-button" title={translate('Session snapshots')} aria-label={translate('Session snapshots')} onClick={() => open('snapshots')}><History size={17} /></button>
    <dialog ref={dialog} className="export-dialog" aria-labelledby="session-tool-name">
      <div className="dialog-heading">
        <h2 id="session-tool-name">{translate(tab === 'commands' ? 'Studio commands' : 'Session snapshots')}</h2>
        <button type="button" className="icon-button" aria-label={translate('Close session tools')} onClick={() => dialog.current?.close()}><X size={18} /></button>
      </div>
      {tab === 'commands' ? <form onSubmit={(event) => {
        event.preventDefault()
        if (!matches.length) return
        dialog.current?.close()
        matches[0].run()
      }}>
        <label className="structure-field">{translate('Search commands')}
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} autoFocus />
        </label>
        <div className="section-list">{matches.map(({ name, run }) => <button type="button" key={name} onClick={() => { dialog.current?.close(); run() }}>{name}</button>)}</div>
        {!matches.length && <p role="status">{translate('No matching commands.')}</p>}
      </form> : <>
        <p>{translate('Snapshots stay in this tab. Save a project file to keep a copy on your device.')}</p>
        <form className="structure-field" onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim() || snapshots.length >= 12) return
          setSnapshots([...snapshots, { id: crypto.randomUUID(), name: name.trim(), model: project }])
          setName('')
        }}>
          <label className="structure-field">{translate('Snapshot name')}<input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} autoFocus /></label>
          <button className="button secondary-button" disabled={!name.trim() || snapshots.length >= 12}>{translate('Save snapshot')}</button>
        </form>
        <div className="section-list">{snapshots.map((snapshot) => <div key={snapshot.id} className="manager-actions">
          <button type="button" onClick={() => { restore(snapshot.model); dialog.current?.close() }}>{translate('Restore')} {snapshot.name}</button>
          <button type="button" className="icon-button" onClick={() => setSnapshots(snapshots.filter(({ id }) => id !== snapshot.id))}
            aria-label={translate('Remove snapshot') + ' ' + snapshot.name}><X size={15} /></button>
        </div>)}</div>
        {!snapshots.length && <p role="status">{translate('No snapshots in this session.')}</p>}
      </>}
    </dialog>
  </>
}
