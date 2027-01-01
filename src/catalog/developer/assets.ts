import type { Artwork } from '../../project/assets'
import jetbrains from './assets/files/jetbrains-mono-latin-wght-normal.woff2?inline'
import plex from './assets/files/ibm-plex-sans-latin-400-normal.woff2?inline'
import plexSemibold from './assets/files/ibm-plex-sans-latin-600-normal.woff2?inline'
import jetbrainsNotice from './assets/jetbrains-mono-LICENSE.txt?raw'
import plexNotice from './assets/ibm-plex-sans-LICENSE.txt?raw'
import signal from './assets/projects/signal.jpg?inline'
import schema from './assets/projects/schema.jpg?inline'
import workbench from './assets/projects/workbench.jpg?inline'

export const developerFonts = new Map([
  [jetbrains, 'assets/developer/jetbrains-mono.woff2'],
  [plex, 'assets/developer/ibm-plex-sans.woff2'],
  [plexSemibold, 'assets/developer/ibm-plex-sans-semibold.woff2'],
])
export const developerNotices = { 'licenses/JetBrains-Mono.txt': jetbrainsNotice, 'licenses/IBM-Plex-Sans.txt': plexNotice }
export const developerSamples = ['signal', 'schema', 'workbench'] as const
export const developerScreenshots = Object.fromEntries(Object.entries({ signal, schema, workbench })
  .map(([name, data]) => [name, { data, width: 720, height: 420 }])) as Record<typeof developerSamples[number], Artwork>
