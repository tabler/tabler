// The charts of `@tabler/charts`, declared in HTML: an element with `data-tc-*`
// attributes and its data as inline JSON. The script of the page library
// `tabler-charts` finds these elements and draws them.
import charts from '../data/charts.json'

/** Options of a chart, as `@tabler/charts` takes them. Data only: no functions. */
export type ChartOptions = Record<string, unknown>

/** One entry of charts.json. */
export interface ChartEntry {
  /** Title of the chart on the demo page. */
  name?: string
  /** Chart type of `@tabler/charts`, such as `line` or `range-bar`. */
  type: string
  options?: ChartOptions
  /** Custom properties set on the element of the chart. */
  style?: Record<string, string>
  /** The data in the format of the chart type, or the id of the entry whose data this chart shares. */
  data: unknown
}

export interface ChartSeries {
  name?: string
  color?: string
}

const entries = charts as Record<string, ChartEntry>

/** The look all bar charts share: 1px between segments and a small corner radius. An entry can set its own. */
const barOptions: ChartOptions = { gap: 1, radius: 2 }

/** The chart with this id, with shared data and the options of its type filled in. */
export function getChart(id: string): ChartEntry {
  const entry = entries[id]
  if (!entry) throw new Error(`charts.json has no chart "${id}"`)
  const chart = entry.type === 'bar' ? { ...entry, options: { ...barOptions, ...entry.options } } : entry
  if (typeof chart.data !== 'string') return chart
  const source = entries[chart.data]
  if (!source || typeof source.data === 'string') throw new Error(`charts.json: "${id}" shares the data of "${chart.data}", which has none of its own`)
  return { ...chart, data: source.data }
}

/** What the legend of a chart lists: its series, or the slices and rings of a round chart. */
export function chartSeries(chart: ChartEntry): ChartSeries[] {
  if (Array.isArray(chart.data)) return chart.data as ChartSeries[]
  return (chart.data as { series?: ChartSeries[] }).series ?? []
}

/** The Tabler color a series is drawn in: `green` for `var(--tblr-green)`. */
export function seriesColor(series: ChartSeries): string {
  return series.color?.match(/--tblr-([\w-]+)/)?.[1] ?? 'primary'
}

const topLegendTypes = ['line', 'area', 'bar', 'scatter', 'histogram']

/**
 * The entries of a `<Legend>` list above the chart, in place of the legend of the chart itself.
 * Only charts with two to four series get one. The types left out bring their own legend, or
 * write the names on the chart.
 */
export function topLegend(chart: ChartEntry): { text: string; color: string }[] | undefined {
  const series = chartSeries(chart)
  if (!topLegendTypes.includes(chart.type) || chart.options?.legend === false || series.length < 2 || series.length > 4) return undefined
  return series.map((item) => ({ text: item.name ?? '', color: seriesColor(item) }))
}

/** Style that reserves the final height of a chart, so the page does not jump when the script draws it. */
export function reservedHeight(height: number): { 'min-height': string } {
  return { 'min-height': `${height}px` }
}

/** The attributes that declare a chart: `aspectRatio` becomes `data-tc-aspect-ratio`. */
export function chartAttributes(type: string, options: ChartOptions = {}): Record<string, string> {
  const attributes: Record<string, string> = { 'data-tc-chart': type }
  for (const [name, value] of Object.entries(options)) {
    if (value === undefined) continue
    attributes[`data-tc-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`] = typeof value === 'string' ? value : JSON.stringify(value)
  }
  return attributes
}

/** JSON for an inline `<script type="application/json">`: a `</script>` in the data can't end the tag. */
export function chartJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
