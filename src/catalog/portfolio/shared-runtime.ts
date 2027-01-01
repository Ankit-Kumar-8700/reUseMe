import sharedTextMotion from '../elements/text-motion.js?raw'
import runtime from './runtime.js?raw'

export const portfolioRuntime = sharedTextMotion.replace('export function ', 'function ') + '\n' + runtime
