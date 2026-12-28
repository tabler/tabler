/**
 * --------------------------------------------------------------------------
 * Tabler util/rail-layout.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

// Puts the rows of a rail on lanes. It knows nothing about the DOM: rows come
// in the order they are shown, and the result says, for every row, where its
// node is and which lines cross the row.

export type RailRow = {
  id?: string | null
  /**
   * Ids of the rows this one is joined to. `null` or `undefined` joins it to
   * the row before it, an empty list starts a new line.
   */
  parents?: string[] | null
  /** Keeps the node on this lane, counted from 0 */
  lane?: number | null
}

export type RailLine = {
  lane: number
  /** Index of the row that names the other one as a parent: the line takes its colour */
  row: number
}

export type RailRowLayout = {
  lane: number
  /** Lines that reach the node from the row above */
  in: RailLine[]
  /** Lines that leave the node for a row below */
  out: RailLine[]
  /** Lines that pass the row without touching its node */
  through: RailLine[]
}

export type RailLayout = {
  /** How many lanes the widest row needs */
  lanes: number
  rows: RailRowLayout[]
  /** What was wrong with the rows; the layout leaves these edges out */
  warnings: string[]
}

type Edge = {
  upper: number
  // Infinity when the parent is not among the rows: the line runs to the end
  lower: number
  child: number
  // The edge to the first parent keeps the lane; the others branch off
  primary: boolean
}

const firstFree = (active: (Edge | null)[], taken = -1): number => {
  let lane = 0
  while (active[lane] || lane === taken) {
    lane++
  }

  return lane
}

const isLane = (lane: unknown): lane is number => typeof lane === 'number' && Number.isInteger(lane) && lane >= 0

const railLayout = (rows: RailRow[]): RailLayout => {
  const warnings: string[] = []
  const indexById = new Map<string, number>()

  rows.forEach((row, index) => {
    if (typeof row.id !== 'string' || row.id === '') {
      return
    }

    if (indexById.has(row.id)) {
      warnings.push(`Duplicate id "${row.id}" in row ${index + 1}: the first row with this id is used.`)
      return
    }

    indexById.set(row.id, index)
  })

  // Edges by the row they start at, going down
  const outgoing: Edge[][] = rows.map(() => [])

  rows.forEach((row, child) => {
    if (!Array.isArray(row.parents)) {
      if (child > 0) {
        outgoing[child - 1].push({ upper: child - 1, lower: child, child, primary: true })
      }

      return
    }

    const seen = new Set<number>()
    let primary = true

    for (const id of new Set(row.parents)) {
      const parent = indexById.get(id)

      if (parent === child || (parent === undefined && id === row.id)) {
        warnings.push(`Row ${child + 1} names itself as a parent.`)
        continue
      }

      if (parent === undefined) {
        outgoing[child].push({ upper: child, lower: Number.POSITIVE_INFINITY, child, primary })
      } else if (!seen.has(parent)) {
        seen.add(parent)
        const upper = Math.min(parent, child)
        outgoing[upper].push({ upper, lower: Math.max(parent, child), child, primary })
      }

      primary = false
    }
  })

  // The lanes at the border between two rows, and the edge each one carries
  const active: (Edge | null)[] = []
  let lanes = 1

  const layout = rows.map((row, index): RailRowLayout => {
    const incoming: number[] = []
    active.forEach((edge, lane) => {
      if (edge?.lower === index) {
        incoming.push(lane)
      }
    })

    const lane = isLane(row.lane) ? row.lane : (incoming.find((item) => active[item]!.primary) ?? incoming[0] ?? firstFree(active))

    const lines: RailRowLayout = { lane, in: [], out: [], through: [] }

    for (const item of incoming) {
      lines.in.push({ lane: item, row: active[item]!.child })
      active[item] = null
    }

    active.forEach((edge, item) => {
      if (edge) {
        lines.through.push({ lane: item, row: edge.child })
      }
    })

    // The first parent first, then the nearest row: that edge keeps the lane.
    // Two edges that run to the end of the rail are both at Infinity, and
    // Infinity - Infinity is NaN, so the rows are compared, not subtracted.
    const edges = [...outgoing[index]].sort((a, b) => Number(b.primary) - Number(a.primary) || (a.lower === b.lower ? 0 : a.lower < b.lower ? -1 : 1))

    edges.forEach((edge, order) => {
      const target = order === 0 && !active[lane] ? lane : firstFree(active, lane)
      active[target] = edge
      lines.out.push({ lane: target, row: edge.child })
    })

    lanes = Math.max(lanes, lane + 1, active.length)

    return lines
  })

  return { lanes, rows: layout, warnings }
}

export default railLayout
