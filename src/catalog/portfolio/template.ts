import { defaultLayout, itemPages } from '../../project/layout'
import type { Project } from '../../project/project'
import { portfolioDefaults } from './model'

export const portfolioPages = [
  { id: 'portfolio-work', title: 'Work', slug: 'work' },
  { id: 'portfolio-about', title: 'About', slug: 'about' },
  { id: 'portfolio-contact', title: 'Contact', slug: 'contact' },
]

export const portfolioRecipe = {
  hero: 'HERO1', skills: 'CAR6', work: 'GRID3', about: 'INFO4', praise: 'TST1', contact: 'FORM3',
} as const
export const portfolioProjectPrefix = 'portfolio-case-'

export function portfolioDesign(base: Project, multipage: boolean): Project {
  const pages = multipage ? portfolioPages.map((page) => ({ ...page, description: '', inNavigation: true })) : []
  const layout = { ...defaultLayout, pages: [...defaultLayout.pages, ...pages] }
  return {
    ...base,
    title: 'Alex Morgan | Personal Portfolio',
    name: 'Alex Morgan',
    description: 'Independent product designer creating thoughtful digital experiences.',
    portfolio: structuredClone(portfolioDefaults),
    layout: multipage ? itemPages(layout, portfolioProjectPrefix, portfolioDefaults.projects.map((item) =>
      ({ ...item, description: item.problem }))) : layout,
  }
}
