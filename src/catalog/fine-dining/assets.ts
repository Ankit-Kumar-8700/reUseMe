import chef from './assets/chef.jpg?inline'
import candlelight from './assets/candlelight.jpg?inline'
import diningRoom from './assets/dining-room.jpg?inline'
import privateRoom from './assets/private-room.jpg?inline'
import candleFilm from './assets/candlelight.webm?url&no-inline'
import cormorant from '../photography/assets/cormorant-garamond-latin.woff2?inline'
import cormorantLicense from '../photography/assets/cormorant-garamond-LICENSE.txt?raw'
import raleway from './assets/raleway.ttf?inline'
import ralewayLicense from './assets/Raleway-OFL.txt?raw'

const photo = (data: string, width: number, height: number, alt: string) => ({ image: { data, width, height }, alt, position: 50 })

export const diningArtwork = {
  candlelight: photo(candlelight, 1280, 720, 'A lit taper beside a dinner setting in an amber-lit dining room'),
  chef: photo(chef, 760, 1140, 'The sample chef in a dark jacket in the restaurant kitchen'),
  room: photo(diningRoom, 1080, 608, 'Walnut dining room with cream linen and a burgundy banquette'),
  privateRoom: photo(privateRoom, 1080, 720, 'A candlelit private dining table surrounded by dark walnut walls'),
}

export { candleFilm }
export const candleFilmPath = 'assets/fine-dining/candlelight.webm'
export const fineDiningFonts = [
  { family: 'Cormorant Garamond', weights: '300 700', path: 'assets/fine-dining/cormorant.woff2', data: cormorant, license: cormorantLicense, notice: 'Cormorant-Garamond.txt' },
  { family: 'Raleway', weights: '100 900', path: 'assets/fine-dining/raleway.ttf', data: raleway, license: ralewayLicense, notice: 'Raleway.txt' },
]
