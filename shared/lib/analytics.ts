// Client-side analytics for the public sites. Analytics.astro inlines the source
// of these functions into the production snippet with toString(), so each one
// must be self-contained: no imports and no calls to other module-level code.

export type LinkProps = {
  site: 'docs' | 'preview'
  placement: string
  product: string
  target: string
  ref: string | null
  text?: string
}

export type LinkInfo = {
  href: string
  props: LinkProps
}

export type CopyKind = 'install' | 'cdn' | 'code'

type Capture = (event: string, properties?: Record<string, unknown>) => void

type PostHogEvent = { properties?: Record<string, unknown> } | null

type PostHogClient = {
  init: (key: string, config: Record<string, unknown>) => void
  capture: Capture
}

/** Drops query parameters from urls of the tracked hosts, except the ones used in reports. */
export function cleanUrl(url: string, hosts: string[]): string {
  try {
    const parsed = new URL(url)
    if (!hosts.includes(parsed.hostname)) return url

    const kept = new URLSearchParams()
    parsed.searchParams.forEach((value, name) => {
      if (/^(theme|navbar-|offcanvas-|utm_)|^(layout|sidebar|navbar|ref)$/.test(name)) kept.append(name, value)
    })
    parsed.search = kept.toString()

    return parsed.toString()
  } catch {
    return url
  }
}

/**
 * Describes a link that leaves the current site, or returns null for an internal one.
 * A link to tabler.io with no `ref` parameter gets `tabler-<site>-<placement>`.
 */
export function describeLink(href: string, pageUrl: string, placement: string): LinkInfo | null {
  let url: URL
  let page: URL
  try {
    page = new URL(pageUrl)
    url = new URL(href, pageUrl)
  } catch {
    return null
  }
  if (!/^https?:$/.test(url.protocol) || url.hostname === page.hostname) return null

  const site = page.hostname.startsWith('docs.') ? 'docs' : 'preview'
  const host = url.hostname.replace(/^www\./, '')
  const path = url.pathname
  const section = path.split('/')[1] ?? ''

  let product = 'other'
  if (host === 'tabler.io') {
    if (section === 'pricing') product = 'bundle'
    else if (['icons', 'emails', 'illustrations', 'admin-template', 'changelog', 'support'].includes(section)) product = section
    else product = 'website'
  } else if (host === 'r.tabler.io') {
    product = path.includes('emails') ? 'emails' : path.includes('illustrations') ? 'illustrations' : 'checkout'
  } else if (host === 'docs.tabler.io') {
    product = 'docs'
  } else if (host === 'preview.tabler.io') {
    product = 'preview'
  } else if (host === 'github.com') {
    product = section === 'sponsors' ? 'sponsor' : 'github'
  } else if (host === 'opencollective.com') {
    product = 'sponsor'
  } else if (host === 'npmjs.com') {
    product = 'npm'
  }

  let ref = url.searchParams.get('ref')
  if (host === 'tabler.io' && !ref) {
    ref = `tabler-${site}-${placement}`
    url.searchParams.set('ref', ref)
  }

  return { href: url.toString(), props: { site, placement, product, target: url.origin + path, ref } }
}

/** Tells an install command and a CDN snippet apart from other copied code. */
export function copyKind(text: string): CopyKind {
  if (/\b(npm (i|install)|pnpm add|yarn add|bun add)\b/.test(text)) return 'install'
  if (/cdn\.jsdelivr\.net|unpkg\.com/.test(text)) return 'cdn'
  return 'code'
}

export function analyticsClient(key: string, hosts: string[], clean: typeof cleanUrl, describe: typeof describeLink, kind: typeof copyKind): void {
  if (!hosts.includes(window.location.hostname)) return

  const client = (): PostHogClient => (window as unknown as { posthog: PostHogClient }).posthog

  client().init(key, {
    api_host: 'https://t.tabler.io',
    ui_host: 'https://eu.posthog.com',
    person_profiles: 'identified_only',
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: false,
    advanced_disable_flags: true,
    disable_surveys: true,
    capture_dead_clicks: false,
    before_send(event: PostHogEvent) {
      if (event?.properties) {
        for (const name of ['$current_url', '$referrer']) {
          const value = event.properties[name]
          if (typeof value === 'string') event.properties[name] = clean(value, hosts)
        }
        event.properties.embedded = window.self !== window.top
      }
      return event
    },
  })

  function placementOf(link: Element): string {
    if (link.closest('.banner')) return 'top-banner'
    if (link.closest('.col-docs-toc')) return 'toc'
    if (link.closest('aside, #docs-menu-offcanvas')) return 'sidebar'
    if (link.closest('footer')) return 'footer'
    if (link.closest('header, .navbar')) return 'navbar'
    return 'content'
  }

  function readLink(link: HTMLAnchorElement): LinkInfo | null {
    const info = describe(link.getAttribute('href') ?? '', window.location.href, placementOf(link))
    if (info && link.href !== info.href) link.href = info.href
    return info
  }

  function tagLinks(): void {
    document.querySelectorAll<HTMLAnchorElement>('a[href*="tabler.io"]').forEach(readLink)
  }

  function searchQuery(): string {
    const input = document.querySelector<HTMLInputElement>('[data-docs-search-query]')
    return input ? input.value.trim().toLowerCase().slice(0, 80) : ''
  }

  function onClick(event: MouseEvent): void {
    if (event.type === 'auxclick' && event.button !== 1) return
    const target = event.target
    if (!(target instanceof Element)) return

    const link = target.closest<HTMLAnchorElement>('a[href]')
    if (link) {
      if (link.closest('[data-docs-search-hit]')) {
        client().capture('docs_search', { action: 'result', target: link.pathname, query: searchQuery() })
        return
      }
      const info = readLink(link)
      if (info) {
        const text = (link.textContent || link.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 80)
        client().capture('cta_click', { ...info.props, text })
      }
      return
    }
    if (event.type !== 'click') return

    const copy = target.closest('[data-bs-toggle="clipboard"], [data-docs-copy-markdown-link]')
    if (copy) {
      const markdown = copy.hasAttribute('data-docs-copy-markdown-link')
      client().capture('code_copy', { kind: markdown ? 'markdown' : kind(copy.getAttribute('data-bs-text') ?? '') })
      return
    }
    if (target.closest('[data-docs-search-open]')) client().capture('docs_search', { action: 'open' })
  }

  if (document.readyState !== 'loading') tagLinks()
  else document.addEventListener('DOMContentLoaded', tagLinks, { once: true })

  document.addEventListener('click', onClick, true)
  document.addEventListener('auxclick', onClick, true)
}

/** The script body that Analytics.astro puts after the PostHog loader. */
export function analyticsScript(key: string, hosts: string[]): string {
  const args = [JSON.stringify(key), JSON.stringify(hosts), cleanUrl.toString(), describeLink.toString(), copyKind.toString()]

  return `(${analyticsClient.toString()})(${args.join(',')})`
}
