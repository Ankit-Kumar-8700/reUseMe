import geist from './assets/geist.ttf?inline'
import mono from './assets/geist-mono.ttf?inline'
import geistLicense from './assets/Geist-OFL.txt?raw'
import monoLicense from './assets/GeistMono-OFL.txt?raw'
import home from './assets/page-home.jpg?inline'
import features from './assets/page-features.jpg?inline'
import docs from './assets/page-docs.jpg?inline'
import changelog from './assets/page-changelog.jpg?inline'

export const docsFonts = [
  { family: 'Geist', data: geist, path: 'assets/developer-tool/geist.ttf', notice: 'Geist.txt', license: geistLicense },
  { family: 'Geist Mono', data: mono, path: 'assets/developer-tool/geist-mono.ttf', notice: 'GeistMono.txt', license: monoLicense },
]

export const docsThumbnails = { home, features, docs, changelog }
