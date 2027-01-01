import type { Artwork } from '../../project/assets'
import architecture from './assets/architecture.jpg?inline'
import office from './assets/firm-office.jpg?inline'
import stair from './assets/stone-stair.jpg?inline'
import harbor from './assets/harbor.jpg?inline'
import finch from './assets/finch.jpg?inline'
import mora from './assets/mora.jpg?inline'
import folders from './assets/folders.jpg?inline'
import ledger from './assets/ledger.jpg?inline'
import meeting from './assets/meeting.jpg?inline'
import baskerville from './assets/libre-baskerville.ttf?inline'
import franklin from './assets/libre-franklin.ttf?inline'
import baskervilleLicense from './assets/Libre-Baskerville-OFL.txt?raw'
import franklinLicense from './assets/Libre-Franklin-OFL.txt?raw'

const photo = (data: string): Artwork => ({ data, width: 508, height: 337 })
export const firmPhotos = {
  architecture: photo(architecture), office: photo(office), stair: photo(stair),
  harbor: photo(harbor), finch: photo(finch), mora: photo(mora),
  folders: photo(folders), ledger: photo(ledger), meeting: photo(meeting),
}

export const firmFonts = [
  { family: 'Libre Baskerville', weights: '400 700', data: baskerville, path: 'assets/firm/libre-baskerville.ttf' },
  { family: 'Libre Franklin', weights: '100 900', data: franklin, path: 'assets/firm/libre-franklin.ttf' },
]
export const firmNotices = { 'licenses/Libre-Baskerville.txt': baskervilleLicense, 'licenses/Libre-Franklin.txt': franklinLicense }
