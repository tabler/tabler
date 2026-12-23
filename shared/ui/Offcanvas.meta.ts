import type { ComponentMeta } from '../lib/component-meta'

export const offcanvasMeta = {
  component: 'Offcanvas',
  whenNotToUse: [],
  aliases: ['drawer', 'side panel'],
  example: '<Offcanvas direction="bottom" show class="h-auto" id="offcanvasBottom" aria-label="Cookies"><OffcanvasBody>…</OffcanvasBody></Offcanvas>',
  allowedClasses: ['h-100', 'h-auto'],
} satisfies ComponentMeta
