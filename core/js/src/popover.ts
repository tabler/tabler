import Popover from './bootstrap/popover'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'

// js-docs-start popover-init
registerPlugin(Popover, {
  selector: '[data-bs-toggle="popover"], [data-tblr-toggle="popover"]',
  when: 'interaction',
  events: ['mouseover', 'focusin', 'click'],
  config: (element) => ({
    delay: dataOption(element, 'delay') ?? { show: 50, hide: 50 },
    placement: dataOption(element, 'placement') ?? 'auto',
  }),
})
// js-docs-end popover-init
