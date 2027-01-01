import type { Artwork } from '../../project/assets'
import wedding from './assets/wedding.jpg?inline'
import portrait from './assets/portrait.jpg?inline'
import coast from './assets/coast.jpg?inline'
import editorial from './assets/editorial.jpg?inline'
import cormorant from './assets/cormorant-garamond-latin.woff2?inline'
import jost from './assets/jost-latin.woff2?inline'
import cormorantLicense from './assets/cormorant-garamond-LICENSE.txt?raw'
import jostLicense from './assets/jost-LICENSE.txt?raw'
import type { photoSamples } from './model'

export const samplePhotos = Object.fromEntries(Object.entries({ wedding, portrait, coast, editorial })
  .map(([key, data]) => [key, { data, width: 768, height: 512 }])) as Record<typeof photoSamples[number], Artwork>
export const photographyFonts = new Map([[cormorant, 'assets/photography/cormorant.woff2'], [jost, 'assets/photography/jost.woff2']])
export const photographyNotices = { 'licenses/Cormorant-Garamond.txt': cormorantLicense, 'licenses/Jost.txt': jostLicense }
