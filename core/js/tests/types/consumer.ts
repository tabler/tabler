/**
 * Type test of the public API, written the way a project that installs
 * `@tabler/core` uses it. Nothing here runs: the file only has to compile.
 *
 * It is compiled twice. `pnpm run type-check` resolves `@tabler/core` to the
 * sources. `pnpm run test:types` resolves it the way a project does, through
 * `exports` in `package.json` to the declarations in `dist/types`, so a wrong
 * declaration or a wrong `exports` entry fails the second run.
 */

import { Colorpicker, Combobox, Datepicker, Dropdown, Modal, PasswordToggle, Range, Tab, Toast, Tooltip, bootstrap, dispose, init } from '@tabler/core'
import type { BootstrapEvent, CarouselConfigInput, ColorpickerConfig, ColorpickerConfigInput, ComboboxConfigInput, DatepickerConfig, DropdownConfig, DropdownConfigInput, ModalConfig, ModalConfigInput, PasswordToggleConfigInput, RangeConfigInput, ToastConfigInput, TooltipConfig, TooltipConfigInput } from '@tabler/core'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
const expectType = <Expected>(value: Expected): Expected => value
const assert = <T extends true>(): T | undefined => undefined
// Fails to compile unless the value has exactly the expected type
const expectExact =
  <Expected>() =>
  <Actual>(value: Actual, ..._match: Equal<Actual, Expected> extends true ? [] : [never]): Actual =>
    value

const element = document.createElement('div')

// The instance getters return the class they are called on
const modal = expectExact<Modal>()(Modal.getOrCreateInstance(element))
expectExact<Tab | null>()(Tab.getInstance(element))
expectExact<Combobox>()(Combobox.getOrCreateInstance(element))
expectExact<Colorpicker>()(Colorpicker.getOrCreateInstance(element))
expectExact<Dropdown>()(bootstrap.Dropdown.getOrCreateInstance(element))

// @ts-expect-error a Modal is typed as a Modal, not as the base class
expectExact<{ dispose(): void }>()(Modal.getOrCreateInstance(element))

// @ts-expect-error a Modal is not a Tooltip
expectType<Tooltip>(Modal.getOrCreateInstance(element))

// Public methods are callable without a cast
void modal.show()
void modal.hide()
modal.dispose()
void Tab.getInstance(element)?.show()
void Toast.getOrCreateInstance(element).show()

// Constructors take the element or a selector, and a partial config
const modalConfig: ModalConfigInput = { backdrop: 'static', keyboard: false }
new Modal(element, modalConfig)
new Modal('#modal')
new Toast(element, { delay: 1000 } satisfies ToastConfigInput)
new Tooltip(element, { title: 'Hello', placement: 'top' } satisfies TooltipConfigInput)
new Dropdown(element, { submenuTrigger: 'click', submenuDelay: 200 } satisfies DropdownConfigInput)
new Combobox(element, {} satisfies ComboboxConfigInput)
new Colorpicker(element, {} satisfies ColorpickerConfigInput)
new Datepicker(element)
new Range(element, { bubble: true, formatter: (value) => `${value}%` } satisfies RangeConfigInput).update()
new PasswordToggle(element, { target: '#password' } satisfies PasswordToggleConfigInput).show()

// @ts-expect-error `keyboard` is a boolean
expectType<ModalConfigInput>({ keyboard: 'yes' })

// The config types are exported, and the full config has every key
assert<Equal<ModalConfig['keyboard'], boolean>>()
assert<Equal<DropdownConfig['submenuTrigger'], 'both' | 'click' | 'hover'>>()
assert<Equal<ModalConfig['modal'], boolean>>()
assert<Equal<ModalConfig['backdrop'], boolean | 'static'>>()
new Modal(element, { modal: false })
assert<Equal<Required<CarouselConfigInput>['wrap'], boolean>>()
expectType<keyof TooltipConfig>('placement')
expectType<keyof DatepickerConfig>('dateMin')
expectType<keyof ColorpickerConfig>('swatches')

// Static members
expectType<string>(Modal.NAME)
expectType<string>(Modal.DATA_KEY)
expectType<string>(Modal.EVENT_KEY)
expectType<string>(Modal.VERSION)

// An event with a payload keeps the payload keys
const shown = new Event('shown.bs.modal') as BootstrapEvent<{ relatedTarget: HTMLElement | null }>
expectType<HTMLElement | null>(shown.relatedTarget)
expectType<boolean>(shown.defaultPrevented)

init(element)
dispose(element)
