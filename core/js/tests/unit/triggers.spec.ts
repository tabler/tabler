// Every trigger the bundle declares, taken from the registry, so a new one is
// covered without a line here. A trigger's steps (see registerTrigger) are
// checked on a sample element built from its own selector, with the action
// replaced by a spy: what a plugin does with its instance is tested in the
// spec of that plugin.
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import { getRegistry, getTriggers } from '../../src/bootstrap/util/component-functions'
import type { Trigger, TriggerContext } from '../../src/bootstrap/util/component-functions'
import '../../tabler'

vi.mock('@popperjs/core', () => ({
  createPopper: vi.fn(() => ({
    destroy: vi.fn(),
    update: vi.fn(),
    setOptions: vi.fn(),
  })),
}))

const triggers = getTriggers() as Trigger[]
const label = (trigger: Trigger): string => `${trigger.Plugin.NAME}: ${trigger.event}`

// The first data attribute the selector asks for: [data-bs-toggle="modal"] or [data-bs-slide]
const attributeOf = (trigger: Trigger): { name: string; value: string } => {
  const match = /\[data-bs-([\w-]+)(?:="([^"]*)")?\]/.exec(trigger.selector)
  if (!match) {
    throw new Error(`${label(trigger)}: no data-bs attribute in "${trigger.selector}"`)
  }

  return { name: match[1]!, value: match[2] ?? '' }
}

describe('Triggers', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
  })

  // A link that points at an element of the fixture, or an input for a trigger
  // that listens for focus. The target has the class the carousel controls ask for.
  const sample = (trigger: Trigger, prefix: 'bs' | 'tblr' = 'bs', { target = true } = {}): HTMLElement => {
    const { name, value } = attributeOf(trigger)
    const isFocus = trigger.event.startsWith('focusin')
    fixtureEl.innerHTML = `<div id="trigger-target" class="carousel"></div>${isFocus ? '<input>' : `<a${target ? ' href="#trigger-target"' : ''}></a>`}`

    const element = fixtureEl.lastElementChild as HTMLElement
    element.setAttribute(`data-${prefix}-${name}`, value)
    return element
  }

  const fire = (trigger: Trigger, element: HTMLElement): Event => {
    const type = trigger.event.split('.')[0]!
    const event = type === 'focusin' ? new FocusEvent(type, { bubbles: true }) : new MouseEvent(type, { bubbles: true, cancelable: true })
    element.dispatchEvent(event)
    return event
  }

  const spyOnAction = (trigger: Trigger) => vi.spyOn(trigger, 'action').mockImplementation(() => {})

  it('finds the triggers of the bundle', () => {
    expect(triggers.length).toBeGreaterThan(15)
  })

  it.each(triggers.map((trigger) => [label(trigger), trigger] as const))('%s belongs to a registered plugin', (_, trigger) => {
    expect(getRegistry().some((registration) => registration.Plugin === trigger.Plugin)).toBe(true)
  })

  it.each(triggers.map((trigger) => [label(trigger), trigger] as const))('%s matches both attribute spellings', (_, trigger) => {
    expect(sample(trigger, 'bs').matches(trigger.selector)).toBe(true)
    expect(sample(trigger, 'tblr').matches(trigger.selector)).toBe(true)
  })

  it.each(triggers.map((trigger) => [label(trigger), trigger] as const))('%s runs its action for the element the event reached', (_, trigger) => {
    const action = spyOnAction(trigger)
    const element = sample(trigger, 'tblr')
    fire(trigger, element)

    expect(action).toHaveBeenCalledTimes(1)
    const context = action.mock.calls[0]![0] as TriggerContext
    expect(context.trigger).toBe(element)
    expect(context.target).toBe(context.targets[0] ?? null)
  })

  const preventing = triggers.filter((trigger) => typeof trigger.preventDefault !== 'function' && !trigger.event.startsWith('focusin'))
  it.each(preventing.map((trigger) => [label(trigger), trigger] as const))('%s keeps a link from navigating, unless it says `never`', (_, trigger) => {
    spyOnAction(trigger)
    const event = fire(trigger, sample(trigger))

    expect(event.defaultPrevented).toBe((trigger.preventDefault ?? 'link') !== 'never')
  })

  it.each(triggers.map((trigger) => [label(trigger), trigger] as const))('%s does nothing when disabled, if it says `skipDisabled`', (_, trigger) => {
    const action = spyOnAction(trigger)
    const element = sample(trigger)
    element.classList.add('disabled')
    // Some selectors leave a disabled element out themselves.
    const reached = element.matches(trigger.selector)
    fire(trigger, element)

    expect(action).toHaveBeenCalledTimes(reached && !trigger.skipDisabled ? 1 : 0)
  })

  const pointing = triggers.filter((trigger) => trigger.targets && !trigger.when)
  it.each(pointing.map((trigger) => [label(trigger), trigger] as const))('%s does nothing when it finds no target', (_, trigger) => {
    const action = spyOnAction(trigger)
    const element = sample(trigger, 'bs', { target: false })
    const found = trigger.targets!(element)
    fire(trigger, element)

    expect(action).toHaveBeenCalledTimes(found ? 1 : 0)
  })
})
