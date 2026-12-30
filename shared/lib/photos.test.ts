import { describe, expect, it } from 'vitest'
import { photoAt, photos } from './photos'

describe('photos', () => {
  it('gives every photo a title, a jpg file and a size that matches its orientation', () => {
    expect(photos.length).toBeGreaterThan(0)
    for (const photo of photos) {
      expect(photo.title).not.toBe('')
      expect(photo.file).toMatch(/^[a-z0-9-]+\.jpg$/)
      expect(photo.width > photo.height).toBe(photo.horizontal)
    }
  })

  it('has no file listed twice', () => {
    expect(new Set(photos.map((photo) => photo.file)).size).toBe(photos.length)
  })
})

describe('photoAt', () => {
  it('returns the entry at the position with its url', () => {
    const first = photos[0]!
    expect(photoAt(0)).toEqual({ ...first, src: `./static/photos/${first.file}` })
  })

  it('throws when the position is empty', () => {
    expect(() => photoAt(photos.length)).toThrow(/Expected an entry at index/)
    expect(() => photoAt(-1)).toThrow()
  })
})
