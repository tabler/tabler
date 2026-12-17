import type { ComponentMeta } from '../lib/component-meta'

export const alertMeta = {
  component: 'Alert',
  whenNotToUse: [],
  aliases: ['message', 'notice'],
  replaces: ['.alert'],
  example: '<Alert variant="important" color="danger" title="An error occurred!" action="Try again" />',
} satisfies ComponentMeta
