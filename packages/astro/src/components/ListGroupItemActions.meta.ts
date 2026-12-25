import type { ComponentMeta } from '../lib/component-meta'

export const listGroupItemActionsMeta = {
  component: 'ListGroupItemActions',
  whenNotToUse: [
    {
      when: 'An item that uses the slots of ListGroupItem',
      why: 'The `actions` slot of ListGroupItem already puts its content in .list-group-item-actions.',
      instead: '<ListGroupItem><Button slot="actions" … /></ListGroupItem>',
    },
  ],
  aliases: ['hover actions', 'row actions'],
  replaces: ['.list-group-item-actions'],
  example: '<ListGroupItemActions class="d-flex gap-2"><a href="#" aria-label="Archive"><Icon name="archive" /></a></ListGroupItemActions>',
} satisfies ComponentMeta
