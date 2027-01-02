import { describe, expect, it } from 'vitest'
import { classReferenceDrift, definedClasses, type ClassReferencePage } from '../class-reference'

const page = (name: string, classnames: Record<string, string[]>): ClassReferencePage => ({
  page: name,
  classnames: Object.fromEntries(Object.entries(classnames).map(([group, classes]) => [group, classes.map((cls) => ({ class: cls }))])),
})

describe('definedClasses', () => {
  it('reads every class of a selector, also inside an at-rule', () => {
    const css = '.a, .b > .c:hover { color: red; } @media (min-width: 1px) { .d-sm { color: red; } }'
    expect([...definedClasses(css)].sort()).toEqual(['a', 'b', 'c', 'd-sm'])
  })

  // The class-reference skill records `.map` passing a text search this way.
  it('does not take a dot in a value for a class', () => {
    const css = '.a { background: url(img/world.map.svg); margin: .5rem; transition: opacity .3s; }'
    expect([...definedClasses(css)]).toEqual(['a'])
  })

  it('does not take a dot in an attribute selector for a class', () => {
    expect([...definedClasses('.a[href$=".pdf"] { color: red; }')]).toEqual(['a'])
  })

  it('skips keyframe steps', () => {
    expect([...definedClasses('@keyframes spin { 12.5% { opacity: 0; } to { opacity: 1; } }')]).toEqual([])
  })
})

describe('classReferenceDrift: missing', () => {
  it('reports a listed class no stylesheet defines', () => {
    const { missing } = classReferenceDrift([page('alert', { component: ['alert'], part: ['alert-icon', 'alert-titel'] })], ['alert', 'alert-icon', 'alert-title'])
    expect(missing).toEqual([{ page: 'alert', class: 'alert-titel' }])
  })

  it('accepts a family when at least one class fills the braces', () => {
    const { missing } = classReferenceDrift([page('alert', { component: ['alert'], color: ['alert-{color}'] })], ['alert', 'alert-success'])
    expect(missing).toEqual([])
  })

  it('reports a family nothing fills', () => {
    const { missing } = classReferenceDrift([page('alert', { component: ['alert'], size: ['alert-{size}-wide'] })], ['alert', 'alert-sm'])
    expect(missing).toEqual([{ page: 'alert', class: 'alert-{size}-wide' }])
  })

  it('does not let a family stand for the bare name', () => {
    const { missing } = classReferenceDrift([page('alert', { color: ['alert-{color}'] })], ['alert', 'alert-'])
    expect(missing).toEqual([{ page: 'alert', class: 'alert-{color}' }])
  })

  it('checks each class of a row that holds several', () => {
    const { missing } = classReferenceDrift([page('trending', { component: ['d-inline-flex lh-1  lh-0'] })], ['d-inline-flex', 'lh-1'])
    expect(missing).toEqual([{ page: 'trending', class: 'lh-0' }])
  })
})

describe('classReferenceDrift: unlisted', () => {
  it('reports a class defined under the name of the component', () => {
    const { unlisted } = classReferenceDrift([page('card', { component: ['card'], part: ['card-body'] })], ['card', 'card-body', 'card-note', 'btn'])
    expect(unlisted).toEqual([{ page: 'card', class: 'card-note' }])
  })

  it('takes a family as listing every class it matches', () => {
    const { unlisted } = classReferenceDrift([page('dialog', { component: ['dialog'], size: ['{breakpoint}-down:dialog-fullscreen'] })], ['dialog', 'sm-down:dialog-fullscreen', 'lg-down:dialog-fullscreen'])
    expect(unlisted).toEqual([])
  })

  it('takes a class listed on another page as listed', () => {
    const pages = [page('card', { component: ['card'] }), page('tab', { component: ['nav'], part: ['card-tabs'] })]
    expect(classReferenceDrift(pages, ['card', 'nav', 'card-tabs']).unlisted).toEqual([])
  })

  it('gives a class to the longest component name it starts with', () => {
    const pages = [page('card', { component: ['card'] }), page('stamp', { component: ['card-stamp'] })]
    expect(classReferenceDrift(pages, ['card', 'card-stamp', 'card-stamp-icon']).unlisted).toEqual([{ page: 'stamp', class: 'card-stamp-icon' }])
  })

  it('reports it on every page that documents the component', () => {
    const pages = [page('b', { component: ['btn'] }), page('a', { component: ['btn'] })]
    expect(classReferenceDrift(pages, ['btn', 'btn-x']).unlisted).toEqual([
      { page: 'a', class: 'btn-x' },
      { page: 'b', class: 'btn-x' },
    ])
  })

  it('needs the dash: `cards` is not part of `card`', () => {
    expect(classReferenceDrift([page('card', { component: ['card'] })], ['card', 'cards', 'cardinal']).unlisted).toEqual([])
  })

  it('looks at the component group only, not at a part', () => {
    expect(classReferenceDrift([page('card', { component: ['card'], part: ['nav'] })], ['card', 'nav', 'nav-link']).unlisted).toEqual([])
  })
})
