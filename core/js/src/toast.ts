import { Toast } from './bootstrap'
import { registerPlugin } from './bootstrap/util/component-functions'
import Manipulator from './bootstrap/dom/manipulator'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', 'toast')

// js-docs-start toast-init
registerPlugin(Toast, {
  triggers: [
    {
      event: 'click.bs.toast.data-api',
      selector: SELECTOR_DATA_TOGGLE,
      skipDisabled: true,
      targets: 'selector',
      action: ({ target }) => void Toast.getOrCreateInstance(target!).show(),
    },
  ],
})
// js-docs-end toast-init
