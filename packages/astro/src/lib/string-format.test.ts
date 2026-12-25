import { describe, expect, it } from 'vitest'
import { firstLetters, ucFirst } from './string-format'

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
