import { siteBindings, type SiteBindings } from '../project/site-details'

export function SiteBindingsControls({ value, fields, change }: {
  value?: SiteBindings; fields: (keyof SiteBindings)[]; change: (value: SiteBindings) => void
}) {
  if (!fields.length) return null
  return <details className="portfolio-group"><summary>Link to Site details</summary>
    <p className="panel-help">Linked fields use Site details. Clear a link to restore this element’s own value.</p>
    {siteBindings.filter(([key]) => fields.includes(key)).map(([key, , label]) =>
      <label className="check-control" key={key}><input type="checkbox" checked={!!value?.[key]}
        onChange={(event) => change({ ...value, [key]: event.target.checked })} /> Use shared {label.toLowerCase()}</label>)}
  </details>
}
