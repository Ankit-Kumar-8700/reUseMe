import interTight from './assets/inter-tight.ttf?inline'
import interTightNotice from './assets/Inter-Tight-OFL.txt?raw'
import dashboard from './assets/dashboard.webp?inline'
import plan from './assets/plan.webp?inline'
import build from './assets/build.webp?inline'
import report from './assets/report.webp?inline'
import { downloadFonts } from '../downloads/assets'

export const saasFonts = [
  { family: 'Inter Tight', weights: '100 900', data: interTight, path: 'assets/saas/inter-tight.ttf', notice: 'Inter-Tight.txt', license: interTightNotice },
  downloadFonts[1],
]

const screenshot = (data: string) => ({ data, width: 1100, height: 640 })
export const saasArtwork = {
  'saas-dashboard': screenshot(dashboard), 'saas-plan': screenshot(plan),
  'saas-build': screenshot(build), 'saas-report': screenshot(report),
}
