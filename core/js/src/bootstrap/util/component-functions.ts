/**
 * --------------------------------------------------------------------------
 * Bootstrap util/component-functions.ts
 * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)
 * --------------------------------------------------------------------------
 */

import EventHandler from '../dom/event-handler.js'
import SelectorEngine from '../dom/selector-engine.js'
import { isDisabled, onDOMContentLoaded } from './index'
import Manipulator from '../dom/manipulator'

type ComponentInstance = unknown

interface PluginComponent {
  NAME: string
  getOrCreateInstance(element: HTMLElement | string | null, config?: object): ComponentInstance
}

interface RegisteredPlugin extends PluginComponent {
  getInstance(element: HTMLElement): { dispose(): void } | null
}

interface PluginEventActionData {
  targets: HTMLElement[]
  event: Event
  instances: ComponentInstance[]
}

interface DismissibleComponent {
  EVENT_KEY: string
  NAME: string
  getOrCreateInstance(element: HTMLElement | string | null): ComponentInstance
}

const callMethod = (instance: ComponentInstance, method: string): void => {
  const callable = (instance as Record<string, unknown>)[method]

  if (typeof callable === 'function') {
    callable.call(instance)
  }
}

interface TriggerContext {
  /** The element the event reached: the one that matches the trigger's selector. */
  trigger: HTMLElement
  event: Event
  /** The first of `targets`, or null when there is none. */
  target: HTMLElement | null
  /** The elements the trigger acts on. */
  targets: HTMLElement[]
}

/**
 * - `self`: the trigger itself
 * - `selector`: the one element its `data-bs-target` or `href` names; without one the trigger does nothing
 * - `selectors`: every element its `data-bs-target` or `href` names
 * - a function, for anything else
 */
type TriggerTargets = 'self' | 'selector' | 'selectors' | ((trigger: HTMLElement) => HTMLElement | null | HTMLElement[])

/**
 * - `link`: when the trigger is an `<a>` or `<area>`, so it does not navigate
 * - `always`, `never`
 * - a function, for anything else
 */
type TriggerPreventDefault = 'link' | 'always' | 'never' | ((trigger: HTMLElement, event: Event) => boolean)

interface TriggerOptions {
  /** The event, with its namespace: `click.bs.modal.data-api` */
  event: string
  /** The elements that act as the trigger, in both attribute spellings (`Manipulator.dataSelector`). */
  selector: string
  /** Checked first. When it returns false nothing happens, and the event keeps its default action. */
  when?: (trigger: HTMLElement, event: Event) => boolean
  /** Default `link`. */
  preventDefault?: TriggerPreventDefault
  /** Do nothing for a trigger that is disabled. The default action is still prevented. Default false. */
  skipDisabled?: boolean
  /** Default `self`. */
  targets?: TriggerTargets
  /** What the trigger does. Creating the instance is up to the plugin. */
  action: (context: TriggerContext) => void
}

interface Trigger extends TriggerOptions {
  Plugin: PluginComponent
}

const TRIGGERS_KEY = Symbol.for('tabler.triggers')
const triggers: Trigger[] = ((globalThis as unknown as Record<symbol, Trigger[]>)[TRIGGERS_KEY] ??= [])

const isLink = (element: HTMLElement): boolean => ['A', 'AREA'].includes(element.tagName)

const triggerTargets = (mode: TriggerTargets, trigger: HTMLElement): HTMLElement[] => {
  if (mode === 'self') {
    return [trigger]
  }

  if (mode === 'selectors') {
    return SelectorEngine.getMultipleElementsFromSelector(trigger)
  }

  const found = mode === 'selector' ? SelectorEngine.getElementFromSelector(trigger) : mode(trigger)
  if (Array.isArray(found)) {
    return found
  }

  return found ? [found] : []
}

/**
 * Declares a trigger of a plugin: an element whose event creates or drives an
 * instance somewhere. One delegated listener on `document` serves every
 * trigger on the page, also those added later. The steps are the same for all
 * of them and happen here, in this order: `when`, `preventDefault`,
 * `skipDisabled`, `targets`, `action`.
 */
const registerTrigger = (Plugin: PluginComponent, options: TriggerOptions): void => {
  const trigger: Trigger = { Plugin, ...options }
  triggers.push(trigger)

  EventHandler.on(document, trigger.event, trigger.selector, function (this: HTMLElement, event: Event) {
    const { when, preventDefault = 'link', skipDisabled = false, targets: mode = 'self' } = trigger

    if (when && !when(this, event)) {
      return
    }

    if (preventDefault === 'always' || (preventDefault === 'link' && isLink(this)) || (typeof preventDefault === 'function' && preventDefault(this, event))) {
      event.preventDefault()
    }

    if (skipDisabled && isDisabled(this)) {
      return
    }

    const targets = triggerTargets(mode, this)
    if (mode === 'selector' && targets.length === 0) {
      return
    }

    trigger.action({ trigger: this, event, target: targets[0] ?? null, targets })
  })
}

const getTriggers = (): readonly Trigger[] => triggers

/** The trigger that closes a plugin: `data-bs-dismiss="<name>"`, inside the element or pointing at it. */
const enableDismissTrigger = (component: DismissibleComponent, method = 'hide', closestSelector = `.${component.NAME}`): void => {
  registerTrigger(component, {
    event: `click.dismiss${component.EVENT_KEY}`,
    selector: Manipulator.dataSelector('dismiss', component.NAME),
    skipDisabled: true,
    targets: (trigger) => SelectorEngine.getElementFromSelector(trigger) || trigger.closest<HTMLElement>(closestSelector),
    action: ({ target }) => callMethod(component.getOrCreateInstance(target), method),
  })
}

/** A trigger that calls one method on the plugin of every element it points at, or on itself. */
const eventActionOnPlugin = (Plugin: PluginComponent, onEvent: string, stringSelector: string, method: string, callback: ((data: PluginEventActionData) => void) | null = null): void => {
  registerTrigger(Plugin, {
    event: `${onEvent}.${Plugin.NAME}`,
    selector: `${stringSelector}:not(.disabled):not(:disabled)`,
    targets: (trigger) => (SelectorEngine.getSelectorFromElement(trigger) ? SelectorEngine.getMultipleElementsFromSelector(trigger) : [trigger]),
    action: ({ targets, event }) => {
      const instances = targets.map((element) => Plugin.getOrCreateInstance(element))
      callback?.({ targets, event, instances })

      for (const instance of instances) {
        callMethod(instance, method)
      }
    },
  })
}

type ElementFilter = (element: HTMLElement) => boolean
type ElementConfig = (element: HTMLElement) => object
type StartTime = 'import' | 'ready' | 'load' | 'interaction'

interface RegistrationOptions {
  selector?: string | null
  filter?: ElementFilter | null
  config?: ElementConfig | null
  when?: StartTime
  events?: readonly string[]
  onCreate?: ((instance: ComponentInstance, element: HTMLElement) => void) | null
  onInit?: ((root: ParentNode) => void) | null
  /** The plugin's triggers; each one goes to `registerTrigger`. */
  triggers?: readonly TriggerOptions[]
}

interface Registration {
  Plugin: RegisteredPlugin
  selector: string | null
  filter: ElementFilter | null
  config: ElementConfig | null
  onCreate?: RegistrationOptions['onCreate']
  onInit?: RegistrationOptions['onInit']
}

const REGISTRY_KEY = Symbol.for('tabler.plugins')
const registry: Registration[] = ((globalThis as unknown as Record<symbol, Registration[]>)[REGISTRY_KEY] ??= [])

const withDescendants = (root: ParentNode, selector = '*'): HTMLElement[] => {
  const elements = Array.from(root.querySelectorAll<HTMLElement>(selector))
  if (root instanceof Element && root.matches(selector)) {
    elements.unshift(root as HTMLElement)
  }

  return elements
}

const logErrors = (callback: () => void): void => {
  try {
    callback()
  } catch (error) {
    console.error(error)
  }
}

const createInstance = ({ Plugin, filter, config, onCreate }: Registration, element: HTMLElement): void => {
  if (filter && !filter(element)) {
    return
  }

  logErrors(() => {
    const isNew = !Plugin.getInstance(element)
    const instance = Plugin.getOrCreateInstance(element, config?.(element))
    if (isNew) {
      onCreate?.(instance, element)
    }
  })
}

/**
 * Starts one registration for the markup under `root`: creates the plugin on
 * every matching element and runs `onInit`. One element with a broken config
 * must not stop the rest, so the error is logged and the loop goes on.
 */
const initRegistration = (registration: Registration, root: ParentNode): void => {
  const { selector, onInit } = registration

  if (selector) {
    for (const element of withDescendants(root, selector)) {
      createInstance(registration, element)
    }
  }

  if (onInit) {
    logErrors(() => onInit(root))
  }
}

/**
 * Creates the plugin on the first of `events` that reaches a matching element.
 * The listeners sit on `window` in the capture phase, so they run before the
 * Bootstrap data API handlers, which capture on `document`.
 */
const startOnInteraction = (registration: Registration, events: readonly string[]): void => {
  const { Plugin, selector } = registration
  if (!selector) {
    return
  }

  const handler = (event: Event): void => {
    const element = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null
    if (element && !Plugin.getInstance(element)) {
      createInstance(registration, element)
    }
  }

  for (const type of events) {
    window.addEventListener(type, handler, true)
  }
}

/**
 * Remembers the plugin, so `init()` and `dispose()` cover it, and starts it
 * for the whole page at the `when` moment. Without a `selector` the plugin
 * only starts from its `triggers`, and the registration lets `dispose()` find it.
 */
const registerPlugin = (Plugin: RegisteredPlugin, options: RegistrationOptions = {}): void => {
  const { when = 'import', events = [], triggers: declared = [], ...rest } = options
  for (const trigger of declared) {
    registerTrigger(Plugin, trigger)
  }

  const registration: Registration = { Plugin, selector: null, filter: null, config: null, ...rest }
  const isRegistered = registry.some((entry) => entry.Plugin === Plugin && entry.selector === registration.selector)
  if (!isRegistered) {
    registry.push(registration)
  }

  if (!registration.selector && !registration.onInit) {
    return
  }

  if (when === 'interaction') {
    if (!isRegistered) {
      startOnInteraction(registration, events)
    }

    return
  }

  const start = (): void => initRegistration(registration, document)

  if (when === 'load') {
    window.addEventListener('load', start)
  } else if (when === 'ready') {
    onDOMContentLoaded(start)
  } else {
    start()
  }
}

const getRegistry = (): readonly Registration[] => registry

export { enableDismissTrigger, eventActionOnPlugin, getRegistry, getTriggers, initRegistration, registerPlugin, registerTrigger, withDescendants }
export type { PluginComponent, RegisteredPlugin, Registration, RegistrationOptions, Trigger, TriggerContext, TriggerOptions }
