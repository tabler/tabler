import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import * as VanillaCalendarPro from 'vanilla-calendar-pro'
import { init } from '../../src/init'
import { clearFixture, getFixture } from '../helpers/fixture'
import Datepicker from '../../src/datepicker'
import EventHandler from '../../src/bootstrap/dom/event-handler'

describe('Datepicker', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    // The page loads the plugin as a global; the tests hand it over the same way.
    window.VanillaCalendarPro = VanillaCalendarPro
  })

  afterEach(() => {
    clearFixture()
    delete window.VanillaCalendarPro

    // The plugin mounts popups on <body>, outside the fixture
    for (const calendarEl of document.querySelectorAll('[data-vc="calendar"]')) {
      calendarEl.remove()
    }
  })

  const input = (): HTMLInputElement => fixtureEl.querySelector('input')!
  const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20))

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Datepicker.NAME).toBe('datepicker')
    })
  })

  describe('Default', () => {
    it('should match the Bootstrap 6 defaults', () => {
      expect(Datepicker.Default.dateMin).toBeNull()
      expect(Datepicker.Default.dateMax).toBeNull()
      expect(Datepicker.Default.selectionMode).toBe('single')
      expect(Datepicker.Default.firstWeekday).toBe(1)
      expect(Datepicker.Default.locale).toBe('default')
      expect(Datepicker.Default.placement).toBe('left')
      expect(Datepicker.Default.inline).toBe(false)
      expect(Datepicker.Default.displayMonthsCount).toBe(1)
    })
  })

  describe('theme changes', () => {
    it.each(['light', 'dark'])('follows page theme changes before and after opening from %s', async (initialTheme) => {
      const page = document.documentElement
      const originalTheme = page.getAttribute('data-bs-theme')
      const nextTheme = initialTheme === 'light' ? 'dark' : 'light'
      page.setAttribute('data-bs-theme', initialTheme)
      fixtureEl.innerHTML = '<input type="text" data-bs-bound-input="#theme-date"><input type="hidden" id="theme-date" name="date">'
      const instance = new Datepicker(input())

      try {
        page.setAttribute('data-bs-theme', nextTheme)
        await tick()
        await instance.show()
        const popup = instance.calendar!.context.mainElement
        expect(popup.getAttribute('data-bs-theme')).toBe(nextTheme)

        page.setAttribute('data-bs-theme', initialTheme)
        await tick()
        expect(popup.getAttribute('data-bs-theme')).toBe(initialTheme)
        expect(input().hasAttribute('data-bs-theme')).toBe(false)
      } finally {
        instance.dispose()
        if (originalTheme === null) {
          page.removeAttribute('data-bs-theme')
        } else {
          page.setAttribute('data-bs-theme', originalTheme)
        }
      }
    })
  })

  describe('constructor', () => {
    it('should create the calendar on an input', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())

      expect(instance.calendar).not.toBeNull()
      expect(instance._isInput).toBe(true)
    })

    it('should register the extensions the library exports', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" data-bs-display-months-count="2">'

      const instance = new Datepicker(input())

      const calendar = instance.calendar as VanillaCalendarPro.Calendar
      expect(calendar.extensions).toContain(VanillaCalendarPro.months)
      expect(calendar.extensions).toContain(VanillaCalendarPro.time)
      expect(calendar.type).toBe('multiple')
      expect(calendar.displayMonthsCount).toBe(2)
    })

    it('should keep the extensions passed in vcpOptions once', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input(), { vcpOptions: { extensions: [VanillaCalendarPro.months] } })

      const extensions = (instance.calendar as VanillaCalendarPro.Calendar).extensions
      expect(extensions.filter((extension) => extension === VanillaCalendarPro.months)).toHaveLength(1)
      expect(extensions).toContain(VanillaCalendarPro.motion)
    })

    it('should stay inert without the plugin', () => {
      delete window.VanillaCalendarPro
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())

      expect(instance.calendar).toBeNull()
    })

    it('should detect a button trigger and use it as the display element', () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="datepicker">Select date</button>'

      const instance = new Datepicker(fixtureEl.querySelector('button')!)

      expect(instance._isInput).toBe(false)
      expect(instance._displayElement).toBe(fixtureEl.querySelector('button'))
    })

    it('should prefer a display child inside a button', () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="datepicker"><span data-bs-datepicker-display>Select date</span></button>'

      const instance = new Datepicker(fixtureEl.querySelector('button')!)

      expect(instance._displayElement).toBe(fixtureEl.querySelector('span'))
    })

    it('should read config from data attributes', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" data-bs-selection-mode="multiple-ranged" data-bs-first-weekday="0">'

      const instance = new Datepicker(input())

      expect(instance._config.selectionMode).toBe('multiple-ranged')
      expect(instance._config.firstWeekday).toBe(0)
    })

    it('should turn week numbers on from a data attribute', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" data-bs-week-numbers="true">'

      const instance = new Datepicker(input())

      expect(Datepicker.Default.weekNumbers).toBe(false)
      expect(instance._config.weekNumbers).toBe(true)
      expect(instance._buildCalendarOptions().enableWeekNumbers).toBe(true)
    })

    it('should keep week numbers enabled through vcpOptions', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input(), { vcpOptions: { enableWeekNumbers: true } })

      expect(instance._buildCalendarOptions().enableWeekNumbers).toBe(true)
    })

    it('should let a passed config win over data attributes', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" data-bs-first-weekday="0">'

      const instance = new Datepicker(input(), { selectionMode: 'multiple' })

      expect(instance._config.selectionMode).toBe('multiple')
      expect(instance._config.firstWeekday).toBe(0)
    })

    it('should write preselected dates into the input', () => {
      fixtureEl.innerHTML = `<input type="text" data-bs-toggle="datepicker" data-bs-selection-mode="multiple-ranged" data-bs-selected-dates='["2026-06-10", "2026-06-18"]'>`

      const instance = new Datepicker(input())

      expect(instance._config.selectedDates).toEqual(['2026-06-10', '2026-06-18'])
      expect(instance.getSelectedDates()).toEqual(['2026-06-10', '2026-06-18'])
      expect(input().value).toContain(' – ')
    })

    it('should read a YYYY-MM-DD value as a local date', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" value="2020-06-20">'

      const instance = new Datepicker(input())

      expect(instance.getSelectedDates()).toEqual(['2020-06-20'])
    })

    it('should position the popup against the .input-icon wrapper', () => {
      fixtureEl.innerHTML = '<div class="input-icon"><input type="text" data-bs-toggle="datepicker"><span class="input-icon-addon"></span></div>'

      const instance = new Datepicker(input())

      expect(instance._positionElement).toBe(fixtureEl.querySelector('.input-icon'))
    })

    it('should bind a hidden input inside an inline calendar', () => {
      fixtureEl.innerHTML = '<div data-bs-toggle="datepicker" data-bs-inline="true"><input type="hidden" name="date"></div>'

      const instance = new Datepicker(fixtureEl.querySelector('div')!, { selectedDates: ['2026-03-04'] })

      expect(instance._isInline).toBe(true)
      expect(input().isConnected).toBe(true)
      expect(input().value).toBe('2026-03-04')
    })
  })

  describe('closing after a selection', () => {
    const pick = (instance: Datepicker, day: string): void => {
      instance.calendar!.context.mainElement.querySelector<HTMLElement>(`[data-vc-date="${day}"] [data-vc-date-btn]`)!.click()
    }
    const open = async (config: Record<string, unknown>): Promise<{ instance: Datepicker; hidden: ReturnType<typeof vi.fn> }> => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input(), { vcpOptions: { selectedMonth: 5, selectedYear: 2026 }, ...config })
      const hidden = vi.fn()
      input().addEventListener('hidden.bs.datepicker', hidden)
      await instance.show()
      return { instance, hidden }
    }
    const afterDelay = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 250))

    it('should close after a single date', async () => {
      const { instance, hidden } = await open({})
      pick(instance, '2026-06-10')
      expect(hidden).not.toHaveBeenCalled()

      await vi.waitFor(() => expect(hidden).toHaveBeenCalledOnce())
      expect(instance.getSelectedDates()).toEqual(['2026-06-10'])
      instance.dispose()
    })

    it('should wait for the second date of a range', async () => {
      const { instance, hidden } = await open({ selectionMode: 'multiple-ranged' })
      pick(instance, '2026-06-10')
      await afterDelay()
      expect(hidden).not.toHaveBeenCalled()

      pick(instance, '2026-06-12')
      await vi.waitFor(() => expect(hidden).toHaveBeenCalledOnce())
      instance.dispose()
    })

    it('should stay open when many dates can be picked', async () => {
      const { instance, hidden } = await open({ selectionMode: 'multiple' })
      pick(instance, '2026-06-10')
      pick(instance, '2026-06-12')
      await afterDelay()

      expect(hidden).not.toHaveBeenCalled()
      instance.dispose()
    })

    it('should not close after it is disposed', async () => {
      const { instance, hidden } = await open({})
      pick(instance, '2026-06-10')
      instance.dispose()
      await afterDelay()

      expect(hidden).not.toHaveBeenCalled()
    })
  })

  describe('placement', () => {
    it.each([
      ['left', 'left: 0', 0],
      ['right', 'right: 0', -100],
    ])('should align an automatic popup with the %s edge of the wrapper', async (_name, side, shift) => {
      fixtureEl.innerHTML = `<div class="input-icon" style="position: fixed; top: 0; ${side}; width: 100px"><input type="text"></div>`
      const instance = new Datepicker(input(), { placement: 'auto' })
      await instance.show()
      const popup = instance.calendar!.context.mainElement
      popup.style.width = '200px'
      popup.style.boxSizing = 'border-box'
      instance._alignToPositionElement()

      const anchor = fixtureEl.querySelector('.input-icon')!.getBoundingClientRect()
      expect(Number.parseFloat(popup.style.left)).toBeCloseTo(anchor.left + shift + window.scrollX, 1)
      instance.dispose()
    })

    it('should accept a vertical and a horizontal side', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      expect(() => new Datepicker(input(), { placement: ['top', 'right'] })).not.toThrow()
    })
  })

  describe('show and hide', () => {
    it('should fire show and shown, then hide and hidden', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'
      const seen: string[] = []
      for (const name of ['show', 'shown', 'hide', 'hidden']) {
        input().addEventListener(`${name}.bs.datepicker`, () => seen.push(name))
      }

      const instance = new Datepicker(input())
      await instance.show()
      expect(instance._isShown).toBe(true)

      await instance.hide()
      expect(instance._isShown).toBe(false)
      expect(seen).toEqual(['show', 'shown', 'hide', 'hidden'])
    })

    it('should stay closed when show is prevented', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'
      input().addEventListener('show.bs.datepicker', (event) => event.preventDefault())

      const instance = new Datepicker(input())
      await instance.show()

      expect(instance._isShown).toBe(false)
    })

    it('should not show a disabled input', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" disabled>'

      const instance = new Datepicker(input())
      const spy = vi.spyOn(EventHandler, 'trigger')
      await instance.show()

      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    })

    it('should do nothing for an inline calendar', async () => {
      fixtureEl.innerHTML = '<div data-bs-toggle="datepicker" data-bs-inline="true"></div>'

      const instance = new Datepicker(fixtureEl.querySelector('div')!)
      await instance.toggle()

      expect(instance._isShown).toBe(false)
    })

    it('should hide when focus leaves the input and the calendar', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker"><button type="button">Next</button>'

      const instance = new Datepicker(input())
      await instance.show()
      fixtureEl.querySelector('button')!.focus()

      expect(instance._isShown).toBe(false)
    })

    it('should watch document focus only while shown', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'
      const add = vi.spyOn(document, 'addEventListener')
      const remove = vi.spyOn(document, 'removeEventListener')
      const count = (spy: typeof add): number => spy.mock.calls.filter(([type]) => type === 'focusin').length

      const instance = new Datepicker(input())
      expect(count(add)).toBe(0)

      await instance.show()
      expect(count(add)).toBe(1)

      await instance.hide()
      expect(count(remove)).toBe(1)

      add.mockRestore()
      remove.mockRestore()
    })

    it('should show again after the plugin throws while showing', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())
      const pluginShow = vi.spyOn(instance.calendar!, 'show').mockImplementationOnce(() => {
        throw new Error('plugin failed')
      })

      await expect(instance.show()).rejects.toThrow('plugin failed')
      expect(instance._isShowing).toBe(false)

      await instance.show()
      expect(pluginShow).toHaveBeenCalledTimes(2)
      expect(instance._isShown).toBe(true)
    })

    it('should hide again after the plugin throws while hiding', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())
      await instance.show()
      vi.spyOn(instance.calendar!, 'hide').mockImplementationOnce(() => {
        throw new Error('plugin failed')
      })

      await expect(instance.hide()).rejects.toThrow('plugin failed')
      expect(instance._isHiding).toBe(false)

      await instance.hide()
      expect(instance._isShown).toBe(false)
    })
  })

  describe('dialog reparenting', () => {
    it('should move the popup into the dialog when the input is inside a dialog', async () => {
      fixtureEl.innerHTML = '<dialog class="dialog"><div class="dialog-body"><input type="text" data-bs-toggle="datepicker"></div></dialog>'
      const dialog = fixtureEl.querySelector('dialog')!

      const instance = new Datepicker(input())
      await instance.show()

      const mainElement = instance.calendar!.context.mainElement
      expect(mainElement.parentElement).toBe(dialog)
    })

    it('should keep the popup at the field in a scrolled dialog', async () => {
      fixtureEl.innerHTML = '<dialog class="dialog" style="position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: auto"><div style="height: 300px"></div><input type="text" style="display: block"><div style="height: 3000px"></div></dialog>'
      const dialog = fixtureEl.querySelector('dialog')!
      dialog.showModal()
      const instance = new Datepicker(input(), { placement: ['bottom', 'left'] })
      dialog.scrollTop = 200

      await instance.show()
      const popup = instance.calendar!.context.mainElement
      popup.style.position = 'absolute'
      const gap = () => popup.getBoundingClientRect().top - input().getBoundingClientRect().bottom

      expect(Math.abs(gap())).toBeLessThan(20)

      window.dispatchEvent(new Event('resize'))
      expect(Math.abs(gap())).toBeLessThan(20)
    })

    it('should cancel Escape only while the popup is open', async () => {
      fixtureEl.innerHTML = '<dialog class="dialog"><input type="text"></dialog>'
      const instance = new Datepicker(input())
      const press = () => {
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
        input().dispatchEvent(event)
        return event.defaultPrevented
      }

      await instance.show()
      expect(press()).toBe(true)

      await instance.hide()
      expect(press()).toBe(false)
    })

    it('should leave the popup on <body> outside a dialog', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())
      await instance.show()

      const mainElement = instance.calendar!.context.mainElement
      expect(mainElement.parentElement).toBe(document.body)
    })
  })

  describe('setSelectedDates', () => {
    it('should update the calendar selection', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())
      instance.setSelectedDates(['2026-01-15'])

      expect(instance.getSelectedDates()).toEqual(['2026-01-15'])
    })
  })

  describe('dispose', () => {
    it('should destroy the calendar and drop the instance', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      const instance = new Datepicker(input())
      const destroy = vi.spyOn(instance.calendar!, 'destroy')
      instance.dispose()

      expect(destroy).toHaveBeenCalled()
      expect(Datepicker.getInstance(input())).toBeNull()
    })
  })

  describe('data-api', () => {
    it('should open on focus of a toggle input', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'

      input().focus()
      await new Promise((resolve) => setTimeout(resolve, 0))

      const instance = Datepicker.getInstance(input()) as Datepicker | null
      expect(instance).not.toBeNull()
      expect(instance!._isShown).toBe(true)
    })

    it('should toggle on click of a button trigger', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="datepicker">Select date</button>'

      const button = fixtureEl.querySelector('button')!
      button.click()
      await new Promise((resolve) => setTimeout(resolve, 0))

      const instance = Datepicker.getInstance(button) as Datepicker | null
      expect(instance).not.toBeNull()
      expect(instance!._isShown).toBe(true)
    })

    it('should close on the second click of a button trigger', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="datepicker">Select date</button>'

      const button = fixtureEl.querySelector('button')!
      const seen: string[] = []
      for (const name of ['show', 'shown', 'hide', 'hidden']) {
        button.addEventListener(`${name}.bs.datepicker`, () => seen.push(name))
      }

      button.click()
      await tick()
      button.click()
      await tick()

      const instance = Datepicker.getInstance(button) as Datepicker
      expect(instance._isShown).toBe(false)
      expect(instance.calendar!.context.isShowInInputMode).toBe(false)
      expect(seen).toEqual(['show', 'shown', 'hide', 'hidden'])

      button.click()
      await tick()
      expect(instance._isShown).toBe(true)
    })
  })

  describe('closed by the plugin', () => {
    const pressEscape = (): void => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    }

    it('should fire hide and hidden on Escape', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'
      const seen: string[] = []
      for (const name of ['hide', 'hidden']) {
        input().addEventListener(`${name}.bs.datepicker`, () => seen.push(name))
      }

      const instance = new Datepicker(input())
      await instance.show()
      pressEscape()

      expect(instance._isShown).toBe(false)
      expect(seen).toEqual(['hide', 'hidden'])
    })

    it('should stay open when hide is prevented', async () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker">'
      const seen: string[] = []
      input().addEventListener('hide.bs.datepicker', (event) => event.preventDefault())
      for (const name of ['shown', 'hidden']) {
        input().addEventListener(`${name}.bs.datepicker`, () => seen.push(name))
      }

      const instance = new Datepicker(input())
      await instance.show()
      pressEscape()

      expect(instance._isShown).toBe(true)
      expect(instance.calendar!.context.isShowInInputMode).toBe(true)
      expect(seen).toEqual(['shown'])
    })
  })

  describe('audit fixes', () => {
    it('accepts a Date for dateMin and dateMax', () => {
      fixtureEl.innerHTML = '<input type="text">'
      expect(() => new Datepicker(input(), { dateMin: new Date(2024, 0, 1), dateMax: new Date(2024, 11, 31) })).not.toThrow()
    })

    it('keeps the live input in the DOM after dispose', () => {
      fixtureEl.innerHTML = '<input type="text" id="picker">'
      const original = input()
      const instance = new Datepicker(original)
      instance.setSelectedDates(['2024-06-20'])

      instance.dispose()

      expect(document.querySelector('#picker')).toBe(original)
      expect(original.value).not.toBe('')
    })

    it('keeps a single bound input for an inline calendar after dispose', () => {
      fixtureEl.innerHTML = '<div data-bs-toggle="datepicker" data-bs-inline="true"><input type="hidden" name="d"></div>'
      const instance = new Datepicker(fixtureEl.firstElementChild as HTMLElement)
      instance.setSelectedDates(['2024-06-20'])

      instance.dispose()

      const bound = fixtureEl.querySelectorAll('input[name="d"]')
      expect(bound.length).toBe(1)
      expect((bound[0] as HTMLInputElement).value).toBe('2024-06-20')
    })

    it('writes the field and opens on the month of setSelectedDates', () => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input())

      instance.setSelectedDates([new Date(1990, 5, 20)])

      expect(instance.getSelectedDates()).toEqual(['1990-06-20'])
      expect(input().value).not.toBe('')
      expect(instance.calendar!.context.selectedMonth).toBe(5)
      expect(instance.calendar!.context.selectedYear).toBe(1990)
    })

    it('does not copy the page theme onto an inline calendar', () => {
      document.documentElement.setAttribute('data-bs-theme', 'dark')
      fixtureEl.innerHTML = '<div class="inline-calendar"></div>'
      const element = fixtureEl.querySelector<HTMLElement>('.inline-calendar')!

      try {
        new Datepicker(element, { inline: true })
        expect(element.hasAttribute('data-bs-theme')).toBe(false)
      } finally {
        document.documentElement.removeAttribute('data-bs-theme')
      }
    })

    it('follows a theme set on the page after an open popup was created', async () => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input())
      await instance.show()
      const popup = instance.calendar!.context.mainElement
      expect(popup.hasAttribute('data-bs-theme')).toBe(false)

      try {
        document.documentElement.setAttribute('data-bs-theme', 'dark')
        await tick()
        expect(popup.getAttribute('data-bs-theme')).toBe('dark')
      } finally {
        document.documentElement.removeAttribute('data-bs-theme')
      }
    })

    it('leaves an initial value it cannot read for sure untouched', () => {
      fixtureEl.innerHTML = '<input type="text" value="05.03.2025">'
      const instance = new Datepicker(input(), { locale: 'pl-PL' })

      expect(input().value).toBe('05.03.2025')
      expect(instance.getSelectedDates()).toEqual([])
    })

    it('does not open a button trigger on focus, so the click opens it once', async () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-toggle="datepicker"><span>Select date</span></button>'
      const button = fixtureEl.querySelector<HTMLElement>('button')!
      const instance = new Datepicker(button)

      button.dispatchEvent(new FocusEvent('focus'))
      await tick()
      expect(instance._isShown).toBe(false)

      button.click()
      await tick()
      expect(instance._isShown).toBe(true)

      button.querySelector('span')!.click()
      await tick()
      expect(instance._isShown).toBe(false)
    })

    it('keeps an explicit openOnFocus from vcpOptions for a button trigger', () => {
      fixtureEl.innerHTML = '<button type="button">Select date</button>'
      const instance = new Datepicker(fixtureEl.querySelector<HTMLElement>('button')!, { vcpOptions: { openOnFocus: true } })

      expect(instance._buildCalendarOptions().openOnFocus).toBe(true)
    })

    it('moves the popup into an open drawer and stays open when the focus moves into it', async () => {
      fixtureEl.innerHTML = '<dialog class="drawer drawer-end"><button type="button" id="first">First</button><input type="text"></dialog>'
      const dialog = fixtureEl.querySelector('dialog')!
      const first = fixtureEl.querySelector<HTMLElement>('#first')!
      dialog.showModal()

      try {
        const instance = new Datepicker(input())
        await instance.show()
        const popup = instance.calendar!.context.mainElement
        const day = popup.querySelector<HTMLElement>('[data-vc-date-btn]')!
        day.focus()

        expect(popup.parentElement).toBe(dialog)
        expect(document.activeElement).not.toBe(first)
        expect(instance._isShown).toBe(true)
      } finally {
        dialog.close()
      }
    })

    it('leaves the popup on the body for a responsive drawer that is part of the page', async () => {
      fixtureEl.innerHTML = '<dialog class="lg:drawer drawer-end" style="display: block"><input type="text"></dialog>'

      const instance = new Datepicker(input())
      await instance.show()

      expect(instance.calendar!.context.mainElement.parentElement).toBe(document.body)
    })

    it('opens on the month of an initial value', () => {
      fixtureEl.innerHTML = '<input type="text" value="1990-06-20">'
      const instance = new Datepicker(input())

      expect(instance.calendar!.context.selectedMonth).toBe(5)
      expect(instance.calendar!.context.selectedYear).toBe(1990)
    })

    it('clears the field when the picked date is deselected', () => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input())
      instance.setSelectedDates(['2024-06-20'])
      expect(input().value).not.toBe('')

      instance._calendar!.context.selectedDates = []
      instance._handleDateClick(instance._calendar!, new MouseEvent('click'))

      expect(input().value).toBe('')
    })

    it('does not run the hide timer after dispose', async () => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input())
      instance._calendar!.context.selectedDates = ['2024-06-20']
      instance._handleDateClick(instance._calendar!, new MouseEvent('click'))

      instance.dispose()
      await new Promise((resolve) => setTimeout(resolve, 150))
    })
  })

  describe('click on a day', () => {
    const june2026 = { dateFormat: 'iso', vcpOptions: { selectedMonth: 5, selectedYear: 2026 } } as const

    const open = async (config: Record<string, unknown>): Promise<{ instance: Datepicker; changes: string[][] }> => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input(), { ...june2026, ...config })
      const changes: string[][] = []
      input().addEventListener('change.bs.datepicker', (event) => {
        changes.push((event as Event & { dates: string[] }).dates)
      })
      await instance.show()
      return { instance, changes }
    }

    const clickDay = (instance: Datepicker, date: string): void => {
      const mainElement = instance.calendar!.context.mainElement as HTMLElement
      mainElement.querySelector<HTMLElement>(`[data-vc-date="${date}"] [data-vc-date-btn]`)!.click()
    }

    it('writes a single date', async () => {
      const { instance, changes } = await open({})

      clickDay(instance, '2026-06-10')

      expect(input().value).toBe('2026-06-10')
      expect(changes).toEqual([['2026-06-10']])
    })

    it('writes multiple dates', async () => {
      const { instance, changes } = await open({ selectionMode: 'multiple' })

      clickDay(instance, '2026-06-10')
      clickDay(instance, '2026-06-12')

      expect(input().value).toBe('2026-06-10, 2026-06-12')
      expect(changes).toEqual([['2026-06-10'], ['2026-06-10', '2026-06-12']])
    })

    it('writes a range', async () => {
      const { instance, changes } = await open({ selectionMode: 'multiple-ranged' })

      clickDay(instance, '2026-06-10')
      clickDay(instance, '2026-06-18')

      expect(input().value).toBe('2026-06-10 – 2026-06-18')
      expect(changes).toEqual([['2026-06-10'], ['2026-06-10', '2026-06-18']])
    })

    it('clears a range when its start is clicked again', async () => {
      const errors: unknown[] = []
      const onError = (event: ErrorEvent): void => {
        errors.push(event.error)
      }
      window.addEventListener('error', onError)

      fixtureEl.innerHTML = '<input type="text"><input type="hidden" name="stay">'
      const instance = new Datepicker(input(), { ...june2026, selectionMode: 'multiple-ranged', boundInput: 'input[name="stay"]' })
      const changes: string[][] = []
      input().addEventListener('change.bs.datepicker', (event) => {
        changes.push((event as Event & { dates: string[] }).dates)
      })
      await instance.show()

      clickDay(instance, '2026-06-10')
      clickDay(instance, '2026-06-10')
      window.removeEventListener('error', onError)

      expect(errors).toEqual([])
      expect(input().value).toBe('')
      expect(fixtureEl.querySelector<HTMLInputElement>('input[name="stay"]')!.value).toBe('')
      expect(changes).toEqual([['2026-06-10'], []])
      expect(instance.getSelectedDates()).toEqual([])

      clickDay(instance, '2026-06-12')
      clickDay(instance, '2026-06-14')

      expect(input().value).toBe('2026-06-12 – 2026-06-14')
    })

    it('skips invalid entries when it formats the field', () => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input(), { dateFormat: 'iso' })

      expect(instance._formatDateForInput([undefined, '2026-06-10', 'June'] as unknown as string[])).toBe('2026-06-10')
    })
  })

  describe('resize and initial value', () => {
    const groupMarkup = '<div class="input-group" style="display: flex; margin-left: 40px"><span style="width: 120px"></span><input type="text"></div>'

    it('keeps the popup aligned with the wrapper after a resize', async () => {
      fixtureEl.innerHTML = groupMarkup
      const wrapper = fixtureEl.querySelector<HTMLElement>('.input-group')!
      const instance = new Datepicker(input())
      await instance.show()

      window.dispatchEvent(new Event('resize'))

      const expected = wrapper.getBoundingClientRect().left + window.scrollX
      expect(instance.calendar!.context.mainElement.style.left).toBe(`${expected}px`)
    })

    it('stops aligning on resize once hidden or disposed', async () => {
      fixtureEl.innerHTML = groupMarkup
      const instance = new Datepicker(input())
      const spy = vi.spyOn(instance, '_alignToPositionElement')
      await instance.show()
      await instance.hide()
      spy.mockClear()

      window.dispatchEvent(new Event('resize'))
      expect(spy).not.toHaveBeenCalled()

      await instance.show()
      instance.dispose()
      spy.mockClear()
      window.dispatchEvent(new Event('resize'))
      expect(spy).not.toHaveBeenCalled()
    })

    it('formats an initial value like a picked date', () => {
      fixtureEl.innerHTML = '<input type="text" value="2024-06-20">'
      const dateFormat = { year: 'numeric', month: 'long', day: 'numeric' } as const

      new Datepicker(input(), { dateFormat, locale: 'en-US' })

      expect(input().value).toBe('June 20, 2024')
    })

    it('writes the value, not selectedDates, when both are set', () => {
      fixtureEl.innerHTML = '<input type="text" value="2024-06-20">'

      const instance = new Datepicker(input(), { selectedDates: ['2025-01-01'], locale: 'en-US' })

      expect(instance.getSelectedDates()).toEqual(['2024-06-20'])
      expect(input().value).toBe(new Date(2024, 5, 20).toLocaleDateString('en-US'))
    })

    it('keeps a formatted value selected when the input is initialised again', () => {
      fixtureEl.innerHTML = '<input type="text" value="2024-06-20">'
      new Datepicker(input(), { locale: 'pl-PL' }).dispose()

      const instance = new Datepicker(input(), { locale: 'pl-PL' })

      expect(input().value).toBe('20.06.2024')
      expect(instance.getSelectedDates()).toEqual(['2024-06-20'])
    })

    it('keeps a picked range selected when the input is initialised again', () => {
      fixtureEl.innerHTML = '<input type="text">'
      const config = { locale: 'pl-PL', selectionMode: 'multiple-ranged' } as const
      const first = new Datepicker(input(), config)
      first.setSelectedDates(['2024-06-10', '2024-06-18'])
      first.dispose()

      const instance = new Datepicker(input(), config)

      expect(instance.getSelectedDates()).toEqual(['2024-06-10', '2024-06-18'])
    })

    it('leaves an unparsable value as it is', () => {
      fixtureEl.innerHTML = '<input type="text" value="not a date">'

      new Datepicker(input())

      expect(input().value).toBe('not a date')
    })
  })

  describe('format pattern and bound input', () => {
    it('writes an ISO value with the iso keyword whatever the locale', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-locale="pl-PL" data-bs-date-format="iso" value="2026-09-30">'

      const instance = new Datepicker(input())

      expect(instance._config.dateFormat).toBe('iso')
      expect(input().value).toBe('2026-09-30')
      expect(instance._config.locale).toBe('pl-PL')
    })

    it('writes a token pattern from a data attribute', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-date-format="D/M/YYYY">'

      const instance = new Datepicker(input())
      instance.setSelectedDates(['2026-03-04'])

      expect(input().value).toBe('4/3/2026')
    })

    it('joins a range written with a pattern', () => {
      fixtureEl.innerHTML = '<input type="text">'

      const instance = new Datepicker(input(), { dateFormat: 'DD.MM.YYYY', selectionMode: 'multiple-ranged' })
      instance.setSelectedDates(['2026-06-10', '2026-06-18'])

      expect(input().value).toBe('10.06.2026 – 18.06.2026')
    })

    it('reads a value written with the pattern back', () => {
      fixtureEl.innerHTML = '<input type="text" value="30.09.2026">'

      const instance = new Datepicker(input(), { dateFormat: 'DD.MM.YYYY' })

      expect(instance.getSelectedDates()).toEqual(['2026-09-30'])
      expect(input().value).toBe('30.09.2026')
    })

    it('reads a range written with the pattern back', () => {
      fixtureEl.innerHTML = '<input type="text" value="10.06.2026 – 18.06.2026">'

      const instance = new Datepicker(input(), { dateFormat: 'DD.MM.YYYY', selectionMode: 'multiple-ranged' })

      expect(instance.getSelectedDates()).toEqual(['2026-06-10', '2026-06-18'])
    })

    it('does not read a day that does not exist', () => {
      fixtureEl.innerHTML = '<input type="text" value="31.02.2026">'

      const instance = new Datepicker(input(), { dateFormat: 'DD.MM.YYYY' })

      expect(instance.getSelectedDates()).toEqual([])
      expect(input().value).toBe('31.02.2026')
    })

    it('still reads an ISO value with another pattern', () => {
      fixtureEl.innerHTML = '<input type="text" value="2026-09-30">'

      const instance = new Datepicker(input(), { dateFormat: 'DD.MM.YYYY' })

      expect(instance.getSelectedDates()).toEqual(['2026-09-30'])
      expect(input().value).toBe('30.09.2026')
    })

    it('writes ISO dates into a bound input next to a popup field', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-locale="pl-PL" data-bs-bound-input="#due"><input type="hidden" id="due" name="due">'
      const hidden = fixtureEl.querySelector<HTMLInputElement>('#due')!

      const instance = new Datepicker(input())
      instance.setSelectedDates(['2026-09-30'])

      expect(input().value).toBe('30.09.2026')
      expect(hidden.value).toBe('2026-09-30')
    })

    it('selects the dates of a bound input the server filled in', () => {
      fixtureEl.innerHTML = '<input type="text" data-bs-locale="pl-PL" data-bs-bound-input="#due"><input type="hidden" id="due" name="due" value="2026-09-30">'

      const instance = new Datepicker(input())

      expect(instance.getSelectedDates()).toEqual(['2026-09-30'])
      expect(input().value).toBe('30.09.2026')
    })

    describe('typed value', () => {
      const bound = '<input type="hidden" id="due" name="due" value="2026-01-15">'
      const hidden = (): HTMLInputElement => fixtureEl.querySelector<HTMLInputElement>('#due')!
      const type = (value: string): void => {
        input().value = value
        input().dispatchEvent(new Event('change', { bubbles: true }))
      }

      it('updates the bound input and the selection from a typed date', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-locale="it-IT" data-bs-bound-input="#due">${bound}`
        const instance = new Datepicker(input())
        const changes: string[][] = []
        input().addEventListener('change.bs.datepicker', (event) => changes.push((event as Event & { dates: string[] }).dates))

        type('20/02/2026')

        expect(hidden().value).toBe('2026-02-20')
        expect(instance.getSelectedDates()).toEqual(['2026-02-20'])
        expect(instance.calendar!.context.selectedMonth).toBe(1)
        expect(changes).toEqual([['2026-02-20']])
      })

      it('reads a date typed without leading zeros and writes it the usual way', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-locale="pl-PL" data-bs-bound-input="#due">${bound}`
        new Datepicker(input())

        type('5.3.2026')

        expect(hidden().value).toBe('2026-03-05')
        expect(input().value).toBe('5.03.2026')
      })

      it('reads a date typed with the dateFormat pattern', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-date-format="DD/MM/YYYY" data-bs-bound-input="#due">${bound}`
        new Datepicker(input())

        type('20/02/2026')

        expect(hidden().value).toBe('2026-02-20')
      })

      it('reads a typed range', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-date-format="DD.MM.YYYY" data-bs-selection-mode="multiple-ranged" data-bs-bound-input="#due">${bound}`
        new Datepicker(input())

        type('01.02.2026 – 03.02.2026')

        expect(hidden().value.split(',')[0]).toBe('2026-02-01')
        expect(hidden().value.split(',').at(-1)).toBe('2026-02-03')
      })

      it('clears the bound input when the field is emptied', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-locale="pl-PL" data-bs-bound-input="#due">${bound}`
        const instance = new Datepicker(input())

        type('')

        expect(hidden().value).toBe('')
        expect(instance.getSelectedDates()).toEqual([])
      })

      it('puts the selection back when the text cannot be read', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-locale="pl-PL" data-bs-bound-input="#due">${bound}`
        new Datepicker(input())

        type('31.02.2026')

        expect(input().value).toBe('15.01.2026')
        expect(hidden().value).toBe('2026-01-15')
      })

      it('leaves unreadable text alone in a field without a bound input', () => {
        fixtureEl.innerHTML = '<input type="text" data-bs-locale="pl-PL">'
        const instance = new Datepicker(input())
        instance.setSelectedDates(['2026-01-15'])

        type('next week')

        expect(input().value).toBe('next week')
        expect(instance.getSelectedDates()).toEqual(['2026-01-15'])
      })

      it('stops listening after dispose', () => {
        fixtureEl.innerHTML = `<input type="text" data-bs-locale="pl-PL" data-bs-bound-input="#due">${bound}`
        new Datepicker(input()).dispose()

        type('5.03.2026')

        expect(hidden().value).toBe('2026-01-15')
      })
    })

    it('leaves a bound input outside the element in place on dispose', () => {
      fixtureEl.innerHTML = '<button type="button" data-bs-bound-input="#due">Pick</button><input type="hidden" id="due" name="due">'
      const hidden = fixtureEl.querySelector<HTMLInputElement>('#due')!

      new Datepicker(fixtureEl.querySelector('button')!).dispose()

      expect(hidden.parentElement).toBe(fixtureEl)
      expect(fixtureEl.querySelector('button')!.contains(hidden)).toBe(false)
    })
  })

  describe('form reset', () => {
    const reset = async (): Promise<void> => {
      fixtureEl.querySelector('form')!.reset()
      await new Promise((resolve) => setTimeout(resolve, 10))
    }

    const pick = (value: string): void => {
      input().value = value
      input().dispatchEvent(new Event('change', { bubbles: true }))
    }

    it('should clear the bound input and the selection', async () => {
      fixtureEl.innerHTML = '<form><input type="text" data-bs-bound-input="#due"><input type="hidden" id="due" name="due"></form>'
      const instance = new Datepicker(input())
      pick('2026-06-10')
      expect(new FormData(fixtureEl.querySelector('form')!).get('due')).toBe('2026-06-10')

      await reset()

      expect(input().value).toBe('')
      expect(new FormData(fixtureEl.querySelector('form')!).get('due')).toBe('')
      expect(instance.getSelectedDates()).toEqual([])
    })

    it('should go back to the date the server filled in', async () => {
      fixtureEl.innerHTML = '<form><input type="text" data-bs-bound-input="#due"><input type="hidden" id="due" name="due" value="2026-01-02"></form>'
      const instance = new Datepicker(input(), { dateFormat: 'iso' })
      pick('2026-06-10')

      await reset()

      expect(input().value).toBe('2026-01-02')
      expect(new FormData(fixtureEl.querySelector('form')!).get('due')).toBe('2026-01-02')
      expect(instance.getSelectedDates()).toEqual(['2026-01-02'])
    })

    it('should go back to the value of the field', async () => {
      fixtureEl.innerHTML = '<form><input type="text" value="2026-01-02"></form>'
      const instance = new Datepicker(input(), { dateFormat: 'iso' })
      pick('2026-06-10')

      await reset()

      expect(input().value).toBe('2026-01-02')
      expect(instance.getSelectedDates()).toEqual(['2026-01-02'])
    })

    it('should put the text of a button back', async () => {
      fixtureEl.innerHTML = '<form><button type="button">Pick a date</button><input type="hidden" id="due" name="due"></form>'
      const button = fixtureEl.querySelector('button')!
      const instance = new Datepicker(button, { boundInput: '#due', displayElement: true })
      instance.setSelectedDates(['2026-06-10'])
      expect(button.textContent).not.toBe('Pick a date')

      await reset()

      expect(button.textContent).toBe('Pick a date')
      expect(new FormData(fixtureEl.querySelector('form')!).get('due')).toBe('')
    })
  })

  describe('typed dates and the limits', () => {
    const typeDate = (value: string): void => {
      input().value = value
      input().dispatchEvent(new Event('change', { bubbles: true }))
    }

    it.each([
      ['2026-06-14', ''],
      ['2026-06-15', '2026-06-15'],
      ['2026-06-20', '2026-06-20'],
      ['2026-06-21', ''],
    ])('should handle %s', (typed, expected) => {
      fixtureEl.innerHTML = '<input type="text" data-bs-date-min="2026-06-15" data-bs-date-max="2026-06-20" data-bs-date-format="iso" data-bs-bound-input="#due"><input type="hidden" id="due">'
      new Datepicker(input())
      const spy = vi.fn()
      input().addEventListener('change.bs.datepicker', spy)

      typeDate(typed)

      expect(input().value).toBe(expected)
      expect(fixtureEl.querySelector<HTMLInputElement>('#due')!.value).toBe(expected)
      expect(spy).toHaveBeenCalledTimes(expected ? 1 : 0)
    })

    it('should go back to the previous date without a bound input', () => {
      fixtureEl.innerHTML = '<input type="text" value="2026-06-16">'
      const instance = new Datepicker(input(), { dateFormat: 'iso', dateMin: new Date(2026, 5, 15) })

      typeDate('2020-01-01')

      expect(input().value).toBe('2026-06-16')
      expect(instance.getSelectedDates()).toEqual(['2026-06-16'])
    })

    it('should read "today" as a limit', () => {
      fixtureEl.innerHTML = '<input type="text">'
      new Datepicker(input(), { dateFormat: 'iso', dateMin: 'today' })

      typeDate('2020-01-01')
      expect(input().value).toBe('')

      typeDate('2099-01-01')
      expect(input().value).toBe('2099-01-01')
    })

    it('should check both ends of a range', () => {
      fixtureEl.innerHTML = '<input type="text">'
      new Datepicker(input(), { dateFormat: 'iso', selectionMode: 'multiple-ranged', dateMax: '2026-06-20' })

      typeDate('2026-06-10 – 2026-06-25')
      expect(input().value).toBe('')
    })
  })

  describe('typed dates', () => {
    const enter = (value: string, config: Record<string, unknown> = {}): Datepicker => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input(), { dateFormat: 'iso', ...config })
      input().value = value
      input().dispatchEvent(new Event('change', { bubbles: true }))
      return instance
    }

    // 2026-06-10 is a Wednesday
    it.each([
      ['disableDates', { disableDates: ['2026-06-10'] }],
      ['a disableDates range', { disableDates: ['2026-06-08:2026-06-12'] }],
      ['disableWeekdays', { disableWeekdays: [3] }],
      ['disableAllDates', { disableAllDates: true, enableDates: ['2026-06-11'] }],
      ['disableDatesPast', { disableDatesPast: true }],
    ])('should refuse a date blocked by %s', (name, vcpOptions) => {
      const date = name === 'disableDatesPast' ? '2020-06-10' : '2026-06-10'
      const instance = enter(date, { vcpOptions })

      expect(instance.getSelectedDates()).toEqual([])
      expect(input().value).toBe('')
    })

    it.each([
      ['another day', { disableDates: ['2026-06-11'], disableWeekdays: [4] }],
      ['an enabled day', { disableAllDates: true, enableDates: ['2026-06-10'] }],
      ['an enabled weekday', { disableWeekdays: [3], enableDates: ['2026-06-10'] }],
    ])('should take %s', (_name, vcpOptions) => {
      expect(enter('2026-06-10', { vcpOptions }).getSelectedDates()).toEqual(['2026-06-10'])
    })

    it('should agree with the calendar on disabled weekdays', async () => {
      fixtureEl.innerHTML = '<input type="text">'
      const instance = new Datepicker(input(), { vcpOptions: { disableWeekdays: [0, 3], displayDisabledDates: true, selectedMonth: 5, selectedYear: 2026 } })
      await instance.show()
      const days = [...instance.calendar!.context.mainElement.querySelectorAll<HTMLElement>('[data-vc-date^="2026-06"]')]

      expect(days).toHaveLength(30)
      for (const day of days) {
        expect([day.dataset.vcDate, instance._isDisabledDate(day.dataset.vcDate!)]).toEqual([day.dataset.vcDate, day.hasAttribute('data-vc-date-disabled')])
      }
    })

    it('should show a year below 100 as typed', () => {
      const instance = enter('0026-01-02')

      expect(input().value).toBe('0026-01-02')
      expect(instance.getSelectedDates()).toEqual(['0026-01-02'])
    })
  })

  describe('Bootstrap 6 options', () => {
    const TOGGLE = '<input type="text" data-bs-toggle="datepicker"><button type="button" id="toggle" aria-expanded="mixed">Open</button><button type="button" id="other">Other</button>'
    const toggle = (): HTMLButtonElement => fixtureEl.querySelector('#toggle')!
    const popup = (instance: Datepicker): HTMLElement => instance.calendar!.context.mainElement as HTMLElement
    const typeText = (value: string): void => {
      input().value = value
      input().dispatchEvent(new Event('change', { bubbles: true }))
    }

    it('should have the defaults of Bootstrap', () => {
      expect(Datepicker.Default).toMatchObject({
        invalidDateMessage: 'Enter a valid date available in the calendar.',
        rangeEndMessage: 'Choose an end date.',
        showOnFocus: true,
        toggleElement: null,
      })
    })

    describe('showOnFocus', () => {
      it.each(['data-bs-show-on-focus', 'data-tblr-show-on-focus'])('should not open on focus or click with %s="false"', async (attribute) => {
        fixtureEl.innerHTML = `<input type="text" data-bs-toggle="datepicker" ${attribute}="false">`
        const show = vi.fn()
        input().addEventListener('show.bs.datepicker', show)
        input().focus()
        await tick()
        input().click()
        await tick()

        expect(show).not.toHaveBeenCalled()
        expect(Datepicker.getInstance(input())!._isShown).toBe(false)
      })

      it('should still open from code', async () => {
        fixtureEl.innerHTML = '<input type="text" data-bs-toggle="datepicker" data-bs-show-on-focus="false">'
        const instance = new Datepicker(input())
        await instance.show()
        expect(instance._isShown).toBe(true)

        await instance.hide()
        await instance.show(input())
        expect(instance._isShown).toBe(false)
      })
    })

    describe('toggleElement', () => {
      it.each([true, false])('should open and close the calendar with showOnFocus %s', async (showOnFocus) => {
        fixtureEl.innerHTML = TOGGLE
        const instance = new Datepicker(input(), { showOnFocus, toggleElement: '#toggle' })
        const events: string[] = []
        for (const type of ['show', 'shown', 'hide', 'hidden']) {
          input().addEventListener(`${type}.bs.datepicker`, () => events.push(type))
        }
        expect(toggle().getAttribute('aria-haspopup')).toBe('dialog')
        expect(toggle().getAttribute('aria-expanded')).toBe('false')

        for (let index = 0; index < 2; index++) {
          toggle().focus()
          toggle().click()
          await tick()
          expect(instance._isShown).toBe(true)
          expect(toggle().getAttribute('aria-expanded')).toBe('true')
          expect(toggle().getAttribute('aria-controls')).toBe(popup(instance).id)
          expect(popup(instance).contains(document.activeElement)).toBe(true)

          toggle().focus()
          expect(instance._isShown).toBe(true)
          toggle().click()
          await tick()
          expect(instance._isShown).toBe(false)
          expect(toggle().getAttribute('aria-expanded')).toBe('false')
        }

        expect(events).toEqual(['show', 'shown', 'hide', 'hidden', 'show', 'shown', 'hide', 'hidden'])
      })

      it('should give the focus back to the toggle on Escape', async () => {
        fixtureEl.innerHTML = TOGGLE
        const instance = new Datepicker(input(), { toggleElement: toggle() })
        toggle().click()
        await tick()
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))

        expect(instance._isShown).toBe(false)
        expect(document.activeElement).toBe(toggle())
      })

      it('should close when the focus goes elsewhere', async () => {
        fixtureEl.innerHTML = TOGGLE
        const instance = new Datepicker(input(), { toggleElement: '#toggle' })
        toggle().click()
        await tick()
        fixtureEl.querySelector<HTMLElement>('#other')!.focus()

        expect(instance._isShown).toBe(false)
      })

      it('should do nothing when the toggle is disabled', async () => {
        fixtureEl.innerHTML = TOGGLE
        const instance = new Datepicker(input(), { toggleElement: '#toggle' })
        toggle().classList.add('disabled')
        toggle().click()
        await tick()

        expect(instance._isShown).toBe(false)
      })

      it('should restore the attributes and stop listening on dispose', async () => {
        fixtureEl.innerHTML = TOGGLE
        const instance = new Datepicker(input(), { toggleElement: '#toggle' })
        await instance.show()
        instance.dispose()
        toggle().click()
        await tick()

        expect(toggle().getAttribute('aria-expanded')).toBe('mixed')
        expect(toggle().hasAttribute('aria-haspopup')).toBe(false)
        expect(toggle().hasAttribute('aria-controls')).toBe(false)
        expect(document.querySelector('[data-vc="calendar"]:not([data-vc-calendar-hidden])')).toBeNull()
      })

      it('should refuse the input itself', () => {
        fixtureEl.innerHTML = TOGGLE

        expect(() => new Datepicker(input(), { toggleElement: input() })).toThrow(TypeError)
      })

      it('should start with the page', () => {
        fixtureEl.innerHTML = TOGGLE.replace('data-bs-toggle="datepicker"', 'data-bs-toggle="datepicker" data-bs-toggle-element="#toggle"')
        init(fixtureEl)

        expect(Datepicker.getInstance(input())).not.toBeNull()
      })
    })

    describe('rangeEndMessage', () => {
      const pick = (instance: Datepicker, date: string): void => popup(instance).querySelector<HTMLElement>(`[data-vc-date="${date}"] [data-vc-date-btn]`)!.click()
      const vcpOptions = { selectedMonth: 5, selectedYear: 2026 }

      it.each([true, false])('should ask for the end of a range, inline %s', async (inline) => {
        fixtureEl.innerHTML = inline ? '<div></div>' : '<input type="text">'
        const instance = new Datepicker(fixtureEl.firstElementChild as HTMLElement, { inline, selectionMode: 'multiple-ranged', rangeEndMessage: 'Pick the end', vcpOptions })
        await instance.show()
        const status = (): HTMLElement => popup(instance).querySelector<HTMLElement>(':scope > [role="status"]')!
        expect(status().textContent).toBe('')
        const region = status()

        pick(instance, '2026-06-10')
        await tick()
        expect(status().textContent).toBe('Pick the end')
        expect(status()).toBe(region)

        pick(instance, '2026-06-12')
        await tick()
        expect(status().textContent).toBe('')
      })

      it('should not add the message in other modes', async () => {
        fixtureEl.innerHTML = '<input type="text">'
        const instance = new Datepicker(input())
        await instance.show()

        expect(popup(instance).querySelector('[role="status"]')).toBeNull()
      })
    })

    describe('invalidDateMessage', () => {
      const error = (): HTMLElement | null => fixtureEl.querySelector('.invalid-feedback')

      it('should mark text that is not a date and clear it', () => {
        fixtureEl.innerHTML = '<form><input type="text" aria-describedby="hint"></form>'
        new Datepicker(input(), { dateFormat: 'iso', invalidDateMessage: 'Not a date' })

        typeText('next week')
        expect(input().validationMessage).toBe('Not a date')
        expect(error()).toBeNull()

        expect(input().checkValidity()).toBe(false)
        expect(error()!.textContent).toBe('Not a date')
        expect(input().getAttribute('aria-invalid')).toBe('true')
        expect(input().classList.contains('is-invalid')).toBe(true)
        expect(input().getAttribute('aria-describedby')).toBe(`hint ${error()!.id}`)

        typeText('2026-06-10')
        expect(input().checkValidity()).toBe(true)
        expect(error()).toBeNull()
        expect(input().hasAttribute('aria-invalid')).toBe(false)
        expect(input().classList.contains('is-invalid')).toBe(false)
        expect(input().getAttribute('aria-describedby')).toBe('hint')
      })

      it.each([
        ['an empty field', (): void => typeText('')],
        ['a new selection', (instance: Datepicker): void => instance.setSelectedDates(['2026-06-10'])],
        ['dispose', (instance: Datepicker): void => instance.dispose()],
      ])('should clear the error on %s', (_name, action) => {
        fixtureEl.innerHTML = '<input type="text">'
        const instance = new Datepicker(input())
        const field = input()
        typeText('next week')
        field.checkValidity()
        action(instance)

        expect(field.validity.customError).toBe(false)
        expect(error()).toBeNull()
        expect(field.hasAttribute('aria-describedby')).toBe(false)
      })

      it('should clear the error on a form reset', async () => {
        fixtureEl.innerHTML = '<form><input type="text"></form>'
        new Datepicker(input())
        typeText('next week')
        fixtureEl.querySelector('form')!.reset()
        await tick()

        expect(input().checkValidity()).toBe(true)
      })

      it('should keep a message the page has set', () => {
        fixtureEl.innerHTML = '<input type="text">'
        new Datepicker(input(), { dateFormat: 'iso' })
        input().setCustomValidity('Taken')
        typeText('next week')
        typeText('2026-06-10')

        expect(input().validationMessage).toBe('Taken')
      })

      it.each([
        ['Intl options', { dateFormat: { month: 'short', day: 'numeric', year: 'numeric' }, locale: 'en-US' }],
        ['a function', { dateFormat: (date: Date): string => `day ${date.getDate()}` }],
        ['other digits', { locale: 'fa-IR' }],
      ])('should not judge a text it cannot read with %s', (_name, config) => {
        fixtureEl.innerHTML = '<input type="text">'
        new Datepicker(input(), config as never)
        typeText('Nov 22, 2026')

        expect(input().checkValidity()).toBe(true)
      })

      it('should accept its own text again', () => {
        fixtureEl.innerHTML = '<input type="text">'
        const instance = new Datepicker(input(), { dateFormat: 'iso' })
        instance.setSelectedDates(['2026-06-10', '2026-06-12'])
        const { value } = input()
        typeText('next week')
        typeText(value)

        expect(input().checkValidity()).toBe(true)
      })

      it('should clear the error of a field that became read-only', () => {
        fixtureEl.innerHTML = '<input type="text">'
        const instance = new Datepicker(input())
        typeText('next week')
        input().readOnly = true
        instance.setSelectedDates(['2026-06-10'])
        input().readOnly = false

        expect(input().checkValidity()).toBe(true)
      })

      it('should do nothing with an empty message', () => {
        fixtureEl.innerHTML = '<input type="text">'
        new Datepicker(input(), { invalidDateMessage: '' })
        typeText('next week')

        expect(input().checkValidity()).toBe(true)
      })
    })
  })
})
