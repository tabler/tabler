---
name: tabler-build-pipeline
description: >-
  Understand or repair the Tabler asset pipeline — `packages/core/dist`, `tmp-assets/`,
  the generated `public/` directories, the `copy-assets` Astro integration,
  `build-css.ts`, the vite/terser JS builds and the turbo dev graph. Use when
  assets are missing, stale, duplicated or growing between builds, when a
  watcher's output disappears after a restart, when a page 404s on
  `/dist/css/tabler.css`, and before editing anything under `.build/`, a
  package's asset manifest in `astro.config.mjs`, or the dev/build scripts.
metadata:
  internal: true
---

# The asset pipeline

Astro only renders pages. Every stylesheet, script, font and image on a page arrives through a separate pipeline, and almost every "weird assets" bug is a directory being written by the wrong step.

## 1. Who writes what

| Directory | Written by | Notes |
| --- | --- | --- |
| `packages/core/dist/` | `@tabler/core` (`css:dev`, `js:build`, `copy`) | the framework: css, js, fonts, img, vendored libs |
| `preview/tmp-assets/` | `preview` `assets` / `watch:css` (`build-css.ts` + vite/terser) | demo css/js, isolated from Astro's output |
| `docs/tmp-assets/css/` | `docs` `css` / `watch:css` (build-css, `--no-prefix`) | docs stylesheets |
| `<pkg>/public/` | **`copy-assets` only** | fully generated, brought in line with the manifest on every Astro start |
| `<pkg>/dist/` | `astro build` | the shipped site |

`public/`, `tmp-assets/` and `dist/` are all git-ignored per package. Never hand-edit a file in any of them, and never commit one.

## 2. `copy-assets` (`.build/copy-assets.ts`)

An Astro integration, configured per package in `astro.config.mjs`:

- On `astro:config:done` it makes `public/` an **exact copy** of the `copies` manifest (core dist, the package's `tmp-assets`, `shared/static`, favicons): files that are not in the manifest are removed, files whose size or mtime changed are copied, the rest is left alone. Running it twice must never accumulate content — that is why it removes everything it does not know.
- It is skipped when the Astro command is `sync`, so `astro check` (and CI's type-check job) does not need built workspace assets.
- In dev it watches `syncDirs` and copies changed files into `public/`, then sends one coalesced `full-reload` (250 ms window, `.map` files ride along with their source file).
- `allowDestinationFallback` keeps the existing copy when the source vanishes mid-copy — `@tabler/core` cleaning `dist/` while `turbo dev` starts the dependents.

The sync itself is the exported `syncPublicDir({ publicDir, copies }, logger)`: it returns the copied, removed and unchanged counts and needs no Astro. Change its rules together with a case in `.build/tests/copy-assets.test.ts`, which runs it against a temporary directory.

**Rule for watchers:** `copy-assets` is the only writer of `public/`. It removes every file it does not know at startup, and that cleanup can race a watcher that writes there directly — that was the `ENOENT` in #3006. Every watcher (preview's and docs' `watch:css`) writes into `tmp-assets/css`, and `copy-assets` syncs it into `public/` via `syncDirs`. Do the same for anything new.

## 3. Ordering

`turbo.json` encodes the graph: `@tabler/core#dev:prepare` → `@tabler/preview#dev:prepare` → the `dev` tasks (docs depends on both). `dev:prepare` is what guarantees `packages/core/dist` and `preview/tmp-assets` exist before a dependent package's `copy-assets` runs. If you add a package or an asset dependency, add the edge here too — inside a package, ordering comes from Astro's own lifecycle, not from a pre-script.

## 4. Traps already paid for

Do not undo these; each has a comment at the site:

- **Build output must not be an Astro output dir.** `preview/.build/vite.config.mts` writes to `tmp-assets/js`, not inside `dist/`: `astro build` copies `public/` into `dist/`, so an `outDir` under `dist/` gets re-seeded and re-copied, growing without bound across builds.
- **No leading-dot output path.** terser's CLI `--source-map` parser rejects a path segment starting with a dot (`.build/out/…`) with a bogus "not a supported option".
- **`copy-img` reads `packages/core/dist/css`.** It collects the `url(.../img/...)` references from the stylesheets `css` / `css:dev` has just written, so it must run after them (`build` and `dev:prepare` both order it that way). It does not compile Sass itself: that would repeat the slowest step of the build.
- **One thread per scss entry.** `build-css.ts` builds each entry in a worker thread and the main thread writes the results in entry order; a single-entry package (`preview`, `docs`) stays in one thread. Anything added to the pipeline has to work from the in-memory result, not from a file on disk.
- **One write per output file.** `stylesheet-pipeline.ts` runs sass + postcss + cssnano in-process and returns every variant in memory; `build-css.ts`, its CLI, writes each file once, fully processed, and skips writes when the content is unchanged, to keep watchers quiet. The checks and the scss tests call `buildStylesheet()` from the same module, so a test can assert on the rtl or minified css of a short fixture. Do not reintroduce a step that rewrites a finished file in place — that is what shifted every source-map mapping when the banner was added afterwards (#2766).
- **Two environment variables, two questions.** `NODE_ENV` answers "dev server or build?" — Vite forces it to `production` for every build, including branch previews, so it can only pick unminified assets and the dev favicon. `VERCEL_ENV` answers "which deployment?" — `production` on the main hosts, `preview` on branch deploys, unset locally — and is the only value that may open `robots.txt` or anything else that must stay off on a preview. Checking `NODE_ENV === 'preview'` is never true anywhere. Both are in `globalEnv` in `turbo.json`; a new variable read by a build must be added there or the cache ignores it.
- **Vendor copies are not pages.** `preview`'s `prettify-html` integration formats built HTML on `astro:build:done` but excludes `dist/preview/` and `dist/dist/`, which are asset copies and contain third-party HTML that breaks the parser.
- **Formatting is skipped on branch previews.** `prettify-html` is about a third of the preview build, so it is left out when `VERCEL_ENV === 'preview'`. Local builds, CI, the release package and the production site still format every page — do not rely on formatted HTML in anything that runs on a branch deploy.
- **Docs needs preview's assets, not its pages.** `@tabler/docs#build` depends on `@tabler/core#build` and `@tabler/preview#assets` (the `tmp-assets/` css), not on `@tabler/preview#build`, so a docs deploy never builds the 150+ demo pages. `@tabler/preview#build` depends on the same `assets` task and is `astro build` alone — it must not rebuild or delete `tmp-assets/`, because the docs build may be copying from it at the same moment. Outside turbo, run `pnpm --dir preview run assets` before `pnpm --dir preview run build`, or the demo css is stale or missing.

## 5. Diagnosing

Work down this list; each step is cheap:

1. **404 on `/dist/css/tabler.css` or `/preview/css/demo.css`** — the source was never built. `pnpm --dir core run dev:prepare`, then `pnpm --dir preview run dev:prepare`.
2. **Assets vanished after restarting dev** — something wrote into `public/` that `copy-assets` does not know about; it was removed at startup. Add it to the manifest, or write it into `tmp-assets` instead.
3. **CSS/JS edits do not appear** — the watcher is not running (started `astro dev` alone instead of the package's `dev` script), or its output dir is not in `syncDirs`.
4. **Stale content that survives a rebuild** — `pnpm --dir <pkg> run clean`, then `dev:prepare`.
5. **`dist/` grows between identical builds** — an output dir is nested inside another copy step (see the first trap).
6. **CI type-check fails on missing assets** — something made `copy-assets` run for the `sync` command; keep the early return.

Read the dev server's own log first: `copy-assets` logs `public/ synced from workspace assets` with the copied, removed and unchanged counts, each fallback warning, and every reload with the file that caused it.

## 6. When you change the pipeline

- Verify **both** paths: `pnpm --dir <pkg> run dev` and a clean `pnpm --dir <pkg> run build`.
- Verify **both** packages when the change is in `.build/` — preview and docs share those files, with different manifests.
- Run the build twice in a row and compare `du -sh <pkg>/dist` — equal sizes are the accumulation check.
- Confirm `git status` stays clean: nothing generated may become tracked.
- Do not start a build while a dev server is running (`tabler-astro-dev` skill).

## 7. Checklist

- [ ] Nothing writes into `public/` except `copy-assets`
- [ ] `pnpm run test:build` passes after a change to `.build/baseline.ts`, `.build/compat-surface.ts`, `.build/class-reference.ts`, `syncPublicDir` or `packages/core/bundles.json`
- [ ] New generated output lands in `tmp-assets/`, and is listed in the package's `copies` (and `syncDirs` when it changes during dev)
- [ ] Cross-package ordering added to `turbo.json` if a new dependency appeared
- [ ] Dev and clean build both verified, build run twice with stable output size
- [ ] `git status` clean; `pnpm run type-check` clean without prebuilt assets
