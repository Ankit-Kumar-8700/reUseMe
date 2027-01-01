import { RotateCw, SlidersHorizontal } from 'lucide-react'

export type PreviewSize = { width: number; height: number }
export type PreviewStyleState = 'normal' | 'hover' | 'focus' | 'active' | 'disabled'

export function PreviewSettings({ size, defaults, setSize, rotated, setRotated, zoom, setZoom, styleState, setStyleState }: {
  size?: PreviewSize; defaults: PreviewSize; setSize: (size?: PreviewSize) => void
  rotated: boolean; setRotated: (rotated: boolean) => void; zoom: number; setZoom: (zoom: number) => void
  styleState: PreviewStyleState; setStyleState: (state: PreviewStyleState) => void
}) {
  return <details className="preview-settings">
    <summary className="icon-button" aria-label="Preview settings" title="Preview settings"><SlidersHorizontal size={16} /></summary>
    <div className="preview-settings-panel">
      <label className="check-control"><input type="checkbox" checked={!!size}
        onChange={(event) => setSize(event.target.checked ? defaults : undefined)} /> Custom viewport</label>
      {size && <div className="element-two-columns">
        {(['width','height'] as const).map((key) => <label key={key} className="structure-field">
          {key === 'width' ? 'Viewport width (px)' : 'Viewport height (px)'}
          <input type="number" min={key === 'width' ? 280 : 240} max={2560} value={size[key]}
            onChange={(event) => {
              if (Number.isFinite(event.target.valueAsNumber)) setSize({ ...size, [key]: Math.trunc(event.target.valueAsNumber) })
            }}
            onBlur={() => setSize({ ...size, [key]: Math.min(2560, Math.max(key === 'width' ? 280 : 240, size[key])) })} />
        </label>)}
      </div>}
      <button type="button" className="button secondary-button" aria-pressed={rotated} onClick={() => setRotated(!rotated)}>
        <RotateCw size={14} /> Rotate viewport
      </button>
      <label className="structure-field">Preview zoom
        <select value={zoom} onChange={(event) => setZoom(Number(event.target.value))}>
          {[50, 67, 80, 100, 125, 150].map((level) => <option key={level} value={level}>{level}%</option>)}
        </select>
      </label>
      <label className="structure-field">Selected element state
        <select aria-label="Selected element state" value={styleState} onChange={(event) => setStyleState(event.target.value as PreviewStyleState)}>
          <option value="normal">Normal</option><option value="hover">Hover</option><option value="focus">Focus</option>
          <option value="active">Pressed</option><option value="disabled">Disabled</option>
        </select>
      </label>
    </div>
  </details>
}
