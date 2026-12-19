import type { ComponentMeta } from '../lib/component-meta'

export const formGroupMeta = {
  component: 'FormGroup',
  whenNotToUse: [],
  aliases: ['field', 'form field', 'label'],
  replaces: ['.form-label'],
  example: '<FormGroup label="First name" required for="signature-first-name"><input type="text" class="form-control" id="signature-first-name" name="first_name" /></FormGroup>',
} satisfies ComponentMeta
