import urbanist from './assets/urbanist.ttf?inline'
import license from './assets/Urbanist-OFL.txt?raw'
import speaker from './assets/speaker.webp?inline'
import film from './assets/launch-film.webm?url&no-inline'

export const launchFont = { family: 'Urbanist', weights: '100 900', data: urbanist, path: 'assets/launch/urbanist.ttf', notice: 'Urbanist.txt', license }
export const launchArtwork = { data: speaker, width: 1280, height: 640 }
export const launchFilm = film
export const launchFilmPath = 'assets/launch/launch-film.webm'
export const launchCaptions = `WEBVTT

00:00:00.000 --> 00:00:02.500
The graphite Stillwave One speaker comes into view against blue studio light.

00:00:02.500 --> 00:00:05.500
The camera moves closer to the woven grille and top controls.

00:00:05.500 --> 00:00:08.400
The camera pulls back as the light fades.
`
