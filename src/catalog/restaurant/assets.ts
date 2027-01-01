import dish from './assets/dish.jpg?inline'
import room from './assets/room.jpg?inline'
import prep from './assets/prep.jpg?inline'
import espresso from './assets/espresso.jpg?inline'
import table from './assets/table.jpg?inline'
import dmSerif from './assets/dm-serif-display.ttf?inline'
import serifLicense from './assets/DM-Serif-Display-OFL.txt?raw'
import { agencyFonts, agencyNotices } from '../agency/assets'

export const restaurantArtwork = {
  dish: { image: { data: dish, width: 1400, height: 788 }, alt: 'Gnocchi with browned mushrooms, lemon and crisp sage', position: 65 },
  room: { image: { data: room, width: 1400, height: 933 }, alt: 'Wooden bistro chairs and an olive bench in a sunlit dining room', position: 50 },
  prep: { image: { data: prep, width: 1400, height: 933 }, alt: 'Sliced sourdough and small ceramic bowls on a linen-covered table', position: 50 },
  espresso: { image: { data: espresso, width: 1200, height: 800 }, alt: 'A cup of espresso on a wooden counter beside a window', position: 50 },
  table: { image: { data: table, width: 1200, height: 800 }, alt: 'A set table with linen napkins under warm light', position: 50 },
}

export const restaurantFonts = [
  { family: 'DM Serif Display', weights: '400', data: dmSerif, path: 'assets/restaurant/dm-serif-display.ttf', notice: 'DM-Serif-Display.txt', license: serifLicense },
  { ...agencyFonts[1], notice: 'DM-Sans.txt', license: agencyNotices['licenses/DM-Sans.txt'] },
]
