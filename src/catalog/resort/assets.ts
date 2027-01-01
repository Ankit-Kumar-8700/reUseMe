import coast from './assets/coast.jpg?inline'
import pool from './assets/pool.jpg?inline'
import trails from './assets/trails.jpg?inline'
import king from './assets/king.jpg?inline'
import suite from './assets/suite.jpg?inline'
import marcellus from './assets/marcellus.ttf?inline'
import mulish from './assets/mulish.ttf?inline'
import marcellusLicense from './assets/Marcellus-OFL.txt?raw'
import mulishLicense from './assets/Mulish-OFL.txt?raw'

const photo = (data: string, width: number, height: number, alt: string) => ({ image: { data, width, height }, alt, position: 50 })

export const resortArtwork = {
  coast: photo(coast, 1440, 810, 'A timber lodge overlooking a sheltered cove on the Oregon coast'),
  pool: photo(pool, 1200, 675, 'An outdoor infinity pool overlooking the forest and ocean'),
  trails: photo(trails, 1200, 675, 'A coastal path between fir trees and a sheltered Oregon beach'),
  king: photo(king, 1000, 563, 'A cedar guest room with a king bed and windows facing the cove'),
  suite: photo(suite, 1000, 563, 'An oceanfront suite with two queen beds and pale oak furniture'),
}

export const resortFonts = [
  { family: 'Marcellus', weights: '400', path: 'assets/resort/marcellus.ttf', data: marcellus, license: marcellusLicense, notice: 'Marcellus.txt' },
  { family: 'Mulish', weights: '200 1000', path: 'assets/resort/mulish.ttf', data: mulish, license: mulishLicense, notice: 'Mulish.txt' },
]
