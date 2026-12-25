import type { ComponentMeta } from '../lib/component-meta'

export const colorpickerMeta = {
  component: 'Colorpicker',
  whenNotToUse: [],
  aliases: ['color input'],
  replaces: ['.colorpicker'],
  example: '<Colorpicker value={value} format={format} id={`colorpicker-format-${format}`} />',
} satisfies ComponentMeta
