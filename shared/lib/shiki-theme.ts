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
  settings: [
    { settings: { foreground: fg } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: comment } },
    {
      scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'variable.language', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python'],
      settings: { foreground: keyword },
    },
    // `=`, `?`, `|`, `&&`, `=>` stay in the text color; only word operators are keywords.
    {
      scope: [
        'keyword.operator',
        'keyword.operator.assignment',
        'storage.type.function.arrow',
        'punctuation',
        'punctuation.definition.tag',
        'punctuation.definition.template-expression',
        'meta.template.expression',
        'meta.embedded',
        'variable',
        'variable.parameter',
        'variable.other.property',
        'support.variable',
        'support.constant.json',
        'support.constant.math',
      ],
      settings: { foreground: fg },
    },
    { scope: ['keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.delete', 'keyword.operator.word'], settings: { foreground: keyword } },
    { scope: ['string', 'punctuation.definition.string', 'string.unquoted', 'constant.other.option', 'markup.inserted', 'markup.inline.raw'], settings: { foreground: string } },
    {
      scope: ['entity.name.function', 'support.function', 'variable.function', 'entity.name.command', 'new.expr entity.name.type', 'markup.underline.link'],
      settings: { foreground: func },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.other.color', 'support.constant', 'keyword.other.unit', 'constant.character.entity'],
      settings: { foreground: constant },
    },
    { scope: ['support.constant.json', 'support.constant.math'], settings: { foreground: fg } },
    {
      scope: [
        'entity.name.type',
        'entity.name.class',
        'entity.other.inherited-class',
        'support.type',
        'support.class',
        'support.class.component',
        'entity.other.attribute-name.class.css',
        'entity.other.attribute-name.id.css',
        'entity.other.attribute-name.pseudo-class.css',
        'entity.other.attribute-name.pseudo-element.css',
        'markup.changed',
      ],
      settings: { foreground: type },
    },
    {
      scope: ['entity.name.tag', 'entity.other.attribute-name', 'meta.object-literal.key', 'support.type.property-name', 'meta.property-name', 'markup.deleted'],
      settings: { foreground: name },
    },
    { scope: ['new.expr entity.name.type'], settings: { foreground: func } },
    { scope: ['punctuation.definition.keyword'], settings: { foreground: keyword } },
    { scope: ['punctuation.definition.constant', 'punctuation.definition.entity'], settings: { foreground: constant } },
    { scope: ['markup.heading', 'markup.bold'], settings: { fontStyle: 'bold' } },
    { scope: ['markup.italic'], settings: { fontStyle: 'italic' } },
  ],
}

export const SHIKI_THEMES = { light: tablerLight, dark: 'one-dark-pro' } as const

/** Theme names, for `codeToHtml()` on a highlighter that has both themes loaded. */
export const SHIKI_THEME_NAMES = { light: 'tabler-light', dark: 'one-dark-pro' } as const

// Bracket pairs are colored by nesting depth; the last color marks an unmatched
// bracket. The dark theme uses the colors the transformer ships for it.
export const SHIKI_TRANSFORMERS: ShikiTransformer[] = [
  transformerColorizedBrackets({
    themes: { 'tabler-light': ['#7c4e06', '#9b2d58', '#0c6c5c', '#d63939'] },
  }),
]
