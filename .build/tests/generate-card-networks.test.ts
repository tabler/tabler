import { describe, expect, it } from 'vitest'
import { extractMark } from '../generate-card-networks'

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60" fill="none" viewBox="0 0 100 60"><path fill="#fff" d="M0 0h100v60H0z"/><path fill="#0079be" d="M27 12h45v36H27z"/></svg>'

describe('extractMark', () => {
  it('drops the tile and crops the file to the mark', () => {
    expect(extractMark(svg, { viewBox: [27, 12, 45, 36] })).toBe('<svg xmlns="http://www.w3.org/2000/svg" width="45" height="36" fill="none" viewBox="27 12 45 36"><path fill="#0079be" d="M27 12h45v36H27z"/></svg>')
  })

  it('draws `under` first', () => {
    expect(extractMark(svg, { viewBox: [27, 12, 45, 36], under: '<path id="under"/>' })).toContain('36"><path id="under"/><path fill="#0079be"')
  })

  it('draws a repeated path once, on top', () => {
    const [a, b] = ['<path d="M1 1z"/>', '<path d="M2 2z"/>']
    expect(extractMark(svg.replace('</svg>', `${a}${b}${a}</svg>`), { viewBox: [27, 12, 45, 36] })).toContain(`${b}${a}</svg>`)
    expect(extractMark(svg.replace('</svg>', `${a}${b}${a}</svg>`), { viewBox: [27, 12, 45, 36] })).not.toContain(`${a}${b}`)
  })

  it('fails when the file has no tile', () => {
    expect(() => extractMark('<svg viewBox="0 0 24 24"></svg>', { viewBox: [0, 0, 1, 1] })).toThrow('tile')
  })
})
