import type { ComponentMeta } from '../../lib/component-meta'

export const selectGroupMeta = {
  component: 'SelectGroup',
  whenNotToUse: [],
  aliases: ['option tiles', 'radio cards'],
  replaces: ['.form-selectgroup', '.form-selectgroup-boxes'],
  example: '<FormGroup as="fieldset" label="Size"><SelectGroup><SelectGroupItem name="size" value="s" title="S" /></SelectGroup></FormGroup>',
} satisfies ComponentMeta
