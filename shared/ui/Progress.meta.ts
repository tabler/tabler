import type { ComponentMeta } from '../lib/component-meta'

export const progressMeta = {
  component: 'Progress',
  whenNotToUse: [
    {
      when: '`color="primary"`',
      why: 'Primary is the default color of the bar.',
      instead: 'No `color`',
    },
  ],
  aliases: ['progress bar'],
  replaces: ['.progress'],
  example: '<Progress size="sm" value={item.progress} aria-label={`${item.name} quota attainment`} />',
  allowedClasses: ['card-progress', 'progress-separated'],
} satisfies ComponentMeta
