import { describe, expect, it } from 'vitest'
import charts from '../data/charts.json'
import { chartAttributes, chartJson, chartSeries, getChart, reservedHeight, seriesColor, topLegend } from './charts'

describe('getChart', () => {
  it('fills in the data a chart shares with another one', () => {
    expect(charts['completion-tasks-2'].data).toBe('completion-tasks')
    expect(getChart('completion-tasks-2').data).toEqual(charts['completion-tasks'].data)
  })

  it('gives every bar chart the same gap and radius', () => {
    expect(getChart('mentions').options).toMatchObject({ gap: 1, radius: 2, stacked: true })
    expect(getChart('completion-tasks').options).toEqual({ gap: 1, radius: 2 })
    expect(getChart('area').options).not.toHaveProperty('radius')
  })

  it('throws on an unknown id', () => {
    expect(() => getChart('nope')).toThrow('no chart "nope"')
  })

  it.each(Object.keys(charts))('%s has data', (id) => {
    expect(chartJson(getChart(id).data)).not.toBe('undefined')
  })

  it('has one label per value', () => {
    for (const id of Object.keys(charts)) {
      // The values of a calendar carry their own dates.
      if (getChart(id).type === 'calendar') continue
      const data = getChart(id).data as { labels?: unknown[]; series?: { values?: unknown[] }[] }
      for (const series of data.series ?? []) {
        if (series.values) expect(series.values.length, id).toBeLessThanOrEqual(data.labels?.length ?? 0)
      }
    }
  })
})

describe('chartSeries', () => {
  it('lists the series or the slices of a chart', () => {
    expect(chartSeries(getChart('area')).map((series) => series.name)).toEqual(['Mobile', 'Desktop'])
    expect(chartSeries(getChart('donut')).map((slice) => slice.name)).toEqual(['Maximum', 'Minimum'])
  })
})

describe('seriesColor', () => {
  it('reads the Tabler color out of the CSS color', () => {
    expect(seriesColor({ color: 'var(--tblr-green)' })).toBe('green')
    expect(seriesColor({ color: 'color-mix(in srgb, transparent, var(--tblr-gray-300) 80%)' })).toBe('gray-300')
    expect(seriesColor({})).toBe('primary')
  })
})

describe('topLegend', () => {
  const series = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `S${i}`, color: 'var(--tblr-green)' }))
  const chart = (type: string, count: number, options = {}) => ({ type, options, data: { series: series(count) } })

  it('lists two to four series with their colors', () => {
    expect(topLegend(chart('line', 2))).toEqual([
      { text: 'S0', color: 'green' },
      { text: 'S1', color: 'green' },
    ])
    expect(topLegend(chart('bar', 4))).toHaveLength(4)
    expect(topLegend(chart('line', 1))).toBeUndefined()
    expect(topLegend(chart('line', 5))).toBeUndefined()
  })

  it('leaves out charts that name their series another way', () => {
    expect(topLegend(chart('radar', 2))).toBeUndefined()
    expect(topLegend(chart('line', 2, { legend: false }))).toBeUndefined()
  })
})

describe('reservedHeight', () => {
  it('reserves the height in pixels', () => {
    expect(reservedHeight(160)).toEqual({ 'min-height': '160px' })
  })
})

describe('chartAttributes', () => {
  it('writes options as data-tc-* attributes', () => {
    expect(chartAttributes('line', { aspectRatio: 3, legend: false, title: 'Sales', y: { max: 10 }, view: undefined })).toEqual({
      'data-tc-chart': 'line',
      'data-tc-aspect-ratio': '3',
      'data-tc-legend': 'false',
      'data-tc-title': 'Sales',
      'data-tc-y': '{"max":10}',
    })
  })
})

describe('chartJson', () => {
  it('keeps a closing script tag from ending the data', () => {
    expect(chartJson({ name: '</script>' })).toBe('{"name":"\\u003c/script>"}')
  })
})
