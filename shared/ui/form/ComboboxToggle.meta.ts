import type { ComponentMeta } from '../../lib/component-meta'

export const comboboxToggleMeta = {
  component: 'ComboboxToggle',
  whenNotToUse: [],
  aliases: ['combobox button'],
  replaces: ['.combobox-toggle'],
  example: '<ComboboxToggle name="role" placeholder="Choose a role…" aria-labelledby="role-label" />',
} satisfies ComponentMeta
