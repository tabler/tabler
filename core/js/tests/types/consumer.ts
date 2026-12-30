/**
 * Type test of the public API, written the way a project that installs
 * `@tabler/core` uses it. Nothing here runs: the file only has to compile.
 *
 * It is compiled twice. `pnpm run type-check` resolves `@tabler/core` to the
 * sources. `pnpm run test:types` resolves it the way a project does, through
 * `exports` in `package.json` to the declarations in `dist/types`, so a wrong
 * declaration or a wrong `exports` entry fails the second run.
 */

import { Colorpicker, Combobox, Datepicker, Dialog, Menu, PasswordToggle, Range, Tab, Toast, Tooltip, bootstrap, dispose, init } from '@tabler/core'
import type { BootstrapEvent, CarouselConfigInput, ColorpickerConfig, ColorpickerConfigInput, ComboboxConfigInput, DatepickerConfig, MenuConfig, MenuConfigInput, DialogConfig, DialogConfigInput, PasswordToggleConfigInput, RangeConfigInput, ToastConfigInput, TooltipConfig, TooltipConfigInput } from '@tabler/core'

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
const dialog = expectExact<Dialog>()(Dialog.getOrCreateInstance(element))
expectExact<Tab | null>()(Tab.getInstance(element))
expectExact<Combobox>()(Combobox.getOrCreateInstance(element))
expectExact<Colorpicker>()(Colorpicker.getOrCreateInstance(element))
expectExact<Menu>()(bootstrap.Menu.getOrCreateInstance(element))

// @ts-expect-error a Dialog is typed as a Dialog, not as the base class
expectExact<{ dispose(): void }>()(Dialog.getOrCreateInstance(element))

// @ts-expect-error a Dialog is not a Tooltip
expectType<Tooltip>(Dialog.getOrCreateInstance(element))

// Public methods are callable without a cast
void dialog.show()
void dialog.hide()
dialog.dispose()
void Tab.getInstance(element)?.show()
void Toast.getOrCreateInstance(element).show()

// Constructors take the element or a selector, and a partial config
const dialogConfig: DialogConfigInput = { backdrop: 'static', keyboard: false }
new Dialog(element, dialogConfig)
new Dialog('#dialog')
new Toast(element, { delay: 1000 } satisfies ToastConfigInput)
new Tooltip(element, { title: 'Hello', placement: 'top' } satisfies TooltipConfigInput)
new Menu(element, { submenuTrigger: 'click', submenuDelay: 200 } satisfies MenuConfigInput)
new Menu(element, { container: true, floatingConfig: { strategy: 'fixed' }, menu: element, strategy: 'fixed' } satisfies MenuConfigInput)
new Combobox(element, {} satisfies ComboboxConfigInput)
new Combobox(element, { allowCustom: true, createOnBlur: true, input: '#value', separator: ',' } satisfies ComboboxConfigInput).add('new')
new Colorpicker(element, {} satisfies ColorpickerConfigInput)
new Datepicker(element)
new Range(element, { bubble: true, formatter: (value) => `${value}%` } satisfies RangeConfigInput).update()
new PasswordToggle(element, { target: '#password' } satisfies PasswordToggleConfigInput).show()

// @ts-expect-error `keyboard` is a boolean
expectType<DialogConfigInput>({ keyboard: 'yes' })

// The config types are exported, and the full config has every key
assert<Equal<DialogConfig['keyboard'], boolean>>()
assert<Equal<MenuConfig['submenuTrigger'], 'both' | 'click' | 'hover'>>()
assert<Equal<DialogConfig['modal'], boolean>>()
assert<Equal<DialogConfig['backdrop'], boolean | 'static'>>()
new Dialog(element, { modal: false })
assert<Equal<Required<CarouselConfigInput>['wrap'], boolean>>()
expectType<keyof TooltipConfig>('placement')
expectType<keyof DatepickerConfig>('dateMin')
expectType<keyof ColorpickerConfig>('swatches')

// Static members
expectType<string>(Dialog.NAME)
expectType<string>(Dialog.DATA_KEY)
expectType<string>(Dialog.EVENT_KEY)
expectType<string>(Dialog.VERSION)

// An event with a payload keeps the payload keys
const shown = new Event('shown.bs.dialog') as BootstrapEvent<{ relatedTarget: HTMLElement | null }>
expectType<HTMLElement | null>(shown.relatedTarget)
expectType<boolean>(shown.defaultPrevented)

init(element)
dispose(element)
