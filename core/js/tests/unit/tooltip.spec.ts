import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import Tooltip from '../../src/bootstrap/tooltip'
import { clearFixture, getFixture } from '../helpers/fixture'
import EventHandler from '../../src/bootstrap/dom/event-handler'

describe('Tooltip', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
    for (const el of document.querySelectorAll('.tooltip')) {
      el.remove()
    }
  })

  describe('VERSION', () => {
    it('should return plugin version', () => {
      expect(typeof Tooltip.VERSION).toBe('string')
    })
  })

  describe('Default', () => {
    it('should return plugin default config', () => {
      expect(Tooltip.Default).toBeDefined()
      expect(Tooltip.Default.animation).toBe(true)
      expect(Tooltip.Default.trigger).toBe('hover focus')
    })
  })

  describe('DefaultType', () => {
    it('should return plugin default type config', () => {
      expect(Tooltip.DefaultType).toBeDefined()
      expect(Tooltip.DefaultType.animation).toBe('boolean')
    })
  })

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Tooltip.NAME).toBe('tooltip')
    })
  })

  describe('constructor', () => {
    it('should create tooltip instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip).toBeInstanceOf(Tooltip)
      expect(Tooltip.getInstance(el)).toBe(tooltip)
    })

    it('should replace an existing instance and use the new config', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const first = Tooltip.getOrCreateInstance(el, { placement: 'auto' })
      const firstEnter = vi.spyOn(first, '_enter')

      const second = new Tooltip(el, { placement: 'bottom', customClass: 'custom' })
      const secondEnter = vi.spyOn(second, '_enter')

      el.dispatchEvent(new Event('mouseover'))

      expect(Tooltip.getInstance(el)).toBe(second)
      expect(second._config.customClass).toBe('custom')
      expect(el.getAttribute('data-bs-original-title')).toBe('Tooltip title')
      expect(firstEnter).not.toHaveBeenCalled()
      expect(secondEnter).toHaveBeenCalledOnce()
    })

    it('should fix title on construction', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      new Tooltip(el)

      expect(el.getAttribute('title')).toBeNull()
      expect(el.getAttribute('data-bs-original-title')).toBe('Tooltip title')
    })

    it('should set aria-label when element has title but no text', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title"></a>'
      const el = fixtureEl.querySelector('a')!
      new Tooltip(el)

      expect(el.getAttribute('aria-label')).toBe('Tooltip title')
    })

    it('should not set aria-label when element has text content', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Link text</a>'
      const el = fixtureEl.querySelector('a')!
      new Tooltip(el)

      expect(el.getAttribute('aria-label')).toBeNull()
    })

    it('should not set aria-label when element already has aria-label', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title" aria-label="Existing label"></a>'
      const el = fixtureEl.querySelector('a')!
      new Tooltip(el)

      expect(el.getAttribute('aria-label')).toBe('Existing label')
    })
  })

  describe('enable', () => {
    it('should enable tooltip', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.disable()
      tooltip.enable()
      expect(tooltip._isEnabled).toBe(true)
    })
  })

  describe('disable', () => {
    it('should disable tooltip', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.disable()
      expect(tooltip._isEnabled).toBe(false)
    })
  })

  describe('toggleEnabled', () => {
    it('should toggle enabled state', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._isEnabled).toBe(true)
      tooltip.toggleEnabled()
      expect(tooltip._isEnabled).toBe(false)
      tooltip.toggleEnabled()
      expect(tooltip._isEnabled).toBe(true)
    })
  })

  describe('toggle', () => {
    it('should do nothing when disabled', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.disable()
      tooltip.toggle()
      expect(tooltip._isShown()).toBe(false)
    })

    it('should toggle tooltip visibility', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false, trigger: 'manual' })

        el.addEventListener('shown.bs.tooltip', () => {
          expect(tooltip._isShown()).toBe(true)
          tooltip.toggle()
        })

        el.addEventListener('hidden.bs.tooltip', () => {
          expect(tooltip._isShown()).toBe(false)
          resolve()
        })

        tooltip.toggle()
      })
    })
  })

  describe('show', () => {
    it('should show tooltip', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('shown.bs.tooltip', () => {
          expect(tooltip.tip).not.toBeNull()
          expect(tooltip.tip!.classList.contains('show')).toBe(true)
          expect(el.getAttribute('aria-describedby')).not.toBeNull()
          resolve()
        })

        tooltip.show()
      })
    })

    it('should throw if element is hidden', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip" style="display: none">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(() => tooltip.show()).toThrow('Please use show on visible elements')
    })

    it('should not show if show event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('show.bs.tooltip', (event) => {
          event.preventDefault()
          setTimeout(() => {
            expect(tooltip._isShown()).toBe(false)
            resolve()
          }, 30)
        })

        tooltip.show()
      })
    })

    it('should not show without content', () => {
      fixtureEl.innerHTML = '<a href="#">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.show()
      expect(tooltip._isShown()).toBe(false)
    })

    it('should fire inserted event', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('inserted.bs.tooltip', () => {
          resolve()
        })

        tooltip.show()
      })
    })
  })

  describe('hide', () => {
    it('should hide tooltip', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false, trigger: 'manual' })

        el.addEventListener('shown.bs.tooltip', () => {
          tooltip.hide()
        })

        el.addEventListener('hidden.bs.tooltip', () => {
          expect(tooltip._isShown()).toBe(false)
          resolve()
        })

        tooltip.show()
      })
    })

    it('should not hide if not shown', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.hide()
      expect(tooltip._isShown()).toBe(false)
    })

    it('should not hide if hide event is prevented', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('shown.bs.tooltip', () => {
          el.addEventListener('hide.bs.tooltip', (event) => {
            event.preventDefault()
            setTimeout(() => {
              expect(tooltip._isShown()).toBe(true)
              resolve()
            }, 30)
          })

          tooltip.hide()
        })

        tooltip.show()
      })
    })
  })

  describe('update', () => {
    it('should call update on the positioner', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('shown.bs.tooltip', () => {
          const updateSpy = vi.spyOn(tooltip._floatingUi, 'update')
          tooltip.update()
          expect(updateSpy).toHaveBeenCalled()
          resolve()
        })

        tooltip.show()
      })
    })

    it('should do nothing if the tooltip was never shown', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(() => tooltip.update()).not.toThrow()
    })
  })

  describe('dispose', () => {
    it('should dispose tooltip', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.dispose()
      expect(Tooltip.getInstance(el)).toBeNull()
    })

    it('should restore original title on dispose', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(el.getAttribute('data-bs-original-title')).toBe('Tooltip title')
      tooltip.dispose()
      expect(el.getAttribute('title')).toBe('Tooltip title')
    })

    it('should remove touch listeners when disposed while shown', () => {
      return new Promise<void>((resolve, reject) => {
        Object.defineProperty(document.documentElement, 'ontouchstart', {
          value: null,
          writable: true,
          configurable: true,
        })

        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('shown.bs.tooltip', () => {
          const spy = vi.spyOn(EventHandler, 'off')
          try {
            tooltip.dispose()
            expect(spy).toHaveBeenCalledWith(fixtureEl, 'mouseover', expect.any(Function))
            resolve()
          } catch (error) {
            reject(error)
          } finally {
            spy.mockRestore()
            delete (document.documentElement as any).ontouchstart
          }
        })

        tooltip.show()
      })
    })

    it('should stop the positioner on dispose', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('shown.bs.tooltip', () => {
          const stopSpy = vi.spyOn(tooltip._floatingUi, 'stop')
          tooltip.dispose()
          expect(stopSpy).toHaveBeenCalled()
          resolve()
        })

        tooltip.show()
      })
    })
  })

  describe('setContent', () => {
    it('should set new content', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip.setContent({ '.tooltip-inner': 'New content' })
      expect(tooltip._newContent).toEqual({ '.tooltip-inner': 'New content' })
    })

    it('should update shown tooltip', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        let shownCount = 0
        el.addEventListener('shown.bs.tooltip', () => {
          shownCount++
          if (shownCount === 1) {
            tooltip.setContent({ '.tooltip-inner': 'Updated content' })
          } else {
            resolve()
          }
        })

        tooltip.show()
      })
    })
  })

  describe('_isWithContent', () => {
    it('should return true when title exists', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._isWithContent()).toBe(true)
    })

    it('should return false when no title', () => {
      fixtureEl.innerHTML = '<a href="#">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._isWithContent()).toBe(false)
    })
  })

  describe('_getTitle', () => {
    it('should return config title', () => {
      fixtureEl.innerHTML = '<a href="#">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { title: 'Config title' })

      expect(tooltip._getTitle()).toBe('Config title')
    })

    it('should return data-bs-original-title', () => {
      fixtureEl.innerHTML = '<a href="#" data-bs-original-title="Original title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._getTitle()).toBe('Original title')
    })

    it('should return data-tblr-original-title', () => {
      fixtureEl.innerHTML = '<a href="#" data-tblr-original-title="Tblr title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._getTitle()).toBe('Tblr title')
    })

    it('should prefer data-tblr-original-title over data-bs-original-title', () => {
      fixtureEl.innerHTML = '<a href="#" data-bs-original-title="BS title" data-tblr-original-title="Tblr title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._getTitle()).toBe('Tblr title')
    })

    it('should resolve function title', () => {
      fixtureEl.innerHTML = '<a href="#">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { title: () => 'Function title' })

      expect(tooltip._getTitle()).toBe('Function title')
    })
  })

  describe('_isAnimated', () => {
    it('should return true when animation is enabled', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { animation: true })

      expect(tooltip._isAnimated()).toBe(true)
    })

    it('should return false when animation is disabled', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { animation: false })

      expect(tooltip._isAnimated()).toBe(false)
    })
  })

  describe('_configAfterMerge', () => {
    it('should convert number delay to object', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { delay: 200 })

      expect(tooltip._config.delay).toEqual({ show: 200, hide: 200 })
    })

    it('should convert number title to string', () => {
      fixtureEl.innerHTML = '<a href="#">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { title: 123 })

      expect(tooltip._config.title).toBe('123')
    })

    it('should use document.body when container is false', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._config.container).toBe(document.body)
    })
  })

  describe('_getFloatingConfig', () => {
    it('should build the default middleware', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      const config = tooltip._getFloatingConfig('top')
      expect(config.placement).toBe('top')
      expect(config.middleware!.map((middleware) => middleware.name)).toEqual(['offset', 'flip', 'shift'])
    })

    it('should set the placement attribute before the arrow is measured', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)
      const tip = tooltip._getTipElement()!

      const names = tooltip._getFloatingConfig('top', tip).middleware!.map((middleware) => middleware.name)
      expect(names).toEqual(['offset', 'flip', 'shift', 'preSetPlacement', 'arrow'])
    })

    it('should resolve auto with autoPlacement instead of flip', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      const config = tooltip._getFloatingConfig('auto')
      expect(config.placement).toBeUndefined()
      expect(config.middleware!.map((middleware) => middleware.name)).toEqual(['offset', 'autoPlacement', 'shift'])
    })

    it('should apply a custom positionConfig function', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { positionConfig: (defaultConfig: any) => ({ ...defaultConfig, strategy: 'fixed' }) })

      expect(tooltip._getFloatingConfig('top').strategy).toBe('fixed')
    })

    it('should still accept the deprecated popperConfig option', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { popperConfig: { placement: 'bottom' } })

      expect(tooltip._getFloatingConfig('top').placement).toBe('bottom')
    })
  })

  describe('_getDelegateConfig', () => {
    it('should return config with non-default values', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { placement: 'bottom' })

      const delegateConfig = tooltip._getDelegateConfig()
      expect(delegateConfig.selector).toBe(false)
      expect(delegateConfig.trigger).toBe('manual')
      expect(delegateConfig.placement).toBe('bottom')
    })
  })

  describe('_disposeFloatingUi', () => {
    it('should stop the positioner and remove the tip', () => {
      return new Promise<void>((resolve) => {
        fixtureEl.innerHTML = '<a href="#" title="Tooltip title">Trigger</a>'
        const el = fixtureEl.querySelector('a')!
        const tooltip = new Tooltip(el, { animation: false })

        el.addEventListener('shown.bs.tooltip', () => {
          expect(tooltip._floatingUi._cleanup).not.toBeNull()
          expect(tooltip.tip).not.toBeNull()

          tooltip._disposeFloatingUi()

          expect(tooltip._floatingUi._cleanup).toBeNull()
          expect(tooltip.tip).toBeNull()
          resolve()
        })

        tooltip.show()
      })
    })
  })

  describe('getInstance', () => {
    it('should return null if no instance', () => {
      expect(Tooltip.getInstance(fixtureEl)).toBeNull()
    })

    it('should return tooltip instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(Tooltip.getInstance(el)).toBe(tooltip)
    })
  })

  describe('getOrCreateInstance', () => {
    it('should return existing instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(Tooltip.getOrCreateInstance(el)).toBe(tooltip)
    })

    it('should create new instance', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!

      expect(Tooltip.getInstance(el)).toBeNull()
      expect(Tooltip.getOrCreateInstance(el)).toBeInstanceOf(Tooltip)
    })
  })

  describe('data-tblr-original-title', () => {
    it('should restore title from data-tblr-original-title on dispose', () => {
      fixtureEl.innerHTML = '<a href="#" data-tblr-original-title="Tblr tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { title: 'test' })

      tooltip.dispose()
      expect(el.getAttribute('title')).toBe('Tblr tooltip')
    })

    it('should use data-tblr-original-title as fallback for _getTitle', () => {
      fixtureEl.innerHTML = '<a href="#" data-tblr-original-title="Tblr tooltip title">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._getTitle()).toBe('Tblr tooltip title')
    })
  })

  describe('_enter and _leave', () => {
    it('should set _isHovered on enter', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { delay: { show: 500, hide: 500 } })

      tooltip._enter()
      expect(tooltip._isHovered).toBe(true)
    })

    it('should not double-enter if already hovered', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { delay: { show: 500, hide: 500 } })

      tooltip._isHovered = true
      tooltip._enter()
      expect(tooltip._isHovered).toBe(true)
    })

    it('should set _isHovered to false on leave', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { delay: { show: 500, hide: 500 } })

      tooltip._leave()
      expect(tooltip._isHovered).toBe(false)
    })

    it('should not leave if active trigger exists', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip._activeTrigger.click = true
      tooltip._isHovered = true
      tooltip._leave()
      expect(tooltip._isHovered).toBe(true)
    })
  })

  describe('hoverable tip', () => {
    const showTooltip = (options = {}) => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { animation: false, ...options })
      tooltip.show()
      return { el, tooltip }
    }

    it('should keep the tooltip open while the pointer is over the tip', () => {
      vi.useFakeTimers()
      const { el, tooltip } = showTooltip()
      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
      tooltip.tip!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      vi.runAllTimers()

      expect(tooltip._isShown()).toBe(true)
      vi.useRealTimers()
    })

    it('should hide the tooltip after the pointer leaves the tip', () => {
      vi.useFakeTimers()
      const { el, tooltip } = showTooltip()
      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
      tooltip.tip!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      tooltip.tip!.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
      vi.runAllTimers()

      expect(tooltip._isShown()).toBe(false)
      vi.useRealTimers()
    })

    it('should keep the tip open when it is entered during the fade-in', async () => {
      fixtureEl.innerHTML = '<style>.tooltip.fade { transition: opacity 50ms linear }</style><a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { delay: { show: 0, hide: 100 } })
      const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      await wait(10)
      el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
      tooltip.tip!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      await wait(200)

      expect(tooltip._isShown()).toBe(true)
    })

    it('should hide the tooltip on Escape', () => {
      const { tooltip } = showTooltip()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

      expect(tooltip._isShown()).toBe(false)
    })

    it('should hide the tooltip on Escape when a capturing listener stops propagation', () => {
      const stop = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
        }
      }
      document.addEventListener('keydown', stop, true)
      const { el, tooltip } = showTooltip()
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      document.removeEventListener('keydown', stop, true)

      expect(tooltip._isShown()).toBe(false)
    })

    it('should stop listening for Escape after dispose', () => {
      const { tooltip } = showTooltip()
      const spy = vi.spyOn(tooltip, 'hide')
      tooltip.dispose()
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

      expect(spy).not.toHaveBeenCalled()
    })

    it('should size the bridge from the Popper offset', () => {
      expect(showTooltip().tooltip.tip!.style.getPropertyValue('--tblr-tooltip-bridge')).toBe('6px')
      expect(showTooltip({ offset: [0, 10] }).tooltip.tip!.style.getPropertyValue('--tblr-tooltip-bridge')).toBe('10px')
      expect(showTooltip({ offset: '0,12' }).tooltip.tip!.style.getPropertyValue('--tblr-tooltip-bridge')).toBe('12px')
      expect(showTooltip({ offset: () => [0, 4] }).tooltip.tip!.style.getPropertyValue('--tblr-tooltip-bridge')).toBe('')
      expect(showTooltip({ trigger: 'click' }).tooltip.tip!.style.getPropertyValue('--tblr-tooltip-bridge')).toBe('')
    })

    it('should mark the tip as hoverable only with a hover trigger', () => {
      expect(showTooltip().tooltip.tip!.classList.contains('bs-tooltip-hoverable')).toBe(true)
      expect(showTooltip({ trigger: 'click' }).tooltip.tip!.classList.contains('bs-tooltip-hoverable')).toBe(false)
      expect(showTooltip({ trigger: 'focus' }).tooltip.tip!.classList.contains('bs-tooltip-hoverable')).toBe(false)
    })

    it('should not listen on the tip without a hover trigger', () => {
      const { tooltip } = showTooltip({ trigger: 'click' })
      const spy = vi.spyOn(tooltip, '_enter')
      tooltip.tip!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))

      expect(spy).not.toHaveBeenCalled()
    })
  })

  describe('_isWithActiveTrigger', () => {
    it('should return false with no active triggers', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      expect(tooltip._isWithActiveTrigger()).toBe(false)
    })

    it('should return true with active trigger', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el)

      tooltip._activeTrigger.click = true
      expect(tooltip._isWithActiveTrigger()).toBe(true)
    })
  })

  describe('trigger listeners', () => {
    it('should set up click trigger', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { trigger: 'click', animation: false })

      expect(tooltip._config.trigger).toBe('click')
    })

    it('should set up manual trigger', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const el = fixtureEl.querySelector('a')!
      const tooltip = new Tooltip(el, { trigger: 'manual' })

      expect(tooltip._config.trigger).toBe('manual')
    })
  })

  describe('trigger events', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    const createTooltip = (config: Record<string, unknown>) => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip"><span>Trigger</span></a><button type="button">Other</button>'
      const el = fixtureEl.querySelector('a')!
      return { el, tooltip: new Tooltip(el, { animation: false, ...config }) }
    }

    it('should show on click and hide on the next click', () => {
      const { el, tooltip } = createTooltip({ trigger: 'click' })

      el.click()
      vi.runAllTimers()
      expect(tooltip._activeTrigger.click).toBe(true)
      expect(tooltip._isShown()).toBe(true)

      el.click()
      vi.runAllTimers()
      expect(tooltip._activeTrigger.click).toBe(false)
      expect(tooltip._isShown()).toBe(false)
    })

    it('should enter on focusin and leave on focusout', () => {
      const { el, tooltip } = createTooltip({ trigger: 'focus' })
      const leave = vi.spyOn(tooltip, '_leave')

      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      expect(tooltip._activeTrigger.focus).toBe(true)
      expect(tooltip._isHovered).toBe(true)

      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: fixtureEl.querySelector('button') }))
      expect(tooltip._activeTrigger.focus).toBe(false)
      expect(leave).toHaveBeenCalledTimes(1)
      expect(tooltip._isHovered).toBe(false)
    })

    it('should stay active when focus moves inside the trigger', () => {
      const { el, tooltip } = createTooltip({ trigger: 'focus' })

      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: el.querySelector('span') }))

      expect(tooltip._activeTrigger.focus).toBe(true)
      expect(tooltip._isHovered).toBe(true)
    })

    it('should enter on mouseenter and leave on mouseleave', () => {
      const { el, tooltip } = createTooltip({ trigger: 'hover' })

      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      expect(tooltip._activeTrigger.hover).toBe(true)
      expect(tooltip._isHovered).toBe(true)

      el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
      expect(tooltip._activeTrigger.hover).toBe(false)
      expect(tooltip._isHovered).toBe(false)
    })

    it('should not listen to anything with a manual trigger', () => {
      const { el, tooltip } = createTooltip({ trigger: 'manual' })

      el.click()
      el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))

      expect(tooltip._isHovered).toBeFalsy()
      expect(tooltip._isShown()).toBe(false)
    })

    it('should create an instance on a delegated target', () => {
      fixtureEl.innerHTML = '<div id="parent"><a href="#">Trigger</a></div>'
      const parent = fixtureEl.querySelector<HTMLElement>('#parent')!
      const link = fixtureEl.querySelector('a')!
      new Tooltip(parent, { selector: 'a', trigger: 'click', title: 'Delegated', animation: false })

      link.click()
      vi.runAllTimers()

      const delegated = Tooltip.getInstance(link) as Tooltip
      expect(delegated).not.toBeNull()
      expect(delegated._isShown()).toBe(true)
      expect(document.querySelector('.tooltip')!.textContent).toBe('Delegated')
    })
  })

  describe('inside a dialog', () => {
    it('should append the tip to the dialog', async () => {
      fixtureEl.innerHTML = '<dialog class="dialog"><a href="#" title="Tooltip">Trigger</a></dialog>'
      fixtureEl.querySelector('dialog')!.showModal()
      const tooltip = new Tooltip(fixtureEl.querySelector('a')!, { animation: false })

      await tooltip.show()

      expect(tooltip.tip!.parentElement).toBe(fixtureEl.querySelector('dialog'))
      tooltip.dispose()
    })

    it('should append the tip to the drawer', async () => {
      fixtureEl.innerHTML = '<dialog class="drawer drawer-end"><a href="#" title="Tooltip">Trigger</a></dialog>'
      fixtureEl.querySelector('dialog')!.showModal()
      const tooltip = new Tooltip(fixtureEl.querySelector('a')!, { animation: false })

      await tooltip.show()

      expect(tooltip.tip!.parentElement).toBe(fixtureEl.querySelector('dialog'))
      tooltip.dispose()
      fixtureEl.querySelector('dialog')!.close()
    })

    it('should hide when the dialog hides', () => {
      fixtureEl.innerHTML = '<div class="dialog"><a href="#" title="Tooltip">Trigger</a></div>'
      const tooltip = new Tooltip(fixtureEl.querySelector('a')!, { animation: false })
      const hide = vi.spyOn(tooltip, 'hide')

      fixtureEl.querySelector('.dialog')!.dispatchEvent(new Event('hide.bs.dialog'))

      expect(hide).toHaveBeenCalledTimes(1)
    })
  })

  describe('touch devices', () => {
    afterEach(() => {
      delete (document.documentElement as unknown as Record<string, unknown>).ontouchstart
    })

    it('should add empty mouseover listeners on show and remove them on hide', () => {
      Object.defineProperty(document.documentElement, 'ontouchstart', { value: () => {}, configurable: true })
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const tooltip = new Tooltip(fixtureEl.querySelector('a')!, { animation: false })
      // A new child of the body: on a real touch screen `fixtureEl` can still
      // have the listener from a tooltip an earlier test left open
      const sibling = document.createElement('div')
      document.body.append(sibling)
      const add = vi.spyOn(sibling, 'addEventListener')
      const remove = vi.spyOn(sibling, 'removeEventListener')

      tooltip.show()
      expect(add.mock.calls.filter(([type]) => type === 'mouseover')).toHaveLength(1)

      tooltip.hide()
      expect(remove.mock.calls.filter(([type]) => type === 'mouseover')).toHaveLength(1)
      sibling.remove()
    })
  })

  describe('number content', () => {
    it('should convert number content to string', () => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      const tooltip = new Tooltip(fixtureEl.querySelector('a')!, { content: 42 } as never)

      expect((tooltip._config as unknown as Record<string, unknown>).content).toBe('42')
    })
  })

  describe('floatingConfig', () => {
    const create = (config: object): Tooltip => {
      fixtureEl.innerHTML = '<a href="#" title="Tooltip">Trigger</a>'
      return new Tooltip(fixtureEl.querySelector('a')!, config)
    }

    it('should be null by default', () => {
      expect(Tooltip.Default.floatingConfig).toBeNull()
    })

    it('should win over positionConfig and popperConfig', () => {
      const tooltip = create({ floatingConfig: { strategy: 'fixed' }, positionConfig: { strategy: 'absolute' }, popperConfig: { strategy: 'absolute' } })

      expect(tooltip._getFloatingConfig('top').strategy).toBe('fixed')
    })

    it('should accept a function that gets the default config', () => {
      const floatingConfig = vi.fn(() => ({ strategy: 'fixed' }))

      expect(create({ floatingConfig })._getFloatingConfig('top')).toMatchObject({ placement: 'top', strategy: 'fixed' })
      expect(floatingConfig).toHaveBeenCalledWith(expect.objectContaining({ placement: 'top' }))
    })
  })
})
