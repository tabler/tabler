// Browser helpers for a button that fetches a page and copies it.

/** Fetches a text file. An error page is never returned as if it were the file. */
export async function fetchText(url: string): Promise<string> {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`${url} answered with ${response.status}`)
  }

  return response.text()
}

/**
 * Switches a state on and turns it off after a delay. A call while the state is
 * still on starts the delay again, so the two states never overlap.
 */
export function createFlash(toggle: (on: boolean) => void, delay = 2000): () => void {
  let timeout: ReturnType<typeof setTimeout> | undefined

  return () => {
    clearTimeout(timeout)
    toggle(true)
    timeout = setTimeout(() => toggle(false), delay)
  }
}
