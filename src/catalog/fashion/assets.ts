import type { Artwork } from '../../project/assets'
import figtree from './assets/figtree.ttf?inline'
import figtreeLicense from './assets/Figtree-OFL.txt?raw'
import playfair from './assets/playfair-display.ttf?inline'
import playfairLicense from './assets/Playfair-Display-OFL.txt?raw'
import film from './assets/campaign.webm?url&no-inline'

export const fashionFonts = [
  { family: 'Figtree', weights: '300 900', data: figtree, path: 'assets/fashion/figtree.ttf', notice: 'Figtree.txt', license: figtreeLicense },
  { family: 'Playfair Display', weights: '400 900', data: playfair, path: 'assets/fashion/playfair-display.ttf', notice: 'Playfair-Display.txt', license: playfairLicense },
]

export const campaignFilm = film
export const campaignFilmPath = 'assets/fashion/campaign.webm'
const photos = import.meta.glob<string>('./assets/*.webp', { eager: true, query: '?inline', import: 'default' })

export function fashionImage(name: string): Artwork {
  return { data: photos['./assets/' + name + '.webp'], width: name === 'campaign' ? 1280 : 600, height: name === 'campaign' ? 853 : 600 }
}
