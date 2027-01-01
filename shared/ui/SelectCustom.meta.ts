import type { ComponentMeta } from '../lib/component-meta'

export const selectCustomMeta = {
  component: 'SelectCustom',
  whenNotToUse: [
    {
      when: 'the rich options must look the same in every browser',
      why: 'it uses the CSS customizable select API, which only Chromium supports; other browsers show a plain native select',
      instead: 'Select',
    },
  ],
  aliases: ['customizable select', 'base-select', 'rich select'],
  example: '<FormGroup label="Status" for="status"><SelectCustom id="status" options={statusOptions} /></FormGroup>',
} satisfies ComponentMeta
