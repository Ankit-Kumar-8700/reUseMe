import type { developerInsertableKinds } from '../elements/model'
import { basicPhotoContent, makeBookingField, type PhotoContent } from '../photography/model'

export type DeveloperKind = typeof developerInsertableKinds[number]
export const developerColors = { paper: '#0b1020', ink: '#e6edf3', surface: '#111a2f', primary: '#3ddc97', accent: '#7c9cff' }
export const devHeader = 'developer-navigation'
export const devFooter = 'developer-footer'

export const basicDeveloperContent: Record<DeveloperKind, PhotoContent> = {
  NAV1: { title: 'Menu', action: 'Code profile' },
  HERO1: { title: 'Developer portfolio' },
  TEXT5: { title: 'profile.sh', details: ['$ whoami', 'Software developer', '$ status', 'Available for new work'] },
  GRID1: { title: 'Technology stack', columns: 3 },
  OVR6: { title: 'Technology', icon: '</>', text: 'Describe this technology' },
  GRID5: { ...basicPhotoContent.GRID5, title: 'Projects', action: 'All projects', emptyMessage: 'No projects match this filter.' },
  CARD12: { title: 'New project', text: 'Describe the problem and what you built.', category: 'Web', details: [] },
  INFO3: { title: 'Open work' },
  INFO4: { title: 'Experience' },
  CARD9: { title: 'New article', text: 'Add a short excerpt.', category: 'Notes', readingTime: '5 min read' },
  FORM1: {
    title: 'Get in touch', text: 'Tell me what you want to build.', action: 'Send message', email: '',
    fields: [
      { ...makeBookingField('name', 'text', 'Name'), limit: 100 },
      { ...makeBookingField('email', 'email', 'Email'), limit: 120 },
      { ...makeBookingField('message', 'textarea', 'Message'), limit: 2000 },
    ],
    success: 'Thanks for your message.', error: 'Your message could not be sent. Please try again.',
  },
  FOOT2: {},
  HEAD1: basicPhotoContent.HEAD1,
  TEXT1: basicPhotoContent.TEXT1,
  BTN4: basicPhotoContent.BTN4,
  UTL1: { title: 'Breadcrumb' },
}
