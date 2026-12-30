// Ids for elements that need one only to be tied together, such as a control and its <label for>.
//
// One counter per render, keyed by the request object, so the ids of a page start at 1 on every
// render and do not depend on the pages rendered before it: the HTML of a page stays the same
// from build to build.
const counters = new WeakMap<object, Map<string, number>>()

export function nextPageId(render: object, prefix: string): string {
  const counts = counters.get(render) ?? new Map<string, number>()
  const count = (counts.get(prefix) ?? 0) + 1
  counts.set(prefix, count)
  counters.set(render, counts)
  return `${prefix}-${count}`
}
