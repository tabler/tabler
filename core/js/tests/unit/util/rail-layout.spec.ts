import { describe, it, expect } from 'vitest'
import railLayout from '../../../src/util/rail-layout'
import type { RailRow } from '../../../src/util/rail-layout'

const lanesOf = (rows: RailRow[]): number[] => railLayout(rows).rows.map((row) => row.lane)

describe('railLayout', () => {
  it('should return one lane for no rows', () => {
    expect(railLayout([])).toEqual({ lanes: 1, rows: [], warnings: [] })
  })

  it('should join a row without parents to the row before it', () => {
    const { lanes, rows } = railLayout([{}, {}, {}])

    expect(lanes).toBe(1)
    expect(rows).toEqual([
      { lane: 0, in: [], out: [{ lane: 0, row: 1 }], through: [] },
      { lane: 0, in: [{ lane: 0, row: 1 }], out: [{ lane: 0, row: 2 }], through: [] },
      { lane: 0, in: [{ lane: 0, row: 2 }], out: [], through: [] },
    ])
  })

  it('should start a new line for an empty list of parents', () => {
    const { rows } = railLayout([{}, { parents: [] }])

    expect(rows[0].out).toEqual([])
    expect(rows[1].in).toEqual([])
  })

  it('should put a second start on the first free lane and merge it', () => {
    // A route with two starts: the second one joins the first at `c`
    const { lanes, rows } = railLayout([{ id: 'a' }, { id: 'b' }, { id: 'depot', parents: [] }, { id: 'c', parents: ['b', 'depot'] }])

    expect(lanes).toBe(2)
    expect(rows.map((row) => row.lane)).toEqual([0, 0, 1, 0])
    expect(rows[2].through).toEqual([{ lane: 0, row: 3 }])
    expect(rows[3].in).toEqual([
      { lane: 0, row: 3 },
      { lane: 1, row: 3 },
    ])
  })

  it('should keep the lane for the nearest row when a line forks', () => {
    // `a` goes to `b` and straight to `c`; `c` is on the lane of its first parent
    const { rows } = railLayout([{ id: 'x' }, { id: 'a', lane: 1 }, { id: 'b' }, { id: 'c', parents: ['a', 'b'] }])

    expect(rows.map((row) => row.lane)).toEqual([0, 1, 1, 0])
    expect(rows[1].in).toEqual([{ lane: 0, row: 1 }])
    expect(rows[1].out).toEqual([
      { lane: 1, row: 2 },
      { lane: 0, row: 3 },
    ])
  })

  it('should lay out parents that come later, as in a commit log', () => {
    const rows: RailRow[] = [
      { id: 'merge', parents: ['c3', 'f2'] },
      { id: 'f2', parents: ['f1'] },
      { id: 'c3', parents: ['c2'] },
      { id: 'f1', parents: ['c2'] },
      { id: 'c2', parents: ['c1'] },
      { id: 'c1', parents: [] },
    ]
    const layout = railLayout(rows)

    expect(layout.lanes).toBe(2)
    expect(layout.rows.map((row) => row.lane)).toEqual([0, 1, 0, 1, 0, 0])
    expect(layout.rows[0].out).toEqual([
      { lane: 0, row: 0 },
      { lane: 1, row: 0 },
    ])
    expect(layout.rows[4].in).toEqual([
      { lane: 0, row: 2 },
      { lane: 1, row: 3 },
    ])
    expect(layout.rows[5].out).toEqual([])
  })

  it('should give a freed lane to the next branch', () => {
    const layout = railLayout([
      { id: 'a', parents: ['c', 'b'] },
      { id: 'b', parents: ['c'] },
      { id: 'c', parents: ['e', 'd'] },
      { id: 'd', parents: ['e'] },
      { id: 'e', parents: [] },
    ])

    expect(layout.lanes).toBe(2)
    expect(layout.rows.map((row) => row.lane)).toEqual([0, 1, 0, 1, 0])
  })

  it('should keep a forced lane and let the rows after it follow', () => {
    expect(lanesOf([{}, { lane: 2 }, {}])).toEqual([0, 2, 2])
    expect(railLayout([{}, { lane: 2 }, {}]).lanes).toBe(3)
  })

  it('should ignore a lane that is not a whole number from 0 up', () => {
    expect(lanesOf([{ lane: -1 }, { lane: 1.5 }, { lane: Number.NaN }])).toEqual([0, 0, 0])
  })

  it('should run a line to the end when a parent is missing', () => {
    const { rows, warnings } = railLayout([
      { id: 'a', parents: ['gone'] },
      { id: 'b', parents: [] },
    ])

    expect(warnings).toEqual([])
    expect(rows[0].out).toEqual([{ lane: 0, row: 0 }])
    expect(rows[1].lane).toBe(1)
    expect(rows[1].through).toEqual([{ lane: 0, row: 0 }])
  })

  it('should use the first row of a duplicated id and warn', () => {
    const { rows, warnings } = railLayout([{ id: 'a' }, { id: 'a', parents: [] }, { id: 'b', parents: ['a'] }])

    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('Duplicate id "a"')
    expect(rows[0].out).toEqual([{ lane: 0, row: 2 }])
    expect(rows[2].in).toEqual([{ lane: 0, row: 2 }])
  })

  it('should leave out a row that names itself and warn', () => {
    const { rows, warnings } = railLayout([{ id: 'a', parents: ['a'] }])

    expect(warnings).toEqual(['Row 1 names itself as a parent.'])
    expect(rows[0]).toEqual({ lane: 0, in: [], out: [], through: [] })
  })

  it('should draw one line for a parent that is named twice', () => {
    const { rows } = railLayout([{ id: 'a' }, { id: 'b', parents: ['a', 'a'] }])

    expect(rows[0].out).toEqual([{ lane: 0, row: 1 }])
  })
})
