import type { ComponentMeta } from '../lib/component-meta'

export const wysiwygMeta = {
  component: 'Wysiwyg',
  whenNotToUse: [],
  aliases: ['rich text editor'],
  example: '<Wysiwyg id="product-description" content={description} />',
} satisfies ComponentMeta
