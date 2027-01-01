import { clickActions, clickEffects, hoverEffects, interactionStates, type ElementOptions } from '../catalog/elements/model'
import { Input } from './portfolio-editor'
import { Numeric } from './layout-editor'
import type { SitePage } from '../project/layout'

export function InteractionEditor({ options, patch, actions, arrowControl, morphControl, pages, targets = [] }: {
  options: ElementOptions; patch: (update: Partial<ElementOptions>) => void; actions: boolean; pages: SitePage[]
  arrowControl: boolean; morphControl: boolean
  targets?: { id: string; label: string }[]
}) {
  const { hover = {}, click = {} } = options
  const action = click.action ?? 'default'
  const onHover = (update: NonNullable<ElementOptions['hover']>) => patch({ hover: { ...hover, ...update } })
  const onClick = (update: NonNullable<ElementOptions['click']>) => patch({ click: { ...click, ...update } })
  return <>
    <details className="portfolio-group"><summary>Hover</summary>
      <label className="structure-field">Hover effect<select aria-label="Hover effect" value={hover.effect ?? 'default'}
        onChange={(event) => onHover({ effect: event.target.value as typeof hover.effect })}>
        {hoverEffects.filter((effect) => effect === hover.effect || (
          (effect !== 'arrow-nudge' || arrowControl) && (effect !== 'icon-morph' || morphControl)
        )).map((effect) => <option key={effect} value={effect}>{effect === 'default' ? 'Catalog default' : effect.replaceAll('-', ' ')}</option>)}
      </select></label>
      <Duration label="Hover duration (ms)" value={hover.duration} min={0} change={(duration) => onHover({ duration })} />
      {hover.effect === 'magnify' && <Numeric label="Magnification (%)" value={hover.magnification ?? 225} min={150} max={400} step={25}
        change={(magnification) => onHover({ magnification })} />}
      {hover.effect === 'arrow-nudge' && <Numeric label="Arrow travel (px)" value={hover.nudgeDistance ?? 5} min={0} max={24}
        change={(nudgeDistance) => onHover({ nudgeDistance })} />}
      {hover.effect === 'icon-morph' && <label className="structure-field">Icon change
        <select aria-label="Icon change" value={hover.morphIcon ?? 'menu'}
          onChange={(event) => onHover({ morphIcon: event.target.value as typeof hover.morphIcon })}>
          <option value="menu">Menu to close</option><option value="plus">Plus to minus</option><option value="chevron">Chevron down to up</option>
        </select>
      </label>}
      <div className="portfolio-colors">
        {([['color', 'Hover text color'], ['background', 'Hover background color'], ['border', 'Hover border color']] as const)
          .map(([key, label]) => <label className="structure-field" key={key}>{label}
            <input type="color" value={hover[key] ?? '#1c1b1a'} onChange={(event) => onHover({ [key]: event.target.value })} />
          </label>)}
      </div>
      <button className="inline-action" type="button" onClick={() => patch({ hover: undefined })}>Reset hover settings</button>
    </details>
    {interactionStates.map((state) => {
      const styles = options.stateStyles?.[state] ?? {}
      return <details key={state} className="portfolio-group"><summary>{{ focus: 'Keyboard focus', active: 'Pressed', disabled: 'Disabled' }[state]}</summary>
        <div className="portfolio-colors">
          {(['color','background','border'] as const).map((key) => <label className="structure-field" key={key}>
            {{ color: 'Text color', background: 'Background color', border: 'Border color' }[key]}
            <input type="color" value={styles[key] ?? '#1c1b1a'} onChange={(event) =>
              patch({ stateStyles: { ...options.stateStyles, [state]: { ...styles, [key]: event.target.value } } })} />
          </label>)}
        </div>
        <button type="button" className="inline-action" onClick={() =>
          patch({ stateStyles: { ...options.stateStyles, [state]: undefined } })}>Reset state colors</button>
      </details>
    })}
    <details className="portfolio-group"><summary>Click</summary>
      {actions && <label className="structure-field">Click action<select value={action}
        onChange={(event) => onClick({ action: event.target.value as typeof click.action })}>
        {clickActions.map((value) => <option key={value} value={value}>{{
          default: 'Use the element’s default action', link: 'Open a web link', page: 'Open a site page', scroll: 'Scroll to an element', copy: 'Copy text', toggle: 'Show or hide an element',
        }[value]}</option>)}
      </select></label>}
      {actions && action === 'link' && <>
        <Input label="HTTPS link" value={options.link ?? ''} limit={1400} change={(link) => patch({ link: link || undefined })} />
        <label className="check-control"><input type="checkbox" checked={click.newTab ?? false}
          onChange={(event) => onClick({ newTab: event.target.checked })} /> Open in a new tab</label>
      </>}
      {actions && action === 'page' && <label className="structure-field">Destination page<select value={click.page ?? ''}
        onChange={(event) => onClick({ page: event.target.value || undefined })}>
        <option value="">Choose a page</option>
        {pages.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select></label>}
      {actions && (action === 'scroll' || action === 'toggle' || action === 'page') && <>
        {targets.length > 0 && action !== 'page' && <label className="structure-field">Target element
          <select value={targets.some(({ id }) => id === click.target) ? click.target : ''}
            onChange={(event) => onClick({ target: event.target.value || undefined })}>
            <option value="">Choose an element</option>
            {targets.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>}
        <details className="portfolio-group"><summary>Set an anchor manually</summary>
        <Input label="Target anchor ID" value={click.target ?? ''} limit={65} change={(target) => onClick({
          target: target.replace(/^#/, '').toLowerCase().replace(/^[^a-z]+/, '').replace(/[^a-z0-9-]/g, ''),
        })} />
        </details>
      </>}
      {actions && action === 'copy' && <Input label="Text to copy" value={click.text ?? ''} lines limit={1200}
        change={(text) => onClick({ text })} />}
      <label className="structure-field">Click feedback<select value={click.feedback ?? 'default'}
        onChange={(event) => onClick({ feedback: event.target.value as typeof click.feedback })}>
        {clickEffects.map((effect) => <option key={effect} value={effect}>{effect === 'default' ? 'Catalog default' : effect.replaceAll('-', ' ')}</option>)}
      </select></label>
      <Duration label="Click feedback duration (ms)" value={click.duration} min={100} change={(duration) => onClick({ duration })} />
      <button className="inline-action" type="button" onClick={() => patch({ click: undefined, link: undefined })}>Reset click settings</button>
    </details>
  </>
}

function Duration({ label, value, min, change }: {
  label: string; value?: number; min: number; change: (value: number | undefined) => void
}) {
  return <label className="structure-field">{label}<input type="number" min={min} max={2000} placeholder="Default" value={value ?? ''}
    onChange={(event) => change(event.target.value === '' ? undefined : Math.min(2000, Math.max(min, Math.trunc(event.target.valueAsNumber || 0))))} /></label>
}
