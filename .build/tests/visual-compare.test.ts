import { describe, expect, it } from 'vitest'
import { collectChanges, compareImages, crop, cropToChanges, pictureName, renderPreview, renderSummary, type Image, type Manifest } from '../visual-compare'

const solid = (width: number, height: number, [r, g, b]: [number, number, number]): Image => {
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set([r, g, b, 255], i * 4)
  return { width, height, data }
}

const manifest = (...files: (string | [string, 'unstable'])[]): Manifest => ({
  pictures: Object.fromEntries(
    files.map((entry) => {
      const [file, unstable] = typeof entry === 'string' ? [entry] : entry
      const [variant, page] = file.replace(/\.png$/, '').split('/')
      return [file, { url: `/${page}.html`, variant, ...(unstable ? { unstable: true as const } : {}) }]
    }),
  ),
  skipped: {},
})

describe('pictureName', () => {
  it('names a page after its path', () => {
    expect(pictureName('/cards.html')).toBe('cards')
    expect(pictureName('/marketing/hero.html')).toBe('marketing__hero')
  })

  it('names a directory after its index', () => {
    expect(pictureName('/')).toBe('index')
    expect(pictureName('/marketing/')).toBe('marketing__index')
  })
})

describe('compareImages', () => {
  it('finds no difference between two equal pictures', () => {
    expect(compareImages(solid(4, 4, [255, 255, 255]), solid(4, 4, [255, 255, 255])).pixels).toBe(0)
  })

  it('counts the pixels that differ', () => {
    const head = solid(4, 4, [255, 255, 255])
    head.data.set([0, 0, 0, 255], 0)
    head.data.set([0, 0, 0, 255], 4)
    expect(compareImages(solid(4, 4, [255, 255, 255]), head).pixels).toBe(2)
  })

  it('counts what a page gained in height as changed', () => {
    const { pixels, diff } = compareImages(solid(4, 4, [0, 0, 0]), solid(4, 6, [0, 0, 0]))
    expect([diff.width, diff.height]).toEqual([4, 6])
    expect(pixels).toBe(8)
  })
})

describe('color threshold', () => {
  const white = solid(4, 4, [240, 240, 240])

  it('ignores the noise of a scaled photo', () => {
    expect(compareImages(white, solid(4, 4, [235, 235, 235])).pixels).toBe(0)
  })

  it('reports a grey that moved by one step of the palette', () => {
    expect(compareImages(white, solid(4, 4, [231, 231, 231])).pixels).toBe(16)
  })
})

describe('cropToChanges', () => {
  const diffWith = (width: number, height: number, x: number, y: number) => {
    const head = solid(width, height, [255, 255, 255])
    for (let i = 0; i < 20; i++) head.data.set([0, 0, 0, 255], (y * width + x + i) * 4)
    return compareImages(solid(width, height, [255, 255, 255]), head).diff
  }

  it('shows a small picture whole', () => {
    expect(cropToChanges(diffWith(390, 500, 10, 10))).toEqual({ x: 0, y: 0, width: 390, height: 500 })
  })

  it('puts the change inside the window', () => {
    const box = cropToChanges(diffWith(1280, 3000, 1000, 2000))
    expect([box.width, box.height]).toEqual([800, 600])
    expect(box.x).toBeLessThanOrEqual(1000)
    expect(box.x + box.width).toBeGreaterThanOrEqual(1020)
    expect(box.y).toBeLessThan(1900)
    expect(box.y + box.height).toBeGreaterThan(2100)
  })

  it('stays inside the picture', () => {
    expect(cropToChanges(diffWith(1280, 2990, 1250, 2989))).toMatchObject({ x: 480, y: 2390 })
  })
})

describe('crop', () => {
  it('trims a box that reaches past the edge', () => {
    expect(crop(solid(10, 10, [0, 0, 0]), { x: 5, y: 5, width: 20, height: 20 })).toMatchObject({ width: 5, height: 5 })
  })

  it('finds nothing past the end of a shorter page', () => {
    expect(crop(solid(10, 10, [0, 0, 0]), { x: 0, y: 12, width: 5, height: 5 })).toBeNull()
  })
})

describe('renderPreview', () => {
  it('says how many changes only the full report holds', () => {
    const change = (page: string) => ({ file: `desktop/${page}.png`, page, variant: 'desktop', status: 'added' as const })
    const html = renderPreview({ compared: 3, changes: [change('a'), change('b'), change('c')] }, [change('a')], () => 'data:image/png;base64,AA')
    expect(html).toContain('The full report holds 2 more.')
    expect(html.match(/<section/g)).toHaveLength(1)
    expect(html).not.toContain('<a href')
  })
})

describe('collectChanges', () => {
  const same = () => null
  const different = () => ({ pixels: 50, ratio: 0.5 })

  it('reports nothing when every picture is the same', () => {
    expect(collectChanges(manifest('desktop/a.png'), manifest('desktop/a.png'), same)).toEqual({ compared: 1, changes: [] })
  })

  it('tells added and removed pictures apart without comparing them', () => {
    const { changes } = collectChanges(manifest('desktop/old.png'), manifest('desktop/new.png'), () => {
      throw new Error('nothing to compare')
    })
    expect(changes.map((c) => [c.page, c.status])).toEqual([
      ['new', 'added'],
      ['old', 'removed'],
    ])
  })

  it('reports a difference as a change', () => {
    const { changes } = collectChanges(manifest('desktop/a.png'), manifest('desktop/a.png'), different)
    expect(changes).toEqual([{ file: 'desktop/a.png', page: 'a', variant: 'desktop', status: 'changed', pixels: 50, ratio: 0.5 }])
  })

  it('does not call a difference a change when the page did not hold still in either build', () => {
    expect(collectChanges(manifest(['desktop/a.png', 'unstable']), manifest('desktop/a.png'), different).changes[0]?.status).toBe('unstable')
    expect(collectChanges(manifest('desktop/a.png'), manifest(['desktop/a.png', 'unstable']), different).changes[0]?.status).toBe('unstable')
  })

  it('leaves an unstable page out when its two pictures happen to match', () => {
    expect(collectChanges(manifest(['desktop/a.png', 'unstable']), manifest('desktop/a.png'), same).changes).toEqual([])
  })
})

describe('renderSummary', () => {
  it('says so when nothing changed', () => {
    expect(renderSummary({ compared: 12, changes: [] })).toBe('## Visual changes\n\nNo visual changes in 12 pictures.\n')
  })

  it('lists the changes, biggest first, and stops at the limit', () => {
    const change = (page: string, ratio: number) => ({ file: `desktop/${page}.png`, page, variant: 'desktop', status: 'changed' as const, pixels: 1, ratio })
    const summary = renderSummary({ compared: 3, changes: [change('small', 0.01), change('big', 0.5), change('tiny', 0.00001)] }, 2)
    expect(summary).toContain('3 changed — 3 pictures compared.')
    expect(summary.indexOf('`big`')).toBeLessThan(summary.indexOf('`small`'))
    expect(summary).toContain('| `big` | desktop | 50.00% of the picture |')
    expect(summary).not.toContain('`tiny`')
    expect(summary).toContain('…and 1 more in the report.')
  })
})
