// Compares the pictures `visual-capture.ts` took of two builds and writes a
// report: `index.html` with the base, the pull request and the difference side
// by side for every changed picture, `summary.md` for the job summary and
// `result.json` for anything that wants the numbers. Next to the report goes
// `<report-dir>-preview.html`, one small file with the biggest changes cut down
// to the part that changed.
//
// A change is not a failure: only a person can tell a regression from the
// intended result of the pull request. Pass --fail-on-change to exit with 1
// when a picture changed, was added or was removed.
//
// Run: pnpm run visual:diff .cache/visual/base .cache/visual/head .cache/visual/report
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { PNG } from 'pngjs'
import { collectChanges, compareImages, countByStatus, crop, cropToChanges, NOISE_PIXELS, renderPreview, renderReport, renderSummary, sortChanges, type Box, type Image, type Manifest } from './visual-compare'

// The preview has to stay small enough to open in a browser tab.
const PREVIEW_LIMIT = 40

const encode = (image: Image): Buffer => {
  const png = new PNG({ width: image.width, height: image.height })
  png.data.set(image.data)
  return PNG.sync.write(png)
}

const readManifest = (dir: string): Manifest => {
  const file = join(dir, 'manifest.json')
  if (!existsSync(file)) {
    console.error(`No manifest.json in ${dir} — run visual-capture.ts into it first.`)
    process.exit(2)
  }
  return JSON.parse(readFileSync(file, 'utf8')) as Manifest
}

const main = () => {
  const args = process.argv.slice(2)
  const [baseArg, headArg, reportArg] = args.filter((a) => !a.startsWith('--'))
  if (!baseArg || !headArg || !reportArg) {
    console.error('Usage: tsx .build/visual-diff.ts <base-dir> <head-dir> <report-dir> [--fail-on-change]')
    process.exit(2)
  }
  const [baseDir, headDir, reportDir] = [baseArg, headArg, reportArg].map((dir) => resolve(dir))
  rmSync(reportDir, { recursive: true, force: true })
  mkdirSync(reportDir, { recursive: true })

  const write = (folder: string, file: string, data: Buffer) => {
    const target = join(reportDir, folder, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, data)
  }
  const copy = (from: string, folder: string, file: string) => {
    const target = join(reportDir, folder, file)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(join(from, file), target)
  }

  // the part of each changed picture the preview shows
  const boxes = new Map<string, Box>()
  const result = collectChanges(readManifest(baseDir), readManifest(headDir), (file) => {
    const before = readFileSync(join(baseDir, file))
    const after = readFileSync(join(headDir, file))
    // The same bytes are the same picture; most pages take this way out.
    if (before.equals(after)) return null
    const base = PNG.sync.read(before)
    const head = PNG.sync.read(after)
    const { pixels, diff } = compareImages(base, head)
    if (pixels <= NOISE_PIXELS) return null
    write('diff', file, encode(diff))
    boxes.set(file, cropToChanges(diff))
    const resized = base.width !== head.width || base.height !== head.height ? `${base.width}×${base.height} → ${head.width}×${head.height}` : undefined
    return { pixels, ratio: pixels / (diff.width * diff.height), ...(resized ? { resized } : {}) }
  })

  for (const change of result.changes) {
    if (change.status !== 'added') copy(baseDir, 'base', change.file)
    if (change.status !== 'removed') copy(headDir, 'head', change.file)
  }
  writeFileSync(join(reportDir, 'index.html'), renderReport(result))
  const top = { x: 0, y: 0, width: 800, height: 600 }
  const preview = renderPreview(result, sortChanges(result.changes).slice(0, PREVIEW_LIMIT), (folder, file) => {
    const part = crop(PNG.sync.read(readFileSync(join(reportDir, folder, file))), boxes.get(file) ?? top)
    return part && `data:image/png;base64,${encode(part).toString('base64')}`
  })
  writeFileSync(`${reportDir}-preview.html`, preview)
  writeFileSync(join(reportDir, 'summary.md'), renderSummary(result))
  writeFileSync(join(reportDir, 'result.json'), JSON.stringify({ compared: result.compared, ...countByStatus(result.changes), changes: result.changes }, null, 2) + '\n')

  process.stdout.write(renderSummary(result, Infinity))
  const counts = countByStatus(result.changes)
  if (args.includes('--fail-on-change') && counts.changed + counts.added + counts.removed > 0) process.exit(1)
}

main()
