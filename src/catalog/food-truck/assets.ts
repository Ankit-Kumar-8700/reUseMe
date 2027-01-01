import burger from './assets/burger.webp?inline'
import burgerAngle from './assets/burger-angle.jpg?inline'
import wrap from './assets/wrap.jpg?inline'
import fries from './assets/fries.jpg?inline'
import drink from './assets/drink.jpg?inline'
import truck from './assets/truck.jpg?inline'
import bungee from './assets/bungee.ttf?inline'
import rubik from './assets/rubik.ttf?inline'
import bungeeLicense from './assets/Bungee-OFL.txt?raw'
import rubikLicense from './assets/Rubik-OFL.txt?raw'

const photo = (data: string, height: number, alt: string) => ({ image: { data, width: 1000, height }, alt, position: 50 })

export const truckArtwork = {
  burger: photo(burger, 667, 'A double smash burger with cheddar, pickles and a brioche bun'),
  burgerAngle: photo(burgerAngle, 667, 'The double smash burger from above on yellow parchment'),
  wrap: photo(wrap, 667, 'Two grilled wrap halves with chicken, greens and peppers'),
  fries: photo(fries, 667, 'Loaded waffle fries in a paper tray'),
  drink: photo(drink, 667, 'Two iced lime sodas with fresh lime slices'),
  truck: photo(truck, 563, 'A coral food truck with an open serving window at a market'),
}

export const truckFonts = [
  { family: 'Bungee', weights: '400', path: 'assets/food-truck/bungee.ttf', data: bungee, license: bungeeLicense, notice: 'Bungee.txt' },
  { family: 'Rubik', weights: '300 900', path: 'assets/food-truck/rubik.ttf', data: rubik, license: rubikLicense, notice: 'Rubik.txt' },
]
