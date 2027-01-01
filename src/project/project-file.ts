import { projectSchema, type Project } from './project'
import { readArtwork } from './assets'
import { slugify } from './layout'
import { portfolioImages } from '../catalog/portfolio/assets'
import { resumeImages } from '../catalog/resume/model'
import { photoImages } from '../catalog/photography/model'
import { builderImages } from '../catalog/builder/model'

const manifestName = 'project.json'
const maxBytes = 32 * 1024 * 1024
const format = 'reuseme/siteproject/2'

function projectImages(project: Project) {
  const designs = [project, ...project.templates.map(({ design }) => design)]
  return new Set(designs.flatMap(({ logo, favicon, details, portfolio, resume, photography, developer, creator, builder }) =>
    [logo, favicon, details?.photo?.image, ...portfolioImages(portfolio), ...resumeImages(resume), ...photoImages(photography), ...photoImages(developer), ...photoImages(creator), ...builderImages(builder)]
    .flatMap((image) => image ? [image.data] : [])))
}

function packProject(project: Project) {
  const images = Array.from(projectImages(project))
  const indices = new Map(images.map((data, index) => [data, index]))
  return JSON.stringify({ format, images, project }, (key, value) =>
    key === 'data' && typeof value === 'string' && indices.has(value) ? indices.get(value) : value)
}

function unpackProject(json: string): unknown {
  const payload = JSON.parse(json)
  if (payload?.format !== format) throw new Error('This project file uses a format from before the catalog reset.')
  if (!Array.isArray(payload.images) || !payload.project || typeof payload.project !== 'object') {
    throw new Error('The project archive is missing its design or images.')
  }
  const nodes: object[] = [payload.project]
  while (nodes.length) {
    const node = nodes.pop()! as Record<string, unknown>
    for (const [key, child] of Object.entries(node)) {
      if (key === 'data' && typeof child === 'number') {
        const value = Number.isInteger(child) ? payload.images[child] : undefined
        if (typeof value !== 'string') throw new Error('The project refers to a missing image.')
        node[key] = value
      } else if (child && typeof child === 'object') nodes.push(child)
    }
  }
  return payload.project
}

export async function saveProjectFile(project: Project) {
  const validated = projectSchema.parse(project)
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  zip.file(manifestName, packProject(validated))
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' })
  if (bytes.byteLength > maxBytes) throw new Error('The project file exceeds the 32 MB limit.')
  return { bytes, filename: `${slugify(validated.title) || 'website'}.siteproject` }
}

// Project archives use one uncompressed manifest. Check its bounds before ZIP decoding.
function checkContainer(buffer: ArrayBuffer) {
  const view = new DataView(buffer)
  const end = buffer.byteLength - 22
  const invalid = () => new Error('The project archive has an invalid layout.')
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50 ||
      view.getUint16(end + 4, true) !== 0 || view.getUint16(end + 6, true) !== 0 ||
      view.getUint16(end + 8, true) !== 1 || view.getUint16(end + 10, true) !== 1 ||
      view.getUint16(end + 20, true) !== 0) throw invalid()
  const directory = view.getUint32(end + 16, true)
  const directorySize = view.getUint32(end + 12, true)
  if (directory < 30 || directory + directorySize !== end || directorySize < 46 ||
      view.getUint32(directory, true) !== 0x02014b50 ||
      view.getUint16(directory + 10, true) !== 0 ||
      view.getUint32(directory + 42, true) !== 0 ||
      view.getUint32(0, true) !== 0x04034b50 ||
      view.getUint16(8, true) !== 0) throw invalid()
  const size = view.getUint32(directory + 20, true)
  const start = 30 + view.getUint16(26, true) + view.getUint16(28, true)
  if (size === 0 || size > maxBytes || start + size !== directory ||
      view.getUint32(directory + 24, true) !== size ||
      view.getUint32(18, true) !== size || view.getUint32(22, true) !== size) throw invalid()
}

export async function openProjectFile(file: Blob): Promise<Project> {
  if (file.size > maxBytes) throw new Error('Choose a project file under 32 MB.')
  const buffer = await file.arrayBuffer()
  checkContainer(buffer)
  const { default: JSZip } = await import('jszip')
  const zip = await JSZip.loadAsync(buffer, { checkCRC32: true })
  const entries = Object.values(zip.files)
  const entry = entries[0]
  if (entries.length !== 1 || entry.dir || entry.name !== manifestName || entry.unsafeOriginalName !== manifestName) {
    throw new Error('The project file must contain one project manifest.')
  }
  const project = projectSchema.parse(unpackProject(await entry.async('string')))
  for (const data of projectImages(project)) {
    const [header, body] = data.split(';base64,')
    const bytes = Uint8Array.from(atob(body), (character) => character.charCodeAt(0))
    const picture = new File([bytes], 'logo', { type: header.slice(5) })
    await readArtwork(picture)
  }
  return project
}
