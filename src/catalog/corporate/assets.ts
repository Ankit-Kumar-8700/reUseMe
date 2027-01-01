import team from './assets/team.jpg?inline'
import portraitOne from './assets/portrait-1.jpg?inline'
import portraitTwo from './assets/portrait-2.jpg?inline'
import portraitThree from './assets/portrait-3.jpg?inline'
import portraitFour from './assets/portrait-4.jpg?inline'
import clientOne from './assets/client-1.jpg?inline'
import clientTwo from './assets/client-2.jpg?inline'
import clientThree from './assets/client-3.jpg?inline'
import license from './assets/OFL.txt?raw'

export const corporateTeam = { data: team, width: 1536, height: 500 }
export const corporatePortraits = [portraitOne, portraitTwo, portraitThree, portraitFour].map((data) => ({ data, width: 380, height: 498 }))
export const corporateClients = [clientOne, clientTwo, clientThree].map((data) => ({ data, width: 280, height: 280 }))
export const corporateNotices = { 'licenses/Manrope.txt': license }
