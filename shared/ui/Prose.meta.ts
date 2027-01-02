import type { ComponentMeta } from '../lib/component-meta'

export const proseMeta = {
  component: 'Prose',
  whenNotToUse: [],
  aliases: ['rich text', 'article'],
  replaces: ['.prose'],
  example: '<Prose><Fragment set:html={licenseHtml} /></Prose>',
} satisfies ComponentMeta
