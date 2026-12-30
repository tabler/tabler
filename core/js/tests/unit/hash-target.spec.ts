import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '../../src/bootstrap/collapse'
import '../../src/bootstrap/tab'
import { clearFixture, getFixture } from '../helpers/fixture'

describe('data-bs-hash', () => {
  let fixtureEl: HTMLElement
  const { href } = window.location

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  beforeEach(() => {
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {})
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
    window.history.replaceState(null, '', href)
  })

  // `replaceState` changes the fragment without an event, so the test sends its own
  const goTo = async (hash: string): Promise<void> => {
    window.history.replaceState(null, '', hash)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await new Promise((resolve) => setTimeout(resolve, 30))
  }

  const byId = (id: string): HTMLElement => document.getElementById(id)!
  const scrolled = (): unknown[] => vi.mocked(Element.prototype.scrollIntoView).mock.contexts

  describe('collapse', () => {
    const markup = (attribute: string): string => `
      <button type="button" id="trigger" class="collapsed" data-bs-toggle="collapse" data-bs-target="#details" aria-expanded="false"></button>
      <div class="collapse" id="details" ${attribute}>Details</div>`

    it.each(['data-bs-hash', 'data-tblr-hash'])('should open an element with %s', async (attribute) => {
      fixtureEl.innerHTML = markup(attribute)
      await goTo('#details')

      expect(byId('details').classList.contains('show')).toBe(true)
      expect(byId('trigger').getAttribute('aria-expanded')).toBe('true')
      expect(scrolled()).toEqual([byId('trigger'), byId('details')])
    })

    it('should leave an open element open', async () => {
      fixtureEl.innerHTML = markup('data-bs-hash')
      await goTo('#details')
      await goTo('#details')

      expect(byId('details').classList.contains('show')).toBe(true)
    })

    it('should ignore an element without the attribute', async () => {
      fixtureEl.innerHTML = markup('')
      await goTo('#details')

      expect(byId('details').classList.contains('show')).toBe(false)
      expect(scrolled()).toEqual([])
    })

    it('should not scroll to an element that stays closed', async () => {
      fixtureEl.innerHTML = markup('data-bs-hash')
      byId('details').addEventListener('show.bs.collapse', (event) => event.preventDefault())
      await goTo('#details')

      expect(byId('details').classList.contains('show')).toBe(false)
      expect(scrolled()).toEqual([byId('trigger')])
    })

    it('should decode the fragment and survive a malformed one', async () => {
      const error = vi.spyOn(console, 'error')
      fixtureEl.innerHTML = '<div class="collapse" id="żółw" data-bs-hash></div>'
      await goTo('#%E0%A4%A')
      await goTo(`#${encodeURIComponent('żółw')}`)

      expect(byId('żółw').classList.contains('show')).toBe(true)
      expect(error).not.toHaveBeenCalled()
    })
  })

  describe('tab', () => {
    const markup = (attribute: string): string => `
      <ul class="nav" role="tablist">
        <li><button type="button" id="home-tab" class="nav-link active" data-bs-toggle="tab" data-bs-target="#home" role="tab"></button></li>
        <li><button type="button" id="profile-tab" class="nav-link" data-bs-toggle="tab" data-bs-target="#profile" role="tab"></button></li>
      </ul>
      <div class="tab-content">
        <div class="tab-pane active show" id="home" role="tabpanel"></div>
        <div class="tab-pane" id="profile" role="tabpanel" ${attribute}></div>
      </div>`

    it.each(['data-bs-hash', 'data-tblr-hash'])('should show a pane with %s', async (attribute) => {
      fixtureEl.innerHTML = markup(attribute)
      await goTo('#profile')

      expect(byId('profile-tab').classList.contains('active')).toBe(true)
      expect(byId('profile').classList.contains('active')).toBe(true)
      expect(byId('home').classList.contains('active')).toBe(false)
      expect(scrolled()).toEqual([byId('profile-tab'), byId('profile')])
    })

    it('should ignore a pane without the attribute', async () => {
      fixtureEl.innerHTML = markup('')
      await goTo('#profile')

      expect(byId('profile').classList.contains('active')).toBe(false)
    })

    it('should not scroll when the tab stays hidden', async () => {
      fixtureEl.innerHTML = markup('data-bs-hash')
      byId('profile-tab').addEventListener('show.bs.tab', (event) => event.preventDefault())
      await goTo('#profile')

      expect(scrolled()).toEqual([byId('profile-tab')])
    })
  })
})
