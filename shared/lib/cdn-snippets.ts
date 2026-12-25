// The CDN tags the docs hand out, in one place: the page components render them, llms.ts
// re-renders them into the /llms.txt endpoints, the installation page drops them into a full HTML
// example, and the public agent skills quote them.
//
// A tag can only be made for a file the bundle manifest marks `cdn`, which is also the list
// `generate:sri` hashes. So a file cannot be handed out without an `integrity` value by accident.
import sriData from '../data/sri.json'
import { bundles } from './bundles'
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
}

export function createCdnSnippets({ cdnUrl, version, sri, files }: CdnSnippetsOptions) {
  const checked = (file: string): string => {
    if (!files.includes(file)) throw new Error(`${file} is not a CDN file of @tabler/core ${version}: mark its bundle \`cdn\` in packages/core/bundles.json and run \`pnpm run generate:sri\``)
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

  /** `<script>` for one bundle of the core package, by its name: `tabler`, `maps/world`. */
  const cdnScriptTag = (name: string, { defer = false }: { defer?: boolean } = {}): string => {
    const file = checked(`dist/js/${name}.min.js`)
    return `<script src="${cdnUrl}/${file}"${sriAttrs(file)}${defer ? ' defer' : ''}></script>`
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
    cdnMapJsTag: (): string => cdnScriptTag('tabler-map', { defer: true }),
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
})
