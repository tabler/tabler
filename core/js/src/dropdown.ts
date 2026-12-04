import Dropdown from './bootstrap/dropdown'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'

// js-docs-start dropdown-init
registerPlugin(Dropdown, {
  selector: '[data-bs-toggle="dropdown"], [data-tblr-toggle="dropdown"]',
  when: 'interaction',
  events: ['click', 'keydown'],
  config: (element) => ({
    boundary: dataOption(element, 'boundary') === 'viewport' ? document.documentElement : ('clippingParents' as const),
  }),
})
// js-docs-end dropdown-init
