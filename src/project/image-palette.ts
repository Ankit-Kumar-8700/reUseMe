import { contrastRatio, readableOn } from '../catalog/elements/themes'
import { decodeArtwork } from './assets'

export async function imagePalette(file: File) {
  const bitmap = await decodeArtwork(file)
  const canvas = document.createElement('canvas')
  canvas.width = 48
  canvas.height = 48
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) { bitmap.close(); throw new Error('Color sampling is unavailable in this browser.') }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const data = context.getImageData(0, 0, canvas.width, canvas.height).data
  const buckets = new Map<number, { sum: number[]; count: number }>()
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 220) continue
    const rgb = [data[index], data[index + 1], data[index + 2]]
    const key = (rgb[0] >> 4) * 256 + (rgb[1] >> 4) * 16 + (rgb[2] >> 4)
    const bucket = buckets.get(key) ?? { sum: [0, 0, 0], count: 0 }
    rgb.forEach((value, channel) => { bucket.sum[channel] += value })
    bucket.count++
    buckets.set(key, bucket)
  }
  if (!buckets.size) throw new Error('Choose an image with visible, opaque colors.')

  const samples = [...buckets.values()].sort((left, right) => right.count - left.count).slice(0, 12).map(({ sum, count }) =>
    sum.map((value) => Math.round(value / count)))
  const hex = (rgb: number[]) => '#' + rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')
  const saturation = (rgb: number[]) => Math.max(...rgb) - Math.min(...rgb)
  const [primary] = [...samples].sort((left, right) => saturation(right) - saturation(left))
  const difference = (rgb: number[]) => rgb.reduce((sum, channel, index) => sum + (channel - primary[index]) ** 2, 0)
  const [accent] = [...samples].sort((left, right) => difference(right) - difference(left))
  const paper = hex(samples[0].map((channel) => Math.round(230 + channel * .09)))
  const surface = hex(samples[0].map((channel) => Math.round(245 + channel * .035)))
  const accentColor = hex(accent)
  return { paper, surface, ink: readableOn(paper), primary: hex(primary),
    accent: contrastRatio(accentColor, paper) >= 3 ? accentColor : hex(accent.map((channel) => Math.round(channel * .48))) }
}
