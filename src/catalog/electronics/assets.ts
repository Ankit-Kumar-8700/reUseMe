import type { Artwork } from '../../project/assets'
import outfit from './assets/outfit.ttf?inline'
import outfitLicense from './assets/Outfit-OFL.txt?raw'
import { downloadFonts } from '../downloads/assets'

export const electronicsFonts = [
  { family: 'Outfit', weights: '100 900', data: outfit, path: 'assets/electronics/outfit.ttf', notice: 'Outfit.txt', license: outfitLicense },
  downloadFonts[1],
]

const images = import.meta.glob<string>('./assets/*.webp', { eager: true, query: '?inline', import: 'default' })

export function electronicsImage(name: string, width: number, height: number): Artwork {
  return { data: images[`./assets/${name}.webp`], width, height }
}
