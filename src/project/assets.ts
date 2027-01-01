import { z } from 'zod'

export const imageSchema = z.strictObject({
  data: z.string().max(7_100_000).regex(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/]+=*$/i),
  width: z.int().min(1).max(16000),
  height: z.int().min(1).max(16000),
})

export type Artwork = z.infer<typeof imageSchema>
const imageTypes = ['image/png', 'image/jpeg', 'image/webp']
const maxImageBytes = 5 * 1024 * 1024

export function isExternalImageUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch { return false }
}

export async function decodeArtwork(file: File): Promise<ImageBitmap> {
  if (!imageTypes.includes(file.type) || file.size > maxImageBytes) {
    throw new Error('Choose a PNG, JPEG, or WebP image under 5 MB.')
  }
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const valid = {
    'image/png': [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte),
    'image/jpeg': header[0] === 255 && header[1] === 216 && header[2] === 255,
    'image/webp': String.fromCharCode(...header.slice(0, 4)) === 'RIFF' && String.fromCharCode(...header.slice(8)) === 'WEBP',
  }
  if (!valid[file.type as keyof typeof valid]) throw new Error('The file contents do not match the image format.')
  const bitmap = await createImageBitmap(file)
  const { width, height } = bitmap
  if (width * height > 16_000_000 || Math.max(width, height) > 16_000) {
    bitmap.close()
    throw new Error('Choose a smaller image.')
  }
  return bitmap
}

export async function readArtwork(file: File): Promise<Artwork> {
  const bitmap = await decodeArtwork(file)
  const { width, height } = bitmap
  bitmap.close()
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The image could not be read.'))
    reader.readAsDataURL(file)
  })
  return { data, width, height }
}

export async function transformArtwork(image: Artwork, crop: {
  x: number; y: number; width: number; height: number; output: number; rotation?: 0 | 90 | 180 | 270
}): Promise<Artwork> {
  const { x, y, width, height, output, rotation = 0 } = crop
  if (![x, y, width, height, output].every(Number.isInteger) || x < 0 || y < 0 || width < 1 || height < 1 ||
      x + width > image.width || y + height > image.height || output < 1 || output > 4096) {
    throw new Error('Keep the crop within the image and use an output width from 1 to 4096 pixels.')
  }
  const canvas = document.createElement('canvas')
  const sideways = rotation === 90 || rotation === 270
  canvas.width = output
  canvas.height = Math.max(1, Math.round(output * (sideways ? width / height : height / width)))
  if (canvas.height > 16000 || canvas.width * canvas.height > 16_000_000) throw new Error('Choose a smaller output size.')
  const bitmap = await createImageBitmap(await (await fetch(image.data)).blob())
  try {
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image editing is unavailable in this browser.')
    context.translate(canvas.width / 2, canvas.height / 2)
    context.rotate(rotation * Math.PI / 180)
    const drawWidth = sideways ? canvas.height : canvas.width
    const drawHeight = sideways ? canvas.width : canvas.height
    context.drawImage(bitmap, x, y, width, height, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight)
    const data = canvas.toDataURL('image/webp', .9)
    return imageSchema.parse({ data, width: canvas.width, height: canvas.height })
  } finally { bitmap.close() }
}

export async function importArtwork(url: string): Promise<Artwork> {
  const source = new URL(url)
  if (source.protocol !== 'https:' || source.username || source.password) throw new Error('Enter a public HTTPS image URL.')
  const response = await fetch(source, { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' })
  const type = response.headers.get('content-type')?.split(';')[0].trim() ?? ''
  if (!response.ok || !response.body || !imageTypes.includes(type)) throw new Error('Use a direct PNG, JPEG, or WebP image URL.')
  if (Number(response.headers.get('content-length')) > maxImageBytes) throw new Error('Choose an image under 5 MB.')
  const reader = response.body.getReader()
  const chunks: BlobPart[] = []
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxImageBytes) {
        await reader.cancel()
        throw new Error('Choose an image under 5 MB.')
      }
      chunks.push(Uint8Array.from(value))
    }
  } finally { reader.releaseLock() }
  return readArtwork(new File(chunks, 'imported-image', { type }))
}
