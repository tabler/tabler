// Logos of AI models and providers (shared/static/ai-brands, named in @data/ai-brands.json).
import brands from '../data/ai-brands.json'
import { staticPath } from '@tabler/astro/lib/assets'

export interface AiBrand {
  /** file name in shared/static/ai-brands without ".svg" */
  slug: string
  name: string
}

const sources = import.meta.glob<string>('../static/ai-brands/*.svg', { query: '?raw', import: 'default', eager: true })

export const aiBrands: AiBrand[] = brands.map(({ image, name }) => ({ slug: image.replace(/\.svg$/, ''), name }))

/** Brand by its slug; throws on a slug that is not in @data/ai-brands.json. */
export function aiBrand(slug: string): AiBrand {
  const brand = aiBrands.find((item) => item.slug === slug)
  if (!brand) throw new Error(`Unknown AI brand "${slug}" — not in @data/ai-brands.json`)
  return brand
}

/**
 * Markup of a logo. A logo drawn in `currentColor` is inlined, because an <img>
 * would paint it black in the dark theme too. The others keep their own colors
 * and stay an <img>, so their gradient ids are not repeated on the page.
 */
export function aiLogo(slug: string, classes = 'icon'): string {
  aiBrand(slug)
  const source = sources[`../static/ai-brands/${slug}.svg`]
  if (!source) throw new Error(`Missing logo shared/static/ai-brands/${slug}.svg`)
  if (!source.includes('currentColor')) return `<img src="${staticPath(`ai-brands/${slug}.svg`)}" class="${classes}" alt="">`
  return source.trim().replace('<svg ', `<svg aria-hidden="true" focusable="false" class="${classes}" `)
}
