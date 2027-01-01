import type { AppMotion } from '../catalog/builder/model'
import { easingOptions } from '../catalog/elements/model'
import { Numeric } from './layout-editor'

export function AppMotionFields({ name, value, change, continuous, strength = true, easing = 'ease-in-out' }: {
  name: string
  value?: AppMotion
  change: (value: AppMotion) => void
  continuous?: boolean
  strength?: boolean
  easing?: NonNullable<AppMotion['easing']>
}) {
  const repeat = value?.repeat ?? (continuous ? 'continuous' : 1)
  const patch = (next: Partial<AppMotion>) => change({ ...value, ...next })
  return <details className="portfolio-group">
    <summary>{name} timing</summary>
    <Numeric label={name + ' delay (ms)'} min={0} max={3000} value={value?.delay}
      placeholder="0" change={(delay) => patch({ delay })} />
    <label className="structure-field">{name} easing
      <select aria-label={name + ' easing'} value={value?.easing ?? easing}
        onChange={(event) => patch({ easing: event.target.value as AppMotion['easing'] })}>
        {easingOptions.map((curve) => <option key={curve}>{curve}</option>)}
      </select>
    </label>
    {continuous !== undefined && <>
      {continuous && <label className="check-control">
        <input type="checkbox" checked={repeat === 'continuous'}
          onChange={(event) => patch({ repeat: event.target.checked ? 'continuous' : 1 })} /> Loop continuously
      </label>}
      {repeat !== 'continuous' && <Numeric label={name + ' passes'} min={1} max={20}
        value={repeat} change={(count) => patch({ repeat: count ?? 1 })} />}
    </>}
    {strength && <Numeric label={name + ' intensity (%)'} min={0} max={100} value={value?.intensity}
      placeholder="100" change={(intensity) => patch({ intensity })} />}
  </details>
}
