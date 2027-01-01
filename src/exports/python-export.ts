import type { PythonStack } from './export-stacks'
import flaskApp from './templates/python/flask/app.py?raw'
import fastapiApp from './templates/python/fastapi/app.py?raw'
import flaskRequirements from './templates/python/flask/requirements.txt?raw'
import fastapiRequirements from './templates/python/fastapi/requirements.txt?raw'
import formHandlers from './templates/python/form_handlers.py?raw'
import paginationHelper from './templates/python/page_windows.py?raw'
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'

export interface PythonRoute {
  filename: string
  html: string
}

function paginationDefinitions(routes: PythonRoute[]) {
  const pages: Record<string, Record<string, { count: number; size: number; anchor: string }>> = {}
  for (const { filename, html } of routes) {
    if (!html.includes('data-python-pagination=')) continue
    const definitions: (typeof pages)[string] = {}
    function collect(node: Tree.Node) {
      if ('tagName' in node) {
        const attr = (key: string) => node.attrs.find(({ name }) => name === key)?.value
        const id = attr('data-builder-collection')
        const count = Number(attr('data-python-pagination'))
        if (id && count) definitions[id] = { count, size: Number(attr('data-size')) || 9, anchor: attr('id') ?? id }
      }
      if ('childNodes' in node) node.childNodes.forEach(collect)
    }
    collect(parse(html))
    pages[filename] = definitions
  }
  return pages
}

function paginatedMarkup(content: string) {
  return literalTemplate(content)
    .replace(/<!--reuseme-row:([a-z0-9-]+):(\d+)-->/g, (_, id: string, index: string) =>
      '{% if windows["' + id + '"].start <= ' + index + ' < windows["' + id + '"].end %}')
    .replaceAll('<!--reuseme-end-row-->', '{% endif %}')
    .replace(/<!--reuseme-pager:([a-z0-9-]+)-->/g, (_, id: string) => {
      const window = 'windows["' + id + '"]'
      return `{% if ${window}.total > 1 %}<nav class="builder-page-controls" aria-label="Pages">
        {% if ${window}.previous %}<a class="builder-button builder-outline" href="{{ ${window}.previous }}">Previous page</a>{% endif %}
        <span>Page {{ ${window}.current }} of {{ ${window}.total }}</span>
        {% if ${window}.next %}<a class="builder-button builder-outline" href="{{ ${window}.next }}">Next page</a>{% endif %}
      </nav>{% endif %}`
    })
}

function formDefinitions(routes: PythonRoute[]) {
  type Field = { kind: string; required: boolean; limit: number; choices?: string[]; max?: number }
  const forms: Record<string, Record<string, Field>> = {}
  const attribute = (node: Tree.Element, name: string) => node.attrs.find((entry) => entry.name === name)?.value
  function collect(node: Tree.Node, fields?: Record<string, Field>) {
    if ('tagName' in node) {
      const id = node.tagName === 'form' && attribute(node, 'data-local-form')
      if (id) fields = forms[id] ??= {}
      if (fields && ['input','select','textarea'].includes(node.tagName)) {
        const name = attribute(node, 'name')
        const kind = attribute(node, 'type') || node.tagName
        if (name && !name.startsWith('__') && attribute(node, 'disabled') === undefined && kind !== 'hidden') {
          const definition = fields[name] ??= {
            kind, required: attribute(node, 'required') !== undefined, limit: Number(attribute(node, 'maxlength')) || 2000,
          }
          if (kind === 'checkbox' || kind === 'radio') {
            definition.choices ??= []
            const value = attribute(node, 'value') ?? 'on'
            if (!definition.choices.includes(value)) definition.choices.push(value)
          }
          if (kind === 'select') definition.choices = node.childNodes.flatMap((item) => {
            if (!('tagName' in item) || item.tagName !== 'option' || attribute(item, 'disabled') !== undefined) return []
            return attribute(item, 'value') ?? item.childNodes.flatMap((leaf) => 'value' in leaf ? leaf.value : []).join('')
          })
          if (kind === 'number' && attribute(node, 'max')) definition.max = Number(attribute(node, 'max'))
        }
      }
    }
    if ('childNodes' in node) node.childNodes.forEach((child) => collect(child, fields))
  }
  for (const { html } of routes) collect(parse(html))
  return forms
}

const base = `<!doctype html>
<html lang="en">
<head>{% block head %}{% endblock %}</head>
<body{% block body_attributes %}{% endblock %}>
{% block content %}{% endblock %}
</body>
</html>
`

function literalTemplate(html: string) {
  // Keep authored text literal in generated Jinja templates.
  return html.replace(/[{}]/g, (character) => character === '{' ? '&#123;' : '&#125;')
}

function pageTemplate(html: string) {
  const parts = /<head>([\s\S]*?)<\/head>\s*<body([^>]*)>([\s\S]*?)<\/body>/.exec(html)
  if (!parts) throw new Error('Page markup is incomplete.')
  return `{% extends "base.html" %}
{% block head %}${literalTemplate(parts[1])}{% endblock %}
{% block body_attributes %}${literalTemplate(parts[2])}{% endblock %}
{% block content %}${paginatedMarkup(parts[3])}{% endblock %}
`
}

export function pythonSourceFiles(routes: PythonRoute[], settings: {
  stack: PythonStack; css: string
}): Record<string, string> {
  const flask = settings.stack === 'flask'
  const config = {
    forms: formDefinitions(routes),
    pagination: paginationDefinitions(routes),
    pages: routes.map(({ filename }) => ({
      route: filename === 'index.html' ? '/' : `/${filename}`, template: filename,
    })),
  }
  const files: Record<string, string> = {
    'app.py': flask ? flaskApp : fastapiApp,
    'requirements.txt': flask ? flaskRequirements : fastapiRequirements,
    'site_app/__init__.py': '"""Support code for the exported website."""\n',
    'site_app/form_handlers.py': formHandlers,
    'site_app/page_windows.py': paginationHelper,
    'site_app/site.json': JSON.stringify(config, null, 2) + '\n',
    'templates/base.html': base,
    'templates/404.html': `{% extends "base.html" %}
{% block head %}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found</title>
{% endblock %}
{% block content %}
  <main>
    <h1>Page not found</h1>
    <p><a href="/">Return to the home page</a></p>
  </main>
{% endblock %}
`,
    'static/styles/site.css': settings.css,
    '.gitignore': '.venv/\n__pycache__/\n*.py[cod]\n.env\n',
    '.env.example': '# Optional comma-separated hostnames.\nSITE_ALLOWED_HOSTS=\n# Required to enable bundled demo form handling.\nSITE_FORM_SECRET=\n# Exact HTTPS origin for public form requests.\nSITE_PUBLIC_ORIGIN=\n',
  }
  for (const route of routes) files[`templates/${route.filename}`] = pageTemplate(route.html)
  return files
}
