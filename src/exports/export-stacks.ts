export const exportStacks = ['html', 'react-js', 'react-ts', 'flask', 'fastapi'] as const
export type ExportStack = typeof exportStacks[number]
export type PythonStack = Extract<ExportStack, 'flask' | 'fastapi'>
export const isPythonStack = (stack: ExportStack): stack is PythonStack => stack === 'flask' || stack === 'fastapi'
export const stackNames: Record<ExportStack, string> = {
  html: 'HTML, CSS & JavaScript',
  'react-js': 'React / Vite · JavaScript',
  'react-ts': 'React / Vite · TypeScript',
  flask: 'Python · Flask',
  fastapi: 'Python · FastAPI',
}

export function pageSourcePath(stack: ExportStack, filename: string): string {
  if (stack === 'html') return filename
  if (isPythonStack(stack)) return `templates/${filename}`
  const extension = stack === 'react-ts' ? 'tsx' : 'jsx'
  return `src/pages/${pageStem(filename)}.${extension}`
}

export function publicDirectory(stack: ExportStack) {
  if (stack === 'html') return ''
  return isPythonStack(stack) ? 'static/' : 'public/'
}

export function pageStem(filename: string): string {
  return (filename.split('/').at(-1) ?? filename).replace(/\.html$/, '')
}
