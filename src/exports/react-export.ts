import { parse, serialize } from 'parse5'
import { findElement, isElement, toJsx } from './react-jsx'
import jsPackage from './templates/react/javascript/package.json?raw'
import jsLock from './templates/react/javascript/package-lock.json?raw'
import tsPackage from './templates/react/typescript/package.json?raw'
import tsLock from './templates/react/typescript/package-lock.json?raw'
import tsconfig from './templates/react/tsconfig.template.json?raw'
import viteConfig from './templates/react/vite.config.js?raw'
import prerender from './templates/react/prerender.mjs?raw'
import { pageStem } from './export-stacks'
import { relativeSitePath } from '../project/layout'
import { escapeHtml } from './markup'

export interface ReactRoute {
  filename: string
  html: string
}

function cssImport(jsx: string, typescript: boolean): string {
  return typescript && jsx.includes(' as CSSProperties') ? "import type { CSSProperties } from 'react'\n" : ''
}

export function reactSourceFiles(routes: ReactRoute[], options: {
  typescript: boolean; css: string; runtime?: string
}): Record<string, string> {
  const { typescript, css } = options
  const extension = typescript ? 'tsx' : 'jsx'
  const jsxType = typescript ? "import type { ComponentType } from 'react'\n" : ''
  const globType = typescript ? '<{ default: ComponentType }>' : ''
  const files: Record<string, string> = {
    'package.json': typescript ? tsPackage : jsPackage,
    'package-lock.json': typescript ? tsLock : jsLock,
    'vite.config.js': viteConfig,
    'scripts/prerender.mjs': prerender,
    'src/styles/site.css': css,
    '.gitignore': 'node_modules/\ndist/\n.prerender/\n.DS_Store\nThumbs.db\n',
  }
  if (typescript) files['tsconfig.json'] = tsconfig
  if (options.runtime) files['src/portfolio.js'] = options.runtime + '\nexport {}\n'
  files[`src/main.${extension}`] = `import { createRoot, hydrateRoot } from 'react-dom/client'
${options.runtime ? "import { useEffect } from 'react'\n" : ''}${jsxType}import './styles/site.css'

const pages = import.meta.glob${globType}('./pages/*.${extension}')
const route = window.location.pathname.split('/').pop() || 'index.html'
const root = document.getElementById('root')
if (!root) throw new Error('The React root is missing.')

async function start() {
  const load = pages[\`./pages/\${route.replace(/\\.html$/, '')}.${extension}\`]
  if (!load) {
    createRoot(root${typescript ? '!' : ''}).render(<main><h1>Page not found</h1><a href="./index.html">Home</a></main>)
    return
  }
  const { default: Page } = await load()
  const app = ${options.runtime ? '<WithInteractions><Page /></WithInteractions>' : '<Page />'}
  const container = root${typescript ? '!' : ''}
  if (container.hasChildNodes()) hydrateRoot(container, app)
  else createRoot(container).render(app)
}

${options.runtime ? `function WithInteractions({ children }${typescript ? ": { children: import('react').ReactNode }" : ''}) {
  useEffect(() => { void import('./portfolio.js') }, [])
  return children
}

` : ''}void start()
`
  files[`src/server.${extension}`] = `import { renderToString } from 'react-dom/server'
${jsxType}
const pages = import.meta.glob${globType}('./pages/*.${extension}', { eager: true })

export function renderPage(filename${typescript ? ': string' : ''}) {
  const name = filename.split('/').pop()?.replace(/\\.html$/, '')
  const Page = pages[\`./pages/\${name}.${extension}\`]?.default
  if (!Page) throw new Error(\`No component exists for \${filename}\`)
  return renderToString(<Page />)
}
`
  files[`src/components/SiteLayout.${extension}`] = `${typescript ? "import type { ReactNode } from 'react'\n\ninterface LayoutProps {\n  header: ReactNode\n  children: ReactNode\n  footer: ReactNode\n}\n\n" : ''}export default function SiteLayout({ header, children, footer }${typescript ? ': LayoutProps' : ''}) {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      {header}
      <main id="content">{children}</main>
      {footer}
    </>
  )
}
`

  for (const route of routes) {
    const html = findElement(parse(route.html), 'html')
    const head = html && findElement(html, 'head')
    const body = html && findElement(html, 'body')
    const region = (name: 'header' | 'footer') => body && (
      body.childNodes.filter(isElement).find((node) =>
        node.tagName === name || node.attrs.some(({ name: key, value }) => key === 'data-site-region' && value === name))
    )
    const header = region('header')
    const main = body && findElement(body, 'main')
    const footer = region('footer')
    if (!head || !body || !header || !main || !footer) throw new Error(`Incomplete page markup for ${route.filename}`)
    head.childNodes = head.childNodes.filter((node) => !isElement(node) ||
      node.tagName !== 'link' || !node.attrs.some(({ name, value }) => name === 'rel' && value === 'stylesheet'))
    const headMarkup = serialize(head)
    const bodyAttributes = body.attrs.map(({ name, value }) => ` ${name}="${escapeHtml(value)}"`).join('')
    const entry = relativeSitePath(route.filename, `src/main.${extension}`)
    files[route.filename] = `<!doctype html>
<html lang="en">
<head>${headMarkup}
</head>
<body${bodyAttributes}>
  <div id="root"></div>
  <script type="module" src="${entry.startsWith('../') ? entry : './' + entry}"></script>
</body>
</html>
`
    const sections: string[] = []
    const pageImports: string[] = []
    for (const item of main.childNodes.filter(isElement)) {
      if (item.tagName !== 'section') {
        sections.push(toJsx(item, typescript, 6))
        continue
      }
      const id = item.attrs.find(({ name }) => name === 'id')?.value
      if (!id) continue
      const component = `Section${pageImports.length + 1}`
      const rendered = toJsx(item, typescript, 4)
      files[`src/components/sections/${id}.${extension}`] = `${cssImport(rendered, typescript)}export default function Section() {
  return (
${rendered}
  )
}
`
      pageImports.push(`import ${component} from '../components/sections/${id}'`)
      sections.push(`      <${component} />`)
    }
    const page = `export default function Page() {
  return (
    <SiteLayout
      header={
${toJsx(header, typescript, 8)}
      }
      footer={
${toJsx(footer, typescript, 8)}
      }
    >
${sections.join('\n') || '      {null}'}
    </SiteLayout>
  )
}
`
    files[`src/pages/${pageStem(route.filename)}.${extension}`] =
      `${cssImport(page, typescript)}import SiteLayout from '../components/SiteLayout'\n${pageImports.join('\n')}\n\n${page}`
  }
  return files
}
