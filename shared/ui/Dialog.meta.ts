import type { ComponentMeta } from '../lib/component-meta'

export const dialogMeta = {
  component: 'Dialog',
  whenNotToUse: [],
  aliases: ['modal', 'popup', 'lightbox'],
  replaces: ['.dialog', '.dialog-status'],
  example: '<Dialog dialogId="rename"><DialogHeader title="Rename project" titleId="dialog-rename-title" /><DialogBody>…</DialogBody><DialogFooter>…</DialogFooter></Dialog>',
} satisfies ComponentMeta
