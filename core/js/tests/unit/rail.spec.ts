import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import { clearFixture, getFixture } from '../helpers/fixture'
import Rail from '../../src/rail'

describe('Rail', () => {
  let fixtureEl: HTMLElement

  beforeAll(() => {
    fixtureEl = getFixture()
  })

  afterEach(() => {
    clearFixture()
    vi.restoreAllMocks()
  })

  const el = (): HTMLElement => fixtureEl.querySelector('.rail')!
  const items = (): HTMLElement[] => [...el().querySelectorAll<HTMLElement>('.rail-item')]
  const cell = (index: number): HTMLElement => items()[index].querySelector<HTMLElement>(':scope > .rail-cell')!
  const paths = (index: number, selector = '.rail-lines:not(.rail-lines-rest)'): string[] => [...cell(index).querySelectorAll(`${selector} path`)].map((path) => path.getAttribute('d')!)

  describe('NAME', () => {
    it('should return plugin name', () => {
      expect(Rail.NAME).toBe('rail')
    })
  })

  describe('constructor', () => {
    it('should add a hidden cell with the lines and the node to every row', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item">One</li><li class="rail-item">Two</li></ul>'
      new Rail(el())

      for (const item of items()) {
        const first = item.firstElementChild!
        expect(first.tagName).toBe('SPAN')
        expect(first.classList.contains('rail-cell')).toBe(true)
        expect(first.getAttribute('aria-hidden')).toBe('true')
        expect(first.querySelectorAll('svg.rail-lines')).toHaveLength(2)
        expect(first.querySelectorAll('.rail-node')).toHaveLength(1)
      }

      expect(paths(0)).toEqual(['M0.5 1V2'])
      expect(paths(1)).toEqual(['M0.5 0V1'])
    })

    it('should add a table cell to a table row', () => {
      fixtureEl.innerHTML = '<table class="rail" data-bs-toggle="rail"><tbody><tr class="rail-item"><td>One</td></tr></tbody></table>'
      new Rail(el())

      expect(items()[0].firstElementChild!.tagName).toBe('TD')
    })

    it('should fill a cell that is in the markup instead of adding one', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item"><span>One</span><span class="rail-cell"></span></li></ul>'
      new Rail(el())

      expect(items()[0].querySelectorAll('.rail-cell')).toHaveLength(1)
      expect(items()[0].lastElementChild!.querySelector('.rail-node')).not.toBeNull()
    })

    it('should set the number of lanes on the element and the lane on the cell', () => {
      fixtureEl.innerHTML = ['<ul class="rail" data-bs-toggle="rail">', '  <li class="rail-item" data-bs-rail-id="a">A</li>', '  <li class="rail-item" data-bs-rail-id="depot" data-bs-rail-parents="">Depot</li>', '  <li class="rail-item" data-bs-rail-parents="a depot">B</li>', '</ul>'].join('')
      new Rail(el())

      expect(el().style.getPropertyValue('--tblr-rail-lanes')).toBe('2')
      expect(cell(1).style.getPropertyValue('--tblr-rail-lane')).toBe('1')
      expect(cell(1).querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 2 2')
      // The line from `a` passes the depot; in the last row the two lines meet
      expect(paths(1)).toEqual(['M0.5 0V2', 'M1.5 1V2'])
      expect(paths(2)).toEqual(['M0.5 0V1', 'M1.5 0C1.5 0.6 0.5 0.4 0.5 1'])
    })

    it('should draw the lines of a tall row straight down below the node', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item">One</li><li class="rail-item">Two</li></ul>'
      new Rail(el())

      expect(paths(0, '.rail-lines-rest')).toEqual(['M0.5 0V1'])
      expect(paths(1, '.rail-lines-rest')).toEqual([])
    })

    it('should read the lane, the node and the color of a row', () => {
      fixtureEl.innerHTML = ['<ul class="rail" data-bs-toggle="rail">', '  <li class="rail-item">A</li>', '  <li class="rail-item" data-bs-rail-lane="1" data-bs-rail-node="hollow lg other" data-bs-rail-color="green">B</li>', '</ul>'].join('')
      new Rail(el())

      const node = cell(1).querySelector<HTMLElement>('.rail-node')!
      expect(node.className).toBe('rail-node rail-node-hollow rail-node-lg')
      expect(node.style.getPropertyValue('--tblr-rail-color')).toBe('var(--tblr-green)')
      expect(cell(1).style.getPropertyValue('--tblr-rail-lane')).toBe('1')

      // The line to a row has the colour of that row, in both rows it crosses
      const line = (index: number): string => cell(index).querySelector<SVGPathElement>('path')!.style.getPropertyValue('--tblr-rail-color')
      expect(line(0)).toBe('var(--tblr-green)')
      expect(line(1)).toBe('var(--tblr-green)')
    })

    it('should mark the current row and mute the row to come with the line that leads to it', () => {
      fixtureEl.innerHTML =
        '<ul class="rail" data-bs-toggle="rail"><li class="rail-item" data-bs-rail-state="done">One</li><li class="rail-item" data-bs-rail-state="current" data-bs-rail-color="green">Two</li><li class="rail-item" data-bs-rail-state="upcoming" data-bs-rail-color="green">Three</li><li class="rail-item" data-bs-rail-state="later">Four</li></ul>'
      new Rail(el())

      const node = (index: number): HTMLElement => cell(index).querySelector<HTMLElement>('.rail-node')!
      const classes = (index: number): (string | null)[] => [...cell(index).querySelectorAll('path')].map((path) => path.getAttribute('class'))

      expect(node(0).className).toBe('rail-node')
      expect(node(1).className).toBe('rail-node rail-node-current')
      expect(node(1).style.getPropertyValue('--tblr-rail-color')).toBe('var(--tblr-green)')
      expect(node(2).className).toBe('rail-node rail-node-upcoming')
      // The muted colour wins over the colour of the row
      expect(node(2).style.getPropertyValue('--tblr-rail-color')).toBe('')
      expect(node(3).className).toBe('rail-node')

      // Row 1: the line from above, then the line down to the row to come, in both drawings
      expect(classes(1)).toEqual([null, 'rail-line-upcoming', 'rail-line-upcoming'])
      // Row 2: the line that arrives is muted, the one that leaves belongs to the next row
      expect(classes(2)).toEqual(['rail-line-upcoming', null, null])
      expect(cell(2).querySelector<SVGPathElement>('path')!.style.getPropertyValue('--tblr-rail-color')).toBe('')
    })

    it('should dash the line that leads to a row', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item">One</li><li class="rail-item" data-bs-rail-line="dashed" data-bs-rail-state="upcoming">Two</li><li class="rail-item" data-bs-rail-line="dotted">Three</li></ul>'
      new Rail(el())

      const classes = (index: number): (string | null)[] => [...cell(index).querySelectorAll('path')].map((path) => path.getAttribute('class'))

      expect(classes(0)).toEqual(['rail-line-upcoming rail-line-dashed', 'rail-line-upcoming rail-line-dashed'])
      expect(classes(1)).toEqual(['rail-line-upcoming rail-line-dashed', null, null])
      expect(classes(2)).toEqual([null])
    })

    it('should keep a node that is in the markup, with what is in it', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item" data-bs-rail-color="green" data-bs-rail-node="hollow"><span class="rail-cell"><span class="rail-node my-node"><svg class="icon"></svg></span></span>One</li><li class="rail-item">Two</li></ul>'
      const written = cell(0).querySelector('.rail-node')!
      const rail = new Rail(el())
      rail.update()

      const node = cell(0).querySelector<HTMLElement>(':scope > .rail-node')!
      expect(node).toBe(written)
      expect(cell(0).querySelectorAll('.rail-node')).toHaveLength(1)
      expect(node.className).toBe('rail-node my-node rail-node-hollow rail-node-content')
      expect(node.querySelector('svg.icon')).not.toBeNull()
      expect(node.style.getPropertyValue('--tblr-rail-color')).toBe('var(--tblr-green)')
      expect(node.style.getPropertyValue('--tblr-rail-node-color')).toBe('var(--tblr-green-fg)')
      expect(cell(1).querySelector('.rail-node')!.className).toBe('rail-node')
    })

    it('should mark a node with text as a node with content, and an empty one not', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item"><span class="rail-cell"><span class="rail-node">1</span></span>One</li><li class="rail-item"><span class="rail-cell"><span class="rail-node rail-node-content"> </span></span>Two</li></ul>'
      new Rail(el())

      expect(cell(0).querySelector('.rail-node')!.classList.contains('rail-node-content')).toBe(true)
      expect(cell(1).querySelector('.rail-node')!.classList.contains('rail-node-content')).toBe(false)
    })

    it('should take a state away from a node in the markup when the row loses it', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item" data-bs-rail-state="current" data-bs-rail-color="green"><span class="rail-cell"><span class="rail-node">1</span></span>One</li></ul>'
      const rail = new Rail(el())
      const node = cell(0).querySelector<HTMLElement>('.rail-node')!
      expect(node.classList.contains('rail-node-current')).toBe(true)

      items()[0].removeAttribute('data-bs-rail-state')
      items()[0].removeAttribute('data-bs-rail-color')
      rail.update()

      expect(node.classList.contains('rail-node-current')).toBe(false)
      expect(node.style.getPropertyValue('--tblr-rail-color')).toBe('')
      expect(node.style.getPropertyValue('--tblr-rail-node-color')).toBe('')
    })

    it('should ignore a color that is not a name', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item" data-bs-rail-color="red; background: url(x)">A</li></ul>'
      new Rail(el())

      expect(cell(0).querySelector<HTMLElement>('.rail-node')!.style.getPropertyValue('--tblr-rail-color')).toBe('')
    })

    it('should read the attributes with the tblr prefix', () => {
      fixtureEl.innerHTML = [
        '<ul class="rail" data-tblr-toggle="rail">',
        '  <li class="rail-item" data-tblr-rail-id="a">A</li>',
        '  <li class="rail-item" data-tblr-rail-id="b" data-tblr-rail-parents="" data-tblr-rail-node="hollow" data-tblr-rail-color="red">B</li>',
        '  <li class="rail-item" data-tblr-rail-parents="a b" data-tblr-rail-lane="2">C</li>',
        '</ul>',
      ].join('')
      new Rail(el())

      expect(el().style.getPropertyValue('--tblr-rail-lanes')).toBe('3')
      expect(cell(1).querySelector('.rail-node')!.classList.contains('rail-node-hollow')).toBe(true)
      expect(cell(1).querySelector<HTMLElement>('.rail-node')!.style.getPropertyValue('--tblr-rail-color')).toBe('var(--tblr-red)')
      expect(cell(2).style.getPropertyValue('--tblr-rail-lane')).toBe('2')
    })

    it('should leave the rows of a nested rail to that rail', () => {
      fixtureEl.innerHTML = ['<ul class="rail" data-bs-toggle="rail">', '  <li class="rail-item">A<ul id="inner" data-bs-toggle="rail"><li class="rail-item">Inner</li></ul></li>', '  <li class="rail-item">B</li>', '</ul>'].join('')
      new Rail(el())

      expect(fixtureEl.querySelector('#inner .rail-cell')).toBeNull()
      expect(fixtureEl.querySelectorAll('.rail-cell')).toHaveLength(2)
    })

    it('should warn about wrong data and draw the rest', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item" data-bs-rail-id="a" data-bs-rail-parents="a">A</li><li class="rail-item">B</li></ul>'

      expect(() => new Rail(el())).not.toThrow()
      expect(warn).toHaveBeenCalledWith('Tabler rail: Row 1 names itself as a parent.')
      expect(fixtureEl.querySelectorAll('.rail-node')).toHaveLength(2)
    })
  })

  describe('update', () => {
    it('should draw the rail again after a row was added', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item">One</li></ul>'
      const rail = new Rail(el())
      expect(paths(0)).toEqual([])

      el().insertAdjacentHTML('beforeend', '<li class="rail-item">Two</li>')
      rail.update()

      expect(paths(0)).toEqual(['M0.5 1V2'])
      expect(items()[0].querySelectorAll('.rail-cell')).toHaveLength(1)
      expect(items()[1].querySelectorAll('.rail-cell')).toHaveLength(1)
    })
  })

  describe('dispose', () => {
    it('should remove the cells it added and empty the ones it found', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail" style="--tblr-rail-lanes: 4"><li class="rail-item">One</li><li class="rail-item"><span class="rail-cell"></span>Two</li></ul>'
      const rail = new Rail(el())
      expect(el().style.getPropertyValue('--tblr-rail-lanes')).toBe('1')

      rail.dispose()

      expect(items()[0].querySelector('.rail-cell')).toBeNull()
      expect(items()[1].querySelector('.rail-cell')!.childElementCount).toBe(0)
      expect(el().style.getPropertyValue('--tblr-rail-lanes').trim()).toBe('4')
      expect(Rail.getInstance(el())).toBeNull()
    })
  })

  describe('data-api', () => {
    it('should leave a node that was in the markup, without what it added to it', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item" data-bs-rail-state="current" data-bs-rail-color="green"><span class="rail-cell"><span class="rail-node">1</span></span>One</li></ul>'
      const rail = new Rail(el())
      rail.dispose()

      expect(cell(0).children).toHaveLength(1)
      const node = cell(0).querySelector<HTMLElement>('.rail-node')!
      expect(node.textContent).toBe('1')
      expect(node.classList.contains('rail-node-current')).toBe(false)
      expect(node.style.getPropertyValue('--tblr-rail-color')).toBe('')
    })

    it('should be created through getOrCreateInstance once', () => {
      fixtureEl.innerHTML = '<ul class="rail" data-bs-toggle="rail"><li class="rail-item">One</li></ul>'
      const rail = Rail.getOrCreateInstance(el())

      expect(Rail.getOrCreateInstance(el())).toBe(rail)
      expect(fixtureEl.querySelectorAll('.rail-cell')).toHaveLength(1)
    })
  })
})
