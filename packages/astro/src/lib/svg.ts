// Inline-SVG preparation helpers: filler-path strip, a11y attribute/class swap
// and the illustration attribute rewrites.
import icons from '../data/icons.json'
import freeIllustrations from '../data/free-illustrations.json'

/** Names of the illustrations bundled in src/data/free-illustrations.json. */
export type FreeIllustration = keyof typeof freeIllustrations.autodark

/** How an illustration is named in markup — with or without the ".svg" suffix. */
export type IllustrationImage = FreeIllustration | `${FreeIllustration}.svg`

/** Source SVG of a bundled illustration, in its auto-dark variant. */
export function freeIllustrationSource(image: IllustrationImage): string {
  const name = image.replace(/\.svg$/, '')
  const source = (freeIllustrations.autodark as Record<string, string | undefined>)[name]
  if (!source) throw new Error(`Unknown illustration "${image}" — not in src/data/free-illustrations.json`)
  return source
}

type IconRecord = { svg: Record<string, string | null | undefined> }

const FILLER_PATH = /<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/

/**
 * Processed inline SVG for a Tabler icon, or undefined when the icon is not
 * in src/data/icons.json. The original class attribute is replaced with
 * aria-hidden="true" focusable="false" and the given classes.
 */
export function iconSvg(name: string, { filled = false, classes = 'icon' }: { filled?: boolean | undefined; classes?: string | undefined } = {}): string | undefined {
  const icon = (icons as unknown as Record<string, IconRecord | undefined>)[name]
  if (!icon) {
    // Icon.astro renders nothing for an unknown name, which is invisible in the
    // page; say so in the build log instead of failing silently.
    console.warn(`[svg] unknown Tabler icon "${name}"`)
    return undefined
  }
  let svg = icon.svg?.[filled ? 'filled' : 'outline'] ?? ''
  svg = svg.replace(FILLER_PATH, '')
  svg = svg.replace(/class="[^"]+"/, `aria-hidden="true" focusable="false" class="${classes}"`)
  return svg
}

const DIRECTIONAL_ICON = /^(arrow|chevron|chevrons)-(left|right)$/

/** Whether an icon points to the left or right, so it has to be mirrored in RTL (`.icon-flip-rtl`). */
export function isDirectionalIcon(name: string): boolean {
  return DIRECTIONAL_ICON.test(name)
}

/** "Download SVG icon" comment emitted before inline icons in demo markup. */
export function iconSourceComment(name: string): string {
  return `<!-- Download SVG icon from http://tabler.io/icons/icon/${name} -->`
}

/** Rewrites a free-illustration SVG source: injects classes and/or swaps the fixed 800x600 size for a height. */
export function illustrationSvg(source: string, { classes, height }: { classes?: string; height?: number | string } = {}): string {
  let svg = classes ? source.replaceAll('<svg ', `<svg class="${classes}" `) : source
  if (height !== undefined) svg = svg.replaceAll('width="800" height="600"', `height="${height}"`)
  return svg
}
