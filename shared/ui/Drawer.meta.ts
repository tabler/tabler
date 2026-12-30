import type { ComponentMeta } from '../lib/component-meta'

export const drawerMeta = {
  component: 'Drawer',
  whenNotToUse: [],
  aliases: ['offcanvas', 'side panel'],
  example: '<Drawer direction="bottom" show class="h-auto" id="drawerBottom" aria-label="Cookies"><DrawerBody>…</DrawerBody></Drawer>',
  allowedClasses: ['h-100', 'h-auto'],
} satisfies ComponentMeta
