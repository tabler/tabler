import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseButton } from './CloseButton'
import { usePlugin } from './use-plugin'
import { cx, mergeRefs, useLatest } from './utils'

interface ModalContextValue {
  titleId: string
  /** ModalHeader calls it, so that a modal without a header does not point at a missing title */
  setHasTitle: (hasTitle: boolean) => void
}

const ModalContext = createContext<ModalContextValue | null>(null)

export interface ModalProps extends ComponentProps<'div'> {
  open: boolean
  /** asks to close the modal: Escape, a click on the backdrop, a close button. It stays open until `open` changes. */
  onOpenChange: (open: boolean) => void
  /** runs after the closing animation */
  onHidden?: () => void
  size?: 'sm' | 'lg' | 'xl' | 'fullscreen' | 'full-width'
  /** the coloured line at the top edge */
  status?: 'danger' | 'success'
  /** at the top of the window instead of in the middle */
  top?: boolean
  /** the body scrolls, the header and the footer stay in place */
  scrollable?: boolean
  /** `static`: a click on the backdrop does not close the modal */
  backdrop?: boolean | 'static'
  /** Escape closes the modal */
  keyboard?: boolean
}

/** A controlled modal, rendered at the end of `<body>` and only while it is open. */
export function Modal({ open, onHidden, ...rest }: ModalProps) {
  // Stays true until the closing animation ends. It starts as false, so a server renders nothing.
  const [rendered, setRendered] = useState(false)

  useEffect(() => {
    if (open) setRendered(true)
  }, [open])

  if (!rendered) return null

  return createPortal(
    <ModalDialog
      {...rest}
      open={open}
      onHidden={() => {
        setRendered(false)
        onHidden?.()
      }}
    />,
    document.body,
  )
}

function ModalDialog({ open, onOpenChange, onHidden, size, status, top, scrollable, backdrop = true, keyboard = true, className, children, ref, ...rest }: ModalProps & { onHidden: () => void }) {
  const element = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [hasTitle, setHasTitle] = useState(false)
  const [shown, setShown] = useState(false)
  const active = useRef(false)
  const latest = useLatest({ open, onOpenChange, onHidden })

  // The plugin ignores a call while it animates, so this runs again when an animation ends
  const sync = () => {
    if (latest.current.open) void plugin.current?.show()
    else if (active.current) void plugin.current?.hide()
    else latest.current.onHidden()
  }

  const plugin = usePlugin(
    element,
    (core, node) => core.Modal.getOrCreateInstance(node, { backdrop, keyboard }),
    [backdrop, keyboard],
    () => {
      // A new plugin starts closed, also when it replaces one that was open
      active.current = false
      sync()
    },
  )

  useEffect(() => {
    const node = element.current
    if (!node) return

    const listeners: Record<string, (event: Event) => void> = {
      'show.bs.modal': () => {
        active.current = true
      },
      'shown.bs.modal': () => {
        setShown(true)
        if (!latest.current.open) sync()
      },
      'hide.bs.modal': (event) => {
        // The user closes it: only the parent decides, by changing `open`
        if (latest.current.open) {
          event.preventDefault()
          latest.current.onOpenChange(false)
          return
        }
        setShown(false)
      },
      'hidden.bs.modal': () => {
        active.current = false
        sync()
      },
    }

    for (const [name, listener] of Object.entries(listeners)) node.addEventListener(name, listener)
    return () => {
      for (const [name, listener] of Object.entries(listeners)) node.removeEventListener(name, listener)
    }
  }, [])

  useEffect(sync, [open])

  return (
    <ModalContext value={{ titleId, setHasTitle }}>
      <div {...rest} ref={mergeRefs(element, ref)} className={cx('modal modal-blur fade', shown && 'show', className)} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={hasTitle ? titleId : rest['aria-labelledby']}>
        <div className={cx('modal-dialog', size && `modal-${size}`, !top && 'modal-dialog-centered', scrollable && 'modal-dialog-scrollable')}>
          <div className="modal-content">
            {status && <div className={`modal-status bg-${status}`} />}
            {children}
          </div>
        </div>
      </div>
    </ModalContext>
  )
}

export interface ModalHeaderProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** names the modal for screen readers */
  title: ReactNode
}

export function ModalHeader({ title, className, ...rest }: ModalHeaderProps) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('<ModalHeader> has to be inside a <Modal>')
  const { titleId, setHasTitle } = context

  useLayoutEffect(() => {
    setHasTitle(true)
    return () => setHasTitle(false)
  }, [setHasTitle])

  return (
    <div className={cx('modal-header', className)} {...rest}>
      <h2 className="modal-title" id={titleId}>
        {title}
      </h2>
      <CloseButton data-bs-dismiss="modal" />
    </div>
  )
}

export function ModalBody({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('modal-body', className)} {...rest} />
}

export function ModalFooter({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('modal-footer', className)} {...rest} />
}
