import type { ComponentMeta } from '../lib/component-meta'

export const buttonMeta = {
  component: 'Button',
  whenNotToUse: [
    {
      when: 'A solid color other than primary or danger',
      why: 'Color on a button says how important or how destructive the action is. Any other color says neither.',
      instead: '`color="primary"` for the main action, no color for the rest',
    },
    {
      when: '`variant="ghost"` on an ordinary action',
      why: 'A ghost button has no border, so it is hard to tell from text. It is kept for a destructive action that should not stand out.',
      instead: '`<Button>` without a variant; `variant="ghost"` only with `color="danger"`',
    },
    {
      when: '`class="w-100"` to fill the width',
      why: 'The component has a prop for it, so one spelling covers every full-width button.',
      instead: '`block`',
    },
    {
      when: '`class="btn-action"` for a quiet icon button',
      why: 'The component has a prop for it, so every quiet icon button is written the same way.',
      instead: '`action`',
    },
    {
      when: '`class="dropdown-toggle"` for the arrow of a menu button',
      why: 'The component has a prop for it, so every menu button is written the same way.',
      instead: '`caret`',
    },
    {
      when: 'An icon or a short word inside a field, such as "Clear search"',
      why: 'A button has its own height and padding, so it does not fit inside an input.',
      instead: '`<InputGroupLink secondary aria-label="Clear search">` inside `InputGroupText`',
    },
  ],
  limits: {
    maxLabelChars: 24,
    maxPerView: { prop: 'color', value: 'primary', max: 1 },
  },
  aliases: ['btn', 'CTA', 'action'],
  replaces: ['.btn'],
  example: '<Button text="Save changes" color="primary" dismiss />',
  allowedClasses: ['btn-floating', 'dropdown-toggle-split', 'placeholder'],
} satisfies ComponentMeta
