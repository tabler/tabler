import SelectorEngine from './bootstrap/dom/selector-engine'
import Manipulator from './bootstrap/dom/manipulator'

/*
Offcanvas triggers with `aria-expanded`
 */
// The Offcanvas plugin does not write `aria-expanded`. A trigger that declares
// it - the toggler of a drawer navbar - is kept in sync with its panel here, so
// the state is announced and the toggler icon can follow it.
// js-docs-start offcanvas-expanded
const SELECTOR_EXPANDABLE_TRIGGER = `${Manipulator.dataSelector('toggle', 'offcanvas')}[aria-expanded]`

const syncOffcanvasTriggers = (event: Event, expanded: boolean): void => {
  if (event.defaultPrevented) {
    return
  }

  for (const trigger of document.querySelectorAll<HTMLElement>(SELECTOR_EXPANDABLE_TRIGGER)) {
    if (SelectorEngine.getElementFromSelector(trigger) === event.target) {
      trigger.setAttribute('aria-expanded', String(expanded))
    }
  }
}

document.addEventListener('show.bs.offcanvas', (event) => syncOffcanvasTriggers(event, true))
document.addEventListener('hide.bs.offcanvas', (event) => syncOffcanvasTriggers(event, false))
// A panel closed by the browser, or by `close()`, fires no `hide`
document.addEventListener('hidden.bs.offcanvas', (event) => syncOffcanvasTriggers(event, false))
// js-docs-end offcanvas-expanded
