import portrait from './assets/alex-morgan.jpg?inline'
import inter from './assets/inter.woff2?inline'
import fraunces from './assets/fraunces-latin-wght-normal.woff2?inline'
import interLicense from './assets/INTER-LICENSE.txt?raw'
import frauncesLicense from './assets/FRAUNCES-LICENSE.txt?raw'
import type { Portfolio } from './model'

export const samplePortrait = { data: portrait, width: 800, height: 1000 }
export const portfolioFonts = new Map([[inter, 'assets/portfolio/inter.woff2'], [fraunces, 'assets/portfolio/fraunces.woff2']])
export const fontNotices = { 'licenses/Inter.txt': interLicense, 'licenses/Fraunces.txt': frauncesLicense }

export function portfolioImages(portfolio?: Portfolio) {
  return portfolio ? [portfolio, ...Object.values(portfolio.elementContent ?? {})]
    .flatMap((content) => [content.portrait, content.aboutPhoto, ...content.projects.flatMap(({ media, gallery }) => [media, ...gallery])])
    .concat(Object.values(portfolio.elementEdits ?? {}).flatMap(({ image, backdrop }) =>
      [image, backdrop?.mode === 'image' ? backdrop.media : undefined].filter((media) => media !== undefined)))
    .flatMap(({ image }) => image ? [image] : []) : []
}
