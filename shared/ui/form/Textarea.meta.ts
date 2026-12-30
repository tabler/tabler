import type { ComponentMeta } from '../../lib/component-meta'

export const textareaMeta = {
  component: 'Textarea',
  whenNotToUse: [],
  aliases: ['multi-line field'],
  example: '<FormGroup label="Notes" for="notes"><Textarea id="notes" rows="3" /></FormGroup>',
  allowedStyles: ['max-height'],
} satisfies ComponentMeta
