import { activeDeviceLayout, baseDeviceLayout, sharedLayoutPatch, sharesDeviceLayout } from '../catalog/elements/device-layout'
import { layoutDevices, responsiveSizes, type DeviceLayout, type ElementOptions, type LayoutDevice, type ResponsiveSizeKey } from '../catalog/elements/model'

type Layout = NonNullable<ElementOptions['layout']>
const horizontal = [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] as const
const vertical = [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']] as const
const stretch = ['stretch', 'Stretch'] as const

export function LayoutEditor({ options, canContain, patch, device, chooseDevice, editableOrder }: {
  options: ElementOptions; canContain: boolean; patch: (update: Partial<ElementOptions>) => void
  device: LayoutDevice; chooseDevice: (device: LayoutDevice) => void
  editableOrder?: boolean
}) {
  const layout = options.layout ?? {}
  const linked = sharesDeviceLayout(options)
  const responsive = options.responsive ?? {}
  const shared = baseDeviceLayout(options)
  const value = linked ? shared : (responsive[device] ?? {})

  function updateDevice<K extends keyof DeviceLayout>(key: K, next: DeviceLayout[K]) {
    const settings = { ...value, [key]: next }
    patch(linked ? sharedLayoutPatch(options, settings) : {
      responsive: { ...responsive, linked: false, [device]: settings },
    })
  }

  function deviceChoice<K extends 'horizontal' | 'vertical' | 'widthMode' | 'weight' | 'textCase' | 'align'>(label: string, key: K, choices: ReadonlyArray<readonly [string, string]>) {
    return <label className="structure-field">{label}
      <select aria-label={label} value={value[key] ?? ''} onChange={(event) => updateDevice(key, (event.target.value || undefined) as DeviceLayout[K])}>
        <option value="">{linked ? 'Template default' : 'Use shared setting'}</option>
        {choices.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
    </label>
  }

  function update<K extends keyof Layout>(key: K, value: Layout[K]) {
    patch({ layout: { ...layout, [key]: value } })
  }

  function choice<K extends keyof Layout>(label: string, key: K, choices: ReadonlyArray<readonly [string, string]>) {
    return <label className="structure-field">{label}
      <select value={String(layout[key] ?? '')} onChange={(event) => update(key, (event.target.value || undefined) as Layout[K])}>
        <option value="">Template default</option>
        {choices.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  }
  function sizeField(key: ResponsiveSizeKey) {
    const { label, min, max } = responsiveSizes[key]
    return <Numeric key={key} label={label} min={min} max={max} value={value[key]}
      placeholder={!linked && shared[key] !== undefined ? String(shared[key]) : 'Default'}
      change={(next) => updateDevice(key, next)} />
  }

  return <details className="portfolio-group" open><summary>Position &amp; sizing</summary>
    <label className="check-control linked-layout-control">
      <input type="checkbox" checked={linked} onChange={(event) => {
        if (event.target.checked) patch({
          ...sharedLayoutPatch(options, { ...shared, ...Object.fromEntries(Object.entries(activeDeviceLayout(options, 'desktop') ?? {})
            .filter(([, item]) => item !== undefined)) }),
          responsive: { ...responsive, linked: true },
        })
        else patch({ responsive: { ...responsive, linked: false } })
      }} />
      Use the same position and sizing on all devices
    </label>
    {!linked && <>
      <div className="view-tabs device-size-tabs" aria-label="Layout device">
        {layoutDevices.map((key) => <button type="button" key={key} aria-label={`${key[0].toUpperCase() + key.slice(1)} layout`}
          aria-pressed={device === key} onClick={() => chooseDevice(key)}>{key[0].toUpperCase() + key.slice(1)}</button>)}
      </div>
    </>}
    <div className="element-two-columns">
      {deviceChoice('Horizontal position', 'horizontal', [...horizontal, stretch])}
      {deviceChoice('Vertical position', 'vertical', [...vertical, stretch])}
      {(['width', 'height', 'padding', 'margin'] as const).map(sizeField)}
    </div>
    {canContain && <details className="portfolio-group"><summary>Arrange children</summary>
      {choice('Arrange children', 'arrangement', [['row', 'Horizontal row'], ['stack', 'Vertical stack'], ['grid', 'Even grid'], ['positions', 'Position grid']])}
      <div className="element-two-columns">
        {choice('Children horizontal alignment', 'contentHorizontal', [...horizontal, ['space-between', 'Space between']])}
        {choice('Children vertical alignment', 'contentVertical', [...vertical, stretch])}
        <Numeric label="Grid columns" value={value.columns} min={1} max={6} change={(columns) => updateDevice('columns', columns)} />
      </div>
      <label className="structure-field">Wrap children<select value={String(layout.wrap ?? '')}
        onChange={(event) => update('wrap', event.target.value === '' ? undefined : event.target.value === 'true')}>
        <option value="">Template default</option><option value="true">Wrap onto another line</option><option value="false">Keep on one line</option>
      </select></label>
    </details>}
    <details className="portfolio-group"><summary>More sizing options</summary>
      <div className="element-two-columns">
        {deviceChoice('Width behavior', 'widthMode', [['fit', 'Fit content'], ['fill', 'Fill available space']])}
        {(['maxWidth', 'minHeight', 'textSize', 'gap'] as const).map(sizeField)}
        {editableOrder && <Numeric label="Sibling order" min={-100} max={100} value={value.order}
          placeholder={!linked ? String(shared.order ?? 0) : '0'} change={(next) => updateDevice('order', next)} />}
      </div>
      {choice('Overflow', 'overflow', [['visible', 'Show overflow'], ['hidden', 'Clip overflow'], ['auto', 'Scroll if needed']])}
      <button className="inline-action" type="button" onClick={() => patch(linked ? sharedLayoutPatch(options, {}) : {
        responsive: { ...responsive, linked: false, [device]: undefined },
      })}>Reset {linked ? 'shared' : device} position and sizing</button>
    </details>
    {!linked && <details className="portfolio-group"><summary>Typography for this device</summary>
      <div className="element-two-columns">
        <Numeric label="Device line height" value={value.lineHeight} min={0.8} max={3} step={0.1}
          placeholder={String(shared.lineHeight ?? 'Use shared')} change={(next) => updateDevice('lineHeight', next)} />
        <Numeric label="Device letter spacing (px)" value={value.letterSpacing} min={-3} max={12} step={0.1}
          placeholder={String(shared.letterSpacing ?? 'Use shared')} change={(next) => updateDevice('letterSpacing', next)} />
        {deviceChoice('Device font weight', 'weight', [['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold']])}
        {deviceChoice('Device text case', 'textCase', [['none','Unchanged'],['uppercase','Uppercase'],['lowercase','Lowercase'],['capitalize','Title case']])}
        {deviceChoice('Device text alignment', 'align', horizontal)}
      </div>
    </details>}
  </details>
}

export function NavbarModes({ options, patch, developer = false, customBreakpoints = false, phoneDefault = 720, fullscreen = false }: {
  options: ElementOptions; patch: (update: Partial<ElementOptions>) => void; developer?: boolean; customBreakpoints?: boolean; phoneDefault?: number; fullscreen?: boolean
}) {
  const labels = { expanded: 'Expanded navbar', dropdown: 'Hamburger → dropdown', sidebar: 'Hamburger → sidebar' }
  const navbar = options.navbar ?? {}
  return <details className="portfolio-group" open><summary>Responsive navbar</summary>
    {fullscreen && <label className="structure-field">Desktop navigation
      <select value={navbar.desktop ?? 'sidebar'} onChange={(event) =>
        patch({ navbar: { ...navbar, desktop: event.target.value as keyof typeof labels } })}>
        {Object.entries(labels).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
      </select>
    </label>}
    {(['tablet', 'phone'] as const).map((device) => <label className="structure-field" key={device}>
      {device === 'tablet' ? 'Tablet navigation' : 'Phone navigation'}
      <select value={navbar[device] ?? (device === 'tablet' ? fullscreen ? 'sidebar' : developer && !customBreakpoints ? 'expanded' : 'dropdown' : 'sidebar')}
        onChange={(event) => patch({ navbar: { ...navbar, [device]: event.target.value as keyof typeof labels } })}>
        {Object.entries(labels).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
      </select>
    </label>)}
    <label className="structure-field">Menu button side<select value={navbar.toggleSide ?? 'right'}
      onChange={(event) => patch({ navbar: { ...navbar, toggleSide: event.target.value === 'left' ? 'left' : 'right' } })}>
      <option value="left">Left</option><option value="right">Right</option>
    </select></label>
    {developer && <label className="structure-field">Drawer side<select value={navbar.drawerSide ?? 'right'}
      onChange={(event) => patch({ navbar: { ...navbar, drawerSide: event.target.value === 'left' ? 'left' : 'right' } })}>
      <option value="left">Left</option><option value="right">Right</option>
    </select></label>}
    {customBreakpoints && <details className="portfolio-group"><summary>Navigation breakpoints</summary>
      <Numeric label="Phone up to (px)" min={320} max={Math.min(1023, (navbar.tabletMax ?? 1023) - 1)}
        placeholder={String(phoneDefault)} value={navbar.phoneMax}
        change={(phoneMax) => patch({ navbar: { ...navbar, phoneMax } })} />
      <Numeric label="Tablet up to (px)" min={Math.max(640, (navbar.phoneMax ?? phoneDefault) + 1)} max={1600}
        placeholder="1023" value={navbar.tabletMax} change={(tabletMax) => patch({ navbar: { ...navbar, tabletMax } })} />
    </details>}
    <button className="inline-action" type="button" disabled={!options.navbar} onClick={() => patch({ navbar: undefined })}>Reset navbar modes</button>
  </details>
}

export function Numeric({ label, value, min, max, step = 1, placeholder = 'Default', change }: {
  label: string; value?: number; min: number; max: number; step?: number; placeholder?: string; change: (value: number | undefined) => void
}) {
  return <label className="structure-field">{label}<input type="number" min={min} max={max} step={step} placeholder={placeholder} value={value ?? ''}
    onChange={(event) => {
      if (event.target.value === '') { change(undefined); return }
      const value = event.target.valueAsNumber || 0
      change(Math.min(max, Math.max(min, step === 1 ? Math.trunc(value) : value)))
    }} /></label>
}
