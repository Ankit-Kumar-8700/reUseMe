import { expect, it } from 'vitest'
import { flatten, part, type SectionSpec } from '../src/catalog/builder/blueprint'
import { exportStacks, isPythonStack } from '../src/exports/export-stacks'
import { renderSite, websiteSource } from '../src/exports/export'
import { initialProject, projectSchema } from '../src/project/project'

const reference: { name: string; collection: string; sections: SectionSpec[] }[] = [
  { name: 'Medical center', collection: 'Departments', sections: [
    part('GRID1', { title: 'Departments' }, [part('CARD2', { title: 'Primary care' }), part('CARD2', { title: 'Lab services' })]),
    part('GRID5', { title: 'Doctors', search: true }, [
      part('BROWSE2'), part('CARD6', { title: 'Sample practitioner', category: 'Primary care' }),
    ]),
    part('INFO10', { title: 'Plan your visit' }, [part('FAQ', { title: 'Can I visit without an appointment?', text: 'Contact the practice.' })]),
  ] },
  { name: 'Online courses', collection: 'Courses', sections: [
    part('GRID5', { title: 'Courses' }, [part('BROWSE1'), part('CARD7', { title: 'Design foundations' }), part('PAGE3')]),
    part('INFO1', { title: 'Curriculum' }, [part('FAQ', { title: 'First lesson', text: 'Explore the foundations.' })]),
    part('SIDE8', { title: 'Course overview' }),
  ] },
  { name: 'Conference', collection: 'Schedule', sections: [
    part('INFO19', { title: 'Schedule' }),
    part('GRID1', { title: 'Speakers' }, [part('CARD11', { title: 'Sample speaker', text: 'Talk description' })]),
    part('PRC8', { title: 'Tickets' }, [part('PRC1', { title: 'Day pass', price: 'Example price' })]),
  ] },
  { name: 'Podcast', collection: 'Episodes', sections: [
    part('GRID5', { title: 'Episodes' }, [part('BROWSE1'), part('CARD4', { title: 'Pilot episode' }), part('PAGE3')]),
    part('AUDIO', { title: 'Pilot episode', audioTranscript: 'Welcome to the example show.' }),
    part('CAR2', { title: 'Guests' }, [part('CARD6', { title: 'First guest' }), part('CARD6', { title: 'Second guest' })]),
  ] },
  { name: 'Online platform', collection: 'Directory', sections: [
    part('GRID5', { title: 'Directory', search: true }, [
      part('BROWSE1'), part('BROWSE6'), part('CARD1', { title: 'Example listing', category: 'Starter' }),
    ]),
    part('FORM1', { accountMock: 'sign-in' }), part('FORM1', { accountMock: 'sign-up' }),
  ] },
]

it.each(reference)('assembles $name from Blank for both layouts and all export stacks', async ({ name, collection, sections }) => {
  for (const multi of [false, true]) {
    const root = part('SECTION', { title: collection }, sections, 'details')
    const home = [part('NAV1', { autoNavigation: false }, [part('BTN4', { title: collection, url: '#details',
      destinationPage: multi ? 'details-page' : undefined })]), part('HEAD1', { title: name })]
    const project = projectSchema.parse({ ...initialProject, name, title: name,
      builder: flatten(multi ? { home, 'details-page': [root] } : { home: [...home, root] }),
      layout: multi ? { ...initialProject.layout, pages: [...initialProject.layout.pages, {
        id: 'details-page', title: collection, slug: 'details', description: '', inNavigation: true,
      }] } : initialProject.layout,
    })
    expect(renderSite(project, { preview: true })).toContain(multi ? 'data-page="details-page"' : 'href="#details"')
    for (const stack of exportStacks) {
      const files = await websiteSource({ ...project, stack })
      const prefix = isPythonStack(stack) ? 'templates/' : ''
      expect(files[prefix + 'index.html']).toContain(name)
      if (multi) expect(files[prefix + 'pages/details.html']).toBeDefined()
      expect(Object.values(files).some((source) => /\bid=(?:"details"|\{"details"\})/.test(source)), stack).toBe(true)
    }
  }
})
