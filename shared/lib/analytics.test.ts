import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { analyticsScript, cleanUrl, copyKind, describeLink } from './analytics'

const hosts = ['docs.tabler.io', 'preview.tabler.io']

describe('cleanUrl', () => {
  it('drops form fields and keeps the parameters used in reports', () => {
    expect(cleanUrl('https://preview.tabler.io/sign-in.html?email=a%40b.c&password=x&theme=dark', hosts)).toBe('https://preview.tabler.io/sign-in.html?theme=dark')
    expect(cleanUrl('https://preview.tabler.io/?theme-primary=red&navbar-position=top&layout=boxed&name=Jan#x', hosts)).toBe('https://preview.tabler.io/?theme-primary=red&navbar-position=top&layout=boxed#x')
    expect(cleanUrl('https://docs.tabler.io/ui?utm_source=chatgpt.com&q=secret&ref=tabler-preview-navbar', hosts)).toBe('https://docs.tabler.io/ui?utm_source=chatgpt.com&ref=tabler-preview-navbar')
    expect(cleanUrl('https://preview.tabler.io/?navbar=sticky&q=secret', hosts)).toBe('https://preview.tabler.io/?navbar=sticky')
  })

  it('leaves other hosts and values that are not urls alone', () => {
    expect(cleanUrl('https://www.google.com/search?q=tabler', hosts)).toBe('https://www.google.com/search?q=tabler')
    expect(cleanUrl('$direct', hosts)).toBe('$direct')
  })
})

describe('describeLink', () => {
  const preview = 'https://preview.tabler.io/form-elements.html'
  const docs = 'https://docs.tabler.io/ui/components/button'

  it('returns null for internal and non-http links', () => {
    expect(describeLink('./icons.html', preview, 'navbar')).toBeNull()
    expect(describeLink('#section', docs, 'content')).toBeNull()
    expect(describeLink('mailto:support@tabler.io', docs, 'footer')).toBeNull()
  })

  it('adds a ref to a tabler.io link that has none', () => {
    expect(describeLink('https://tabler.io/icons', docs, 'content')).toEqual({
      href: 'https://tabler.io/icons?ref=tabler-docs-content',
      props: { site: 'docs', placement: 'content', product: 'icons', target: 'https://tabler.io/icons', ref: 'tabler-docs-content' },
    })
    expect(describeLink('https://tabler.io', docs, 'navbar')?.href).toBe('https://tabler.io/?ref=tabler-docs-navbar')
  })

  it('keeps an existing ref and the hash', () => {
    const info = describeLink('https://tabler.io/pricing?ref=tabler-preview-navbar#bundle', preview, 'navbar')

    expect(info?.href).toBe('https://tabler.io/pricing?ref=tabler-preview-navbar#bundle')
    expect(info?.props).toMatchObject({ site: 'preview', product: 'bundle', ref: 'tabler-preview-navbar' })
  })

  it('does not change links to other hosts', () => {
    const info = describeLink('https://github.com/tabler/tabler', preview, 'footer')

    expect(info?.href).toBe('https://github.com/tabler/tabler')
    expect(info?.props.ref).toBeNull()
  })

  it('names the product from the host and path', () => {
    const product = (href: string) => describeLink(href, preview, 'content')?.props.product

    expect(product('https://tabler.io/emails')).toBe('emails')
    expect(product('https://tabler.io/icons/icon/home')).toBe('icons')
    expect(product('https://tabler.io/terms-of-service.html')).toBe('website')
    expect(product('https://r.tabler.io/buy-emails')).toBe('emails')
    expect(product('https://r.tabler.io/buy-illustrations')).toBe('illustrations')
    expect(product('https://docs.tabler.io/ui')).toBe('docs')
    expect(product('https://github.com/sponsors/codecalm')).toBe('sponsor')
    expect(product('https://github.com/tabler/tabler/releases')).toBe('github')
    expect(product('https://www.npmjs.com/package/@tabler/core')).toBe('npm')
    expect(product('https://chatgpt.com/?q=x')).toBe('other')
    expect(describeLink('https://preview.tabler.io', docs, 'navbar')?.props.product).toBe('preview')
  })
})

describe('copyKind', () => {
  it('recognises install commands and CDN snippets', () => {
    expect(copyKind('npm install @tabler/core')).toBe('install')
    expect(copyKind('pnpm add @tabler/core')).toBe('install')
    expect(copyKind('<script src="https://cdn.jsdelivr.net/npm/@tabler/core/dist/js/tabler.min.js"></script>')).toBe('cdn')
    expect(copyKind('<button class="btn">Button</button>')).toBe('code')
  })
})

describe('analyticsScript', () => {
  type Listener = (event: unknown) => void

  function run(hostname: string) {
    const captured: Array<[string, Record<string, unknown> | undefined]> = []
    const listeners: Record<string, Listener> = {}
    let config: Record<string, unknown> = {}

    const window = {
      location: { hostname, href: `https://${hostname}/` },
      posthog: {
        init: (_key: string, options: Record<string, unknown>) => {
          config = options
        },
        capture: (event: string, properties?: Record<string, unknown>) => captured.push([event, properties]),
      },
    }
    const document = {
      readyState: 'complete',
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener: (type: string, listener: Listener) => {
        listeners[type] = listener
      },
    }

    runInNewContext(analyticsScript('phc_test', hosts), { window: Object.assign(window, { self: window, top: window }), document, Element: Object, URL, URLSearchParams })

    const loaded: typeof captured = []
    window.posthog = { ...window.posthog, capture: (event, properties) => loaded.push([event, properties]) }

    return { captured, loaded, listeners, config }
  }

  it('is plain JavaScript that starts PostHog on a tracked host', () => {
    const { config, listeners } = run('docs.tabler.io')

    expect(config.api_host).toBe('https://t.tabler.io')
    expect(Object.keys(listeners).sort()).toEqual(['auxclick', 'click'])
  })

  it('turns off the PostHog modules that cost extra requests per page view', () => {
    const { config } = run('docs.tabler.io')

    expect(config).toMatchObject({ autocapture: false, advanced_disable_flags: true, disable_surveys: true, capture_dead_clicks: false })
  })

  it('cleans urls and marks embedding before an event is sent', () => {
    const beforeSend = run('preview.tabler.io').config.before_send as (event: { properties: Record<string, unknown> }) => { properties: Record<string, unknown> }
    const event = beforeSend({ properties: { $current_url: 'https://preview.tabler.io/?password=x&theme=dark' } })

    expect(event.properties).toEqual({ $current_url: 'https://preview.tabler.io/?theme=dark', embedded: false })
  })

  it('does nothing on other hosts', () => {
    const { config, listeners } = run('localhost')

    expect(config).toEqual({})
    expect(listeners).toEqual({})
  })

  it('sends named events through the client that replaced the loader stub', () => {
    const { captured, loaded, listeners } = run('docs.tabler.io')
    const element = (matches: Record<string, unknown>, attributes: Record<string, string> = {}) => ({
      closest: (selector: string) => matches[selector] ?? null,
      getAttribute: (name: string) => attributes[name] ?? null,
      hasAttribute: (name: string) => name in attributes,
    })

    const link = { ...element({}, { href: 'https://tabler.io/pricing' }), href: 'https://tabler.io/pricing', textContent: '  All\n Package ' }
    listeners.click?.({ type: 'click', target: element({ 'a[href]': link }) })

    const copy = element({}, { 'data-bs-text': 'npm install @tabler/core' })
    listeners.click?.({ type: 'click', target: element({ '[data-bs-toggle="clipboard"], [data-docs-copy-markdown-link]': copy }) })

    listeners.click?.({ type: 'click', target: element({ '[data-docs-search-open]': {} }) })
    listeners.auxclick?.({ type: 'auxclick', button: 2, target: element({ 'a[href]': link }) })

    expect(link.href).toBe('https://tabler.io/pricing?ref=tabler-docs-content')
    expect(captured).toEqual([])
    expect(loaded).toEqual([
      ['cta_click', { site: 'docs', placement: 'content', product: 'bundle', target: 'https://tabler.io/pricing', ref: 'tabler-docs-content', text: 'All Package' }],
      ['code_copy', { kind: 'install' }],
      ['docs_search', { action: 'open' }],
    ])
  })
})
