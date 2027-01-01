import type { Artwork } from '../../project/assets'
import lamp from './assets/lamp.jpg?inline'
import bottle from './assets/bottle.jpg?inline'
import mug from './assets/mug.jpg?inline'
import pouch from './assets/pouch.jpg?inline'
import notebook from './assets/notebook.jpg?inline'
import tote from './assets/tote.jpg?inline'
import lampDetail from './assets/lamp-detail.jpg?inline'
import bottleDetail from './assets/bottle-detail.jpg?inline'
import mugDetail from './assets/mug-detail.jpg?inline'
import pouchDetail from './assets/pouch-detail.jpg?inline'
import notebookDetail from './assets/notebook-detail.jpg?inline'
import toteDetail from './assets/tote-detail.jpg?inline'
import heroLamp from './assets/hero-lamp.png?inline'
import heroBottle from './assets/hero-bottle.png?inline'
import heroMug from './assets/hero-mug.png?inline'
import font from './assets/plus-jakarta-sans.ttf?inline'
import license from './assets/Plus-Jakarta-Sans-OFL.txt?raw'

const photo = (data: string): Artwork => ({ data, width: 506, height: 506 })
export const storeArt = {
  lamp: [photo(lamp), photo(lampDetail)],
  bottle: [photo(bottle), photo(bottleDetail)],
  mug: [photo(mug), photo(mugDetail)],
  pouch: [photo(pouch), photo(pouchDetail)],
  notebook: [photo(notebook), photo(notebookDetail)],
  tote: [photo(tote), photo(toteDetail)],
} as const
export const storeFont = { data: font, path: 'assets/store/plus-jakarta-sans.ttf', license }
export const storeHeroes = { lamp: heroLamp, bottle: heroBottle, mug: heroMug }
