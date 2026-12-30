// The stylesheet pipeline: one entry in, the css that ships out.
//
// Runs sass, the `--tblr-` prefix, autoprefixer and cssnano in one
// process and returns every requested variant in memory. Nothing here touches
// the disk beyond reading the scss; build-css.ts is the CLI that writes the
// result. The checks and the scss tests call this too, so they see the same
// css a user gets.
//
// The options mirror the CLI invocations this replaced:
// - sass --no-source-map --load-path=node_modules --style expanded
// - postcss (autoprefixer cascade:false, external map with annotation +
//   sourcesContent)
// Minification is a cssnano pass restricted to lossless transforms, see
// minifierOptions.
//
// Custom properties are authored bare in scss (`--card-bg`) rather than through
// a Sass interpolation on every declaration and every var() call; the public
// prefix is added here.
/// <reference path="./modules.d.ts" />
import { basename, join } from 'node:path'
import { compile as compileSass, compileString as compileSassString } from 'sass'
import postcss, { type Root } from 'postcss'
import autoprefixer from 'autoprefixer'
import prefixCustomProperties from 'postcss-prefix-custom-properties'
import type { Options as CssnanoOptions } from 'cssnano'
import { addBanner } from '../shared/banner/index.mjs'
import legacyClasses from './postcss-legacy-classes'

export const cssVarPrefix = 'tblr-'

// Names that must survive unprefixed. Everything here belongs to a third-party
// stylesheet we theme, and those libraries read their variables by their own
// name — prefixing one detaches the theming with no error anywhere, in css or
// at build time. Add an entry whenever a vendor override introduces a new
// foreign name.
export const cssVarIgnore: readonly (string | RegExp)[] = [
  /^--tblr-/, // already prefixed, e.g. names that cannot round-trip postcss (see $navbar-light-icon-color)
  /^--apx-/, // apexcharts
  /^--fc-/, // fullcalendar
  '--section-bg', // marketing sections, unprefixed since it was introduced
]

// postcss-prefix-custom-properties renames declarations and `var()`, not the
// name a style query reads: `@container style(--navbar-expanded: 1)` would go
// on asking for a property that is now called `--tblr-navbar-expanded` and
// never match. This renames the names inside `style(…)` by the same rules.
const STYLE_QUERY_NAME = /(style\(\s*)(--[\w-]+)/g

const isIgnoredName = (name: string): boolean => cssVarIgnore.some((pattern) => (pattern instanceof RegExp ? pattern.test(name) : pattern === name))

export const prefixStyleQueries = {
  postcssPlugin: 'tabler-prefix-style-queries',
  Once(root: Root) {
    root.walkAtRules('container', (rule) => {
      rule.params = rule.params.replace(STYLE_QUERY_NAME, (_, open: string, name: string) => (isIgnoredName(name) ? `${open}${name}` : `${open}--${cssVarPrefix}${name.slice(2)}`))
    })
  },
}

// A path to an scss entry, or scss source given inline (for a test fixture).
// `name` is the base name of the output files of an inline source.
export type StylesheetEntry = string | { source: string; name?: string }

export interface StylesheetOptions {
  // Directory the output file names are built from. The names end up in the
  // source maps and pick the banner, so the CLI passes its real output dir.
  outDir?: string
  // Also build a minified copy.
  minify?: boolean
  // Add the license comment.
  banner?: boolean
  // Add the `--tblr-` prefix to custom properties. On unless set to false,
  // which is for a stylesheet that inlines vendor css whose variables are set
  // at runtime (docs/scss/docs.scss).
  prefix?: boolean
}

export interface StylesheetOutput {
  file: string
  css: string
  map: string
}

export interface Stylesheet {
  expanded: StylesheetOutput
  min?: StylesheetOutput
  // cssnano warnings; empty without `minify`.
  warnings: string[]
}

const mapOptions = { inline: false, annotation: true, sourcesContent: true }

// postcss parks a comment trailing a declaration value in `raws.value.raw` and
// hands plugins the cleaned `value`, so any plugin that writes `decl.value`
// back drops the comment. Folding raw
// into value first costs nothing (it stringifies identically) and leaves the
// comment in the value proper, where postcss-value-parser round-trips it.
const inlineValueComments = {
  postcssPlugin: 'tabler-inline-value-comments',
  Once(root: Root) {
    root.walkDecls((decl) => {
      if (decl.raws.value) decl.value = decl.raws.value.raw
    })
  },
}

// Every cssnano transform that rewrites values, merges or reorders is off:
// only comments (except `/*! … */`), whitespace, empty rules and selector
// formatting are minified, so numbers keep their full precision and at-rules
// pass through untouched. A new cssnano default plugin has to be added here.
const minifierOptions: CssnanoOptions = {
  disable: [
    'calc',
    'colormin',
    'convertValues',
    'discardOverridden',
    'merge',
    'minifyFontValues',
    'minifyGradients',
    'minifyParams',
    'normalizeCharset',
    'normalizeDisplayValues',
    'normalizePositions',
    'normalizeRepeatStyle',
    'normalizeString',
    'normalizeTimingFunctions',
    'normalizeUnicode',
    'normalizeUrl',
    'orderedValues',
    'reduceInitial',
    'reduceTransforms',
    'uniqueSelectors',
  ],
}

const sassOptions = { loadPaths: ['node_modules'], style: 'expanded' as const }

function compileEntry(entry: StylesheetEntry): { name: string; css: string } {
  if (typeof entry === 'string') {
    return { name: basename(entry, '.scss'), css: compileSass(entry, sassOptions).css }
  }
  return { name: entry.name ?? 'stylesheet', css: compileSassString(entry.source, sassOptions).css }
}

// cssnano over one variant: x.css → x.min.css. The previous map is passed in,
// since the variant it belongs to is not on disk.
async function minify(input: StylesheetOutput, warnings: string[]): Promise<StylesheetOutput> {
  // cssnano is ESM-only and the CLI runs as CJS under tsx, hence the import().
  const { default: cssnano } = await import('cssnano')
  const file = input.file.replace(/\.css$/, '.min.css')
  const result = await postcss([cssnano(minifierOptions)]).process(input.css, {
    from: input.file,
    to: file,
    map: { ...mapOptions, prev: input.map },
  })
  for (const warning of result.warnings()) warnings.push(warning.toString())
  return { file, css: result.css, map: result.map.toString() }
}

export async function buildStylesheet(entry: StylesheetEntry, options: StylesheetOptions = {}): Promise<Stylesheet> {
  const { outDir = '', minify: withMinify = false, banner = false, prefix = true } = options
  const { name, css: compiled } = compileEntry(entry)
  const file = join(outDir, `${name}.css`)

  // The sass CLI ends its output files with a newline; the JS API's css string
  // does not. Keep the byte-identical CLI behavior (the annotation comment then
  // lands after a blank line, exactly like `postcss --replace` produced).
  const css = `${compiled}\n`
  // Banner goes in before postcss runs, so the map it generates already counts
  // the banner's lines (#2766).
  const input = banner ? addBanner(css, file) : css
  // Prefixing is its own pass, ahead of the one that generates the map:
  // postcss maps generated positions back to *its own input*, so renaming
  // inside the map-generating pass would leave every mapping — and the
  // embedded sourcesContent — describing css that no longer exists on disk.
  // legacyClasses rides along in this pass rather than its own: it only adds
  // selectors, so it needs to land before the map-generating pass. It runs on
  // the prefixed stylesheets only — the shipped Tabler css is what has to stay
  // backwards compatible, and `--no-prefix` is for a vendor-inlining sheet that
  // emits no responsive classes of ours.
  const { css: prefixed } = prefix ? await postcss([inlineValueComments, prefixCustomProperties({ prefix: cssVarPrefix, ignore: [...cssVarIgnore] }), prefixStyleQueries, legacyClasses()]).process(input, { from: file, to: file, map: false }) : { css: input }
  const base = await postcss([autoprefixer({ cascade: false })]).process(prefixed, {
    from: file,
    to: file,
    map: mapOptions,
  })

  const stylesheet: Stylesheet = { expanded: { file, css: base.css, map: base.map.toString() }, warnings: [] }

  if (withMinify) {
    stylesheet.min = await minify(stylesheet.expanded, stylesheet.warnings)
  }

  return stylesheet
}

// The scss files of a directory that each become one stylesheet.
export function isEntry(file: string): boolean {
  return file.endsWith('.scss') && !file.startsWith('_')
}
