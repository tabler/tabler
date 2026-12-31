import { Dropdown } from './bootstrap'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'
import Manipulator from './bootstrap/dom/manipulator'

// js-docs-start dropdown-init
registerPlugin(Dropdown, {
  selector: Manipulator.dataSelector('toggle', 'dropdown'),
  when: 'ready',
  config: (element) => ({
    boundary: dataOption(element, 'boundary') === 'viewport' ? document.documentElement : ('clippingParents' as const),
  }),
})
// js-docs-end dropdown-init
