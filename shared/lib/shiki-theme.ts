// Docs syntax highlighting: the light theme, the theme pair and the bracket
// colorizer, shared by markdown fences (astro.config), `<Code>` and highlightCode().
import { transformerColorizedBrackets } from '@shikijs/colorized-brackets'
import type { ShikiTransformer, ThemeRegistration } from 'shiki'

const fg = '#14171d'
const comment = '#636b7c'
const keyword = '#7600ba'
const string = '#007500'
const func = '#0247ba'
const constant = '#006767'
const type = '#973a01'
const name = '#b1101b'

export const tablerLight: ThemeRegistration = {
  name: 'tabler-light',
  type: 'light',
  colors: {
    'editor.foreground': fg,
    'editor.background': '#ffffff',
  },
  // A rule for a longer scope wins over a shorter one, so each scope is listed once.
  settings: [
    { settings: { foreground: fg } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: comment } },
    {
      scope: ['keyword', 'storage', 'variable.language', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.delete', 'keyword.operator.word', 'keyword.operator.logical.python', 'punctuation.definition.keyword', 'punctuation.definition.interpolation'],
      settings: { foreground: keyword },
    },
    // `=`, `?`, `|`, `&&`, `=>` stay in the text color; only word operators are keywords.
    {
      scope: ['keyword.operator', 'storage.type.function.arrow', 'punctuation', 'meta.template.expression', 'meta.embedded', 'variable', 'support.variable', 'support.constant.json', 'support.constant.math'],
      settings: { foreground: fg },
    },
    {
      scope: ['string', 'punctuation.definition.string', 'constant.other.option', 'markup.inserted', 'markup.inline.raw'],
      settings: { foreground: string },
    },
    {
      scope: ['entity.name.function', 'support.function', 'variable.function', 'entity.name.command', 'new.expr entity.name.type', 'markup.underline.link'],
      settings: { foreground: func },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.other.color', 'support.constant', 'keyword.other.unit', 'constant.character.entity', 'punctuation.definition.constant', 'punctuation.definition.entity'],
      settings: { foreground: constant },
    },
    {
      scope: [
        'entity.name.type',
        'entity.name.class',
        'entity.other.inherited-class',
        'support.type',
        'support.class',
        'entity.other.attribute-name.class.css',
        'entity.other.attribute-name.id.css',
        'entity.other.attribute-name.pseudo-class.css',
        'entity.other.attribute-name.pseudo-element.css',
        // A Sass variable read inside `#{…}`.
        'variable.interpolation variable.scss',
        'markup.changed',
      ],
      settings: { foreground: type },
    },
    {
      scope: [
        'entity.name.tag',
        'entity.other.attribute-name',
        'meta.object-literal.key',
        'support.type.property-name',
        'meta.property-name',
        // Custom properties (`--name`) and Sass variables (`$name`).
        'variable.scss',
        'variable.css',
        'variable.argument.css',
        'markup.deleted',
      ],
      settings: { foreground: name },
    },
    { scope: ['markup.heading', 'markup.bold'], settings: { fontStyle: 'bold' } },
    { scope: ['markup.italic'], settings: { fontStyle: 'italic' } },
  ],
}

export const SHIKI_THEMES = { light: tablerLight, dark: 'one-dark-pro' } as const

/** Theme names, for `codeToHtml()` on a highlighter that has both themes loaded. */
export const SHIKI_THEME_NAMES = { light: 'tabler-light', dark: 'one-dark-pro' } as const

/** Marks the added and removed lines of a `diff` block, so docs.scss can give them a background. */
const transformerDiffLines: ShikiTransformer = {
  name: 'tabler:diff-lines',
  code(node) {
    if (this.options.lang === 'diff') this.addClassToHast(node, 'docs-diff')
  },
  line(node, line) {
    if (this.options.lang !== 'diff') return
    const text = this.source.split(/\r?\n/)[line - 1] ?? ''
    // `+++ b/file` and `--- a/file` name the files; they are not changed lines.
    if (/^(\+\+\+|---) /.test(text)) return
    if (text.startsWith('+')) this.addClassToHast(node, 'docs-diff-add')
    else if (text.startsWith('-')) this.addClassToHast(node, 'docs-diff-remove')
  },
}

// Bracket pairs are colored by nesting depth; the last color marks an unmatched
// bracket. The dark theme uses the colors the transformer ships for it.
export const SHIKI_TRANSFORMERS: ShikiTransformer[] = [
  transformerColorizedBrackets({
    themes: { 'tabler-light': ['#7c4e06', '#9b2d58', '#0c6c5c', '#d63939'] },
  }),
  transformerDiffLines,
]
