// Takes a full-page picture of every page of a built site, once per variant
// (desktop, desktop in dark mode, mobile), for `visual-diff.ts` to compare with
// the pictures of another build.
//
// The two builds only compare well when a page renders the same way twice, so
// everything that moves on its own is pinned: the clock, `Math.random`, chart
// and CSS animations, and requests to other hosts are refused. A page that
// still does not hold still is marked `unstable` in the manifest, and the diff
// reports it apart from the real changes.
//
// Pages come from the site's sitemap.xml.
//
// Run: pnpm run visual:capture preview/dist .cache/visual/head
//      pnpm run visual:capture preview/dist .cache/visual/head --only=buttons,cards
//      pnpm run visual:capture preview/dist .cache/visual/head --variant=mobile
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { chromium, type BrowserContext } from 'playwright'
import { PNG } from 'pngjs'
import { serve, sitemapPaths } from './static-server'
import { compareImages, NOISE_PIXELS, pictureName, type Manifest } from './visual-compare'

type Variant = { name: string; width: number; height: number; colorScheme: 'light' | 'dark' }

const VARIANTS: Variant[] = [
  { name: 'desktop', width: 1280, height: 800, colorScheme: 'light' },
  { name: 'desktop-dark', width: 1280, height: 800, colorScheme: 'dark' },
  { name: 'mobile', width: 390, height: 844, colorScheme: 'light' },
]

// The day every page believes it is. Calendars, date pickers and "2 hours ago"
// labels would otherwise differ between a cached base and a fresh head.
const NOW = new Date('2026-01-15T12:00:00Z')
// Chromium cannot paint a taller surface in one piece; the rest of a longer page is cut off.
const MAX_HEIGHT = 12_000
// Pictures taken until two in a row are the same.
const MAX_ATTEMPTS = 6
const SETTLE_MS = 250
// Chromium scales a photo down from whichever copy it decoded first, and that
// is a race: the same thumbnail can come out visibly different twice. Nearest
// neighbour always starts from the original. Photos look jagged, in both builds.
const STYLE = ':root, :root * { image-rendering: pixelated !important }'
const WORKERS = Number(process.env.VISUAL_WORKERS) || Math.min(8, availableParallelism())

// Runs before any script of the page, as plain JavaScript (a string, so no
// bundler helpers such as esbuild's __name leak into the browser).
const INIT = `(() => {
  let seed = 0x2f6e2b1
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  window.Apex = { chart: { animations: { enabled: false } } }
  // While it takes a full-page picture, Chromium can shrink the window to 1×1
  // for a moment. Menus and maps that follow the size of the page would lay
  // themselves out for that, so the page never hears of it.
  const shrunk = () => window.innerWidth <= 1
  window.addEventListener('resize', (event) => { if (shrunk()) event.stopImmediatePropagation() }, true)
  const Observer = window.ResizeObserver
  window.ResizeObserver = class extends Observer {
    constructor(callback) {
      super((entries, observer) => { if (!shrunk()) callback.call(observer, entries, observer) })
    }
  }
  // Typed.js types and deletes its strings in a loop that never comes to rest.
  // This stand-in writes the first string out and ignores the real library when it loads.
  class Typed {
    constructor(target, options) {
      const el = typeof target === 'string' ? document.querySelector(target) : target
      if (el && options && options.strings) el.textContent = options.strings[0]
    }
  }
  Object.defineProperty(window, 'Typed', { get: () => Typed, set() {} })
})()`

// Charts, the overflow menu and maps measure the page once, when their script
// runs. Whether the web fonts are there by then is a race, and the loser gets
// other chart ticks or a menu that does not fit. Page scripts are `defer`, so
// holding their response until the document is parsed and the fonts are loaded
// makes every page start from the same layout.
const FONTS_READY = `(async () => {
  // A stylesheet that is still loading has not registered its fonts yet.
  const pending = () => document.readyState === 'loading' || [...document.querySelectorAll('link[rel="stylesheet"]')].some((link) => !link.sheet)
  while (pending()) await new Promise((done) => setTimeout(done, 10))
  await Promise.allSettled([...document.fonts].map((font) => font.load()))
})()`
// The one script that blocks parsing; holding it would hold the document too.
const BLOCKING_SCRIPT = /\/tabler-theme(\.min)?\.js$/

// Lazy images outside the first screen would be missing from a full-page picture.
const LOAD_EVERYTHING = `(async () => {
  for (const img of document.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager'
  const pending = [...document.images].filter((img) => !img.complete).map((img) => new Promise((done) => {
    img.addEventListener('load', done, { once: true })
    img.addEventListener('error', done, { once: true })
  }))
  const timeout = new Promise((done) => setTimeout(done, 5000))
  await Promise.race([Promise.all([document.fonts.ready, ...pending]), timeout])
  return Math.ceil(document.documentElement.scrollHeight)
})()`

// Judged the way the diff judges: a photo scaled a shade differently must not
// mark the page as unstable, or a real change there would be waved through.
const samePicture = (a: Buffer, b: Buffer) => a.equals(b) || compareImages(PNG.sync.read(a), PNG.sync.read(b)).pixels <= NOISE_PIXELS

type Job = { path: string; variant: Variant }

const capture = async (context: BrowserContext, base: string, { path, variant }: Job): Promise<{ picture?: Buffer; unstable?: boolean; skipped?: string }> => {
  const page = await context.newPage()
  try {
    await page.goto(base + path, { waitUntil: 'load', timeout: 60_000 })
    // A page can send the browser off the site, like changelog.html does.
    if (!page.url().startsWith(base)) return { skipped: 'leaves the site' }
    const pageHeight = await page.evaluate<number>(LOAD_EVERYTHING)
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => undefined)
    const height = Math.min(Math.max(pageHeight, variant.height), MAX_HEIGHT)
    const shoot = () => page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: variant.width, height }, animations: 'disabled', caret: 'hide', style: STYLE, scale: 'css' })
    let picture = await shoot()
    for (let attempt = 1; attempt < MAX_ATTEMPTS; attempt++) {
      await page.waitForTimeout(SETTLE_MS)
      const next = await shoot()
      if (samePicture(picture, next)) return { picture }
      picture = next
    }
    return { picture, unstable: true }
  } finally {
    await page.close()
  }
}

const main = async () => {
  const args = process.argv.slice(2)
  const [distArg, outArg] = args.filter((a) => !a.startsWith('--'))
  const only = args
    .find((a) => a.startsWith('--only='))
    ?.slice('--only='.length)
    .split(',')
  const variantArg = args.find((a) => a.startsWith('--variant='))?.slice('--variant='.length)
  const variants = VARIANTS.filter(({ name }) => !variantArg || name === variantArg)
  if (!distArg || !outArg || variants.length === 0) {
    console.error(`Usage: tsx .build/visual-capture.ts <dist-dir> <out-dir> [--only=page,page] [--variant=${VARIANTS.map(({ name }) => name).join('|')}]`)
    process.exit(2)
  }
  const dist = resolve(distArg)
  const out = resolve(outArg)
  rmSync(out, { recursive: true, force: true })

  const { server, base } = await serve(dist)
  const paths = (await sitemapPaths(base, dist)).sort().filter((path) => !only || only.includes(pictureName(path)))
  const jobs: Job[] = paths.flatMap((path) => variants.map((variant) => ({ path, variant })))

  const browser = await chromium.launch()
  const contexts = new Map<string, BrowserContext>()
  for (const variant of variants) {
    const context = await browser.newContext({
      viewport: { width: variant.width, height: variant.height },
      colorScheme: variant.colorScheme,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      locale: 'en-US',
      timezoneId: 'UTC',
    })
    // The clock belongs to the context: set once here, it holds for every page.
    await context.clock.setFixedTime(NOW)
    await context.addInitScript(INIT)
    // Maps, embeds and remote images change without the repository changing.
    await context.route(
      (url) => /^https?:$/.test(url.protocol) && !url.href.startsWith(base),
      (route) => route.abort(),
    )
    await context.route(
      (url) => url.href.startsWith(base) && url.pathname.endsWith('.js') && !BLOCKING_SCRIPT.test(url.pathname),
      async (route) => {
        const ready = route.request().frame().evaluate(FONTS_READY)
        await Promise.race([ready, new Promise((done) => setTimeout(done, 5000))]).catch(() => undefined)
        await route.continue()
      },
    )
    contexts.set(variant.name, context)
  }

  const manifest: Manifest = { pictures: {}, skipped: {} }
  const failures: string[] = []
  let done = 0
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const file = `${job.variant.name}/${pictureName(job.path)}.png`
      try {
        const result = await capture(contexts.get(job.variant.name)!, base, job)
        if (result.picture) {
          mkdirSync(dirname(join(out, file)), { recursive: true })
          writeFileSync(join(out, file), result.picture)
          manifest.pictures[file] = { url: job.path, variant: job.variant.name, ...(result.unstable ? { unstable: true } : {}) }
        } else {
          manifest.skipped[file] = result.skipped ?? 'skipped'
        }
      } catch (e) {
        failures.push(`${file}: ${String(e).slice(0, 200)}`)
      }
      done++
      if (process.stdout.isTTY) process.stdout.write(`\r${done} pictures`)
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker))
  if (process.stdout.isTTY) process.stdout.write('\r')

  await browser.close()
  server.close()

  mkdirSync(out, { recursive: true })
  const sorted = (record: Record<string, unknown>) => Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(join(out, 'manifest.json'), JSON.stringify({ pictures: sorted(manifest.pictures), skipped: sorted(manifest.skipped) }, null, 2) + '\n')

  const unstable = Object.entries(manifest.pictures).filter(([, picture]) => picture.unstable)
  console.log(`${distArg}: ${Object.keys(manifest.pictures).length} pictures of ${paths.length} pages, ${unstable.length} unstable, ${Object.keys(manifest.skipped).length} skipped`)
  for (const [file] of unstable) console.log(`  ~ ${file}`)
  if (failures.length > 0) {
    for (const failure of failures) console.error(`  ✗ ${failure}`)
    process.exit(1)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
