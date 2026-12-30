// Dialogs declared in page content render at the end of <body>, before the
// settings panel (via PageDialogs).
//
// One registry per render, keyed by the request object (like page-scripts):
// Astro renders pages concurrently in the build and the dev server, so a
// module-level list would hand one page's dialogs to another.
//
// A string OR a promise of a string is registered: CaptureDialog must register
// itself SYNCHRONOUSLY in its frontmatter (before it first yields control via
// await), because Astro renders siblings concurrently and PageDialogs may drain
// the registry before the asynchronous render of the slot completes.
type Dialog = string | Promise<string>

const registries = new WeakMap<object, Dialog[]>()

export function addPageDialog(render: object, html: Dialog): void {
  // No dedup: every slots.render() is a new promise, so identical markup
  // could never be told apart here anyway.
  const dialogs = registries.get(render) ?? []
  dialogs.push(html)
  registries.set(render, dialogs)
}

export function drainPageDialogs(render: object): Dialog[] {
  const out = registries.get(render) ?? []
  registries.delete(render)
  return out
}
