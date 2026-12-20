/**
 * Runs the callback after a form was reset, when `belongs` accepts that form.
 * `reset` fires before the browser restores the fields, so the callback waits
 * a tick, and a reset that was prevented is skipped. The listener sits on the
 * document, so a field that moves to another form is still covered.
 * Returns a function that stops the listening.
 */
export const onFormReset = (belongs: (form: HTMLFormElement) => boolean, callback: () => void): (() => void) => {
  let active = true

  const handler = (event: Event): void => {
    const form = event.target as HTMLFormElement

    setTimeout(() => {
      if (active && !event.defaultPrevented && belongs(form)) {
        callback()
      }
    })
  }

  document.addEventListener('reset', handler, true)

  return () => {
    active = false
    document.removeEventListener('reset', handler, true)
  }
}
