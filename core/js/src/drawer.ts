import SelectorEngine from './bootstrap/dom/selector-engine'
import Manipulator from './bootstrap/dom/manipulator'

/*
Drawer triggers with `aria-expanded`
 */
// The Drawer plugin does not write `aria-expanded`. A trigger that declares
// it - the toggler of a drawer navbar - is kept in sync with its panel here, so
// the state is announced and the toggler icon can follow it.
// js-docs-start drawer-expanded
const SELECTOR_EXPANDABLE_TRIGGER = `${Manipulator.dataSelector('toggle', 'drawer')}[aria-expanded]`

const syncDrawerTriggers = (event: Event, expanded: boolean): void => {
  if (event.defaultPrevented) {
    return
  }

  for (const trigger of document.querySelectorAll<HTMLElement>(SELECTOR_EXPANDABLE_TRIGGER)) {
    if (SelectorEngine.getElementFromSelector(trigger) === event.target) {
      trigger.setAttribute('aria-expanded', String(expanded))
    }
  }
}

document.addEventListener('show.bs.drawer', (event) => syncDrawerTriggers(event, true))
document.addEventListener('hide.bs.drawer', (event) => syncDrawerTriggers(event, false))
// A panel closed by the browser, or by `close()`, fires no `hide`
document.addEventListener('hidden.bs.drawer', (event) => syncDrawerTriggers(event, false))
// js-docs-end drawer-expanded
