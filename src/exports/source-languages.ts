import type { LanguageSupport } from '@codemirror/language'
import { isPythonStack, type ExportStack } from './export-stacks'

export async function sourceLanguage(path: string): Promise<LanguageSupport | undefined> {
  const extension = path.split('.').at(-1)?.toLowerCase()
  switch (extension) {
    case 'html': return (await import('@codemirror/lang-html')).html()
    case 'css': return (await import('@codemirror/lang-css')).css()
    case 'js':
    case 'mjs':
    case 'jsx':
    case 'ts':
    case 'tsx': return (await import('@codemirror/lang-javascript')).javascript({
      typescript: extension === 'ts' || extension === 'tsx', jsx: extension === 'jsx' || extension === 'tsx',
    })
    case 'json': return (await import('@codemirror/lang-json')).json()
    case 'py': return (await import('@codemirror/lang-python')).python()
    case 'md': return (await import('@codemirror/lang-markdown')).markdown()
  }
}

export interface SourceDiagnostic {
  from: number
  to: number
  message: string
}

export function useSyntaxParser(stack: ExportStack, path: string) {
  return !/\.(json|md)$/i.test(path) && !(isPythonStack(stack) && path.startsWith('templates/'))
}

export function sourceDiagnostics(stack: ExportStack, path: string, text: string, language?: LanguageSupport): SourceDiagnostic[] {
  if (path.endsWith('.json')) {
    try { JSON.parse(text) }
    catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid JSON'
      const position = Number(/position (\d+)/.exec(message)?.[1] ?? 0)
      const from = Math.min(position, text.length)
      return [{ from, to: Math.min(from + 1, text.length), message: 'Invalid JSON. Check the syntax near this position.' }]
    }
    return []
  }
  if (!language || !useSyntaxParser(stack, path)) return []
  const diagnostics: SourceDiagnostic[] = []
  language.language.parser.parse(text).iterate({
    enter(node) {
      if (!node.type.isError || diagnostics.length >= 10) return
      diagnostics.push({
        from: node.from, to: Math.min(text.length, Math.max(node.to, node.from + 1)),
        message: 'Possible syntax error. Verify this file with its local toolchain.',
      })
    },
  })
  return diagnostics
}
