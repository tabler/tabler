import type { ChartData } from './chart-script'

type Options = Record<string, unknown>

export type TablerChart = {
  type: string
  data: unknown
  options: Options
  /** custom properties for the chart element */
  style: Record<string, string>
  gaps: string[]
}

/** Features @tabler/charts 0.4.0 has no answer for; these stay on ApexCharts. */
export function tablerChartUnsupported(data: ChartData): string | undefined {
  const type = data.type ?? 'bar'
  if (data['brush-target']) return 'brush'
  if (data.toolbar && type !== 'candlestick') return 'zoom toolbar'
  return undefined
}

const curves: Record<string, string> = { smooth: 'monotone', straight: 'linear', stepline: 'step' }

function datetimeLabels(startDate: string, count: number): string[] {
  const start = new Date(`${startDate}T00:00:00Z`)
  return Array.from({ length: count }, (_, i) => new Date(start.getTime() + i * 86400_000).toISOString().slice(0, 10))
}

export function tablerChartConfig(opts: { id: string; data: ChartData; height: number; label?: string }): TablerChart {
  const { data, height, label } = opts
  const type = data.type ?? 'bar'
  const series = data.series ?? []
  const gaps: string[] = []
  const style: Record<string, string> = {}

  const color = (i: number) => {
    const serie = series[i]
    const name = serie?.color ?? data.color
    const base = name ? `var(--tblr-${name})` : `var(--tblr-chart-${(i % 5) + 1})`
    const opacity = serie?.['color-opacity']
    return opacity ? `color-mix(in srgb, transparent, ${base} ${opacity})` : base
  }

  const options: Options = {
    height: Math.round(height * 16),
    title: label,
    animate: data.animations ? undefined : false,
    legend: data.legend ? { position: 'bottom', withinHeight: true } : false,
    tooltip: data['hide-tooltip'] ? false : undefined,
    sync: data.group,
  }

  const count = Array.isArray(series[0]?.data) ? series[0].data.length : 0
  const labels = data.datetime ? datetimeLabels(data['start-date'] ?? '2020-06-20', count) : data.categories

  const formats: Record<string, unknown> = {
    'thousands': { useGrouping: true },
    // no way to say "append K" in JSON: Intl has no free-form suffix
    'suffix-k': undefined,
  }
  const yFormat = data['y-formatter'] ?? (data.horizontal ? data['x-formatter'] : undefined)
  if (yFormat === 'suffix-k') gaps.push('formatter suffix-k: no declarative prefix/suffix for axis values')
  if (data['x-formatter'] && !data.horizontal) gaps.push('x-formatter on a category axis: functions only')

  const cartesian = () => {
    const axes = data['y-axes']
    const second = axes?.find((axis) => axis.opposite)
    const first = axes?.find((axis) => !axis.opposite)

    options.x = {
      type: data.datetime ? 'time' : undefined,
      grid: data['show-x'] ? true : undefined,
    }
    options.y = {
      max: first?.max ?? data['y-max'],
      min: first?.min,
      title: first?.title ?? data['y-title'],
      format: yFormat ? formats[yFormat] : undefined,
    }
    if (second) options.y2 = { min: second.min, max: second.max, title: second.title }
    if (axes && axes.length > 2) gaps.push('more than two y axes')

    const annotations = [
      ...(data['annotations-y'] ?? []).map((a) => ({ y: a.value, label: a.label, color: `var(--tblr-${a.color ?? 'red'})`, labelBackground: true, dash: a.dash ?? 4 })),
      ...(data['annotations-x'] ?? []).map((a) => ({ x: a.value, label: a.label, color: `var(--tblr-${a.color ?? 'red'})`, labelBackground: true, dash: a.dash ?? 4 })),
    ]
    if (annotations.length > 0) options.annotations = annotations

    if (data.stacked) options.stacked = true
    if (data.sparkline) {
      options.x = { ...(options.x as Options), show: false }
      options.y = { ...(options.y as Options), show: false, grid: false }
      options.padding = 0
    }
    return {
      labels,
      series: series.map((serie, i) => ({
        name: serie.name ?? '',
        values: serie.data,
        color: color(i),
        width: data['stroke-width']?.[i] || undefined,
        dash: data['stroke-dash']?.[i] || undefined,
        axis: second && serie.name === second['series-name'] ? 'y2' : undefined,
      })),
    }
  }

  const slices = () => series.map((serie, i) => ({ name: serie.name ?? '', value: serie.data, color: color(i) }))

  let tcType = type
  let tcData: unknown

  if (type === 'line' || type === 'area') {
    const mixed = series.some((serie) => serie.type === 'column')
    const cart = cartesian()
    if (mixed) {
      tcType = 'bar'
      cart.series = cart.series.map((serie, i) => ({ ...serie, type: series[i]?.type === 'column' ? undefined : (series[i]?.type ?? 'line') }))
    }
    tcData = cart
    options.curve = curves[data['stroke-curve'] ?? 'smooth']
    if (type === 'area') options.fill = 'solid'
    if (data['show-markers']) {
      options.points = 'all'
      options.pointRadius = 2
    }
    if (data['hide-points']) options.activePoints = false
    if (data['show-data-labels'] || data.datalabels) options.valueLabels = { points: 'all' }
  } else if (type === 'bar' && data.funnel) {
    tcType = 'funnel'
    const values = (series[0]?.data as number[]) ?? []
    tcData = values.map((value, i) => ({ name: String(data.categories?.[i] ?? ''), value, color: data.colors?.[i] }))
    options.labels = Boolean(data.datalabels)
  } else if (type === 'bar') {
    tcData = cartesian()
    if (data.horizontal) options.orientation = 'horizontal'
    if (data.datalabels || data['show-data-labels']) options.valueLabels = true
  } else if (type === 'pie' || type === 'donut') {
    tcData = slices()
    if (type === 'donut') options.center = false
    if (data['show-data-labels']) options.valueLabels = true
  } else if (type === 'radialBar') {
    tcType = 'gauge'
    const rings = slices()
    tcData = rings.length === 1 ? rings[0] : rings
    const start = data['radial-start-angle'] ?? -120
    const end = data['radial-end-angle'] ?? 120
    options.startAngle = start
    options.angle = end - start
    if (data['radial-labels-show'] === false) options.center = false
  } else if (type === 'radar') {
    tcData = { labels: data.categories, series: series.map((serie, i) => ({ name: serie.name ?? '', values: serie.data, color: color(i) })) }
    options.points = true
    options.pointRadius = 3
    options.r = { show: false }
    if (data['radar-size']) gaps.push('radar-size: no fixed radius, only padding')
  } else if (type === 'heatmap') {
    tcData = {
      labels: series[0]?.['heatmap-data']?.map((cell) => cell.x),
      series: series.map((serie) => ({ name: serie.name ?? '', values: serie['heatmap-data']?.map((cell) => cell.y) })),
    }
    style['--tc-heat-color'] = color(0)
  } else if (type === 'treemap') {
    tcData = series[0]?.['treemap-data']?.map((cell) => ({ name: cell.x, value: cell.y }))
    options.colorBy = 'value'
    style['--tc-heat-color'] = color(0)
  } else if (type === 'scatter') {
    tcData = {
      labels: data.categories,
      series: series.map((serie, i) => ({
        name: serie.name ?? '',
        color: color(i),
        points: (serie.data as number[]).map((y, x) => ({ x: data.categories?.[x] ?? x + 1, y })),
      })),
    }
  } else if (type === 'bubble') {
    tcType = 'scatter'
    tcData = {
      series: series.map((serie, i) => ({
        name: serie.name ?? '',
        color: color(i),
        points: serie['bubble-data']?.map((point) => ({ x: point.x, y: point.y, size: point.z })),
      })),
    }
  } else if (type === 'candlestick') {
    tcData = series[0]?.['candlestick-data']?.map((candle) => ({
      x: new Date(candle.x).toISOString(),
      open: candle.y[0],
      high: candle.y[1],
      low: candle.y[2],
      close: candle.y[3],
    }))
    options.x = { type: 'time' }
    if (data.toolbar) gaps.push('toolbar: no zoom / pan on cartesian charts')
    if (data['y-tooltip']) options.crosshair = { value: true }
  } else if (type === 'rangeBar') {
    tcType = 'range-bar'
    tcData = series.flatMap((serie) =>
      (serie['range-data'] ?? []).map((range) => ({
        name: range.x,
        from: new Date(range.y[0] ?? 0).toISOString(),
        to: new Date(range.y[1] ?? 0).toISOString(),
      })),
    )
    options.x = { type: 'time' }
  } else {
    gaps.push(`type ${type}`)
  }

  if (data['fill-type']) gaps.push('fill-type gradient options')

  return { type: tcType, data: tcData, options: prune(options) as Options, style, gaps }
}

/** Drops undefined values and empty objects, so the markup carries only what was set. */
function prune(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(prune)
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([key, item]) => [key, prune(item)] as const)
      .filter(([, item]) => item !== undefined && !(item && typeof item === 'object' && !Array.isArray(item) && Object.keys(item).length === 0))
    return Object.fromEntries(entries)
  }
  return value
}

/** `aspectRatio` -> `data-tc-aspect-ratio`; objects and arrays as JSON. */
export function tablerChartAttributes(chart: TablerChart): Record<string, string> {
  const attrs: Record<string, string> = { 'data-tc-chart': chart.type }
  for (const [key, value] of Object.entries(chart.options)) {
    const name = `data-tc-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`
    attrs[name] = typeof value === 'string' ? value : JSON.stringify(value)
  }
  const style = Object.entries(chart.style)
    .map(([name, value]) => `${name}: ${value}`)
    .join('; ')
  if (style) attrs.style = style
  return attrs
}

/** JSON for an inline `<script type="application/json">`. */
export function tablerChartJson(data: unknown): string {
  return JSON.stringify(prune(data)).replace(/</g, '\\u003c')
}
