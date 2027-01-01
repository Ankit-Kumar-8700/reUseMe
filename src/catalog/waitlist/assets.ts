import syne from './assets/syne.ttf?inline'
import syneLicense from './assets/Syne-OFL.txt?raw'
import inbox from './assets/teaser-inbox.jpg?inline'
import board from './assets/teaser-board.jpg?inline'
import brief from './assets/teaser-brief.jpg?inline'
import { downloadFonts } from '../downloads/assets'

export const waitlistFonts = [
  { family: 'Syne', weights: '400 800', data: syne, path: 'assets/waitlist/syne.ttf', notice: 'Syne.txt', license: syneLicense },
  downloadFonts[1],
]
export const waitlistArtwork = { inbox, board, brief }
