#!/usr/bin/env node
// Writes core/dist/purge-manifest.json, the file @tabler/vite-plugin reads to know which classes
// the JavaScript of a component adds at runtime. A purge that only sees the markup of a project
// removes `.modal-backdrop`, `.collapsing` or `.tooltip-inner`, because no template holds them.
//
// The classes are not listed by hand: every component file under core/js/src is scanned for the
// words in its string literals, and a word that is also a class in the built CSS is kept. So is
// every class that starts with the name of the component, because many are put together at
// runtime (`${NAME}-panel`, `bs-${NAME}-hoverable`). A component brings the classes of the files
// it imports with it (a modal needs the backdrop, a popover is a tooltip).
//
//      tsx ../.build/purge-manifest.ts            (from core/, after the CSS is built)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import ts from 'typescript'

export interface PurgeComponent {
  /** A word that turns the component on when a source file of the project holds it. */
  triggers: string[]
  /** The classes the component adds to the page at runtime. */
  classes: string[]
}

export interface PurgeManifest {
  version: 1
  /** State classes a script can put on any element; they never keep a rule on their own. */
  states: string[]
  /** Stylesheets (bundle names) the plugin leaves untouched. */
  skip: string[]
  components: Record<string, PurgeComponent>
}

/**
 * Classes that a script sets on elements written by the project (`.dropdown-menu.show`,
 * `.nav-link.active`). They count as always present: the rest of the selector decides.
 */
export const STATE_CLASSES = ['active', 'collapsed', 'disabled', 'fade', 'focus', 'hiding', 'hover', 'paused', 'selected', 'show', 'showing', 'visible']

/** tabler-vendors styles the markup of third-party libraries, which no file of ours describes. */
export const SKIPPED_BUNDLES = ['tabler-vendors']

/** Files that are not a component but add classes: the name of the component and its triggers. */
const EXTRA_COMPONENTS: Record<string, { name: string; triggers: string[] }> = {
  'sidebar.ts': { name: 'sidebar', triggers: ['navbar-vertical'] },
}

/** Files that hold no class of their own, or hold a list of tag names (the sanitizer). Paths from core/js/src. */
const IGNORED_FILES = /^bootstrap\/(base-component|types|dom\/[\w-]+|util\/(index|config|sanitizer|component-functions))\.ts$/

/** Every class name used in a selector of the stylesheet. */
export function cssClasses(css: string): Set<string> {
  const classes = new Set<string>()
  postcss.parse(css).walkRules((rule) => {
    for (const match of rule.selector.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.add(match[1])
  })
  return classes
}

/**
 * The words inside the string literals of a source file. The file is parsed by TypeScript, so a
 * comment marker inside a string, a quote inside a comment and a template inside a template are
 * all read as what they are. The expressions of a template are code, not text: only the strings
 * inside them count.
 */
export function literalWords(source: string): Set<string> {
  const words = new Set<string>()
  const visit = (node: ts.Node): void => {
    // the pieces of a template with expressions: `a ${x} b ${y} c` is a head, a middle and a tail
    const text = ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) ? node.text : ''
    for (const word of text.match(/[A-Za-z0-9_-]+/g) ?? []) words.add(word)
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile('source.ts', source, ts.ScriptTarget.Latest, false))
  return words
}

const componentName = (source: string): string | undefined => /^const NAME = '([^']+)'/m.exec(source)?.[1]

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

/** Attributes many components share: they say nothing about which one is on the page. */
const GENERIC_ATTRIBUTES = new Set(['data-value', ...['target', 'value'].flatMap((key) => [`data-bs-${key}`, `data-tblr-${key}`])])

/** Both spellings of a data attribute a project can write (`Manipulator.dataSelector`). */
const dataAttributes = (key: string): string[] => [`data-bs-${key}`, `data-tblr-${key}`]

/**
 * The words in the markup of a project that start a component: the value of `data-bs-toggle`
 * it registers for, or the data attribute it looks up when it has no toggle value.
 */
export function markupTriggers(source: string): string[] {
  const triggers: string[] = []
  const dataName = /^const DATA_NAME = '([^']+)'/m.exec(source)?.[1]
  if (dataName) triggers.push(dataName, ...dataAttributes(dataName))
  for (const [, key, value] of source.matchAll(/dataSelector\('([^']+)'(?:,\s*'([^']+)')?\)/g)) {
    if (key === 'toggle' && value) triggers.push(value)
    else if (key !== 'toggle' && key !== 'dismiss') triggers.push(...dataAttributes(key))
  }
  // an attribute can be put together from another constant: `data-${NAME}`
  const constants = new Map([...source.matchAll(/^const (\w+) = '([^']*)'/gm)].map(([, name, value]) => [name, value]))
  for (const [, text] of source.matchAll(/^const \w*ATTRIBUTE\w* = ['`]([^'`\n]+)['`]/gm)) {
    const attribute = text.replace(/\$\{(\w+)\}/g, (expression, name: string) => constants.get(name) ?? expression)
    if (/^data-[\w-]+$/.test(attribute)) triggers.push(attribute)
  }
  return triggers.filter((trigger) => !GENERIC_ATTRIBUTES.has(trigger))
}

function relativeImports(source: string): string[] {
  return [...source.matchAll(/from '(\.[^']+)'/g)].map((match) => match[1])
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts') ? [path] : []
  })
}

/**
 * Builds the manifest from the component sources in `srcDir` and the classes of the built CSS.
 * `bootstrap.ts` only re-exports the components, so it is neither a component nor followed.
 */
export function buildManifest(srcDir: string, classes: Set<string>): PurgeManifest {
  const files = sourceFiles(srcDir)
  const sources = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]))
  const barrel = join(srcDir, 'bootstrap.ts')

  const resolveImport = (from: string, path: string): string | undefined => {
    const base = resolve(dirname(from), path.replace(/\.js$/, ''))
    return [`${base}.ts`, join(base, 'index.ts')].find((file) => sources.has(file) && file !== barrel && !IGNORED_FILES.test(relative(srcDir, file)))
  }

  /** The names a file goes by: its NAME, its DATA_NAME and its file name. */
  const roots = (file: string, source: string): string[] => {
    const names = [componentName(source), /^const DATA_NAME = '([^']+)'/m.exec(source)?.[1], relative(srcDir, file).replace(/^.*\//, '').replace(/\.ts$/, '')]
    return [...new Set(names.filter((name) => name !== undefined).map(kebab))]
  }

  /** The classes named after a file: `modal-*` for the modal, and `bs-tooltip-*` for the tooltip. */
  const ownClasses = (file: string, source: string): string[] => {
    if (!componentName(source)) return []
    const prefixes = roots(file, source).flatMap((root) => [`${root}-`, `bs-${root}-`])
    return [...classes].filter((className) => prefixes.some((prefix) => className.startsWith(prefix)))
  }

  /** The class words of a file and of everything it imports. */
  const collect = (file: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(file)) return new Set()
    seen.add(file)
    const source = sources.get(file) ?? ''
    const words = literalWords(source)
    for (const className of ownClasses(file, source)) words.add(className)
    for (const path of relativeImports(source)) {
      const target = resolveImport(file, path)
      if (target) for (const word of collect(target, seen)) words.add(word)
    }
    return words
  }

  const states = new Set(STATE_CLASSES)
  const components: Record<string, PurgeComponent> = {}

  for (const file of [...files].sort()) {
    const path = relative(srcDir, file)
    if (path.startsWith('bootstrap/util/') || path.startsWith('util/')) continue
    const extra = EXTRA_COMPONENTS[path]
    const name = extra?.name ?? componentName(sources.get(file) ?? '')
    if (!name) continue

    const id = kebab(name)
    const basename = path.replace(/^bootstrap\//, '').replace(/\.ts$/, '')
    // The name alone covers a script that imports the class (`new NumberInput()`), compared without case
    const triggers = new Set(extra?.triggers ?? [id, basename, basename.replaceAll('-', ''), ...dataAttributes(id), ...markupTriggers(sources.get(file) ?? '')])
    const found = [...collect(file)].filter((word) => classes.has(word) && !states.has(word))
    if (found.length === 0) continue

    // Two files can describe one component (`bootstrap/tooltip.ts` and its wrapper): merge them.
    const previous = components[id]
    components[id] = {
      triggers: [...new Set([...(previous?.triggers ?? []), ...triggers])].sort(),
      classes: [...new Set([...(previous?.classes ?? []), ...found])].sort(),
    }
  }

  return {
    version: 1,
    states: STATE_CLASSES.filter((name) => classes.has(name)),
    skip: SKIPPED_BUNDLES,
    components: Object.fromEntries(Object.entries(components).sort(([a], [b]) => a.localeCompare(b))),
  }
}

function main(): void {
  const coreDir = join(dirname(fileURLToPath(import.meta.url)), '../core')
  const cssFile = join(coreDir, 'dist/css/tabler.css')
  if (!existsSync(cssFile)) {
    console.error(`purge-manifest: ${relative(process.cwd(), cssFile)} is missing, build the CSS first`)
    process.exit(1)
  }

  const manifest = buildManifest(join(coreDir, 'js/src'), cssClasses(readFileSync(cssFile, 'utf8')))
  const outFile = join(coreDir, 'dist/purge-manifest.json')
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`purge-manifest: ${Object.keys(manifest.components).length} components written to ${relative(process.cwd(), outFile)}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
