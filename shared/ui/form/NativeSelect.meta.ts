import type { ComponentMeta } from '../../lib/component-meta'

export const nativeSelectMeta = {
  component: 'NativeSelect',
  whenNotToUse: [],
  aliases: ['select', 'dropdown list'],
  replaces: ['.form-select'],
  example: '<FormGroup label="Priority" for="priority"><NativeSelect id="priority"><option value="low">Low</option></NativeSelect></FormGroup>',
} satisfies ComponentMeta
