import type { Artwork } from '../../project/assets'
import portrait from './assets/consultant-portrait.jpg?inline'
import cover from './assets/field-guide-cover.jpg?inline'
import lora from './assets/lora.ttf?inline'
import nunito from './assets/nunito-sans.ttf?inline'
import loraLicense from './assets/lora-OFL.txt?raw'
import nunitoLicense from './assets/nunito-sans-OFL.txt?raw'

export const consultantPortrait: Artwork = { data: portrait, width: 768, height: 1024 }
export const consultantCover: Artwork = { data: cover, width: 768, height: 1024 }
export const consultantFonts = [
  { family: 'Lora', weights: '400 700', data: lora, path: 'assets/consultant/lora.ttf' },
  { family: 'Nunito Sans', weights: '200 1000', data: nunito, path: 'assets/consultant/nunito-sans.ttf' },
]
export const consultantNotices = { 'licenses/Lora.txt': loraLicense, 'licenses/Nunito-Sans.txt': nunitoLicense }
