// Fails when the class reference of a docs page and the css disagree.
//
// Every component page lists its classes in `classnames` front matter, written
// by hand. Nothing else notices when that list is wrong: a class that was
// renamed or never existed stays in the table and in llms.txt, and a class
// added to the scss never reaches the page. Two audits fixed this after the
// fact (#3720, #3798); this reports it when it happens.
//
// Variant classes are listed in their 2.0 spelling (`{breakpoint}:offcanvas`);
// the 1.x aliases from legacy-class-map.txt are left out of the comparison.
//
// - missing: a listed class that no stylesheet defines
// - unlisted: a class defined under the name of the page's component
//   (`card-…` on the page whose component is `card`) that no page lists
//
// The css comes from the stylesheet pipeline, run on the same scss entry points
// the build uses, so the check needs no dist/.
//
// Accepted findings are listed in class-reference-baseline.txt: classes that
// exist only as JavaScript hooks, classes a script toggles, and the ones still
// waiting for a description. Anything not on that list fails the check; so does
// a line that no longer applies, so documenting a class means deleting its line.
//
// Usage: tsx .build/check-class-reference.ts
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parse } from 'yaml'
import { compareBaseline, readBaseline } from './baseline'
import { classReferenceDrift, definedClasses, type ClassReferencePage } from './class-reference'
import { readClassMap } from './postcss-legacy-classes'
import { buildStylesheet, isEntry } from './stylesheet-pipeline'

const scssDir = 'core/scss'
const contentDir = 'docs/content'
const baselineFile = '.build/class-reference-baseline.txt'

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.mdx') ? [path] : []
  })

function pages(): ClassReferencePage[] {
  const found: ClassReferencePage[] = []
  for (const file of walk(contentDir).sort()) {
    const frontMatter = /^---\n([\s\S]*?)\n---/.exec(readFileSync(file, 'utf8'))
    if (!frontMatter) continue
    const data = parse(frontMatter[1]) as { classnames?: ClassReferencePage['classnames'] } | null
    if (data?.classnames) found.push({ page: relative(contentDir, file).replace(/\.mdx$/, ''), classnames: data.classnames })
  }
  return found
}

async function main() {
  const defined = new Set<string>()
  for (const entry of readdirSync(scssDir).filter(isEntry)) {
    const { css } = (await buildStylesheet(join(scssDir, entry))).expanded
    for (const name of definedClasses(css)) defined.add(name)
  }

  // The 1.x spellings (`.d-md-none`) still ship, as aliases of the 2.0 names.
  // The reference documents the 2.0 name only, so an alias is not a class to list.
  for (const legacy of readClassMap().values()) defined.delete(legacy)

  const documented = pages()
  const { missing, unlisted } = classReferenceDrift(documented, defined)
  const findings = new Map<string, string>()
  for (const { page, class: name } of missing) findings.set(`missing:${page}:${name}`, `✗ .${name} — listed on ${page}, defined by no stylesheet`)
  for (const { page, class: name } of unlisted) findings.set(`unlisted:${page}:${name}`, `✗ .${name} — defined in the css, not in the class reference of ${page}`)

  const baseline = [...readBaseline(baselineFile).entries.keys()]
  const { added, stale } = compareBaseline(findings.keys(), baseline)

  for (const key of added) console.error(findings.get(key))
  if (added.length > 0) {
    console.error(`\n${added.length} class reference ${added.length === 1 ? 'entry' : 'entries'} out of step with the css. Fix the \`classnames\` front matter, or add the line to ${baselineFile} with a note:`)
    for (const key of added) console.error(key)
  }
  if (stale.length > 0) {
    console.error(`\nNo longer found — delete ${stale.length === 1 ? 'this line' : 'these lines'} from ${baselineFile}:`)
    for (const key of stale) console.error(key)
  }
  if (added.length > 0 || stale.length > 0) process.exit(1)

  const rows = documented.reduce((count, page) => count + Object.values(page.classnames).flat().length, 0)
  console.log(`OK — ${rows} class reference rows on ${documented.length} pages checked against ${defined.size} classes (${baseline.length} known exceptions in ${baselineFile}).`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
