import { Menu } from './bootstrap'
import { dataOption } from './data-option'
import { registerPlugin } from './bootstrap/util/component-functions'
import Manipulator from './bootstrap/dom/manipulator'

// js-docs-start menu-init
registerPlugin(Menu, {
  selector: Manipulator.dataSelector('toggle', 'menu'),
  when: 'interaction',
  events: ['click', 'keydown'],
  config: (element) => ({
    boundary: dataOption(element, 'boundary') === 'viewport' ? document.documentElement : ('clippingParents' as const),
  }),
})
// js-docs-end menu-init
