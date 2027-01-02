import type { ComponentMeta } from '../lib/component-meta'

export const selectMeta = {
  component: 'Select',
  whenNotToUse: [],
  aliases: ['combobox', 'multi-select', 'tags input'],
  example: '<Select id="product-tags" multiple options={tagOptions} placeholder="Add tags" />',
} satisfies ComponentMeta
