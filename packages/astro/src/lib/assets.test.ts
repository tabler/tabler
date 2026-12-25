import { describe, expect, it } from 'vitest'
import { staticPath, assetRoot, imageUrl } from './assets'

// TABLER_STATIC_BASE is not defined in the test environment, so the relative
// default ('./static') applies — same as the downloadable preview package.
describe('staticPath', () => {
  it('joins the file with the static base', () => {
    expect(staticPath('photos/cat.jpg')).toBe('./static/photos/cat.jpg')
  })

  it('strips leading slashes from the file', () => {
    expect(staticPath('/photos/cat.jpg')).toBe('./static/photos/cat.jpg')
  })
})

describe('assetRoot', () => {
  it('is the base without the /static suffix', () => {
    expect(assetRoot).toBe('.')
  })
})

describe('imageUrl', () => {
  it('puts a relative path after the base', () => {
    expect(imageUrl('static/avatars/1.jpg')).toBe('./static/avatars/1.jpg')
    expect(imageUrl('static/avatars/1.jpg', '..')).toBe('../static/avatars/1.jpg')
  })

  it.each(['https://example.com/a.jpg', '//example.com/a.jpg', '/a.jpg', 'data:image/png;base64,AA=='])('keeps %s', (src) => {
    expect(imageUrl(src)).toBe(src)
  })
})
