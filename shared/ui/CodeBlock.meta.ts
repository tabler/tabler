import type { ComponentMeta } from '../lib/component-meta'

export const codeBlockMeta = {
  component: 'CodeBlock',
  whenNotToUse: [],
  aliases: ['snippet'],
  replaces: ['.code-block'],
  example: '<CodeBlock code="git push origin main" title="Deploy" language="Shell" />',
} satisfies ComponentMeta
