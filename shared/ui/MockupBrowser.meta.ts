import type { ComponentMeta } from '../lib/component-meta'

export const mockupBrowserMeta = {
  component: 'MockupBrowser',
  whenNotToUse: [],
  aliases: ['browser window'],
  replaces: ['.mockup-browser'],
  example: '<MockupBrowser url="preview.tabler.io" secure>…</MockupBrowser>',
} satisfies ComponentMeta
