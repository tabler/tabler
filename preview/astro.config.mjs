// @ts-check
import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import { satteri } from '@astrojs/markdown-satteri'
import beautify from 'js-beautify'
import { globSync, rmSync, statSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
// Imported statically: a dynamic import() inside the hook below would go through
// Vite's module runner, which is already closed by the time astro:build:done runs
// (the config is bundled by vite-node because it imports a .ts module).
import prettier from 'prettier'
import { copyAssets } from '../.build/copy-assets'

/** @param {string} p */
const path = (p) => fileURLToPath(new URL(p, import.meta.url))

/**
 * After build, format page HTML with prettier (users copy it 1:1).
 * The formatting itself happens in .build/prettify-html-worker.mjs — see there
 * for why it is worth spreading over threads.
 *
 * Skipped on Vercel branch previews (see skipPrettify below).
 * @returns {import('astro').AstroIntegration}
 */
function prettifyHtml() {
  return {
    name: 'prettify-html',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir)
        // dist/preview/ and dist/dist/ are copy-assets.mjs's copies of public/{preview,dist}
        // (demo css/js and @tabler/core's dist, including vendored libs) — not pages, and
        // some vendored libs ship their own malformed docs/*.html that trips the parser below.
        /** @param {string} file */
        const isVendorCopy = (file) => file.includes(`${outDir}preview/`) || file.includes(`${outDir}dist/`)
        const files = globSync(`${outDir}**/*.html`, { exclude: isVendorCopy })
        const firstFile = files[0]
        if (firstFile === undefined) return

        // Resolved once for the whole run: every page sits in the same directory
        // tree and no .prettierrc override matches *.html. The CLI pass this
        // replaced also needed --ignore-path devNull, because .gitignore and
        // .prettierignore both list "dist" (so normal lint/format passes skip build
        // output) and the CLI would have skipped the very directory it targeted.
        // format() reads no ignore files, so the workers need no such opt-out.
        const options = { ...(await prettier.resolveConfig(firstFile)), parser: 'html' }

        // Page sizes span two orders of magnitude, so an even split by file count
        // leaves one worker alone with the biggest page long after the others are
        // done. Dealing the size-ordered list round-robin evens the batches out.
        const workerCount = Math.min(availableParallelism(), 8, files.length)
        const ordered = files
          .map((file) => ({ file, size: statSync(file).size }))
          .sort((a, b) => b.size - a.size)
          .map(({ file }) => file)
        const batches = Array.from({ length: workerCount }, (_, worker) => ordered.filter((_, index) => index % workerCount === worker))

        await Promise.all(
          batches.map(
            (batch) =>
              new Promise((resolve, reject) => {
                const worker = new Worker(path('./.build/prettify-html-worker.mjs'), { workerData: { files: batch, options } })
                worker.on('error', reject)
                worker.on('exit', (code) => (code === 0 ? resolve(undefined) : reject(new Error(`prettify-html worker exited with code ${code}`))))
              }),
          ),
        )
        logger.info(`HTML formatted with prettier (${files.length} pages, ${workerCount} workers)`)
      },
    },
  }
}

/**
 * Playground pages (playground.astro, playground-*.astro) are local scratch
 * pages — gitignored, and dropped from the build so a local `astro build` or a
 * stray tracked copy never ships them. Runs before prettify-html (integration
 * order), so the pages are not formatted just to be deleted.
 * @returns {import('astro').AstroIntegration}
 */
function dropPlaygrounds() {
  return {
    name: 'drop-playgrounds',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir)
        const files = globSync([`${outDir}playground.html`, `${outDir}playground-*.html`])
        for (const file of files) rmSync(file)
        if (files.length > 0) logger.info(`Dropped ${files.length} playground page(s) from the build`)
      },
    },
  }
}

// Formatting ~160 pages is about a third of the build, and it only matters where
// the HTML is the product: the release package and the production site. A Vercel
// branch preview is there to be looked at in a browser, so it skips the pass.
// VERCEL_ENV is unset locally and in CI, where the pages are formatted as before.
const skipPrettify = process.env.VERCEL_ENV === 'preview'

// https://astro.build/config
export default defineConfig({
  // pages live at the package root (./pages) — all components/lib/data are
  // shared (see the @shared alias)
  srcDir: '.',
  server: {
    port: 3000,
    // bind on all interfaces so the dev server is reachable from Docker
    // port mappings and other devices on the local network
    host: true,
  },
  vite: {
    resolve: {
      alias: {
        // Demo data in shared/data (single source of truth).
        '@data': fileURLToPath(new URL('../shared/data', import.meta.url)),
        // Components/lib shared with docs.
        '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
        '@ui': fileURLToPath(new URL('../packages/astro/src/components', import.meta.url)),
        '@components': fileURLToPath(new URL('../shared/components', import.meta.url)),
      },
    },
  },
  build: {
    // Emit sign-in.html instead of sign-in/index.html (HTML is the product).
    format: 'file',
  },
  // Keep readable HTML; prettier formats after the build.
  compressHTML: false,
  integrations: [
    copyAssets({
      repo: path('..'),
      publicDir: path('./public'),
      copies: [
        {
          // @tabler/core dist (css/js/fonts/img/libs).
          // Fallback keeps current assets if core rebuilds dist mid-copy in turbo dev.
          from: path('./node_modules/@tabler/core/dist'),
          to: path('./public/dist'),
          label: '@tabler/core',
          allowDestinationFallback: true,
        },
        {
          // demo css built by this package's sass pipeline, from tmp-assets/
          // (the `css` and `watch:css` scripts both write there). Not dist/,
          // which is Astro's own build output — see copy-assets.ts — and not
          // public/, where copy-assets removes whatever is not in this manifest
          // on every restart: anything a watcher writes straight into public/
          // is lost, or worse, racing with the cleanup (#3006).
          from: path('./tmp-assets'),
          to: path('./public/preview'),
          label: '@tabler/preview',
        },
        {
          // static assets (photos, avatars, tracks, brand svgs...). The real source,
          // because preview/static is a symlink that may not survive deployment packaging.
          from: path('../shared/static'),
          to: path('./public/static'),
          label: 'shared assets',
        },
        // favicons (source assets of @tabler/preview)
        { from: path('./assets/favicon.ico'), to: path('./public/favicon.ico'), label: '@tabler/preview' },
        { from: path('./assets/favicon-dev.ico'), to: path('./public/favicon-dev.ico'), label: '@tabler/preview' },
      ],
      // Watch the real packages/core/dist, not the node_modules symlink the startup copy
      // reads from — same directory.
      syncDirs: [
        { from: path('../packages/core/dist'), to: path('./public/dist') },
        { from: path('./tmp-assets'), to: path('./public/preview') },
        { from: path('../shared/static'), to: path('./public/static') },
      ],
    }),
    mdx(),
    dropPlaygrounds(),
    ...(skipPrettify ? [] : [prettifyHtml()]),
  ],
  markdown: {
    // No typographic quote rewriting.
    processor: satteri({ features: { smartPunctuation: false } }),
    shikiConfig: {
      theme: 'github-dark',
      transformers: [
        {
          // Beautify html fences before highlighting.
          preprocess(code) {
            return this.options.lang === 'html' ? beautify.html(code, { indent_size: 2, wrap_line_length: 80 }) : code
          },
          // Keep shiki classes only (drop Astro's astro-code / data-language).
          pre(node) {
            node.properties.class = 'shiki github-dark'
            delete node.properties.dataLanguage
          },
        },
      ],
    },
  },
})
