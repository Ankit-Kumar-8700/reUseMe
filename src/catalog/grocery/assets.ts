import type { Artwork } from '../../project/assets'
import quicksand from './assets/quicksand.ttf?inline'
import quicksandLicense from './assets/Quicksand-OFL.txt?raw'
import nunito from './assets/nunito.ttf?inline'
import nunitoLicense from './assets/Nunito-OFL.txt?raw'

export const groceryFonts = [
  { family: 'Quicksand', weights: '300 700', data: quicksand, path: 'assets/grocery/quicksand.ttf', notice: 'Quicksand.txt', license: quicksandLicense },
  { family: 'Nunito', weights: '200 1000', data: nunito, path: 'assets/grocery/nunito.ttf', notice: 'Nunito.txt', license: nunitoLicense },
]

const photos = import.meta.glob<string>('./assets/*.webp', { eager: true, query: '?inline', import: 'default' })
const squareDetails = new Set(['eggs-detail', 'pantry-detail', 'herbs-detail', 'box-detail'])

export function groceryImage(name: string): Artwork {
  const [width, height] = name === 'farm' ? [1024, 683] : name === 'roots' || name === 'berries' ? [658, 720] :
    squareDetails.has(name) ? [720, 720] : [720, 480]
  return { data: photos[`./assets/${name}.webp`], width, height }
}
