import baseCss from '../elements/elements.css?raw'
import css from './developer.css?raw'
import runtime from './runtime.js?raw'
import { photographyRuntime } from '../photography/render'
import { developerFonts } from './assets'

export const developerRuntime = photographyRuntime + '\n' + runtime
export function developerStyles(inline: boolean) {
  let result = baseCss + '\n' + css
  if (inline) for (const [data, path] of developerFonts) result = result.replace('../' + path, data)
  return result
}
