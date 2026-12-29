import type { ComponentMeta } from '../lib/component-meta'

export const charCountMeta = {
  component: 'CharCount',
  whenNotToUse: [],
  aliases: ['character counter', 'maxlength'],
  replaces: ['.char-count'],
  example: '<CharCount value={message} max={280} input="#shot-count-social" format="{remaining} characters left" />',
} satisfies ComponentMeta
