// Joins the reports `visual-diff.ts` wrote for parts of the pictures into one.
// The visual tests take each variant in a job of its own; the names of the
// pictures start with the variant, so the parts never overlap.
//
// Run: tsx .build/visual-merge.ts <parts-dir> <report-dir>
//      where every directory in <parts-dir> is a report
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Result } from './visual-compare'
import { writeReport } from './visual-report'

const main = () => {
  const [partsArg, reportArg] = process.argv.slice(2)
  if (!partsArg || !reportArg) {
    console.error('Usage: tsx .build/visual-merge.ts <parts-dir> <report-dir>')
    process.exit(2)
  }
  const reportDir = resolve(reportArg)
  const parts = readdirSync(resolve(partsArg), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(resolve(partsArg), entry.name))
    .sort()
  if (parts.length === 0) {
    console.error(`No reports in ${partsArg}`)
    process.exit(2)
  }
  rmSync(reportDir, { recursive: true, force: true })
  mkdirSync(reportDir, { recursive: true })

  const result: Result = { compared: 0, changes: [] }
  for (const part of parts) {
    const { compared, changes } = JSON.parse(readFileSync(join(part, 'result.json'), 'utf8')) as Result
    result.compared += compared
    result.changes.push(...changes)
    for (const folder of ['base', 'head', 'diff']) {
      if (existsSync(join(part, folder))) cpSync(join(part, folder), join(reportDir, folder), { recursive: true })
    }
  }
  writeReport(reportDir, result)
}

main()
