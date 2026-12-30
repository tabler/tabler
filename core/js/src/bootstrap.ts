import { arrow, autoPlacement, autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'

// The middleware the components use, so a `positionConfig` can be built without
// pulling in Floating UI separately.
export const FloatingUI = { arrow, autoPlacement, autoUpdate, computePosition, flip, offset, shift }

export { default as Alert } from './bootstrap/alert'
export { default as Button } from './bootstrap/button'
export { default as Carousel } from './bootstrap/carousel'
export { default as Collapse } from './bootstrap/collapse'
export { default as Dropdown } from './bootstrap/dropdown'
export { default as Modal } from './bootstrap/modal'
export { default as NavOverflow } from './bootstrap/nav-overflow'
export { default as Offcanvas } from './bootstrap/offcanvas'
export { default as Popover } from './bootstrap/popover'
export { default as Range } from './bootstrap/range'
export { default as ScrollSpy } from './bootstrap/scrollspy'
export { default as Tab } from './bootstrap/tab'
export { default as Toast } from './bootstrap/toast'
export { default as Toggler } from './bootstrap/toggler'
export { default as Tooltip } from './bootstrap/tooltip'

export type { CarouselConfig, CarouselConfigInput } from './bootstrap/carousel'
export type { CollapseConfig, CollapseConfigInput } from './bootstrap/collapse'
export type { DropdownConfig, DropdownConfigInput } from './bootstrap/dropdown'
export type { ModalConfig, ModalConfigInput } from './bootstrap/modal'
export type { NavOverflowConfig, NavOverflowConfigInput } from './bootstrap/nav-overflow'
export type { OffcanvasConfig, OffcanvasConfigInput } from './bootstrap/offcanvas'
export type { PopoverConfig, PopoverConfigInput } from './bootstrap/popover'
export type { RangeConfig, RangeConfigInput } from './bootstrap/range'
export type { ScrollSpyConfig, ScrollSpyConfigInput } from './bootstrap/scrollspy'
export type { ToastConfig, ToastConfigInput } from './bootstrap/toast'
export type { TogglerConfig, TogglerConfigInput } from './bootstrap/toggler'
export type { TooltipConfig, TooltipConfigInput } from './bootstrap/tooltip'
export type { BootstrapEvent, DelegatedEvent } from './bootstrap/dom/event-handler'

import { registerPlugin } from './bootstrap/util/component-functions'
import Alert from './bootstrap/alert'
import Button from './bootstrap/button'
import Carousel from './bootstrap/carousel'
import Collapse from './bootstrap/collapse'
import Dropdown from './bootstrap/dropdown'
import Modal from './bootstrap/modal'
import NavOverflow from './bootstrap/nav-overflow'
import Offcanvas from './bootstrap/offcanvas'
import Popover from './bootstrap/popover'
import Range from './bootstrap/range'
import ScrollSpy from './bootstrap/scrollspy'
import Tab from './bootstrap/tab'
import Toast from './bootstrap/toast'
import Toggler from './bootstrap/toggler'
import Tooltip from './bootstrap/tooltip'

export const bootstrap = {
  Alert,
  Button,
  Carousel,
  Collapse,
  Dropdown,
  Modal,
  NavOverflow,
  Offcanvas,
  Popover,
  Range,
  ScrollSpy,
  Tab,
  Toast,
  Toggler,
  Tooltip,
}

for (const Plugin of Object.values(bootstrap)) {
  registerPlugin(Plugin)
}
