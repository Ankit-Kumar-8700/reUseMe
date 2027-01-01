import { pagePresets } from './model'

export type CatalogTemplate = 'portfolio' | 'resume' | 'photography' | 'developer' | 'corporate' | 'agency' | 'consultant' | 'construction' | 'firm' | 'store' | 'downloads' | 'fashion' | 'electronics' | 'grocery' | 'saas' | 'launch' | 'mobile-app' | 'developer-tool' | 'waitlist' | 'restaurant' | 'bakery' | 'fine-dining' | 'resort' | 'food-truck'
type Palette = Record<keyof typeof pagePresets.paper, string>
const palette = (paper: string, ink: string, primary: string, accent: string, surface: string): Palette =>
  ({ paper, ink, primary, accent, surface })

export const catalogThemes = {
  'food-truck': {
    paper: palette('#ffd23f', '#1a1a1a', '#ee4266', '#0ead69', '#fff6d0'),
    ink: palette('#221a20', '#fff6dc', '#ff82a3', '#58dca1', '#32242c'),
    mint: palette('#effae9', '#12231d', '#b5224a', '#1a7c50', '#fbfff4'),
  },
  resort: {
    paper: palette('#faf6ee', '#12343b', '#12343b', '#c98f5a', '#fffdf8'),
    ink: palette('#102a30', '#f7f3e9', '#ecd2ab', '#b3c8ba', '#183a40'),
    mint: palette('#edf4ee', '#173b3d', '#24524f', '#965f40', '#f8fbf5'),
  },
  'fine-dining': {
    paper: palette('#12100e', '#ede6d8', '#b89b5e', '#6e2c2c', '#1d1814'),
    ink: palette('#231415', '#fbebe3', '#d6ac7b', '#93534f', '#321e20'),
    mint: palette('#f6f0e7', '#2c221a', '#695026', '#6e2c2c', '#fffaf1'),
  },
  bakery: {
    paper: palette('#fff3f0', '#4a2c2a', '#d96c75', '#f2b950', '#fffaf6'),
    ink: palette('#2a1a1d', '#ffedef', '#f5949c', '#f6c96b', '#392529'),
    mint: palette('#f3fbf8', '#213a35', '#2f7d6d', '#d9667b', '#e8f5ee'),
  },
  restaurant: {
    paper: palette('#fff8ef', '#2a1a12', '#b4442c', '#6b8f47', '#f6ebdc'),
    ink: palette('#1f140f', '#fbefe2', '#f07a5a', '#a3c47a', '#342219'),
    mint: palette('#f6f8f1', '#202b17', '#4d6b2f', '#c2562d', '#e8eddf'),
  },
  waitlist: {
    paper: palette('#07070a', '#ffffff', '#e879f9', '#38bdf8', '#17131e'),
    ink: palette('#fbf7ff', '#1e0b2e', '#a21caf', '#0369a1', '#f2e8fc'),
    mint: palette('#03121a', '#e6fbff', '#22d3ee', '#a3e635', '#102833'),
  },
  'developer-tool': {
    paper: palette('#ffffff', '#0f172a', '#0d9488', '#6366f1', '#f3f6fb'),
    ink: palette('#0b1120', '#e2e8f0', '#2dd4bf', '#a5b4fc', '#172136'),
    mint: palette('#fdfbf6', '#292524', '#9a3412', '#1d4ed8', '#f3eee4'),
  },
  'mobile-app': {
    paper: palette('#f5f3ff', '#1e1b39', '#6d4aff', '#ff7aa2', '#ffffff'),
    ink: palette('#141127', '#f1eeff', '#9b85ff', '#ff8fb3', '#231d3e'),
    mint: palette('#effcf9', '#0e332e', '#0f766e', '#f97316', '#ffffff'),
  },
  launch: {
    paper: palette('#000000', '#f5f5f7', '#2997ff', '#ff9f0a', '#13151a'),
    ink: palette('#fbfbfd', '#1d1d1f', '#0066cc', '#b45309', '#edf0f5'),
    mint: palette('#12070a', '#ffedef', '#ff5c77', '#ffc857', '#291317'),
  },
  saas: {
    paper: palette('#ffffff', '#101828', '#5b5bf7', '#12b981', '#f5f6ff'),
    ink: palette('#0c111d', '#f2f4f7', '#8b8bff', '#34d399', '#172137'),
    mint: palette('#f5fbff', '#0c2233', '#0369a1', '#c026d3', '#eaf5fc'),
  },
  grocery: {
    paper: palette('#fdfcf7', '#1e2b1f', '#3a7d44', '#f4a259', '#f0f1e4'),
    ink: palette('#14201a', '#edf7ee', '#6fcf7f', '#f6b26b', '#203326'),
    mint: palette('#fff7ed', '#3b2412', '#b45309', '#4d7c0f', '#f4e6d5'),
  },
  electronics: {
    paper: palette('#0a0c10', '#edeff3', '#0a84ff', '#30d158', '#141c28'),
    ink: palette('#f5f7fa', '#101418', '#0066cc', '#14833b', '#e9eef5'),
    mint: palette('#100b1f', '#f0ecff', '#a78bfa', '#2dd4bf', '#211936'),
  },
  store: {
    paper: palette('#ffffff', '#16181d', '#2540d9', '#ff6b35', '#f2f3f9'),
    ink: palette('#101218', '#f1f3f8', '#6c82ff', '#ff8a5c', '#1d202b'),
    mint: palette('#fff9f5', '#2b1b17', '#c2410c', '#0f766e', '#f2e9e2'),
  },
  downloads: {
    paper: palette('#0f0f14', '#f5f5f7', '#8b5cf6', '#22d3ee', '#1d1d22'),
    mint: palette('#faf9ff', '#17132b', '#6d28d9', '#0e7490', '#ecebf2'),
    ink: palette('#06130f', '#e8fff6', '#34d399', '#f472b6', '#14211d'),
  },
  fashion: {
    paper: palette('#f6f2ee', '#191716', '#191716', '#a4533b', '#e9e5e1'),
    ink: palette('#151312', '#f3ece6', '#e0b8a4', '#b9c2a8', '#22201f'),
    mint: palette('#ffffff', '#111111', '#7a1f3d', '#b08d57', '#f1f1f1'),
  },
  portfolio: {
    paper: pagePresets.paper,
    ink: palette('#171412', '#f8f1e9', '#ff7a52', '#2dd4cf', '#25201c'),
    mint: palette('#f3f6ff', '#161b33', '#4257e0', '#f0679e', '#ffffff'),
  },
  resume: {
    paper: palette('#ffffff', '#1f2937', '#1d4ed8', '#f59e0b', '#ffffff'),
    ink: palette('#0f172a', '#e5e7eb', '#60a5fa', '#fbbf24', '#1a2437'),
    mint: palette('#fbfaf7', '#22302b', '#2f6b55', '#c2762b', '#ffffff'),
  },
  photography: {
    paper: palette('#f7f5f1', '#171717', '#171717', '#8c6d14', '#ffffff'),
    ink: palette('#0e0e0e', '#f2f0eb', '#f2f0eb', '#c9a227', '#191816'),
    mint: palette('#14100f', '#f1e9e2', '#e8b4a0', '#9fb8ad', '#211b17'),
  },
  developer: {
    paper: palette('#f6f8fa', '#0d1117', '#0f7b55', '#4453c9', '#ffffff'),
    ink: palette('#0b1020', '#e6edf3', '#3ddc97', '#7c9cff', '#151c2e'),
    mint: palette('#1a1025', '#f1e9ff', '#c084fc', '#22d3ee', '#261a33'),
  },
  firm: {
    paper: palette('#f8f6f1', '#141a2a', '#1f2a4d', '#a8854a', '#ffffff'),
    ink: palette('#171c28', '#f3f1eb', '#b9c9f1', '#dfbd7e', '#232a3b'),
    mint: palette('#f3f4f2', '#192923', '#234e42', '#987345', '#ffffff'),
  },
  construction: {
    paper: palette('#ffffff', '#20242a', '#f2a900', '#2b4c7e', '#f4f5f7'),
    ink: palette('#191d23', '#f5f6f8', '#fbbc31', '#94b9ee', '#242b34'),
    mint: palette('#f0f4f9', '#1f3046', '#234879', '#d08a00', '#ffffff'),
  },
  consultant: {
    paper: palette('#fbf9f4', '#23302b', '#2f6b4f', '#d9a441', '#ffffff'),
    ink: palette('#15201b', '#eef3ee', '#6fcf97', '#e8b960', '#213429'),
    mint: palette('#f7f7fc', '#232042', '#5145a8', '#e07a5f', '#ffffff'),
  },
  agency: {
    paper: palette('#f4f1ea', '#111111', '#ff4d00', '#c6f432', '#fffdf8'),
    ink: palette('#111111', '#f4f1ea', '#ff6a2b', '#c6f432', '#242221'),
    mint: palette('#2b1bd1', '#ffffff', '#c6f432', '#ff9dcb', '#3526bc'),
  },
  corporate: {
    paper: palette('#ffffff', '#0f1e33', '#1e5eff', '#00b4a0', '#f0f5fc'),
    ink: palette('#0b1526', '#e8eef8', '#5c8cff', '#2dd4bf', '#192d47'),
    mint: palette('#f7f9f8', '#12261f', '#0f766e', '#d97706', '#ffffff'),
  },
} satisfies Record<CatalogTemplate, Record<keyof typeof pagePresets, Palette>>

function luminance(hex: string) {
  const rgb = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  })
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722
}

export function readableOn(hex: string) {
  return luminance(hex) > .179 ? '#000000' : '#ffffff'
}

export function contrastRatio(a: string, b: string) {
  const first = luminance(a), second = luminance(b)
  return (Math.max(first, second) + .05) / (Math.min(first, second) + .05)
}
