// Builds the docs search index with Pagefind (https://pagefind.app) once the
// static pages are written. The index is a set of static files under
// /pagefind/, made from the html of this very build, so it can never hold a
// page the deployment does not have (see DocsSearch.astro for the client).
// Only elements marked `data-pagefind-body` are indexed — see DocsLayout.astro —
// and code blocks are skipped.
import type { AstroIntegration } from 'astro'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { readdir, rm } from 'node:fs/promises'
import * as pagefind from 'pagefind'

export function pagefindIndex(): AstroIntegration {
  return {
    name: 'tabler-docs-pagefind',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const site = fileURLToPath(dir)
        // Code blocks are left out wherever they come from (markdown fences,
        // Example, CodeDocs): their text makes unreadable excerpts. Inline `code`
        // in the prose stays, so class names and attributes can still be found.
        const { index, errors } = await pagefind.createIndex({ excludeSelectors: ['pre'] })
        if (!index) throw new Error(`Pagefind could not start: ${errors.join(', ')}`)

        try {
          const added = await index.addDirectory({ path: site })
          if (added.errors.length > 0) throw new Error(`Pagefind could not index ${site}: ${added.errors.join(', ')}`)
          // A build with no indexed page would ship a search that finds nothing.
          if (!added.page_count) throw new Error(`Pagefind indexed no pages in ${site}; is \`data-pagefind-body\` still in DocsLayout.astro?`)

          const written = await index.writeFiles({ outputPath: join(site, 'pagefind') })
          if (written.errors.length > 0) throw new Error(`Pagefind could not write the index: ${written.errors.join(', ')}`)

          // Pagefind also writes its ready-made UIs; DocsSearch.astro has its own.
          const outputPath = join(site, 'pagefind')
          for (const file of await readdir(outputPath)) {
            if (/^pagefind-[a-z-]*ui\./.test(file)) await rm(join(outputPath, file))
          }

          logger.info(`indexed ${added.page_count} pages into ${written.outputPath}`)
        } finally {
          await pagefind.close()
        }
      },
    },
  }
}
