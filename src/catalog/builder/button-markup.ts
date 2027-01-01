import { escapeHtml as h } from '../../exports/markup'
import type { BuilderAppearance, BuilderContent } from './model'

const iconVariants: Record<string, [string, string, string]> = {
  '\u25c7': ['\u25c7', '\u25c6', '\u25a1'],
  '\u2197': ['\u2197', '\u2b08', '\u2192'],
  '\u2726': ['\u2726', '\u2605', '+'],
  '\u25ce': ['\u25ce', '\u25cf', '\u25cb'],
}

export function builderIcon(symbol: string, set: BuilderAppearance['icons']) {
  return h(iconVariants[symbol]?.[set === 'solid' ? 1 : set === 'minimal' ? 2 : 0] ?? symbol)
}

export function buttonAppearance({ labelSize, buttonShape }: BuilderContent) {
  return (labelSize ? ` data-button-size="${labelSize}"` : '') +
    (buttonShape ? ` data-button-shape="${buttonShape}"` : '')
}
