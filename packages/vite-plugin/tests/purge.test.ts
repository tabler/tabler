import { describe, expect, it } from 'vitest'
import { purgeCss } from '../src/purge.js'

const purge = (css: string, ...classes: string[]) => purgeCss(css, (name) => classes.includes(name))

describe('purgeCss', () => {
  it('removes a rule whose class is not on the page', () => {
    expect(purge('.btn{color:red}.card{color:blue}', 'btn').css).toBe('.btn{color:red}')
  })

  it('needs every class of a selector', () => {
    expect(purge('.modal.show{display:block}', 'modal').css).toBe('')
    expect(purge('.modal.show{display:block}', 'modal', 'show').css).toBe('.modal.show{display:block}')
    expect(purge('.nav .nav-link{color:red}', 'nav').css).toBe('')
  })

  it('drops only the selectors of a list that cannot match', () => {
    const result = purge('.btn,.card,.alert{margin:0}', 'btn', 'alert')
    expect(result.css).toBe('.btn,.alert{margin:0}')
    expect(result).toMatchObject({ kept: 2, removed: 1 })
  })

  it('keeps tags, ids, attributes and pseudo-classes', () => {
    const css = 'a:hover{color:red}#app{margin:0}[data-bs-theme=dark]{color:white}:root{--tblr-x:1}*,::before{box-sizing:border-box}'
    expect(purge(css).css).toBe(css)
  })

  it('still needs the classes next to an attribute', () => {
    expect(purge('[data-bs-theme=dark] .card{color:white}').css).toBe('')
    expect(purge('.dropdown-menu[data-bs-popper]{top:100%}', 'dropdown-menu').css).toBe('.dropdown-menu[data-bs-popper]{top:100%}')
  })

  it('does not treat a class inside :not(), :is(), :where() or :has() as a requirement', () => {
    const css = '.fade:not(.show){opacity:0}.btn:is(.active,.focus){color:red}:where(.x) .card{margin:0}.card:has(.y){padding:0}'
    expect(purge(css, 'fade', 'btn', 'card').css).toBe(css)
    expect(purge('.fade:not(.show){opacity:0}').css).toBe('')
  })

  it('reads escaped class names', () => {
    expect(purge('.w-1\\/2{width:50%}.sm\\:d-none{display:none}', 'w-1/2').css).toBe('.w-1\\/2{width:50%}')
  })

  it('removes an at-rule that is left empty, also a nested one', () => {
    expect(purge('@media (min-width:768px){.card{margin:0}}.btn{color:red}', 'btn').css).toBe('.btn{color:red}')
    expect(purge('@supports (display:grid){@media print{.card{margin:0}}}').css).toBe('')
    expect(purge('@media print{.card{margin:0}.btn{color:red}}', 'btn').css).toBe('@media print{.btn{color:red}}')
  })

  it('leaves keyframes, font faces, custom properties and block-less at-rules alone', () => {
    const css = '@charset "UTF-8";@layer base,components;@keyframes spin{from{opacity:0}to{opacity:1}}@font-face{font-family:x;src:url(x.woff2)}@property --tblr-a{syntax:"*";inherits:false}:root{--tblr-a:1}'
    expect(purge(css).css).toBe(css)
  })

  it('keeps a nested rule, whose parent it cannot see', () => {
    expect(purge('.card{&.active{color:red}}', 'card').css).toBe('.card{&.active{color:red}}')
  })

  it('keeps the comments, so the licence banner stays', () => {
    expect(purge('/*! Tabler */.card{margin:0}').css).toBe('/*! Tabler */')
  })
})
