// Where shared demo assets (shared/static → <site>/static) are served from.
// The default is relative, so the downloadable preview package keeps working
// when opened from any folder. Apps with nested routes override the base with
// a vite `define` in their astro config — docs sets TABLER_STATIC_BASE to
// '/static' (see docs/astro.config.mjs).
declare const TABLER_STATIC_BASE: string | undefined

const base = typeof TABLER_STATIC_BASE === 'string' ? TABLER_STATIC_BASE : './static'

/** Url of a file from shared/static, e.g. staticPath('photos/cat.jpg'). */
export const staticPath = (file: string): string => `${base}/${file.replace(/^\/+/, '')}`

/**
 * Prefix for urls that already contain the static/ segment ("." for the
 * relative default, "" when the base is absolute) — see Avatar's `base` prop.
 */
export const assetRoot = base.replace(/\/static$/, '')

/** Url of an image of a component: a path in the project goes after `base`, a full or root-relative url stays as it is. */
export const imageUrl = (src: string, base: string = assetRoot): string => (/^(\/|[a-z][a-z\d+.-]*:)/i.test(src) ? src : `${base}/${src}`)
