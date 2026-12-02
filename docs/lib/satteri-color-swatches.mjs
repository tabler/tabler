const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i
const FUNCTION = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([\d\s.,%/a-z+-]+\)$/i

/** @param {string} value */
export function isColor(value) {
  return HEX.test(value) || FUNCTION.test(value)
}

// Inline code that holds nothing but a color (`#1877bd`, `rgb(24 119 189)`,
// `oklch(0.55 0.13 245)`) gets a small swatch of that color in front of it, so
// a table of color values can be read without pasting each one somewhere.
// Fenced code is left alone: its `<code>` sits in a `<pre>`.
export function colorSwatches() {
  return {
    name: 'color-swatches',
    element: {
      filter: ['code'],
      visit(node, ctx) {
        if (ctx.parent(node)?.tagName === 'pre') return
        const value = ctx.textContent(node).trim()
        if (!isColor(value)) return
        ctx.prependChild(node, {
          type: 'element',
          tagName: 'span',
          properties: { className: ['docs-color-swatch'], style: `background-color: ${value}`, ariaHidden: 'true' },
          children: [],
        })
      },
    },
  }
}
