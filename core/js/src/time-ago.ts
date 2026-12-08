/**
 * --------------------------------------------------------------------------
 * Tabler time-ago.ts
 * Licensed under MIT (https://github.com/tabler/tabler/blob/dev/LICENSE)
 * --------------------------------------------------------------------------
 */

import BaseComponent from './bootstrap/base-component'
import Tooltip from './bootstrap/tooltip'
import { registerPlugin } from './bootstrap/util/component-functions'
import type { ElementSelector } from './bootstrap/types'
import Manipulator from './bootstrap/dom/manipulator'

type TimeAgoUnit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year'

type TimeAgoParts = {
  /** signed: negative in the past, positive in the future */
  value: number
  unit: TimeAgoUnit
}

type TimeAgoFormatterContext = TimeAgoParts & {
  /** the locale the text was formatted in, e.g. `pl` or `en-US` */
  locale: string
  /** the text `Intl.RelativeTimeFormat` produced */
  text: string
  date: Date
}

type ComponentConfig = {
  /** a BCP 47 tag; without it the closest `lang` attribute, then the browser */
  locale: string | null
  style: Intl.RelativeTimeFormatStyle
  /** `auto` writes "yesterday" and "now", `always` writes "1 day ago" */
  numeric: Intl.RelativeTimeFormatNumeric
  /** seconds; a date further away is shown as an absolute date */
  threshold: number | null
  /** `Intl.DateTimeFormat` options for the absolute date past `threshold` */
  dateFormat: Intl.DateTimeFormatOptions
  /** keep the text current while the page is open */
  live: boolean
  /** custom text, from a JavaScript config only */
  formatter: ((context: TimeAgoFormatterContext) => string) | null
}

type ComponentConfigInput = Partial<ComponentConfig> & Record<string, unknown>

/**
 * Constants
 */

const NAME = 'time-ago'

const SELECTOR_DATA_TOGGLE = Manipulator.dataSelector('toggle', NAME)

const MINUTE = 60_000
const DAY = 86_400_000

const Default: ComponentConfig = {
  locale: null,
  style: 'long',
  numeric: 'auto',
  threshold: null,
  dateFormat: { dateStyle: 'medium' },
  live: true,
  formatter: null,
}

const DefaultType: Record<keyof ComponentConfig, string> = {
  locale: '(string|null)',
  style: 'string',
  numeric: 'string',
  threshold: '(number|null)',
  dateFormat: 'object',
  live: 'boolean',
  formatter: '(function|null)',
}

/**
 * Helpers
 */

/**
 * Picks the unit a person would use for the distance from `now` to `date`.
 * Days count calendar days, so "yesterday" is never a date from earlier today.
 */
const getRelativeTime = (date: Date, now: Date = new Date()): TimeAgoParts => {
  const diff = date.getTime() - now.getTime()
  const minutes = Math.abs(diff) / MINUTE
  // Rounding keeps a DST day, 23 or 25 hours long, a whole day.
  const days = Math.abs(Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY))

  // Under 45 seconds is "now", both ways: a date a few seconds ahead is clock
  // skew between server and browser, not the future.
  if (minutes < 0.75) {
    return { value: 0, unit: 'second' }
  }

  // Every lower bound rounds to at least 1, so no unit reads "0 … ago".
  const [amount, unit]: [number, TimeAgoUnit] = minutes < 45 ? [minutes, 'minute'] : minutes < 22 * 60 || !days ? [minutes / 60, 'hour'] : days < 7 ? [days, 'day'] : days < 28 ? [days / 7, 'week'] : days < 350 ? [days / 30.4375, 'month'] : [days / 365.25, 'year']

  return { value: Math.sign(diff) * Math.round(amount), unit }
}

type Formatter = Intl.RelativeTimeFormat | Intl.DateTimeFormat

// Building an Intl formatter is slow next to using one, and a page with a
// long activity feed would build the same one for every row.
const formatters = new Map<string, Formatter>()

const getFormatter = <T extends Formatter>(Format: new (locale?: string, options?: Intl.DateTimeFormatOptions & Intl.RelativeTimeFormatOptions) => T, locale: string | undefined, options: object): T => {
  const key = Format.name + locale + JSON.stringify(options)

  if (!formatters.has(key)) {
    try {
      formatters.set(key, new Format(locale, options))
    } catch {
      // A malformed tag such as `pl_PL` throws a RangeError.
      formatters.set(key, new Format('en', options))
    }
  }

  return formatters.get(key) as T
}

const parseDate = (value: unknown): Date | null => {
  const date = new Date(value as string)
  return value === null || value === undefined || value === '' || Number.isNaN(date.getTime()) ? null : date
}

/**
 * Live updates
 */

// One interval serves every instance on the page, and runs only while one of
// them is live. Browsers slow it down in a hidden tab on their own.

const liveInstances = new Set<TimeAgo>()
let timer = 0

const tick = (): void => {
  for (const instance of liveInstances) {
    // An element removed without dispose() would otherwise be kept in memory
    // for good. refresh() or update() puts it back.
    if (instance._element.isConnected) {
      instance._render()
    } else {
      liveInstances.delete(instance)
    }
  }
}

const watch = (instance: TimeAgo, live: boolean): void => {
  if (live) {
    liveInstances.add(instance)
  } else {
    liveInstances.delete(instance)
  }

  if (liveInstances.size === 0) {
    window.clearInterval(timer)
    timer = 0
  } else if (!timer) {
    timer = window.setInterval(tick, 15_000)
  }
}

/**
 * Class definition
 */

// Writes how long ago, or how far ahead, a date is: "5 minutes ago",
// "yesterday", "in 3 hours". The words come from `Intl.RelativeTimeFormat`,
// in the language of the closest `lang` attribute. The markup keeps the
// absolute date as its text, which comes back on dispose().

class TimeAgo extends BaseComponent {
  declare _element: HTMLElement
  declare _config: ComponentConfig
  _date: Date | null = null
  // the markup's own text and title, brought back by dispose()
  declare _text: string | null
  declare _title: string | null
  // holds the text and the tooltip, since one element takes one component
  _label: HTMLElement | null = null

  constructor(element: ElementSelector, config?: ComponentConfigInput) {
    super(element, config)

    if (this._element) {
      this._text = this._element.textContent
      // The title goes into the Tabler tooltip instead of the native one.
      this._title = this._element.getAttribute('title')
      this._element.removeAttribute('title')
      this._date = parseDate(this._element.getAttribute('datetime'))
      this.refresh()
    }
  }

  // Getters
  static get Default(): ComponentConfig {
    return Default
  }

  static get DefaultType(): Record<keyof ComponentConfig, string> {
    return DefaultType
  }

  static get NAME(): string {
    return NAME
  }

  // Public
  /** Shows another date, e.g. after the record was edited. */
  update(date: string | number | Date): void {
    this._date = parseDate(date)
    this.refresh()
  }

  /** Writes the text again, e.g. after the page language changed. */
  refresh(): void {
    this._render()
    watch(this, this._config.live && this._date !== null)
  }

  dispose(): void {
    watch(this, false)

    // The absolute date stays true; a relative one goes stale without the timer.
    if (this._label) {
      Tooltip.getInstance(this._label)?.dispose()
    }

    this._element.textContent = this._text
    if (this._title !== null) {
      this._element.setAttribute('title', this._title)
    }

    super.dispose()
  }

  /** The markup's title, else the full date and time; empty means no tooltip. */
  _tooltip(): string {
    return this._title ?? (this._date ? getFormatter(Intl.DateTimeFormat, this._locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(this._date) : '')
  }

  // Private
  _locale(): string | undefined {
    // The option, then the closest `lang`, then the browser's language
    return this._config.locale || this._element.closest<HTMLElement>('[lang]')?.lang || undefined
  }

  _render(): void {
    const date = this._date
    if (!date) {
      // Leaves the markup as the server wrote it.
      return
    }

    const locale = this._locale()
    const { style, numeric, threshold, dateFormat, formatter } = this._config
    const now = new Date()
    let text: string

    if (threshold !== null && Math.abs(date.getTime() - now.getTime()) > threshold * 1000) {
      text = getFormatter(Intl.DateTimeFormat, locale, dateFormat).format(date)
    } else {
      const parts = getRelativeTime(date, now)
      // `always` would write "in 0 seconds"; "now" is right whatever the option.
      const relative = getFormatter(Intl.RelativeTimeFormat, locale, { style, numeric: parts.value ? numeric : 'auto' })

      text = relative.format(parts.value, parts.unit)
      if (formatter) {
        text = formatter({ ...parts, locale: relative.resolvedOptions().locale, text, date })
      }
    }

    if (!this._label) {
      this._label = document.createElement('span')
      this._element.replaceChildren(this._label)
    }

    if (this._label.textContent !== text) {
      this._label.textContent = text
    }
  }
}

/**
 * Data API implementation
 */

// js-docs-start time-ago-init
registerPlugin(TimeAgo, { selector: SELECTOR_DATA_TOGGLE })

// The full date shows in a Tabler tooltip on the inner <span>, created on the
// first hover like tooltip.ts does. A `title` in the markup is shown instead;
// `title=""` means no tooltip.
registerPlugin(Tooltip, {
  selector: `:is(${SELECTOR_DATA_TOGGLE}) > span`,
  when: 'interaction',
  events: ['mouseover', 'focusin'],
  config: (element) => ({
    title: () => TimeAgo.getInstance(element.parentElement!)?._tooltip() ?? '',
    delay: { show: 50, hide: 50 },
  }),
})
// js-docs-end time-ago-init

export { getRelativeTime }
export type { TimeAgoFormatterContext, TimeAgoParts, TimeAgoUnit }
export default TimeAgo
