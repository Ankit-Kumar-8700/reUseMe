import type { Artwork } from '../../project/assets'
import regular from './assets/poppins-400.woff2?inline'
import semibold from './assets/poppins-600.woff2?inline'
import bold from './assets/poppins-700.woff2?inline'
import license from './assets/poppins-LICENSE.txt?raw'
import avatar from './assets/avatar.webp?inline'
import desk from './assets/desk.webp?inline'
import journal from './assets/journal.webp?inline'
import video from './assets/desk-reset.webm?url&no-inline'
import type { creatorSamples } from './model'

export const creatorArtwork: Record<typeof creatorSamples[number], Artwork> = {
  'creator-avatar': { data: avatar, width: 320, height: 320 },
  'creator-desk': { data: desk, width: 640, height: 640 },
  'creator-journal': { data: journal, width: 500, height: 500 },
}
export const creatorVideo = video
export const creatorVideoPath = 'assets/creator/desk-reset.webm'
export const creatorFonts = new Map([
  [regular, 'assets/creator/poppins-400.woff2'],
  [semibold, 'assets/creator/poppins-600.woff2'],
  [bold, 'assets/creator/poppins-700.woff2'],
])
export const creatorNotices = { 'licenses/Poppins.txt': license }

