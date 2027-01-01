import { useEffect, useRef, useState } from 'react'
import { catalogThemes, contrastRatio, readableOn } from '../catalog/elements/themes'
import { easingOptions, pageColorSchema, pageDesignSchema, type PageDesign } from '../catalog/elements/model'
import { imagePalette } from '../project/image-palette'
import type { Portfolio } from '../catalog/portfolio/model'
import { creatorPalettes } from '../catalog/creator/model'
import { Numeric } from './layout-editor'
import { builderAmbient, builderPageDesign, builderPalette, builderThemeNames, builderVisitorPalettes, type BuilderAppearance } from '../catalog/builder/model'

const paletteRoles = [['paper','Background'],['ink','Text'],['surface','Surface'],['primary','Primary'],['accent','Accent']] as const

const themeSchema = pageDesignSchema.pick({
  builderTheme: true, creatorTheme: true, theme: true, colors: true, visitorColors: true, font: true,
  width: true, spacing: true, ambient: true, motion: true, grainStrength: true,
  meshMotion: true, meshDuration: true, beamCycle: true, beamDirection: true, beamStrength: true, beamMotion: true,
})
const themeKeys = Object.keys(themeSchema.shape) as Array<keyof typeof themeSchema.shape>

function PaletteFiles({ palette, design, change }: {
  palette: NonNullable<PageDesign['colors']>; design: PageDesign; change: (theme: Partial<PageDesign>) => void
}) {
  const [notice, setNotice] = useState('')
  const request = useRef(0)
  useEffect(() => () => { request.current++ }, [])

  async function open(file: File, kind: 'image' | 'palette' | 'theme') {
    const token = ++request.current
    setNotice('')
    try {
      if (kind !== 'image' && file.size > 8192) throw new Error('Choose a reUseMe JSON file below 8 KB.')
      const loaded = kind === 'image' ? await imagePalette(file) : JSON.parse(await file.text())
      const theme = kind === 'theme' ? themeSchema.parse(loaded) : { colors: pageColorSchema.parse(loaded) }
      if (!Object.keys(theme).length || (kind !== 'theme' && !Object.keys(theme.colors ?? {}).length)) throw new Error('Choose a file with theme settings.')
      if (request.current === token) {
        change(kind === 'theme' ? { ...Object.fromEntries(themeKeys.map((key) => [key, undefined])), ...theme } : theme)
        setNotice(kind === 'theme' ? 'Theme applied.' : 'Palette applied.')
      }
    } catch (error) {
      if (request.current === token) setNotice(error instanceof Error && kind === 'image'
        ? error.message : 'Choose a valid reUseMe JSON file.')
    }
  }

  const portableDesign = Object.fromEntries(themeKeys.map((key) => [key, design[key]]))
  return <details className="portfolio-group"><summary>Import or export colors and theme</summary>
    <label className="structure-field">Generate colors from an image
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void open(file, 'image')
      }} />
    </label>
    <label className="structure-field">Import palette JSON
      <input type="file" accept=".json,application/json" onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void open(file, 'palette')
      }} />
    </label>
    <a className="inline-action" download="reuseme-palette.json"
      href={'data:application/json,' + encodeURIComponent(JSON.stringify(palette, null, 2))}>Download current palette</a>
    <label className="structure-field">Import page theme JSON
      <input type="file" accept=".json,application/json" onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void open(file, 'theme')
      }} />
    </label>
    <a className="inline-action" download="reuseme-theme.json"
      href={'data:application/json,' + encodeURIComponent(JSON.stringify({ ...portableDesign, colors: palette }, null, 2))}>Download current theme</a>
    {notice && <p role="status">{notice}</p>}
  </details>
}

const siteChoices = [
  ['palette', 'Site palette', Object.entries(builderThemeNames)],
  ['tone', 'Site color theme', [['paper','Daylight'],['ink','Dark'],['mint','Alternate']]],
  ['font', 'Site font pair', [['editorial','Palette font pair'],['sans','System sans serif'],['serif','Georgia']]],
  ['scale', 'Type scale', [['compact','Compact'],['standard','Standard'],['large','Large']]],
  ['radius', 'Corner style', [['sharp','Sharp'],['soft','Soft'],['rounded','Rounded']]],
  ['shadow', 'Shadow style', [['none','None'],['soft','Soft'],['raised','Raised']]],
  ['spacing', 'Site section spacing', [['compact','Compact'],['standard','Standard'],['spacious','Spacious']]],
  ['buttons', 'Primary button style', [['solid','Solid'],['gradient','Gradient'],['outline','Outline']]],
  ['icons', 'Icon style', [['line','Line'],['solid','Solid'],['minimal','Minimal']]],
  ['motion', 'Site motion level', [['none','None'],['subtle','Subtle'],['expressive','Expressive']]],
] as const
const downloadTones = [['paper','Midnight Violet'],['mint','Light Violet'],['ink','Deep Emerald']] as const
const fashionTones = [['paper','Warm Linen'],['ink','Dark Olive'],['mint','Berry and Ivory']] as const
const electronicsTones = [['paper','Signal Dark'],['ink','Cool Light'],['mint','Ultraviolet']] as const
const groceryTones = [['paper','Market Cream'],['ink','Forest Market'],['mint','Harvest Spice']] as const
const saasTones = [['paper','Cloud White'],['ink','Midnight'],['mint','Glacier']] as const
const launchTones = [['paper','Cinematic Black'],['ink','Studio White'],['mint','Crimson and Amber']] as const
const appTones = [['paper','Soft Violet'],['ink','Midnight Violet'],['mint','Fresh Mint']] as const
const toolTones = [['paper','Documentation White'],['ink','Terminal Night'],['mint','Warm Paper']] as const
const waitlistTones = [['paper','Midnight Aurora'],['ink','Daylight Violet'],['mint','Deep Teal']] as const
const restaurantTones = [['paper','Warm Linen'],['ink','Evening Service'],['mint','Garden Room']] as const
const bakeryTones = [['paper','Morning Blush'],['ink','Cocoa Evening'],['mint','Mint and Rose']] as const
const fineDiningTones = [['paper','Candlelight'],['ink','Burgundy Evening'],['mint','Ivory Dining Room']] as const
const resortTones = [['paper','Coastal Sand'],['ink','Evening Tide'],['mint','Cedar Mist']] as const
const truckTones = [['paper','Street Market'],['ink','Night Shift'],['mint','Lime Stand']] as const
const toneChoices = { 'food-truck': truckTones, resort: resortTones, 'fine-dining': fineDiningTones, bakery: bakeryTones, restaurant: restaurantTones, waitlist: waitlistTones, 'developer-tool': toolTones, 'mobile-app': appTones, downloads: downloadTones, fashion: fashionTones, electronics: electronicsTones, grocery: groceryTones, saas: saasTones, launch: launchTones }

export function SiteAppearanceControls({ value, change }: {
  value?: BuilderAppearance; change: (update: Partial<BuilderAppearance>) => void
}) {
  return <details className="portfolio-group"><summary>Site appearance</summary>
    {siteChoices.map(([key, label, options]) => <label className="structure-field" key={key}>{label}
      <select value={value?.[key] ?? ''} onChange={(event) => change({ [key]: event.target.value || undefined })}>
        <option value="">Default</option>
        {(key === 'tone' && value?.palette && value.palette in toneChoices ? toneChoices[value.palette as keyof typeof toneChoices] : options)
          .map(([id, text]) => <option value={id} key={id}>{text}</option>)}
      </select>
    </label>)}
  </details>
}

export function PageDesignEditor({ value, inherited, appearance, change, resume = false, photography = false, developer = false, creator = false, blank = false }: {
  value: PageDesign; appearance?: BuilderAppearance; inherited?: Pick<Portfolio, 'theme' | 'motion' | 'primary' | 'accent'>; change: (update: Partial<PageDesign>) => void
  resume?: boolean; photography?: boolean; developer?: boolean; creator?: boolean; blank?: boolean
}) {
  const effective = blank ? builderPageDesign(appearance, value) : value
  const theme = effective.theme ?? inherited?.theme ?? 'paper'
  const creatorColors = creator || (blank && effective.builderTheme === 'creator')
  const colors = blank ? builderPalette(effective) : creator ? creatorPalettes[value.creatorTheme ?? 'sunset'] : catalogThemes[developer ? 'developer' : photography ? 'photography' : resume ? 'resume' : 'portfolio'][theme]
  const palette = { ...colors, ...(inherited && !blank && !creator && !value.theme ? { primary: inherited.primary, accent: inherited.accent } : {}), ...value.colors }
  const visitor = blank ? builderVisitorPalettes(effective) : undefined
  const contrast = [['Text on background', palette.ink, palette.paper], ['Text on surface', palette.ink, palette.surface],
    ['Primary button text', readableOn(palette.primary), palette.primary]] as const
  return <div className="page-design">
    <h2>Page design</h2>
    <label className="structure-field">Anchor scrolling<select value={value.scroll ?? 'smooth'} onChange={(event) => change({ scroll: event.target.value as PageDesign['scroll'] })}>
      <option value="smooth">Smooth</option><option value="instant">Instant</option>
    </select></label>
    {blank && <label className="structure-field">Page transition<select value={value.pageTransition ?? 'fade'} onChange={(event) =>
      change({ pageTransition: event.target.value as PageDesign['pageTransition'] })}>
      <option value="none">None</option><option value="fade">Fade</option><option value="slide">Slide in</option><option value="wipe">Color wipe</option>
    </select></label>}
    {blank && value.pageTransition !== 'none' && <details className="portfolio-group"><summary>Transition timing</summary>
      <Numeric label="Transition duration (ms)" min={100} max={1200} value={value.pageTransitionDuration}
        placeholder={value.pageTransition === 'wipe' ? '540' : '320'} change={(pageTransitionDuration) => change({ pageTransitionDuration })} />
      <label className="structure-field">Transition easing<select value={value.pageTransitionEasing ?? ''} onChange={(event) =>
        change({ pageTransitionEasing: (event.target.value || undefined) as PageDesign['pageTransitionEasing'] })}>
        <option value="">Default</option>{easingOptions.map((easing) => <option key={easing}>{easing}</option>)}
      </select></label>
    </details>}
    {inherited && <>
      <label className="structure-field">Scroll offset (px)
        <input type="number" min="0" max="320" placeholder="Automatic" value={value.offset ?? ''}
          onChange={(event) => change({ offset: event.target.value === '' ? undefined : Math.min(320, Math.max(0, Math.trunc(event.target.valueAsNumber || 0))) })} />
      </label>
      {blank && <label className="structure-field">Catalog palette<select value={value.builderTheme ?? ''} onChange={(event) =>
        change({ builderTheme: (event.target.value || undefined) as PageDesign['builderTheme'], theme: undefined, creatorTheme: undefined, colors: undefined })}>
        <option value="">Site default</option>{Object.entries(builderThemeNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>}
      {creatorColors ? <label className="structure-field">Color theme<select value={value.creatorTheme ?? 'sunset'} onChange={(event) =>
        change({ creatorTheme: event.target.value as PageDesign['creatorTheme'], colors: undefined })}>
        <option value="sunset">Sunset</option><option value="mint">Mint</option><option value="studio">Rose Studio</option>
      </select></label> : effective.builderTheme === 'downloads' || effective.builderTheme === 'fashion' || effective.builderTheme === 'electronics' || effective.builderTheme === 'grocery' || effective.builderTheme === 'saas' || effective.builderTheme === 'launch' || effective.builderTheme === 'mobile-app' || effective.builderTheme === 'developer-tool' || effective.builderTheme === 'waitlist' || effective.builderTheme === 'restaurant' || effective.builderTheme === 'bakery' || effective.builderTheme === 'fine-dining' || effective.builderTheme === 'resort' || effective.builderTheme === 'food-truck' ? <label className="structure-field">Color theme
        <select value={value.theme ?? ''} onChange={(event) => change({ theme: (event.target.value || undefined) as PageDesign['theme'], colors: undefined })}>
          <option value="">Site default</option>{toneChoices[effective.builderTheme].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label> : <label className="structure-field">Color theme<select value={value.theme ?? ''} onChange={(event) => change({ theme: (event.target.value || undefined) as PageDesign['theme'], colors: undefined })}>
        <option value="">{blank ? 'Site default' : 'Template default'}</option><option value="paper">{developer || effective.builderTheme === 'developer' || effective.builderTheme === 'corporate' ? 'Daylight' : photography || effective.builderTheme === 'photography' ? 'Silver Paper' : 'Warm Paper'}</option>
        <option value="ink">{effective.builderTheme === 'corporate' ? 'Navy' : effective.builderTheme === 'agency' ? 'Ink' : 'Dark Ink'}</option>
        <option value="mint">{effective.builderTheme === 'firm' ? 'Sage and Brass' : effective.builderTheme === 'construction' ? 'Blueprint' : effective.builderTheme === 'consultant' ? 'Lavender' : effective.builderTheme === 'agency' ? 'Electric Violet' : effective.builderTheme === 'corporate' ? 'Sea Glass' : developer || effective.builderTheme === 'developer' ? 'Midnight Violet' : photography || effective.builderTheme === 'photography' ? 'Warm Film' : resume || effective.builderTheme === 'resume' ? 'Sage Paper' : 'Periwinkle'}</option>
      </select></label>}
      <div className="portfolio-colors">{paletteRoles.map(([key, label]) => <label className="structure-field" key={key}>{label} color
        <input type="color" value={palette[key]} onChange={(event) => change({ colors: { ...value.colors, [key]: event.target.value } })} />
      </label>)}</div>
      <details className="portfolio-group"><summary>Palette contrast</summary>
        {contrast.map(([label, text, background]) => {
          const ratio = contrastRatio(text, background)
          return <p key={label}>{label} {ratio.toFixed(2)}:1 {ratio >= 4.5 ? '· Passes AA for normal text' : '· Below AA for normal text'}</p>
        })}
      </details>
      <button type="button" className="inline-action" disabled={!value.colors || !Object.keys(value.colors).length}
        onClick={() => change({ colors: undefined })}>Reset custom colors</button>
      <PaletteFiles palette={palette} design={effective} change={change} />
      {visitor && <details className="portfolio-group"><summary>Theme switcher palettes</summary>
        <p className="panel-help">These colors apply when a visitor uses the Theme switcher.</p>
        {(['light','dark'] as const).map((scheme) => {
          const title = scheme === 'light' ? 'Light' : 'Dark'
          const colors = visitor[scheme]
          const score = Math.min(contrastRatio(colors.ink, colors.paper), contrastRatio(colors.ink, colors.surface))
          return <details className="portfolio-group" key={scheme}><summary>{title} palette</summary>
            <div className="portfolio-colors">{paletteRoles.map(([key, label]) => <label className="structure-field" key={key}>{label} color
              <input type="color" aria-label={`${title} ${label.toLowerCase()} color`} value={colors[key]}
                onChange={(event) => change({ visitorColors: { ...value.visitorColors, [scheme]: { ...value.visitorColors?.[scheme], [key]: event.target.value } } })} />
            </label>)}</div>
            <p>Text contrast {score.toFixed(2)}:1 {score >= 4.5 ? '· Passes AA for normal text' : '· Below AA for normal text'}</p>
            <button type="button" className="inline-action" disabled={!value.visitorColors?.[scheme]}
              onClick={() => change({ visitorColors: { ...value.visitorColors, [scheme]: undefined } })}>Reset {scheme} palette</button>
          </details>
        })}
      </details>}
      <label className="structure-field">Heading and body fonts<select value={value.font ?? (blank ? '' : 'editorial')} onChange={(event) => change({ font: (event.target.value || undefined) as PageDesign['font'] })}>
        {blank && <option value="">Site default</option>}<option value="editorial">{blank ? effective.builderTheme === 'food-truck' ? 'Bungee and Rubik' : effective.builderTheme === 'resort' ? 'Marcellus and Mulish' : effective.builderTheme === 'fine-dining' ? 'Cormorant Garamond and Raleway' : effective.builderTheme === 'bakery' ? 'Pacifico and Nunito' : effective.builderTheme === 'restaurant' ? 'DM Serif Display and DM Sans' : effective.builderTheme === 'waitlist' ? 'Syne and Inter' : effective.builderTheme === 'developer-tool' ? 'Geist and Geist Mono' : effective.builderTheme === 'mobile-app' ? 'Lexend' : effective.builderTheme === 'launch' ? 'Urbanist' : effective.builderTheme === 'saas' ? 'Inter Tight and Inter' : effective.builderTheme === 'grocery' ? 'Quicksand and Nunito' : effective.builderTheme === 'electronics' ? 'Outfit and Inter' : effective.builderTheme === 'fashion' ? 'Playfair Display and Figtree' : effective.builderTheme === 'downloads' ? 'Sora and Inter' : effective.builderTheme === 'firm' ? 'Libre Baskerville and Libre Franklin' : effective.builderTheme === 'construction' ? 'Barlow Condensed and Barlow' : effective.builderTheme === 'consultant' ? 'Lora and Nunito Sans' : effective.builderTheme === 'agency' ? 'Space Grotesk and DM Sans' : effective.builderTheme === 'corporate' ? 'Manrope' : 'Georgia and system sans serif' : creator ? 'Poppins' : developer ? 'JetBrains Mono and IBM Plex Sans' : photography ? 'Cormorant Garamond and Jost' : resume ? 'Source Serif 4 and Source Sans 3' : 'Fraunces and Inter'}</option>
        <option value="sans">{blank || creator ? 'System sans serif' : developer ? 'IBM Plex Sans' : photography ? 'Jost' : resume ? 'Source Sans 3' : 'Inter'}</option><option value="serif">Georgia</option>
      </select></label>
      <label className="structure-field">Content width (px)
        <input type="number" min="320" max="1600" placeholder={creator ? '480' : '1200'} value={value.width ?? ''}
          onChange={(event) => change({ width: event.target.value === '' ? undefined : Math.min(1600, Math.max(320, Math.trunc(event.target.valueAsNumber || 0))) })} />
      </label>
      <label className="structure-field">Section spacing<select value={value.spacing ?? (blank ? '' : 'standard')} onChange={(event) => change({ spacing: (event.target.value || undefined) as PageDesign['spacing'] })}>
        {blank && <option value="">Site default</option>}<option value="compact">Compact</option><option value="standard">Standard</option><option value="spacious">Spacious</option>
      </select></label>
      <label className="structure-field">Motion level<select value={value.motion ?? (blank ? '' : inherited.motion)} onChange={(event) => change({ motion: (event.target.value || undefined) as PageDesign['motion'] })}>
        {blank && <option value="">Site default</option>}<option value="none">None</option><option value="subtle">Subtle</option><option value="expressive">Expressive</option>
      </select></label>
      {!creator && <label className="structure-field">Ambient background<select value={value.ambient ?? ''} onChange={(event) =>
        change({ ambient: (event.target.value || undefined) as PageDesign['ambient'] })}>
        <option value="">Template default</option><option value="mesh">Gradient mesh</option><option value="aurora">Aurora</option><option value="dots">Dot grid</option><option value="grain">Film grain</option><option value="waves">Soft waves</option><option value="particles">Particles</option><option value="beams">Light beams</option><option value="shapes">Floating shapes</option><option value="none">Solid background</option>
      </select></label>}
      {blank && builderAmbient(effective) === 'grain' && <Numeric label="Grain strength (%)" min={0} max={35}
        value={value.grainStrength} placeholder="13" change={(grainStrength) => change({ grainStrength })} />}
      {blank && builderAmbient(effective) === 'mesh' && <>
        <label className="check-control"><input type="checkbox" checked={value.meshMotion !== false}
          onChange={(event) => change({ meshMotion: event.target.checked })} /> Animate gradient mesh</label>
        {value.meshMotion !== false && <Numeric label="Mesh cycle (seconds)" min={8} max={90}
          value={value.meshDuration} placeholder="24" change={(meshDuration) => change({ meshDuration })} />}
      </>}
      {blank && builderAmbient(effective) === 'beams' && <>
        <Numeric label="Beam direction (degrees)" min={0} max={180} value={value.beamDirection}
          placeholder="113" change={(beamDirection) => change({ beamDirection })} />
        <Numeric label="Beam strength (%)" min={0} max={60} value={value.beamStrength}
          placeholder="12" change={(beamStrength) => change({ beamStrength })} />
        <label className="check-control"><input type="checkbox" checked={value.beamMotion !== false}
          onChange={(event) => change({ beamMotion: event.target.checked })} /> Animate light beams</label>
        {value.beamMotion !== false && <Numeric label="Beam cycle (seconds)" min={8} max={90} value={value.beamCycle}
          placeholder="24" change={(beamCycle) => change({ beamCycle })} />}
      </>}
      <label className="check-control"><input type="checkbox" checked={value.revealSections ?? true}
        onChange={(event) => change({ revealSections: event.target.checked })} /> Reveal sections as they enter view</label>
    </>}
  </div>
}
