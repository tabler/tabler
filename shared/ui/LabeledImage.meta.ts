import type { ComponentMeta } from '../lib/component-meta'

export const labeledImageMeta = {
  component: 'LabeledImage',
  whenNotToUse: [],
  aliases: ['image with label'],
  replaces: ['.img-labeled'],
  example: '<LabeledImage><img src="photo.jpg" class="rounded" width="240" alt="A book on the grass" /><ImageLabel>AI</ImageLabel></LabeledImage>',
} satisfies ComponentMeta
