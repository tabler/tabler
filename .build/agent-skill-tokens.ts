// Renders docs/lib/agent-skills/tabler-design/references/tokens.md: the sizes and spacings the
// `tabler-design` skill quotes, read from the core SCSS through the real Sass compiler so the
// numbers in the skill cannot drift from the stylesheet. Called by .build/generate-agent-skills.ts.
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileString } from 'sass'

const __dirname = dirname(fileURLToPath(import.meta.url))
const scssDir = join(__dirname, '..', 'core', 'scss')

interface Row {
  /** what the reader looks the value up by: a class, a custom property or a plain name */
  label: string
  /** a Sass expression, evaluated with `variables` as `v` and `settings` as `s` */
  value: string
  note?: string
  /** pixels added to a rem result, for the border of a control */
  addPx?: number
}

interface Table {
  title: string
  intro?: string
  rows: Row[]
}

/** Not a Sass variable: the default argument of the `elements-list` mixin, read from its output. */
const LIST_GAP = 'elements-list-gap'

const controlHeight = (suffix: string): string => `v.$input-btn-line-height${suffix} + v.$input-btn-padding-y${suffix} * 2`

const TABLES: Table[] = [
  {
    title: 'Spacing scale',
    intro: 'Steps `0` to `6` exist as `m-*`, `p-*`, `g-*`, `gap-*` and `space-y-*` / `space-x-*` utilities. Steps `7` to `12` exist only in `tabler-marketing.css`.',
    rows: [...[1, 2, 3, 4, 5, 6].map((step) => ({ label: `\`${step}\``, value: `v.$spacer-${step}`, note: `\`--tblr-spacer-${step}\`` })), ...[7, 8, 9, 10, 11, 12].map((step) => ({ label: `\`${step}\``, value: `v.$spacer-${step}`, note: 'marketing only' }))],
  },
  {
    title: 'Page',
    rows: [
      { label: 'Page padding and grid gutter (`--tblr-page-padding`)', value: 'v.$page-padding' },
      { label: 'Gap between cards in `.row-cards`', value: 'v.$cards-grid-gap' },
      { label: 'Space above `.page-header` and around `.page-body` (`--tblr-page-padding-y`)', value: 'v.$page-padding-y' },
      { label: 'Navbar height', value: 'v.$navbar-height' },
      { label: 'Sidebar width', value: 'v.$sidebar-width' },
      { label: '`hr` margin', value: 'v.$hr-margin-y' },
    ],
  },
  {
    title: 'Breakpoints and containers',
    rows: [
      ...['sm', 'md', 'lg', 'xl', 'xxl'].map((name) => ({ label: `Breakpoint \`${name}\``, value: `map.get(s.$grid-breakpoints, ${name})` })),
      ...['sm', 'md', 'lg', 'xl', 'xxl'].map((name) => ({ label: `\`.container-${name}\` max width`, value: `map.get(v.$container-max-widths, ${name})` })),
      ...['slim', 'tight', 'narrow'].map((name) => ({ label: `\`.container-${name}\``, value: `map.get(v.$container-variations, ${name})` })),
    ],
  },
  {
    title: 'Controls',
    intro: 'Buttons, inputs and selects share one height ladder. The height is the line height plus the vertical padding plus a 1px border on each side.',
    rows: [
      { label: 'Height, `-sm`', value: controlHeight('-sm'), addPx: 2 },
      { label: 'Height, default', value: controlHeight(''), addPx: 2 },
      { label: 'Height, `-lg`', value: controlHeight('-lg'), addPx: 2 },
      { label: 'Height, `.btn-xl`', value: controlHeight('-xl'), addPx: 2 },
      { label: 'Horizontal padding, `.form-control-sm`', value: 'v.$input-btn-padding-x-sm' },
      { label: 'Horizontal padding, `.btn-sm`', value: 'v.$btn-padding-x-sm' },
      { label: 'Horizontal padding, default', value: 'v.$input-btn-padding-x' },
      { label: 'Horizontal padding, `-lg`', value: 'v.$input-btn-padding-x-lg' },
      { label: 'Font size, `-sm`', value: 'v.$input-btn-font-size-sm' },
      { label: 'Font size, default', value: 'v.$input-btn-font-size' },
      { label: 'Font size, `-lg`', value: 'v.$input-btn-font-size-lg' },
      { label: 'Icon in a control, `-sm`', value: 'v.$input-btn-icon-size-sm' },
      { label: 'Icon in a control, default', value: 'v.$input-btn-icon-size' },
      { label: 'Icon in a control, `-lg`', value: 'v.$input-btn-icon-size-lg' },
    ],
  },
  {
    title: 'Forms',
    rows: [
      { label: '`.form-label` to its control', value: 'v.$form-label-margin-bottom' },
      { label: '`.form-hint` / `.form-text` above', value: 'v.$form-text-margin-top' },
      { label: 'Between stacked `.form-check`', value: 'v.$form-check-margin-bottom' },
      { label: 'Checkbox and radio size', value: 'v.$form-check-input-width' },
      { label: 'Switch width', value: 'v.$form-switch-width' },
    ],
  },
  {
    title: 'Cards',
    rows: [
      { label: '`.card-body`, `.card-header`, `.card-footer` padding', value: 'v.$card-spacer-x' },
      { label: '`.card-sm` body padding', value: 'v.$card-body-padding-sm' },
      { label: '`.card-md` body padding, from `md` up', value: 'v.$card-body-padding-md' },
      { label: '`.card-lg` body padding, from `md` up', value: 'v.$card-body-padding-lg' },
      { label: '`.card-lg` body padding, from `lg` up', value: 'v.$card-body-padding-lg-up' },
      { label: 'Below `.card-title` in a body', value: 'v.$card-title-margin-bottom' },
      { label: 'Between `.card-actions` items', value: 'v.$card-actions-gutter' },
    ],
  },
  {
    title: 'Lists, tables and overlays',
    rows: [
      { label: 'Gap in `.btn-list`, `.badge-list`, `.tag-list`', value: LIST_GAP },
      { label: 'Table cell padding', value: 'v.$table-cell-padding-y' },
      { label: 'Table header cell vertical padding', value: 'v.$table-th-padding-y' },
      { label: '`.table-sm` cell padding', value: 'v.$table-cell-padding-y-sm' },
      { label: '`.list-group-item` vertical padding', value: 'v.$list-group-item-padding-y' },
      { label: '`.list-group-item` horizontal padding', value: 'v.$list-group-item-padding-x' },
      { label: '`.dropdown-item` padding, vertical', value: 'v.$dropdown-item-padding-y' },
      { label: '`.dropdown-item` padding, horizontal', value: 'v.$dropdown-item-padding-x' },
      { label: 'Dropdown minimum width', value: 'v.$dropdown-min-width' },
      { label: 'Modal padding', value: 'v.$modal-inner-padding' },
      ...['sm', 'md', 'lg', 'xl'].map((name) => ({ label: name === 'md' ? 'Modal width, default' : `Modal width, \`.modal-${name}\``, value: `v.$modal-${name}` })),
      { label: '`.alert` padding, vertical', value: 'v.$alert-padding-y' },
      { label: '`.alert` padding, horizontal', value: 'v.$alert-padding-x' },
      { label: '`.empty` padding, from `md` up', value: 'v.$empty-padding-md' },
    ],
  },
  {
    title: 'Icons',
    rows: [
      { label: '`.icon`', value: 'v.$icon-size' },
      { label: '`.icon-sm`', value: 'v.$icon-sm-size' },
      { label: '`.icon-inline`', value: 'v.$icon-inline-size' },
      { label: '`.icon-md`', value: 'v.$icon-md-size' },
      { label: '`.icon-lg`', value: 'v.$icon-lg-size' },
      { label: 'Stroke width', value: 'v.$icon-stroke-width' },
    ],
  },
  {
    title: 'Avatars',
    rows: ['xxs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'].map((name) => ({
      label: name === 'md' ? '`.avatar`' : `\`.avatar-${name}\``,
      value: `map.get(map.get(v.$avatar-sizes, '${name}'), size)`,
    })),
  },
  {
    title: 'Radius',
    rows: [
      { label: '`.rounded-0`', value: '0' },
      { label: '`--tblr-border-radius-xs`', value: 'v.$border-radius-xs', note: 'badges, checkboxes, `kbd`; no utility class' },
      { label: '`.rounded-1`', value: 'v.$border-radius-sm', note: '`-sm` controls, dropdown items' },
      { label: '`.rounded` / `.rounded-2`', value: 'v.$border-radius', note: 'tooltips, toasts, alerts; controls set their own: 10px, `-lg` 14px, `btn-xl` 18px' },
      { label: '`.rounded-3`', value: 'v.$border-radius-lg', note: 'cards, modals, dropdowns, popovers' },
      { label: '`.rounded-4`', value: 'v.$border-radius-xl' },
      { label: '`.rounded-5`', value: 'v.$border-radius-xxl' },
    ],
  },
  {
    title: 'Headings',
    intro: 'Size and line height. Body text is the `h4` size at regular weight.',
    rows: [1, 2, 3, 4, 5, 6].flatMap((level) => [
      { label: `\`h${level}\` / \`.h${level}\` size`, value: `v.$h${level}-font-size` },
      { label: `\`h${level}\` / \`.h${level}\` line height`, value: `v.$h${level}-line-height` },
    ]),
  },
]

const ROOT_FONT_SIZE = 16

const trim = (value: number): string => String(Math.round(value * 10000) / 10000)

/** `1.25rem` reads as `20px (1.25rem)`; other units are passed through. */
const formatLength = (value: string, addPx = 0): string => {
  const rem = value.match(/^(-?[\d.]+)rem$/)
  if (rem?.[1] && addPx) return `${trim(Number(rem[1]) * ROOT_FONT_SIZE + addPx)}px`
  if (rem?.[1]) return `${trim(Number(rem[1]) * ROOT_FONT_SIZE)}px (${trim(Number(rem[1]))}rem)`

  return value
}

/** Evaluates every expression in one Sass run and returns the raw results in order. */
const evaluate = (expressions: string[]): string[] => {
  const results = new Map<number, string>()
  const entry = `
@use 'sass:map';
@use 'variables' as v;
@use 'settings' as s;
@use 'mixins/mixins' as mx;
.list { @include mx.elements-list; }
${expressions.map((expression, index) => (expression === LIST_GAP ? '' : `@debug 'TOKEN ${index}=#{${expression}}';`)).join('\n')}
`

  const { css } = compileString(entry, {
    loadPaths: [scssDir],
    logger: {
      debug(message) {
        const match = message.match(/^TOKEN (\d+)=(.*)$/)
        if (match?.[1] && match[2] !== undefined) results.set(Number(match[1]), match[2].trim())
      },
      warn() {
        /* deprecations from core scss are handled by the css build, not here */
      },
    },
  })

  const listGap = css.match(/--list-gap:\s*([^;]+);/)?.[1]?.trim()

  return expressions.map((expression, index) => {
    const result = expression === LIST_GAP ? listGap : results.get(index)
    if (result === undefined || result === '') throw new Error(`agent-skills: no value for the Sass expression \`${expression}\``)

    return result
  })
}

export function renderDesignTokens(version: string): string {
  const rows = TABLES.flatMap((table) => table.rows)
  const evaluated = evaluate(rows.map((row) => row.value))
  const raw = new Map(rows.map((row, index) => [row, evaluated[index] ?? '']))

  // `var(--spacer-3)` and the like point at another value in the same file
  const customProperties = new Map<string, string>([...[1, 2, 3, 4, 5, 6].map((step): [string, string] => [`--spacer-${step}`, raw.get(rows.find((row) => row.value === `v.$spacer-${step}`) as Row) ?? '']), ['--page-padding', raw.get(rows.find((row) => row.value === 'v.$page-padding') as Row) ?? '']])

  const resolve = (value: string, depth = 0): string => {
    const reference = value.match(/^var\((--[\w-]+)\)$/)
    const target = reference?.[1] ? customProperties.get(reference[1]) : undefined
    if (target === undefined) return value
    if (depth > 5) throw new Error(`agent-skills: ${value} does not resolve to a length`)

    return resolve(target, depth + 1)
  }

  const sections = TABLES.map((table) => {
    const lines = table.rows.map((row) => {
      const value = formatLength(resolve(raw.get(row) ?? ''), row.addPx)
      if (value.startsWith('var(')) throw new Error(`agent-skills: "${row.label}" is ${value}, which this script cannot resolve to a length`)

      return `| ${row.label} | ${value} | ${row.note ?? ''} |`
    })

    return [`## ${table.title}`, ...(table.intro ? ['', table.intro] : []), '', '| What | Value | Notes |', '| --- | --- | --- |', ...lines].join('\n')
  })

  return `# Tabler sizes and spacings

Generated from the Sass source of \`@tabler/core\` v${version}. Do not edit by hand; the rules for choosing between these values are in the other files of this skill. Pixel values assume the browser default of 16px for \`1rem\`.

${sections.join('\n\n')}
`
}
