// Writes the files of a visual report around the pictures that already lie in
// it as `base/`, `head/` and `diff/`. `visual-diff.ts` calls it for the pictures
// it has just compared, `visual-merge.ts` for the reports of several jobs.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { countByStatus, crop, cropToChanges, renderPreview, renderReport, renderSummary, sortChanges, type Image, type Result } from './visual-compare'

// The preview has to stay small enough to open in a browser tab.
const PREVIEW_LIMIT = 40

export const encode = (image: Image): Buffer => {
  const png = new PNG({ width: image.width, height: image.height })
  png.data.set(image.data)
  return PNG.sync.write(png)
}

export const writeReport = (reportDir: string, result: Result) => {
  const read = (folder: string, file: string) => PNG.sync.read(readFileSync(join(reportDir, folder, file)))

  const shown = sortChanges(result.changes).slice(0, PREVIEW_LIMIT)
  // The part of each picture the preview shows. A page that was added or
  // removed has nothing to compare, so it shows its top.
  const boxes = new Map(shown.map((change) => [change.file, change.pixels === undefined ? { x: 0, y: 0, width: 800, height: 600 } : cropToChanges(read('diff', change.file))]))
  const preview = renderPreview(result, shown, (folder, file) => {
    const part = crop(read(folder, file), boxes.get(file)!)
    return part && `data:image/png;base64,${encode(part).toString('base64')}`
  })

  writeFileSync(`${reportDir}-preview.html`, preview)
  writeFileSync(join(reportDir, 'index.html'), renderReport(result))
  writeFileSync(join(reportDir, 'summary.md'), renderSummary(result))
  writeFileSync(join(reportDir, 'result.json'), JSON.stringify({ compared: result.compared, ...countByStatus(result.changes), changes: result.changes }, null, 2) + '\n')
}
