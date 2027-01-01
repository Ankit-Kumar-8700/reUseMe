import { flatten, part } from '../catalog/builder/blueprint'

export type CsvContent = 'products' | 'menu' | 'team'

export function parseContentCsv(input: string) {
  if (input.length > 256_000) throw new Error('Use a CSV file under 256 KB.')
  const source = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let state: 'plain' | 'quoted' | 'closed' = 'plain'
  for (let index = 0; index <= source.length; index++) {
    const char = source[index] ?? '\n'
    if (state === 'quoted') {
      if (char !== '"') cell += char
      else if (source[index + 1] === '"') { cell += '"'; index++ }
      else state = 'closed'
    } else if (char === ',' || char === '\n') {
      row.push(cell.trim())
      cell = ''
      state = 'plain'
      if (char === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
      }
    } else if (char === '"' && !cell && state === 'plain') state = 'quoted'
    else if (state === 'closed' || char === '"') throw new Error('Check quoting in CSV row ' + (rows.length + 1) + '.')
    else cell += char
  }
  if (state === 'quoted') throw new Error('The CSV ends inside a quoted field.')
  const [header, ...data] = rows
  if (!header || !data.length || data.length > 100) throw new Error('Include a header and between 1 and 100 rows.')
  const keys = header.map((key) => key.toLowerCase())
  if (new Set(keys).size !== keys.length || !keys.includes('title')) throw new Error('Use unique column names and include a title column.')
  return data.map((values, index) => {
    if (values.length !== keys.length) throw new Error('Wrong number of fields in row ' + (index + 2) + '.')
    const record = Object.fromEntries(keys.map((key, column) => [key, values[column]]))
    if (!record.title) throw new Error('Enter a title in row ' + (index + 2) + '.')
    return record
  })
}

export function importedContent(input: string, kind: CsvContent) {
  const rows = parseContentCsv(input)
  const cards = rows.map((row, index) => {
    const basic = { title: row.title.slice(0, 120), text: row.description?.slice(0, 1200), category: row.category?.slice(0, 80) }
    if (kind === 'team') return part('CARD6', { ...basic, location: row.role?.slice(0, 80) })
    if (kind === 'menu') return part('PRCITEM', { ...basic, price: row.price?.slice(0, 80) })
    const price = row.price ?? ''
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(price)) throw new Error('Enter a numeric product price in row ' + (index + 2) + '.')
    return part('CARD5', { ...basic, priceCents: Math.round(Number(price) * 100) })
  })
  const group = kind === 'menu' ? part('PRC6', { title: 'Menu' }, cards)
    : part(kind === 'team' ? 'GRID1' : 'GRID5', { title: kind === 'team' ? 'Team' : 'Products' }, cards)
  return flatten({ home: [group] })
}
