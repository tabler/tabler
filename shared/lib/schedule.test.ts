import { describe, expect, it } from 'vitest'
import { formatHour, formatHourRange, hourDatetime, hourLabels, parseHour, placeEvents } from './schedule'

const lanes = (...times: [string, string][]) => placeEvents(times.map(([start, end], i) => ({ title: `Event ${i}`, start, end }))).map(({ lane, lanes }) => [lane, lanes])

describe('parseHour', () => {
  it('reads HH:mm and numbers', () => {
    expect(parseHour('10:30')).toBe(10.5)
    expect(parseHour('9')).toBe(9)
    expect(parseHour(13.75)).toBe(13.75)
    expect(parseHour('24:00')).toBe(24)
  })

  it('throws on anything else', () => {
    expect(() => parseHour('noon')).toThrow('got "noon"')
    expect(() => parseHour(25)).toThrow('got "25"')
  })
})

describe('formatHour', () => {
  it('writes the 12-hour clock', () => {
    expect(formatHour(0)).toBe('12:00 AM')
    expect(formatHour(12.25)).toBe('12:15 PM')
    expect(formatHour(24)).toBe('12:00 AM')
  })

  it('writes the 24-hour clock', () => {
    expect(formatHour(9, true)).toBe('09:00')
    expect(hourDatetime(24)).toBe('00:00')
  })

  it('rounds to a whole minute', () => {
    expect(formatHour(10 + 20 / 60)).toBe('10:20 AM')
  })
})

describe('formatHourRange', () => {
  it('writes AM or PM once when both ends share it', () => {
    expect(formatHourRange(10, 11.5)).toEqual(['10:00', '11:30 AM'])
    expect(formatHourRange(11, 13)).toEqual(['11:00 AM', '1:00 PM'])
    expect(formatHourRange(10, 11.5, true)).toEqual(['10:00', '11:30'])
  })
})

describe('hourLabels', () => {
  it('includes both ends', () => {
    expect(hourLabels(11, 13)).toEqual(['11 AM', '12 PM', '1 PM'])
    expect(hourLabels(9, 10, true)).toEqual(['09:00', '10:00'])
  })
})

describe('placeEvents', () => {
  it('keeps events that only meet in one lane', () => {
    expect(lanes(['9:00', '10:00'], ['10:00', '11:00'])).toEqual([
      [0, 1],
      [0, 1],
    ])
  })

  it('puts events that overlap side by side and reuses a free lane', () => {
    expect(lanes(['9:00', '11:00'], ['9:30', '10:00'], ['10:00', '10:30'], ['12:00', '13:00'])).toEqual([
      [0, 2],
      [1, 2],
      [1, 2],
      [0, 1],
    ])
  })

  it('sorts by start, the longer event first', () => {
    const placed = placeEvents([
      { title: 'Late', start: 11, end: 12 },
      { title: 'Short', start: 9, end: 10 },
      { title: 'Long', start: 9, end: 11 },
    ])
    expect(placed.map((event) => event.title)).toEqual(['Long', 'Short', 'Late'])
  })

  it('throws when an event ends before it starts', () => {
    expect(() => placeEvents([{ title: 'Backwards', start: 11, end: 10 }])).toThrow('"Backwards" ends before it starts')
  })
})
