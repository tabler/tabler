import type { ComponentMeta } from '../lib/component-meta'

export const pageTitleMeta = {
  component: 'PageTitle',
  whenNotToUse: [],
  aliases: ['page heading'],
  replaces: ['.page-title'],
  example: "<PageTitle>Let's set up your account</PageTitle>",
} satisfies ComponentMeta
