import coffee from './assets/coffee-identity.jpg?inline'
import festival from './assets/festival-poster.jpg?inline'
import team from './assets/studio-team.jpg?inline'
import worktable from './assets/studio-worktable.jpg?inline'
import spaceGrotesk from './assets/space-grotesk.ttf?inline'
import dmSans from './assets/dm-sans.ttf?inline'
import spaceLicense from './assets/space-grotesk-OFL.txt?raw'
import dmLicense from './assets/dm-sans-OFL.txt?raw'

export const agencyArtwork = Object.fromEntries(
  Object.entries({ coffee, festival, team, worktable }).map(([name, data]) => [name, { data, width: 768, height: 512 }]),
) as Record<'coffee' | 'festival' | 'team' | 'worktable', { data: string; width: number; height: number }>

export const agencyFonts = [
  { family: 'Space Grotesk', weights: '300 700', data: spaceGrotesk, path: 'assets/agency/space-grotesk.ttf' },
  { family: 'DM Sans', weights: '100 1000', data: dmSans, path: 'assets/agency/dm-sans.ttf' },
]
export const agencyNotices = { 'licenses/Space-Grotesk.txt': spaceLicense, 'licenses/DM-Sans.txt': dmLicense }
