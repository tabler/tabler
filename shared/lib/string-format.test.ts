import { describe, expect, it } from 'vitest'
import { capitalize, firstLetters, formatCompact, formatNumber, getDocsUrl, millisecondsToMinutes, parseCurrency, pathSlug, roundTo, slugify, sortBy, ucFirst } from './string-format'
import { requireIndex } from './array'

describe('getDocsUrl', () => {
  it('appends the path to the docs.tabler.io origin', () => {
    expect(getDocsUrl('/ui/components/button#ghost-buttons')).toBe('https://docs.tabler.io/ui/components/button#ghost-buttons')
  })
})

describe('capitalize', () => {
  it('uppercases the first char and lowercases the rest', () => {
    expect(capitalize('DISABLED')).toBe('Disabled')
    expect(capitalize('checkbox input')).toBe('Checkbox input')
  })
})

describe('ucFirst', () => {
  it('uppercases only the first char, leaving the rest untouched', () => {
    expect(ucFirst('default')).toBe('Default')
    expect(ucFirst('dark')).toBe('Dark')
  })
})

describe('firstLetters', () => {
  it('takes the first letter of the first and last word', () => {
    expect(firstLetters('Paweł Kuna')).toBe('PK')
    expect(firstLetters('María José de la Cruz y Fernández')).toBe('MF')
    expect(firstLetters('Jo')).toBe('J')
    expect(firstLetters('王秀英')).toBe('王')
  })

  it('skips name suffixes', () => {
    expect(firstLetters('Christopher Alexander Montgomery III')).toBe('CM')
    expect(firstLetters('Sam Lee Jr.')).toBe('SL')
  })

  it('skips emoji and extra spaces', () => {
    expect(firstLetters('👩🏽‍💻 Priya')).toBe('P')
    expect(firstLetters('🦊')).toBe('')
    expect(firstLetters('  Sam   Lee ')).toBe('SL')
  })

  it('keeps a letter with its combining marks', () => {
    expect(firstLetters('O\u0301lafur Darri')).toBe('O\u0301D')
  })

  it('handles undefined/empty input', () => {
    expect(firstLetters('')).toBe('')
    expect(firstLetters(undefined as unknown as string)).toBe('')
  })
})

describe('formatNumber', () => {
  it('adds thousands separators', () => {
    expect(formatNumber(1234567)).toBe('1,234,567')
    expect(formatNumber(42)).toBe('42')
  })
})

describe('pathSlug', () => {
  it('strips slashes and joins segments', () => {
    expect(pathSlug('/ui/getting-started/')).toBe('uigetting-started')
  })
})

describe('millisecondsToMinutes', () => {
  it('formats sub-minute durations', () => {
    expect(millisecondsToMinutes(45000)).toBe('0:45')
  })

  it('pads seconds under 10', () => {
    expect(millisecondsToMinutes(65000)).toBe('1:05')
  })

  it.each([
    [59499, '0:59'],
    [59500, '1:00'],
    [60000, '1:00'],
    [3599500, '60:00'],
  ])('carries rounded seconds for %i milliseconds', (duration, label) => {
    expect(millisecondsToMinutes(duration)).toBe(label)
  })

  it('formats multi-minute durations', () => {
    expect(millisecondsToMinutes(225000)).toBe('3:45')
  })
})

describe('parseCurrency', () => {
  it('strips "$" and "," before parsing', () => {
    expect(parseCurrency('$23,077.05')).toBeCloseTo(23077.05)
  })
})

describe('roundTo', () => {
  it('rounds to the given number of digits, dropping trailing zeros', () => {
    expect(roundTo(1 / 3, 4)).toBe(0.3333)
    expect(roundTo(2, 8)).toBe(2)
  })
})

describe('sortBy', () => {
  it('sorts by the given key using case-sensitive string comparison', () => {
    const people = [{ last_name: 'Smith' }, { last_name: 'Adams' }, { last_name: 'jones' }]
    expect(sortBy(people, (p) => p.last_name).map((p) => p.last_name)).toEqual(['Adams', 'Smith', 'jones'])
  })

  it('does not mutate the input array', () => {
    const people = [{ last_name: 'Smith' }, { last_name: 'Adams' }]
    sortBy(people, (p) => p.last_name)
    expect(requireIndex(people, 0).last_name).toBe('Smith')
  })
})

describe('slugify', () => {
  it('lowercases and dashes non-alphanumeric runs', () => {
    expect(slugify('Create your Tabler URL')).toBe('create-your-tabler-url')
  })

  it('trims leading and trailing dashes', () => {
    expect(slugify('  Hello, world!  ')).toBe('hello-world')
  })
})

describe('formatCompact', () => {
  it('adds a k, M or B suffix with up to two decimals', () => {
    expect(formatCompact(1880000)).toBe('1.88M')
    expect(formatCompact(98280)).toBe('98.28k')
    expect(formatCompact(1700000)).toBe('1.7M')
    expect(formatCompact(2500000000)).toBe('2.5B')
  })

  it('leaves small numbers as they are', () => {
    expect(formatCompact(974)).toBe('974')
    expect(formatCompact(0)).toBe('0')
  })
})
