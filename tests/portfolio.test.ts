import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { initialProject, applyDesign, saveTemplate } from '../src/project/project'
import { portfolioDesign } from '../src/catalog/portfolio/template'
import { createZip, renderSite, websiteSource } from '../src/exports/export'
import { openProjectFile, saveProjectFile } from '../src/project/project-file'

describe('Personal Portfolio', () => {
  it('renders the catalog components and protects the preview form', () => {
    const project = portfolioDesign(initialProject, false)
    project.portfolio!.endpoint = 'https://example.com/contact'
    const preview = renderSite(project, { preview: true })
    for (const id of ['NAV3', 'HERO1', 'TEXT5', 'CAR6', 'GRID3', 'CARD3', 'IMG5', 'INFO4', 'TST1', 'FORM3', 'FOOT4']) {
      expect(preview).toContain('data-component="' + id + '"')
    }
    expect(preview).toContain('form-action')
    expect(preview).not.toContain('https://example.com/contact')
    expect(preview).toContain('Sample testimonial')
    expect(preview).toContain('loading="lazy"')
    expect(preview).toContain('loading="eager"')
  })

  it('keeps edited portfolio content in reusable templates and project files', async () => {
    const project = portfolioDesign(initialProject, true)
    project.portfolio!.workTitle = 'New work heading'
    project.portfolio!.projects[0].name = 'New case study'
    project.portfolio!.sections.find(({ key }) => key === 'praise')!.visible = false
    const saved = saveTemplate(project, 'My portfolio', 'portfolio-saved')
    const { bytes } = await saveProjectFile(saved)
    const opened = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
    const applied = applyDesign(initialProject, opened.templates[0].design)
    const html = renderSite(applied, { pageId: 'portfolio-work' })
    expect(html).toMatch(/<h1[^>]*>New work heading<\/h1>/)
    expect(html).toContain('New case study')
    expect(html).not.toContain('id="pf-hero"')
    expect(renderSite(applied, { pageId: 'portfolio-about' })).not.toContain('Sample testimonial')
  })

  it('persists added elements, removed built-ins, and per-page design in exports', async () => {
    const project = portfolioDesign(initialProject, true)
    const portfolio = project.portfolio!
    portfolio.insertedElements = [{ id: 'custom-button', kind: 'BTN1', page: 'portfolio-work', parent: 'work' }]
    portfolio.elementEdits = { 'hero-cv': { removed: true }, 'custom-button': { text: 'Book a call', link: '#pf-work', animation: 'fade' } }
    project.layout.pages[1].design = { theme: 'mint', scroll: 'instant', colors: { primary: '#103c78' } }
    const { bytes } = await saveProjectFile(project)
    const restored = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
    expect(renderSite(restored)).not.toContain('Download CV')
    const work = renderSite(restored, { pageId: 'portfolio-work' })
    expect(work).toContain('data-theme="mint"')
    expect(work).toContain('data-scroll="instant"')
    expect(work).toContain('--pf-primary:#103c78')
    expect(work).toContain('Book a call')
    expect(work).toContain('data-element-animation="fade"')
    expect(work).not.toContain('data-studio-element')
  })

  it('places actions in the navigation across pages and exports their interaction settings', async () => {
    const project = portfolioDesign(initialProject, true)
    project.portfolio!.insertedElements = [
      { id: 'booking', kind: 'BTN2', page: 'home', placement: { target: 'navbar-actions', position: 'inside', shared: true } },
      { id: 'availability', kind: 'BTN1', page: 'home', placement: { target: 'nav-hire', position: 'before', shared: true } },
      { id: 'booking-info', kind: 'BTN4', page: 'home', placement: { target: 'booking', position: 'before', shared: true } },
    ]
    project.portfolio!.elementEdits = {
      booking: {
        text: 'Book a call', link: 'https://example.test/booking', hover: { effect: 'grow', background: '#ffeede' },
        click: { action: 'link', newTab: true, feedback: 'pulse' },
      },
      availability: { text: 'Show availability', click: { action: 'toggle', target: 'status-badge' } },
      'hero-availability': { anchor: 'status-badge', hidden: true },
      'nav-work': { click: { action: 'page', page: 'portfolio-contact', target: 'pf-contact' } },
      'booking-info': { text: 'Booking details' },
    }
    const { bytes } = await saveProjectFile(project)
    const restored = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
    const html = renderSite(restored)
    const header = html.match(/<header[\s\S]*?<\/header>/)![0]
    expect(header).toContain('class="pf-nav-actions"')
    expect(header.indexOf('Show availability')).toBeLessThan(header.indexOf('Hire me'))
    expect(header).toMatch(/Booking details[^]*?<\/a><a[^>]*>Book a call/)
    expect(header).toContain('href="https://example.test/booking" target="_blank" rel="noopener noreferrer"')
    expect(header).toContain('data-hover-effect="grow"')
    expect(header).toContain('data-click-feedback="pulse"')
    expect(header).toContain('data-click-action="toggle"')
    expect(header).toMatch(/href="pages\/contact\.html#pf-contact"[^>]*>Work<\/a>/)
    expect(html).toMatch(/<span[^>]*hidden[^>]*id="status-badge"/)
    const otherPage = renderSite(restored, { pageId: 'portfolio-work' })
    expect(otherPage.match(/<header[\s\S]*?<\/header>/)![0]).toContain('Book a call')
    expect(otherPage).toMatch(/href="contact\.html#pf-contact"[^>]*>Work<\/a>/)
  })

  it('preserves directional placements and independently positions navbar groups and children', async () => {
    const project = portfolioDesign(initialProject, false)
    project.portfolio!.insertedElements = [
      { id: 'to-left', kind: 'BTN1', page: 'home', placement: { target: 'nav-hire', position: 'left', shared: true } },
      { id: 'to-right', kind: 'BTN2', page: 'home', placement: { target: 'nav-hire', position: 'right', shared: true } },
      { id: 'above', kind: 'TEXT1', page: 'home', placement: { target: 'section-hero', position: 'above' } },
      { id: 'below', kind: 'TEXT1', page: 'home', placement: { target: 'section-hero', position: 'below' } },
      { id: 'inside-group', kind: 'UTL5', page: 'home', placement: { target: 'navbar-links', position: 'inside', shared: true } },
      { id: 'banner-link', kind: 'BTN4', page: 'home', placement: { target: 'nav', position: 'above', shared: true } },
    ]
    project.portfolio!.elementEdits = {
      'to-left': { text: 'Left button' }, 'to-right': { text: 'Right button' },
      above: { text: 'Above hero' }, below: { text: 'Below hero' },
      'inside-group': { text: 'Inside links' },
      'banner-link': { text: 'Banner link' },
      'navbar-links': { layout: { horizontal: 'left', vertical: 'bottom', gap: 18 } },
      'nav-work': { layout: { horizontal: 'right', vertical: 'top' } },
    }
    const { bytes } = await saveProjectFile(project)
    const restored = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
    const html = renderSite(restored)
    expect(html).toMatch(/element-placement-row[^]*Left button[^]*Hire me[^]*Right button/)
    expect(html).toMatch(/Above hero[^]*id="pf-hero"[^]*Below hero/)
    expect(html).toMatch(/data-cell-x="left" data-cell-y="bottom"><nav/)
    expect(html).toMatch(/data-cell-x="right" data-cell-y="top"><a[^>]*>Work/)
    expect(html).toMatch(/<nav[^]*Inside links[^]*<\/nav>/)
    expect(html).toContain('--layout-gap:18px')
    expect(html).toMatch(/data-site-region="header"[^]*Banner link[^]*<header/)
    const reactFiles = await websiteSource({ ...restored, stack: 'react-ts' })
    expect(reactFiles['src/pages/index.tsx']).toContain('Banner link')
    expect(reactFiles['src/pages/index.tsx']).toContain('data-site-region={"header"}')
  })

  it('bundles images, fonts, scripts, a CV, and notices into standalone projects', async () => {
    const project = portfolioDesign(initialProject, true)
    const { bytes } = await createZip(project)
    const zip = await JSZip.loadAsync(bytes, { checkCRC32: true })
    const root = 'alex-morgan-personal-portfolio/'
    expect(await zip.file(root + 'pages/work.html')?.async('string')).toContain('../scripts/portfolio.js')
    for (const path of ['assets/portfolio/sample-portrait.jpg', 'assets/portfolio/inter.woff2', 'assets/portfolio/fraunces.woff2', 'assets/portfolio/cv.txt', 'licenses/Inter.txt', 'licenses/Fraunces.txt']) {
      expect(zip.file(root + path)).not.toBeNull()
    }
    for (const stack of ['react-js', 'react-ts', 'flask', 'fastapi'] as const) {
      const files = await websiteSource({ ...project, stack })
      if (stack.startsWith('react')) {
        expect(files['src/portfolio.js']).toContain('startPortfolio')
        expect(Object.keys(files)).toContain('src/components/sections/pf-work.' + (stack === 'react-js' ? 'jsx' : 'tsx'))
      } else {
        expect(files['static/scripts/portfolio.js']).toContain('startPortfolio')
        expect(files['templates/pages/work.html']).toContain('../static/scripts/portfolio.js')
      }
    }
  })

  it('keeps navbar modes and element sizing separate for tablet and phone', async () => {
    const project = portfolioDesign(initialProject, true)
    project.portfolio!.elementEdits = {
      nav: { navbar: { tablet: 'expanded', phone: 'dropdown', toggleSide: 'left' } },
      'hero-heading': { responsive: { tablet: { textSize: 52 }, phone: { textSize: 36, width: 90 } } },
    }
    const { bytes } = await saveProjectFile(project)
    const opened = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
    const source = await websiteSource(opened)
    for (const page of ['index.html', 'pages/work.html']) {
      expect(source[page]).toContain('data-navbar-tablet="expanded"')
      expect(source[page]).toContain('data-navbar-phone="dropdown"')
      expect(source[page]).toContain('data-navbar-side="left"')
    }
    expect(source['index.html']).toContain('--tablet-text-size:52px')
    expect(source['index.html']).toContain('--phone-text-size:36px')
    expect(source['index.html']).toContain('--phone-width:90%')
    expect(source['index.html']).toContain('data-phone-text-size')
  })

  it('preserves separate positions and sizes and keeps linked overrides dormant', async () => {
    const project = portfolioDesign(initialProject, true)
    project.portfolio!.elementEdits = {
      'navbar-links': {
        responsive: { linked: false,
          desktop: { horizontal: 'right', vertical: 'bottom', maxWidth: 620 },
          tablet: { horizontal: 'center', vertical: 'middle', maxWidth: 440 },
          phone: { horizontal: 'left', vertical: 'top', maxWidth: 280 },
        },
      },
      'hero-heading': { fontSize: 61, layout: { horizontal: 'left' }, responsive: { linked: true, phone: { horizontal: 'right', textSize: 36 } } },
    }
    const { bytes } = await saveProjectFile(project)
    const opened = await openProjectFile(new Blob([Uint8Array.from(bytes).buffer]))
    const source = await websiteSource(opened)
    const home = source['index.html']
    expect(home).toContain('data-responsive-zones')
    expect(home).toMatch(/--desktop-cell-column:3[^"]*--tablet-cell-column:2[^"]*--phone-cell-column:1/)
    expect(home).toContain('--desktop-max-width:620px')
    expect(home).toContain('--tablet-max-width:440px')
    expect(home).toContain('--phone-max-width:280px')
    expect(home).not.toContain('--phone-text-size:36px')
    expect(opened.portfolio?.elementEdits?.['hero-heading']?.responsive?.phone?.textSize).toBe(36)
    expect(source['pages/work.html']).toContain('data-phone-position-x="left"')
  })
})
