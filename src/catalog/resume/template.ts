import { defaultLayout, itemPages } from '../../project/layout'
import type { Project } from '../../project/project'
import { resumeDefaults, resumeSectionNames, type ResumeSection } from './model'

export const resumePageSections: [string, ResumeSection[]][] = [
  ['home', ['summary']], ['cv-experience', ['experience', 'skills']], ['cv-credentials', ['education', 'projects']], ['cv-contact', ['references', 'contact']],
]
export const resumeProjectPrefix = 'cv-project-detail-'

export function resumeDesign(base: Project, multipage: boolean): Project {
  const defaults = structuredClone(resumeDefaults)
  const morePages = multipage ? resumePageSections.slice(1).map(([id, sections]) => ({
    id, slug: id.slice(3), title: id === 'cv-credentials' ? 'Credentials & projects' : resumeSectionNames[sections.at(-1) === 'skills' ? 'experience' : 'contact'],
    description: '', inNavigation: true,
  })) : []
  const layout = { ...defaultLayout, pages: [...defaultLayout.pages, ...morePages] }
  return { ...base, title: 'Alex Morgan | Résumé', name: 'Alex Morgan', description: 'Résumé of Alex Morgan, senior product designer.',
    portfolio: undefined, resume: defaults, layout: multipage ? itemPages(layout, resumeProjectPrefix, defaults.projects) : layout }
}
