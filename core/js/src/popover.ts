import { Popover } from './bootstrap'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'
import Manipulator from './bootstrap/dom/manipulator'

// js-docs-start popover-init
registerPlugin(Popover, {
  selector: Manipulator.dataSelector('toggle', 'popover'),
  when: 'interaction',
  events: ['mouseover', 'focusin', 'click'],
  config: (element) => ({
    delay: dataOption(element, 'delay') ?? { show: 50, hide: 50 },
    placement: dataOption(element, 'placement') ?? 'auto',
  }),
})
// js-docs-end popover-init
