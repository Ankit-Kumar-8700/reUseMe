import type { Artwork } from '../../project/assets'
import worksite from './assets/worksite.jpg?inline'
import kitchen from './assets/kitchen.jpg?inline'
import addition from './assets/addition.jpg?inline'
import deck from './assets/deck.jpg?inline'
import commercial from './assets/commercial.jpg?inline'
import siding from './assets/siding.jpg?inline'
import utility from './assets/utility.jpg?inline'
import before from './assets/porch-before.jpg?inline'
import after from './assets/porch-after.jpg?inline'
import hero from './assets/hero.jpg?inline'
import portraitOne from './assets/review-1.jpg?inline'
import portraitTwo from './assets/review-2.jpg?inline'
import portraitThree from './assets/review-3.jpg?inline'
import regular from './assets/barlow-regular.ttf?inline'
import semibold from './assets/barlow-semibold.ttf?inline'
import condensed from './assets/barlow-condensed-bold.ttf?inline'
import barlowLicense from './assets/Barlow-OFL.txt?raw'
import condensedLicense from './assets/Barlow-Condensed-OFL.txt?raw'

const photo = (data: string): Artwork => ({ data, width: 508, height: 337 })
export const constructionPhotos = {
  worksite: photo(worksite), kitchen: photo(kitchen), addition: photo(addition), deck: photo(deck),
  commercial: photo(commercial), siding: photo(siding), utility: photo(utility), before: photo(before), after: photo(after),
  hero: { data: hero, width: 1672, height: 941 },
}
export const exampleReviewPhotos = [portraitOne, portraitTwo, portraitThree].map((data): Artwork => ({ data, width: 160, height: 160 }))
export const constructionFonts = [
  { family: 'Barlow', weights: '400', data: regular, path: 'assets/construction/barlow-regular.ttf' },
  { family: 'Barlow', weights: '600', data: semibold, path: 'assets/construction/barlow-semibold.ttf' },
  { family: 'Barlow Condensed', weights: '700', data: condensed, path: 'assets/construction/barlow-condensed-bold.ttf' },
]
export const constructionNotices = { 'licenses/Barlow.txt': barlowLicense, 'licenses/Barlow-Condensed.txt': condensedLicense }
