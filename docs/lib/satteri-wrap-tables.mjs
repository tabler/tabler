// A markdown table is only as wide as the prose column, so an options table
// with four columns either squeezes its description or, on a phone, pushes the
// whole page sideways. Every docs system (Starlight, VitePress, GitHub) puts
// the table in a scrolling box instead; this does the same with a wrapper
// element, which keeps the `<table>` semantics that `display: block` on the
// table itself would throw away. Only markdown tables are elements here —
// literal `<table>` markup inside an <Example> is JSX and is left alone.
//
// The styles keep every cell but the last on one line, which suits names,
// types and defaults. A table whose leading cells hold sentences gets the
// `docs-table-prose` class, so those cells can wrap.
const PROSE_CELL_LENGTH = 40

function textLength(node) {
  if (node.type === 'text') return node.value.trim().length
  return (node.children ?? []).reduce((sum, child) => sum + textLength(child), 0)
}

function elements(node, tagNames) {
  return (node.children ?? []).filter((child) => child.type === 'element' && tagNames.includes(child.tagName))
}

function hasProseCells(table) {
  return elements(table, ['tbody'])
    .flatMap((body) => elements(body, ['tr']))
    .some((row) =>
      elements(row, ['td'])
        .slice(0, -1)
        .some((cell) => textLength(cell) > PROSE_CELL_LENGTH),
    )
}

export function wrapTables() {
  return {
    name: 'wrap-tables',
    element: {
      filter: ['table'],
      visit(node, ctx) {
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'div',
          properties: { className: hasProseCells(node) ? ['docs-table', 'docs-table-prose'] : ['docs-table'] },
          children: [],
        })
      },
    },
  }
}
