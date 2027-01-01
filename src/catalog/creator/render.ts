import baseCss from '../elements/elements.css?raw'
import { portfolioRuntime as sharedRuntime } from '../portfolio/shared-runtime'
import css from './creator.css?raw'
import runtime from './runtime.js?raw'
import { creatorFonts } from './assets'

export const creatorRuntime = sharedRuntime + '\n' + runtime
export function creatorStyles(inline: boolean) {
  let result = baseCss + '\n' + css
  if (inline) for (const [data, path] of creatorFonts) result = result.replace('../' + path, data)
  return result
}

