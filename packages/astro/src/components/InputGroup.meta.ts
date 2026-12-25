import type { ComponentMeta } from '../lib/component-meta'

export const inputGroupMeta = {
  component: 'InputGroup',
  whenNotToUse: [],
  aliases: ['input addon'],
  replaces: ['.input-group'],
  example: '<InputGroup id="wizard-url" prepend="https://tabler.io/" inputClass="ps-1" flat />',
} satisfies ComponentMeta
