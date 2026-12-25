import { Tooltip } from './bootstrap'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'
import Manipulator from './bootstrap/dom/manipulator'

// js-docs-start tooltip-init
// `data-bs-delay` on the element, or `delay` in `data-bs-config`, wins over the shorter default delay.
registerPlugin(Tooltip, {
  selector: Manipulator.dataSelector('toggle', 'tooltip'),
  when: 'interaction',
  events: ['mouseover', 'focusin', 'click'],
  config: (element) => ({
    delay: dataOption(element, 'delay') ?? { show: 50, hide: 50 },
    placement: dataOption(element, 'placement') ?? 'auto',
  }),
})
// js-docs-end tooltip-init
