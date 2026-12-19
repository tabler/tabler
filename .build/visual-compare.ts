// The logic of the visual tests that needs no browser and no disk: naming the
// pictures, comparing two of them, sorting the outcome into changes, and
// writing the summary and the report. `visual-capture.ts` and `visual-diff.ts`
// do the input and output around it.
import pixelmatch from 'pixelmatch'

export type Manifest = {
  // keyed by the picture's file name, `<variant>/<page>.png`
  pictures: Record<string, { url: string; variant: string; unstable?: true }>
  // pictures that were not taken, with the reason
  skipped: Record<string, string>
}

export type Image = { width: number; height: number; data: Uint8Array }

export type Status = 'changed' | 'added' | 'removed' | 'unstable'

export type Change = {
  file: string
  page: string
  variant: string
  status: Status
  // pixels that differ, and their share of the picture (0–1); only for two pictures that were compared
  pixels?: number
  ratio?: number
  // set when the page changed size, as `1280×900 → 1280×940`
  resized?: string
}

export type Result = { compared: number; changes: Change[] }

// Two runs of the same build still differ by a few levels (of 255) here and
// there, mostly where Chromium scales a photo. 0.03 lets a grey drift by 7 levels and reports it from 8 on; the
// pixelmatch default of 0.1 would stay silent up to 26, which hides a
// background or a border that moved by a whole step of the palette.
export const COLOR_THRESHOLD = 0.03
// What is left above the threshold: a stray pixel or two. A real change, even a
// border that turns a tone darker, touches far more than this.
export const NOISE_PIXELS = 10

// `/` → `index`, `/cards.html` → `cards`, `/a/b.html` → `a__b`
export const pictureName = (path: string): string =>
  path
    .replace(/^\//, '')
    .replace(/\/$/, '/index')
    .replace(/\.html$/, '')
    .replaceAll('/', '__') || 'index'

// A picture on a transparent canvas of the given size, anchored top left.
const pad = (image: Image, width: number, height: number): Uint8Array => {
  if (image.width === width && image.height === height) return image.data
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < image.height; y++) data.set(image.data.subarray(y * image.width * 4, (y + 1) * image.width * 4), y * width * 4)
  return data
}

// Compares two pictures of any size. The smaller one is padded, so everything a
// page gained or lost in height counts as changed.
export const compareImages = (base: Image, head: Image): { pixels: number; diff: Image } => {
  const width = Math.max(base.width, head.width)
  const height = Math.max(base.height, head.height)
  const data = new Uint8Array(width * height * 4)
  // Both pictures come from the same browser on the same machine, so anti-aliasing
  // is not noise here: a glyph that moves by a fraction of a pixel is a change.
  const pixels = pixelmatch(pad(base, width, height), pad(head, width, height), data, width, height, { threshold: COLOR_THRESHOLD, includeAA: true })
  return { pixels, diff: { width, height, data } }
}

export type Box = { x: number; y: number; width: number; height: number }

const CROP: Pick<Box, 'width' | 'height'> = { width: 800, height: 600 }
const CELL = 50

// The part of a diff worth showing: the window of at most 800×600 that holds
// the most changed pixels. `diff` is what `compareImages` painted, where a
// changed pixel is pure red and the rest is grey.
export const cropToChanges = (diff: Image): Box => {
  const width = Math.min(diff.width, CROP.width)
  const height = Math.min(diff.height, CROP.height)
  const columns = Math.ceil(diff.width / CELL)
  const rows = Math.ceil(diff.height / CELL)
  // sums[r][c]: changed pixels in all the cells above and to the left
  const sums = Array.from({ length: rows + 1 }, () => new Float64Array(columns + 1))
  for (let y = 0; y < diff.height; y++) {
    for (let x = 0; x < diff.width; x++) {
      const i = (y * diff.width + x) * 4
      if (diff.data[i] === 255 && diff.data[i + 1] === 0 && diff.data[i + 2] === 0) sums[Math.floor(y / CELL) + 1][Math.floor(x / CELL) + 1]++
    }
  }
  for (let r = 1; r <= rows; r++) for (let c = 1; c <= columns; c++) sums[r][c] += sums[r - 1][c] + sums[r][c - 1] - sums[r - 1][c - 1]

  const across = Math.min(columns, Math.ceil(width / CELL))
  const down = Math.min(rows, Math.ceil(height / CELL))
  let best = { count: -1, first: 0, last: 0, left: 0, right: 0 }
  for (let r = 0; r + down <= rows; r++) {
    for (let c = 0; c + across <= columns; c++) {
      const count = sums[r + down][c + across] - sums[r][c + across] - sums[r + down][c] + sums[r][c]
      if (count > best.count) best = { count, first: r, last: r, left: c, right: c }
      // Windows that hold the same pixels form a run; its middle centres the change.
      else if (count === best.count && c === best.left) best.last = r
      else if (count === best.count && r === best.first) best.right = c
    }
  }
  const x = Math.round(((best.left + best.right) / 2) * CELL)
  const y = Math.round(((best.first + best.last) / 2) * CELL)
  return { x: Math.min(x, diff.width - width), y: Math.min(y, diff.height - height), width, height }
}

// Cuts a box out of a picture. A box that reaches past the edge is trimmed, and
// one that starts past it (the page got shorter) leaves nothing.
export const crop = (image: Image, box: Box): Image | null => {
  const width = Math.min(box.width, image.width - box.x)
  const height = Math.min(box.height, image.height - box.y)
  if (width <= 0 || height <= 0) return null
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const start = ((box.y + y) * image.width + box.x) * 4
    data.set(image.data.subarray(start, start + width * 4), y * width * 4)
  }
  return { width, height, data }
}

// Sorts every picture of the two builds into a change or into nothing. `differ`
// is called for a picture both builds have, and returns null when the two are
// the same.
export const collectChanges = (base: Manifest, head: Manifest, differ: (file: string) => { pixels: number; ratio: number; resized?: string } | null): Result => {
  const changes: Change[] = []
  const files = [...new Set([...Object.keys(base.pictures), ...Object.keys(head.pictures)])].sort()
  for (const file of files) {
    const before = base.pictures[file]
    const after = head.pictures[file]
    const { url, variant } = after ?? before
    const entry = { file, page: pictureName(url), variant }
    if (!before) changes.push({ ...entry, status: 'added' })
    else if (!after) changes.push({ ...entry, status: 'removed' })
    else {
      const difference = differ(file)
      // A page that did not hold still in either build cannot tell a change from its own noise.
      if (difference) changes.push({ ...entry, status: before.unstable || after.unstable ? 'unstable' : 'changed', ...difference })
    }
  }
  return { compared: files.length, changes }
}

const ORDER: Status[] = ['changed', 'added', 'removed', 'unstable']
const LABEL: Record<Status, string> = { changed: 'changed', added: 'added', removed: 'removed', unstable: 'unstable' }

export const countByStatus = (changes: Change[]): Record<Status, number> => {
  const counts: Record<Status, number> = { changed: 0, added: 0, removed: 0, unstable: 0 }
  for (const change of changes) counts[change.status]++
  return counts
}

const percent = (ratio: number): string => (ratio < 0.0001 ? '<0.01%' : `${(ratio * 100).toFixed(2)}%`)

const describe = (change: Change): string => {
  if (change.status === 'added' || change.status === 'removed') return LABEL[change.status]
  const parts = [`${percent(change.ratio ?? 0)} of the picture`]
  if (change.resized) parts.push(change.resized)
  if (change.status === 'unstable') parts.push('page did not hold still')
  return parts.join(', ')
}

const headline = (result: Result): string => {
  const counts = countByStatus(result.changes)
  const parts = ORDER.filter((status) => counts[status] > 0).map((status) => `${counts[status]} ${LABEL[status]}`)
  return parts.length > 0 ? `${parts.join(', ')} — ${result.compared} pictures compared` : `No visual changes in ${result.compared} pictures`
}

export const sortChanges = (changes: Change[]): Change[] => [...changes].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (b.ratio ?? 0) - (a.ratio ?? 0) || a.file.localeCompare(b.file))

// The Markdown shown in the job summary: one row per changed picture, capped so
// a change to a shared component does not print five hundred of them.
export const renderSummary = (result: Result, limit = 40): string => {
  const lines = ['## Visual changes', '', `${headline(result)}.`]
  const changes = sortChanges(result.changes)
  if (changes.length > 0) {
    lines.push('', '| Page | Variant | Change |', '| --- | --- | --- |')
    for (const change of changes.slice(0, limit)) lines.push(`| \`${change.page}\` | ${change.variant} | ${describe(change)} |`)
    if (changes.length > limit) lines.push('', `…and ${changes.length - limit} more in the report.`)
  }
  return lines.join('\n') + '\n'
}

const escapeHtml = (text: string): string => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)

type Folder = 'base' | 'head' | 'diff'

// The page both reports share. `source` gives the address of a picture, or null
// when there is none to show; `note` is a line under the headline.
const renderPage = (result: Result, changes: Change[], source: (folder: Folder, file: string) => string | null, note?: string): string => {
  const figure = (folder: Folder, file: string, caption: string) => {
    const src = source(folder, file)
    if (!src) return `<figure><figcaption>${caption}</figcaption>Nothing here</figure>`
    const img = `<img loading="lazy" src="${escapeHtml(src)}" alt="${caption}">`
    // A browser refuses to open a data: address as a page.
    return `<figure><figcaption>${caption}</figcaption>${src.startsWith('data:') ? img : `<a href="${escapeHtml(src)}">${img}</a>`}</figure>`
  }
  const sections = changes.map((change) => {
    const figures = [change.status !== 'added' && figure('base', change.file, 'Base'), change.status !== 'removed' && figure('head', change.file, 'Pull request'), change.pixels !== undefined && figure('diff', change.file, 'Difference')].filter(Boolean)
    return `<section class="${change.status}">
<h2><span class="status">${LABEL[change.status]}</span> ${escapeHtml(change.page)} <small>${escapeHtml(change.variant)} · ${escapeHtml(describe(change))}</small></h2>
<div class="pictures">${figures.join('')}</div>
</section>`
  })
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visual changes</title>
<style>
  body { margin: 0; padding: 24px; font: 14px/1.5 system-ui, sans-serif; color: #1f2937; background: #f6f8fb; }
  h1 { margin: 0 0 4px; font-size: 20px; }
  p { margin: 0 0 24px; color: #6b7280; }
  section { margin-bottom: 24px; padding: 16px; border: 1px solid #e5e7eb; border-radius: 8px; background: #fff; }
  h2 { margin: 0 0 12px; font-size: 16px; }
  small { margin-left: 8px; font-weight: 400; color: #6b7280; }
  .status { display: inline-block; margin-right: 6px; padding: 0 8px; border-radius: 4px; font-size: 12px; line-height: 20px; color: #fff; background: #d63939; vertical-align: 2px; }
  .added .status { background: #2fb344; }
  .removed .status { background: #6b7280; }
  .unstable .status { background: #f59f00; }
  .pictures { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: start; }
  figure { margin: 0; }
  figcaption { margin-bottom: 4px; font-size: 12px; color: #6b7280; }
  img { display: block; width: 100%; border: 1px solid #e5e7eb; }
</style>
</head>
<body>
<h1>Visual changes</h1>
<p>${escapeHtml(headline(result))}.${note ? ` ${escapeHtml(note)}` : ''}</p>
${sections.join('\n')}
</body>
</html>
`
}

// The full report. The pictures sit next to it as `base/`, `head/` and `diff/`.
export const renderReport = (result: Result): string => renderPage(result, sortChanges(result.changes), (folder, file) => `${folder}/${file}`)

// A single file that opens without unpacking anything: the biggest changes, each
// cut down to the part that changed, with the pictures written into the page.
export const renderPreview = (result: Result, changes: Change[], source: (folder: Folder, file: string) => string | null): string => {
  const left = result.changes.length - changes.length
  return renderPage(result, changes, source, `Each picture shows only the part that changed the most.${left > 0 ? ` The full report holds ${left} more.` : ''}`)
}
