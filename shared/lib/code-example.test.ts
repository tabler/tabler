import { describe, expect, it } from 'vitest'
import { beautifyHtml, highlightCode } from './code-example'

describe('beautifyHtml', () => {
  it('re-indents nested markup with two spaces', () => {
    expect(beautifyHtml('<div>\n<span>x</span>\n</div>')).toBe('<div>\n  <span>x</span>\n</div>')
  })

  it('gives inline elements their own line', () => {
    // Examples reach this function as a single line — MDX drops the whitespace
    // between sibling elements — so line breaks have to be added back.
    expect(beautifyHtml('<div><span>x</span></div>')).toBe('<div>\n  <span>x</span>\n</div>')
  })

  it('starts a comment that follows an element on its own line', () => {
    // Icon examples are a comment plus an svg, repeated — without the break the
    // next comment ends up on the closing tag of the icon before it.
    expect(beautifyHtml('<svg></svg><!-- next --><svg></svg>')).toBe('<svg></svg>\n<!-- next -->\n<svg></svg>')
  })
})

describe('highlightCode', () => {
  it('renders shiki-highlighted html for the given language', async () => {
    const html = await highlightCode('<a href="#">x</a>', 'html')
    expect(html).toContain('<pre')
    expect(html).toContain('shiki')
  })
  it('marks the added and removed lines of a diff', async () => {
    const html = await highlightCode('--- a/x.css\n+++ b/x.css\n  a\n- b\n+ c', 'diff')
    expect(html).toContain('class="docs-diff"')
    expect(html.match(/class="line[^"]*"/g)).toEqual(['class="line"', 'class="line"', 'class="line"', 'class="line docs-diff-remove"', 'class="line docs-diff-add"'])
  })

  it('leaves a line that starts with a minus alone in other languages', async () => {
    expect(await highlightCode('- item', 'yaml')).not.toContain('docs-diff')
  })
})
