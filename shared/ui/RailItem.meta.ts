import type { ComponentMeta } from '../lib/component-meta'

export const railItemMeta = {
  component: 'RailItem',
  whenNotToUse: [
    {
      when: 'The `node` slot gets a word, a badge or more than one element.',
      why: 'The node is a small circle on a lane. Anything wider than it covers the lines next to it.',
      instead: '<RailItem><Icon slot="node" name="check" />Tests passed</RailItem>',
    },
  ],
  aliases: ['stop', 'commit', 'node'],
  replaces: ['.rail-item'],
  allowedClasses: ['list-group-item'],
  example: '<RailItem nodeId={stop.id} parents={stop.parents} hollow={stop.onRequest}>{stop.name}</RailItem>',
} satisfies ComponentMeta
