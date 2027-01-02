import type { ComponentMeta } from '../../lib/component-meta'

export const inputMeta = {
  component: 'Input',
  whenNotToUse: [
    {
      when: 'Only a `placeholder` says what the field is for',
      why: 'The placeholder is gone after the first character, and many screen readers do not read it as a name.',
      instead: '<FormGroup label="Email" for="…"> around it, or `aria-label` when there is no room for a label',
    },
  ],
  aliases: ['text field', 'text input'],
  replaces: ['.form-control'],
  example: '<FormGroup label="Email" for="email"><Input type="email" id="email" name="email" /></FormGroup>',
  allowedClasses: ['font-monospace', 'text-end', 'ps-0', 'pe-0'],
} satisfies ComponentMeta
