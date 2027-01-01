export function studioVideo(source: string) {
  return typeof window === 'undefined' ? source : new URL(source, window.location.href).href
}

export async function bundledVideoBytes(source: string, path: string): Promise<ArrayBuffer | string> {
  if (import.meta.env.SSR) {
    const inline = {
      'assets/creator/desk-reset.webm': () => import('../catalog/creator/assets/desk-reset.webm?inline'),
      'assets/fashion/campaign.webm': () => import('../catalog/fashion/assets/campaign.webm?inline'),
      'assets/fine-dining/candlelight.webm': () => import('../catalog/fine-dining/assets/candlelight.webm?inline'),
      'assets/launch/launch-film.webm': () => import('../catalog/launch/assets/launch-film.webm?inline'),
    }[path]
    if (inline) return (await inline()).default.split(';base64,')[1]
  }
  const response = await fetch(studioVideo(source), { credentials: 'omit', redirect: 'error' })
  if (!response.ok) throw new Error('Could not bundle ' + path + '. Check the network and try exporting again.')
  return response.arrayBuffer()
}
