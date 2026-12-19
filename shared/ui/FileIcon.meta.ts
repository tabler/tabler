import type { ComponentMeta } from '../lib/component-meta'

export const fileIconMeta = {
  component: 'FileIcon',
  whenNotToUse: [],
  aliases: ['file type'],
  replaces: ['.file-icon'],
  example: '<FileIcon type="pdf" size={item.size} ariaLabel={`PDF file, ${item.label.toLowerCase()}`} />',
} satisfies ComponentMeta
