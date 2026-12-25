import type { ComponentMeta } from '../lib/component-meta'

export const socialIconMeta = {
  component: 'SocialIcon',
  whenNotToUse: [],
  aliases: ['social', 'brand logo', 'app logo'],
  replaces: ['.social'],
  example: '<SocialIcon app="facebook" size="md" ariaLabel="Facebook" />',
} satisfies ComponentMeta
