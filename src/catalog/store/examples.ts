export const storeExamples = [
  { slug: 'lamp', name: 'Pivot desk lamp', category: 'Lighting', price: 6900, old: 7900, color: '#2540d9', option: 'Cobalt', badge: 'Bestseller',
    description: 'An adjustable steel task lamp with a compact footprint and a focused pool of light.', detail: 'Adjustable arm and shade · Satin metal base · Sample plug-in design' },
  { slug: 'bottle', name: 'Trail insulated bottle', category: 'Hydration', price: 3200, color: '#526335', option: 'Olive', badge: 'New',
    description: 'A slim insulated steel bottle with a matte finish and a twist cap.', detail: 'Stainless steel · 500 mL sample capacity · Hand wash' },
  { slug: 'mug', name: 'Kiln ceramic mug', category: 'Kitchen', price: 2200, color: '#b74b19', option: 'Terracotta', badge: 'Bestseller',
    description: 'A warm, glazed stoneware mug with a generous handle for everyday coffee.', detail: 'Glazed stoneware · 350 mL sample capacity · Individual finishes vary' },
  { slug: 'pouch', name: 'Pocket zip pouch', category: 'Organizers', price: 2400, color: '#e8ae25', option: 'Marigold', badge: 'New',
    description: 'A cotton canvas pouch for small tools, cables, and the things that usually go missing.', detail: 'Cotton canvas · Zipped closure · Wipe clean' },
  { slug: 'notebook', name: 'Margin cloth notebook', category: 'Stationery', price: 1800, color: '#1e40a0', option: 'Blue', badge: 'New',
    description: 'A clothbound notebook with smooth pages and a ribbon marker.', detail: 'Hardcover · A5 sample format · Blank pages' },
  { slug: 'tote', name: 'Market canvas tote', category: 'Bags', price: 2800, color: '#dfc7a2', option: 'Natural', badge: 'New',
    description: 'A reusable canvas tote with wide shoulder straps and room for daily essentials.', detail: 'Cotton canvas · Reinforced handles · Spot clean' },
] as const
export type StoreExample = typeof storeExamples[number]
