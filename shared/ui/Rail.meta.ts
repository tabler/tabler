import type { ComponentMeta } from '../lib/component-meta'

export const railMeta = {
  component: 'Rail',
  whenNotToUse: [],
  aliases: ['route', 'commit graph', 'branch graph', 'lanes'],
  replaces: ['.rail'],
  allowedClasses: ['list-group', 'list-group-flush'],
  example: '<Rail lanes={2}>…</Rail>',
} satisfies ComponentMeta
