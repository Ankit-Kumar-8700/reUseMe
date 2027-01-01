import sourdough from './assets/sourdough.jpg?inline'
import pastry from './assets/pastry.jpg?inline'
import cake from './assets/cake.jpg?inline'
import celebration from './assets/celebration.jpg?inline'
import lemonCake from './assets/lemon-cake.jpg?inline'
import pacifico from './assets/pacifico.ttf?inline'
import license from './assets/Pacifico-OFL.txt?raw'
import { groceryFonts } from '../grocery/assets'

const photo = (data: string, alt: string) => ({ image: { data, width: 1000, height: 667 }, alt, position: 50 })
export const bakeryArtwork = {
  sourdough: photo(sourdough, 'A floured country loaf and sourdough slices on linen'),
  pastry: photo(pastry, 'Two golden croissants on a ceramic plate'),
  cake: photo(cake, 'A blush pink layer cake topped with strawberries'),
  celebration: photo(celebration, 'A chocolate cake with cocoa rosettes and a slice on a plate'),
  lemon: { image: { data: lemonCake, width: 675, height: 900 }, alt: 'A lemon cake with piped vanilla buttercream and blueberries', position: 35 },
}
export const bakeryFonts = [
  { family: 'Pacifico', weights: '400', path: 'assets/bakery/pacifico.ttf', data: pacifico, license, notice: 'Pacifico.txt' },
  groceryFonts[1],
]
