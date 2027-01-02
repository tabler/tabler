// The CDN tags the docs hand out, in one place: the page components render them, llms.ts
// re-renders them into the /llms.txt endpoints, the installation page drops them into a full HTML
// example, and the public agent skills quote them.
//
// A tag can only be made for a file the bundle manifest marks `cdn`, which is also the list
// `generate:sri` hashes. So a file cannot be handed out without an `integrity` value by accident.
import sriData from '../data/sri.json'
import { bundles, type JsBundleKind } from './bundles'
import { site } from './site'

export interface SriData {
  version: string
  files: Record<string, string>
}

export interface CdnSnippetsOptions {
  /** Base url of the package on the CDN, without a trailing slash. */
  cdnUrl: string
  /** The version the tags point at. */
  version: string
  /** The hashes from shared/data/sri.json. */
  sri: SriData
  /** The files that may be handed out: `bundles.cdnFiles(version)`. */
  files: string[]
  /** The kind of a JavaScript bundle, by its name: `bundles.jsBundle(name).kind`. */
  kindOf: (name: string) => JsBundleKind
}

export function createCdnSnippets({ cdnUrl, version, sri, files, kindOf }: CdnSnippetsOptions) {
  const checked = (file: string): string => {
    if (!files.includes(file)) throw new Error(`${file} is not a CDN file of @tabler/core ${version}: mark its bundle \`cdn\` in core/bundles.json and run \`pnpm run generate:sri\``)
    return file
  }

  /**
   * `integrity` and `crossorigin` for a file of the published core package, so the browser can
   * verify what the CDN sent. The hashes come from `pnpm run generate:sri`; until that runs for
   * the current version the tags are rendered without them, rather than with a hash that would
   * make the browser block the file.
   */
  const sriAttrs = (file: string): string => {
    const hash = sri.version === version ? sri.files[file] : undefined

    return hash ? ` integrity="${hash}" crossorigin="anonymous"` : ''
  }

  /** `<link>` for one stylesheet of the core package, by its name: `tabler`, `tabler-flags`. */
  const cdnLinkTag = (name: string): string => {
    const file = checked(`dist/css/${name}.min.css`)
    return `<link rel="stylesheet" href="${cdnUrl}/${file}"${sriAttrs(file)} />`
  }

  /**
   * `<script>` for one bundle of the core package, by its name: `tabler`, `maps/world`. Every
   * bundle is an ES module, and the tag follows its kind in core/bundles.json:
   * - `main`, `addon`: `type="module"`. Modules run in document order after parsing, so an add-on
   *   placed after tabler.js runs after it without `defer`.
   * - `standalone`: a classic script. tabler-theme.js has no imports or exports and has to run
   *   before the first paint, which a module, always deferred, would not.
   * - `map`: a map file only exports its data, so an inline module imports it and adds it to the
   *   `tablerVectorMaps` global the vector map reads. An `import` cannot carry `integrity`, so a
   *   `modulepreload` link in front of it does: the browser fetches and verifies the file there,
   *   and the `import` of the same url gets that module, or fails when the hash did not match.
   */
  const cdnScriptTag = (name: string): string => {
    const file = checked(`dist/js/${name}.min.js`)
    const url = `${cdnUrl}/${file}`
    const kind = kindOf(name)
    if (kind === 'map') {
      const integrity = sriAttrs(file)
      const preload = integrity ? `<link rel="modulepreload" href="${url}"${integrity} />\n` : ''
      return `${preload}<script type="module">import * as maps from '${url}'; Object.assign((window.tablerVectorMaps ??= {}), maps);</script>`
    }
    return `<script${kind === 'standalone' ? '' : ' type="module"'} src="${url}"${sriAttrs(file)}></script>`
  }

  const cdnCssTag = (): string => cdnLinkTag('tabler')
  const cdnJsTag = (): string => cdnScriptTag('tabler')

  return {
    cdnScriptTag,
    /** `<link>` for the core stylesheet. */
    cdnCssTag,
    /** `<script>` for the core bundle. */
    cdnJsTag,
    /** `<script>` for the color mode script, as shown on the Color modes page. */
    cdnThemeJsTag: (): string => cdnScriptTag('tabler-theme'),
    /** `<script>` for the map add-on, as shown on the Map page. Loaded after the core bundle. */
    cdnMapJsTag: (): string => cdnScriptTag('tabler-map'),
    /** Both core tags, as shown by `<CdnImportPackage />`. */
    cdnPackageSnippet: (): string => `${cdnCssTag()}\n${cdnJsTag()}`,
    /** `<link>` per plugin stylesheet, as shown by `<CdnImportPlugin />`. */
    cdnPluginSnippet: (plugins: string[]): string => plugins.map((plugin) => cdnLinkTag(`tabler-${plugin}`)).join('\n'),
  }
}

export const { cdnScriptTag, cdnCssTag, cdnJsTag, cdnThemeJsTag, cdnMapJsTag, cdnPackageSnippet, cdnPluginSnippet } = createCdnSnippets({
  cdnUrl: site.cdnUrl,
  version: site.version,
  sri: sriData,
  files: bundles.cdnFiles(site.version),
  kindOf: (name) => bundles.jsBundle(name).kind,
})
