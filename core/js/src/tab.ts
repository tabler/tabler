import { Tab } from './bootstrap'
import { onDOMContentLoaded } from './bootstrap/util/index'
import Manipulator from './bootstrap/dom/manipulator'

// js-docs-start tab-init
export const EnableActivationTabsFromLocationHash = (): void => {
  const locationHash: string = window.location.hash

  if (!locationHash) {
    return
  }

  for (const tab of document.querySelectorAll<HTMLAnchorElement>(Manipulator.dataSelector('toggle', 'tab'))) {
    if (tab.hash !== locationHash) {
      continue
    }

    // A tab link outside a .nav/.list-group has no parent to switch in;
    // show() would throw and stop the rest of the bundle.
    try {
      void Tab.getOrCreateInstance(tab).show()
    } catch (error) {
      console.error(error)
    }
  }
}

onDOMContentLoaded(EnableActivationTabsFromLocationHash)
// js-docs-end tab-init
