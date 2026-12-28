import type { ComponentMeta } from '../lib/component-meta'

export const railItemMeta = {
  component: 'RailItem',
  whenNotToUse: [],
  aliases: ['stop', 'commit', 'node'],
  replaces: ['.rail-item'],
  allowedClasses: ['list-group-item'],
  example: '<RailItem nodeId={stop.id} parents={stop.parents} hollow={stop.onRequest}>{stop.name}</RailItem>',
} satisfies ComponentMeta
