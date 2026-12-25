import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

export interface PurgeComponent {
  /** A word that turns the component on when a source file of the project holds it. */
  triggers: string[]
  /** The classes the component adds to the page at runtime. */
  classes: string[]
}

/** `dist/purge-manifest.json` of @tabler/core. */
export interface PurgeManifest {
  version: number
  /** State classes a script can put on any element. */
  states: string[]
  /** Stylesheets (bundle names) that are left untouched. */
  skip: string[]
  components: Record<string, PurgeComponent>
}

export interface CoreInstall {
  /** Real path of the package directory, symlinks resolved. */
  dir: string
  manifest: PurgeManifest
}

export const MANIFEST_VERSION = 1

/**
 * Finds the @tabler/core the project uses and reads its manifest. Returns a string that says
 * what is wrong when there is nothing to work with; the plugin then leaves the CSS as it is.
 */
export function findCore(root: string): CoreInstall | string {
  let packageFile: string
  try {
    packageFile = createRequire(join(root, 'package.json')).resolve('@tabler/core/package.json')
  } catch {
    return '@tabler/core is not installed in this project'
  }

  const dir = realpathSync(dirname(packageFile))
  const manifestFile = join(dir, 'dist/purge-manifest.json')
  if (!existsSync(manifestFile)) return 'this version of @tabler/core has no dist/purge-manifest.json, update it'

  let manifest: PurgeManifest
  try {
    manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as PurgeManifest
  } catch {
    return 'dist/purge-manifest.json of @tabler/core cannot be read, install the package again'
  }
  // valid JSON that is not a manifest (`null`, a list) is as unusable as a broken file
  if (typeof manifest !== 'object' || manifest === null) return 'dist/purge-manifest.json of @tabler/core is not a manifest, install the package again'
  if (manifest.version !== MANIFEST_VERSION) return `dist/purge-manifest.json has version ${manifest.version}, this plugin reads version ${MANIFEST_VERSION}; update @tabler/vite-plugin`
  return { dir, manifest }
}

/** The components whose trigger word is in the project, compared without case (`Modal`, `modal`). */
export function activeComponents(manifest: PurgeManifest, words: Set<string>, forced: string[] = []): string[] {
  const lower = new Set<string>()
  for (const word of words) lower.add(word.toLowerCase())
  return Object.entries(manifest.components)
    .filter(([name, component]) => forced.includes(name) || component.triggers.some((trigger) => lower.has(trigger.toLowerCase())))
    .map(([name]) => name)
}

/** `tabler.rtl.min.css` → `tabler`: the bundle name the manifest uses. */
export const bundleName = (file: string): string =>
  file
    .slice(file.lastIndexOf('/') + 1)
    .replace(/\.css$/, '')
    .replace(/\.min$/, '')
    .replace(/\.rtl$/, '')
