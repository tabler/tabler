// Puts every markdown code block in a `.docs-code` box, the same one the docs
// components (Example, CodeSnippet) render. The box is what the copy button and
// the "Expand code" button are placed against: the `<pre>` itself scrolls.
export function wrapCode() {
  return {
    name: 'wrap-code',
    element: {
      filter: ['pre'],
      visit(node, ctx) {
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'div',
          properties: { className: ['docs-code'] },
          children: [],
        })
      },
    },
  }
}
