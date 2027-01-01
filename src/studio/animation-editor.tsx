import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Play } from 'lucide-react'
import { animations, animationTiming, catalogCurve, easingOptions, exitAnimations, textAnimations, type ElementOptions } from '../catalog/elements/model'
import { startSharedTextAnimations } from '../catalog/elements/text-motion.js'
import '../catalog/elements/elements.css'
import { Numeric } from './layout-editor'
import { Lines } from './portfolio-editor'

const effects: Record<typeof animations[number], string> = {
  default: 'Template default', none: 'No animation', fade: 'Fade in', rise: 'Fade up', drop: 'Fade down',
  'slide-left': 'Slide from the right', 'slide-right': 'Slide from the left',
  'zoom-in': 'Zoom in', 'zoom-out': 'Zoom out', blur: 'Come into focus', clip: 'Reveal from below', pop: 'Pop in', wobble: 'Wobble', 'draw-line': 'Draw from left to right',
  bounce: 'Bounce', spin: 'Spin', tada: 'Tada', 'rotate-in': 'Rotate in', 'flip-x': 'Flip vertically', 'flip-y': 'Flip horizontally',
  pulse: 'Pulse', 'glow-breathe': 'Breathing glow', shake: 'Shake', heartbeat: 'Heartbeat', float: 'Float', swing: 'Swing', curtain: 'Curtain reveal',
  typing: 'Type and delete', 'word-rise': 'Reveal words', 'letter-stagger': 'Reveal letters', 'rotate-word': 'Rotate the last word', 'gradient-text': 'Sweep text gradient',
  'highlight-text': 'Highlight text', 'outline-fill': 'Fill outlined text', 'scramble-text': 'Resolve scrambled text',
  'scroll-fill': 'Fill outlined text while scrolling',
  'count-text': 'Count up', 'scroll-read': 'Highlight words while scrolling', 'scroll-scale': 'Scale while scrolling',
}

export type MotionSettings = Pick<ElementOptions, 'animation' | 'trigger' | 'duration' | 'delay' | 'easing' | 'repeat' |
  'intensity' | 'animationOffset' | 'animationDevices' | 'animationDistance' | 'animationSequence' | 'animationEdge' | 'animationWords' |
  'exitAnimation' | 'exitDuration' | 'animationCurve' | 'animationColor' | 'animationOrder' | 'animationScrollRange'>

export function AnimationEditor({ options, patch, clipboard, copy, canContain, textMotion }: {
  options: ElementOptions; patch: (change: Partial<ElementOptions>) => void
  clipboard?: MotionSettings; copy: (motion: MotionSettings) => void; canContain?: boolean; textMotion?: boolean
}) {
  const sample = useRef<HTMLParagraphElement>(null)
  const running = useRef<AbortController | null>(null)
  const [copied, setCopied] = useState(false)
  const effect = options.animation ?? 'default'
  const custom = effect !== 'default' && effect !== 'none'
  const textEffect = textAnimations.some((animation) => animation === effect)
  const followsScroll = effect === 'scroll-read' || effect === 'scroll-scale' || effect === 'scroll-fill'
  const sampleText = textEffect ? (effect === 'count-text' ? '100' : 'Preview this effect') : ''

  useLayoutEffect(() => {
    const node = sample.current
    if (node) node.textContent = sampleText
    return () => running.current?.abort()
  }, [effect, sampleText])

  function play() {
    const node = sample.current
    if (!node || !custom || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    node.removeAttribute('data-element-trigger')
    node.removeAttribute('data-shared-text')
    node.removeAttribute('data-shared-text-driver')
    node.textContent = sampleText
    node.getAnimations().forEach((animation) => animation.cancel())
    const progress = startSharedTextAnimations([node], true, controller.signal)
    if (followsScroll && progress) {
      progress(0)
      const start = performance.now() + (options.delay ?? 0)
      const duration = options.duration ?? 600
      function tick(now: number) {
        if (controller.signal.aborted) return
        const amount = Math.max(0, Math.min(1, (now - start) / duration))
        progress?.(amount)
        if (amount < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
      return
    }
    void node.offsetWidth
    node.setAttribute('data-element-trigger', 'load')
  }
  const motionStyle = {
    '--element-duration': `${options.duration ?? (effect === 'rotate-word' ? 2500 : 600)}ms`, '--element-delay': `${options.delay ?? 0}ms`,
    '--element-easing': animationTiming(options) ?? 'cubic-bezier(.2,.8,.2,1)', '--element-iterations': options.repeat ?? 1,
    '--element-strength': (options.intensity ?? 100) / 100,
    ...(options.animationDistance !== undefined ? { '--element-distance': `${options.animationDistance}px` } : {}),
    ...(options.animationColor ? { '--element-curtain-color': options.animationColor } : {}),
  } as CSSProperties
  return <>
    <label className="structure-field">Effect<select aria-label="Effect" value={effect} onChange={(event) => {
      sample.current?.removeAttribute('data-element-trigger')
      patch({ animation: event.target.value as ElementOptions['animation'] })
    }}>
      {animations.filter((value) => textMotion || value === effect || !textAnimations.some((animation) => animation === value))
        .map((value) => <option key={value} value={value}>{effects[value]}</option>)}</select>
    </label>
    <div className="element-settings-actions">
      <button type="button" className="button secondary-button" onClick={() => {
        const { animation, trigger, duration, delay, easing, repeat, intensity, animationOffset, animationDevices,
          animationDistance, animationSequence, animationEdge, animationWords, exitAnimation, exitDuration, animationCurve, animationColor, animationOrder, animationScrollRange } = options
        copy({ animation, trigger, duration, delay, easing, repeat, intensity, animationOffset, animationDevices,
          animationDistance, animationSequence, animationEdge, animationWords, exitAnimation, exitDuration, animationCurve, animationColor, animationOrder, animationScrollRange })
        setCopied(true)
      }}>Copy animation</button>
      <button type="button" className="button secondary-button" disabled={!clipboard || (!textMotion && textAnimations.some((value) => value === clipboard.animation))}
        onClick={() => clipboard && patch(clipboard)}>Paste animation</button>
      {copied && <span role="status" className="sr-only">Animation copied</span>}
    </div>
    {canContain && <Numeric label="Stagger animated children (ms)" value={options.animationSequence ?? 0}
      min={0} max={1000} change={(animationSequence) => patch({ animationSequence })} />}
    <details className="portfolio-group"><summary>When hidden</summary>
      <label className="structure-field">Exit effect<select value={options.exitAnimation ?? ''} onChange={(event) =>
        patch({ exitAnimation: (event.target.value || undefined) as ElementOptions['exitAnimation'] })}>
        <option value="">Use default</option>
        {exitAnimations.map((effect) => <option key={effect} value={effect}>{effect.replaceAll('-', ' ')}</option>)}
      </select></label>
      {options.exitAnimation && options.exitAnimation !== 'none' && <Numeric label="Exit duration (ms)" min={100} max={2000}
        value={options.exitDuration ?? 220} change={(exitDuration) => patch({ exitDuration })} />}
    </details>
    {custom && <>
      {effect === 'rotate-word' && <Lines label="Words or phrases to rotate" value={options.animationWords ?? []}
        limit={8} change={(animationWords) => patch({ animationWords: animationWords.map((word) => word.slice(0, 60)) })} />}
      <div className="animation-preview pf-site">
        <p key={effect} ref={sample} className={textEffect ? 'animation-sample-text' : 'animation-sample'} aria-hidden="true"
          data-element-animation={effect} data-animation-edge={options.animationEdge} data-animation-words={options.animationWords?.join('\n')}
          style={motionStyle} />
        <button type="button" className="button secondary-button animation-play" onClick={play}><Play size={14} /> Preview effect</button>
      </div>
      {!followsScroll && <label className="structure-field">Trigger<select value={options.trigger ?? 'scroll'} onChange={(event) =>
        patch({ trigger: event.target.value as ElementOptions['trigger'] })}>
        <option value="scroll">When it comes into view</option><option value="load">When the page opens</option>
        <option value="hover">On hover or focus</option><option value="click">On click or Enter</option>
      </select></label>}
      <details className="portfolio-group"><summary>Timing & intensity</summary>
        {['rise','drop','slide-left','slide-right'].includes(effect) && <Numeric label="Travel distance (px)" value={options.animationDistance}
          min={0} max={300} change={(animationDistance) => patch({ animationDistance })} />}
        {['clip','curtain'].includes(effect) && <label className="structure-field">{effect === 'curtain' ? 'Sweep toward' : 'Reveal from'}<select value={options.animationEdge ?? 'bottom'}
          onChange={(event) => patch({ animationEdge: event.target.value as ElementOptions['animationEdge'] })}>
          <option value="bottom">Bottom edge</option><option value="top">Top edge</option><option value="left">Left edge</option><option value="right">Right edge</option>
        </select></label>}
        {effect === 'curtain' && <>
          <label className="structure-field">Curtain color
            <input type="color" value={options.animationColor ?? '#8559f3'} onChange={(event) => patch({ animationColor: event.target.value })} />
          </label>
          {options.animationColor && <button type="button" className="inline-action" onClick={() => patch({ animationColor: undefined })}>Use theme color</button>}
        </>}
        {(followsScroll || (options.trigger ?? 'scroll') === 'scroll') && <Numeric label="Scroll inset (px)" value={options.animationOffset ?? 0}
          min={0} max={500} change={(animationOffset) => patch({ animationOffset })} />}
        {followsScroll && <Numeric label="Scroll distance (px)" value={options.animationScrollRange} min={120} max={2400}
          placeholder="Automatic" change={(animationScrollRange) => patch({ animationScrollRange })} />}
        {!followsScroll && (options.trigger ?? 'scroll') !== 'hover' && options.trigger !== 'click' &&
          <Numeric label="Order within a staggered group" min={-20} max={20} value={options.animationOrder} placeholder="Page order"
            change={(animationOrder) => patch({ animationOrder })} />}
        {(['desktop','tablet','phone'] as const).map((device) => <label className="check-control" key={device}>
          <input type="checkbox" checked={options.animationDevices?.[device] !== false}
            onChange={(event) => patch({ animationDevices: { ...options.animationDevices, [device]: event.target.checked } })} /> Animate on {device}
        </label>)}
        <div className="element-two-columns">
          <Numeric label={followsScroll ? 'Sample duration (ms)' : 'Duration (ms)'} value={options.duration} min={100} max={90000} change={(duration) => patch({ duration })} />
          <Numeric label={followsScroll ? 'Sample delay (ms)' : 'Delay (ms)'} value={options.delay} min={0} max={3000} change={(delay) => patch({ delay })} />
          {(!followsScroll || effect === 'scroll-scale') && <Numeric label="Intensity (%)" value={options.intensity} min={0} max={200} change={(intensity) => patch({ intensity })} />}
          {!followsScroll && <Numeric label="Number of plays" value={options.repeat} min={1} max={12} change={(repeat) => patch({ repeat })} />}
        </div>
        {!followsScroll && (options.repeat ?? 1) > 4 && <p className="panel-help">This effect repeats {options.repeat} times. Preview it on a phone width to check readability.</p>}
        {!followsScroll && <label className="structure-field">Speed curve<select aria-label="Speed curve" value={options.animationCurve ? 'custom' : options.easing ?? ''}
          onChange={(event) => {
            const curve = event.target.value
            patch(curve === 'custom' ? { animationCurve: [...catalogCurve] }
              : { easing: (curve || undefined) as ElementOptions['easing'], animationCurve: undefined })
          }}>
          <option value="">Catalog default</option>
          {easingOptions.map((value) => <option key={value} value={value}>{{
            ease: 'Smooth', 'ease-out': 'Slow down at the end', 'ease-in-out': 'Slow at both ends', linear: 'Constant',
          }[value]}</option>)}</select>
        </label>}
        {!followsScroll && options.animationCurve && <div className="element-two-columns">{(['Start X','Start Y','End X','End Y'] as const).map((label, index) =>
          <Numeric key={label} label={label} value={options.animationCurve?.[index]} min={index % 2 ? -2 : 0} max={index % 2 ? 2 : 1} step={0.05}
            change={(value) => {
              const animationCurve: NonNullable<ElementOptions['animationCurve']> = [...(options.animationCurve ?? catalogCurve)]
              animationCurve[index] = value ?? catalogCurve[index]
              patch({ animationCurve })
            }} />)}</div>}
      </details>
    </>}
  </>
}
