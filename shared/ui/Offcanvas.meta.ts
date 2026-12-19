import type { ComponentMeta } from '../lib/component-meta'

export const offcanvasMeta = {
  component: 'Offcanvas',
  whenNotToUse: [],
  aliases: ['drawer', 'side panel'],
  example: '<Offcanvas direction="bottom" show class="h-auto" tabindex="-1" id="offcanvasBottom" aria-modal="true" role="dialog"><OffcanvasBody>…</OffcanvasBody></Offcanvas>',
  allowedClasses: ['h-100', 'h-auto'],
} satisfies ComponentMeta
