import Tooltip from './bootstrap/tooltip'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'

// js-docs-start tooltip-init
// `data-bs-delay` on the element, or `delay` in `data-bs-config`, wins over the shorter default delay.
registerPlugin(Tooltip, {
  selector: '[data-bs-toggle="tooltip"], [data-tblr-toggle="tooltip"]',
  when: 'interaction',
  events: ['mouseover', 'focusin', 'click'],
  config: (element) => ({
    delay: dataOption(element, 'delay') ?? { show: 50, hide: 50 },
    placement: dataOption(element, 'placement') ?? 'auto',
  }),
})
// js-docs-end tooltip-init
