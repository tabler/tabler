import type { ComponentMeta } from '../lib/component-meta'

export const backgroundImageMeta = {
  component: 'BackgroundImage',
  whenNotToUse: [
    {
      when: 'A photo that is content, such as a product picture',
      why: 'An <img> has alternative text, loads lazily and can be saved; a background cannot.',
      instead: '<img src="…" alt="…" loading="lazy">',
    },
  ],
  aliases: ['img responsive', 'img bg', 'cover image', 'photo'],
  replaces: ['.img-responsive', '.img-bg'],
  example: '<BackgroundImage src={photo} ratio="21x9" edge="top" />',
} satisfies ComponentMeta
