import { part, type SectionSpec } from './blueprint'
import type { BuilderContent } from './model'

export function pageHero(title: string, text: string, options: {
  label?: string
  productRef?: string
  actions?: SectionSpec[]
  breadcrumb?: SectionSpec
  image?: BuilderContent['media']
} = {}) {
  const { label, productRef, actions = [], breadcrumb, image } = options
  return part('HERO1', { glassSurface: true }, [
    part('GROUP', {}, [
      ...(breadcrumb ? [breadcrumb] : []),
      ...(label ? [part('UTL5', { title: label })] : []),
      part('HEAD1', { title, pageHeading: true, productRef }),
      part('TEXT1', { text, productRef }),
      ...actions,
    ], undefined, { padding: 24, responsive: { linked: false, phone: { padding: 12 } } }),
    ...(image ? [part('IMG5', {
      media: productRef ? undefined : image, productRef, productImage: productRef ? 'primary' : undefined, eager: true,
    }, undefined, undefined, { ratio: '16/9', fit: 'cover' })] : []),
  ])
}

export function pageSection(title: string, text: string, children: SectionSpec[] = []) {
  return part('SECTION', { title, text }, children)
}
