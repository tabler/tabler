import { Toast } from './bootstrap'
import { registerPlugin } from './bootstrap/util/component-functions'
import Manipulator from './bootstrap/dom/manipulator'
import SelectorEngine from './bootstrap/dom/selector-engine'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'toast')

// js-docs-start toast-init
registerPlugin(Toast, {
  triggers: [
    {
      event: 'click.bs.toast.data-api',
      selector: SELECTOR_DATA_TOGGLE,
      skipDisabled: true,
      targets: (trigger) => SelectorEngine.getElementFromSelector(trigger),
      action: ({ target }) => void Toast.getOrCreateInstance(target!).show(),
    },
  ],
})
// js-docs-end toast-init
