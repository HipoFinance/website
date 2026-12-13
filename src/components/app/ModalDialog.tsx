import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

interface Props {
  labelledBy: string
  describedBy?: string
  // When it changes, focus is placed again (each step of the transaction screen).
  contentKey: string
  // Focused on open and on each contentKey change; the heading (labelledBy) when absent.
  initialFocus?: RefObject<HTMLButtonElement | null>
  onEscape?: () => void
  // Tried in order when the dialog unmounts: the first that exists and is not disabled takes focus.
  // After a send the amount is cleared, which disables #submit, so Wait falls back to #amount. The
  // fallbacks (every entry after the first) apply after keyboard use only: on a phone, focusing the
  // amount field after a tap on Okay would open the on-screen keyboard. `tc-using-mouse` on <body> is
  // kept by Model.trackInputModality (a tap fires mousedown too).
  returnFocus: string[]
  children: ReactNode
}

// While any dialog is open, everything outside it is marked inert: from the dialog element up to <body>,
// every sibling at each level (the chrome, the skip link, banner, SEO copy and footer). Exactly those are
// unmarked when the last dialog closes. One marker for all dialogs: Wait can open while AmountAlert or a
// Club sheet is up, and closing one must not free the page under the other.
// Kept live: TonConnect's window root, the error display (data-keep-live) and TonConnect's toast portals.
// A sibling that holds one of these is not marked itself; its children are visited instead, so only the
// branches without a kept element freeze.
// Only the newest dialog is live: the walk starts from the last opener, so a Club sheet under Wait is
// inert while Wait is up. Each open and each close re-marks from the newest one still open.
// What mounts outside the dialog while it is open (a notice, a refreshed card) is marked too: a
// MutationObserver watches the containers the walk went through, each level of the path and each sibling
// it descended into because it held a kept element, and marks a new child there the same way. <body>
// itself is not watched: the page's own content never mounts there, while password managers and other
// extensions add their overlays there, and an inert overlay would block autofill inside the dialog.
const KEEP = '#ton-connect-widget-root, [data-keep-live]'
const openers = new Set<Element>()
let marked: Element[] = []
let watched: Element[] = []
let observer: MutationObserver | null = null

const isTonConnectPortal = (el: Element) =>
  el.tagName === 'DIV' && el.querySelector('[data-tc-dropdown-container], [data-tc-list-notifications]') != null

const mark = (el: Element) => {
  if (el.tagName === 'SCRIPT' || el.hasAttribute('inert') || el.matches(KEEP) || isTonConnectPortal(el)) {
    return
  }
  if (el.querySelector(KEEP) != null) {
    watched.push(el)
    for (const child of Array.from(el.children)) {
      mark(child)
    }
    return
  }
  el.setAttribute('inert', '')
  marked.push(el)
}

const markOutside = () => {
  let node: Element | null = Array.from(openers).at(-1) ?? null
  while (node != null && node !== document.body && node.parentElement != null) {
    if (node.parentElement !== document.body) {
      watched.push(node.parentElement)
    }
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling !== node) {
        mark(sibling)
      }
    }
    node = node.parentElement
  }
}

const unmarkOutside = () => {
  observer?.disconnect()
  watched = []
  for (const el of marked) {
    el.removeAttribute('inert')
  }
  marked = []
}

const watch = () => {
  observer ??= new MutationObserver((records) => {
    const top = Array.from(openers).at(-1)
    if (top == null) {
      return
    }
    for (const record of records) {
      for (const node of Array.from(record.addedNodes)) {
        // Skip the dialog itself and anything on its path (a re-parented ancestor).
        if (node instanceof Element && !node.contains(top) && !top.contains(node)) {
          mark(node)
        }
      }
    }
    // mark() may have descended into a new container that holds a kept element: watch it too.
    observer?.disconnect()
    for (const el of watched) {
      observer?.observe(el, { childList: true })
    }
  })
  observer.disconnect()
  for (const el of watched) {
    observer.observe(el, { childList: true })
  }
}

// The ClientRouter replaces <body> on back/forward while the persisted island (and a dialog it holds)
// carries over: mark the new page's static parts too.
// Unmark first: a TonConnect portal that was marked while still empty is carried into the new body by
// Model.keepRuntimeStyles and must not stay inert.
const remarkAfterSwap = () => {
  unmarkOutside()
  markOutside()
  watch()
}

// Marks everything outside the dialog `ref` points to inert while it is mounted (see above).
export const useInertOutside = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const el = ref.current
    if (el == null) {
      return
    }
    openers.add(el)
    if (openers.size === 1) {
      document.addEventListener('astro:after-swap', remarkAfterSwap)
    }
    remarkAfterSwap()
    return () => {
      openers.delete(el)
      if (openers.size === 0) {
        document.removeEventListener('astro:after-swap', remarkAfterSwap)
        unmarkOutside()
      } else {
        remarkAfterSwap()
        // Closing the top one of two: its own return target is inert under the one still open, so focus
        // would be left on <body>. Move it into the newest open dialog instead.
        const top = Array.from(openers).at(-1)
        if (top != null && (document.activeElement == null || document.activeElement === document.body)) {
          ;(
            top.querySelector<HTMLElement>('button:not([disabled]), [href], input:not([disabled])') ??
            top.querySelector<HTMLElement>('[aria-modal="true"][tabindex]') ??
            (top as HTMLElement)
          ).focus()
        }
      }
    }
  }, [ref])
}

// The scrim and card shared by Wait and AmountAlert, as a modal alert dialog. Focus moves in on open,
// stays in while everything else is inert, and goes back to returnFocus on close.
const ModalDialog = ({ labelledBy, describedBy, contentKey, initialFocus, onEscape, returnFocus, children }: Props) => {
  const root = useRef<HTMLDivElement>(null)
  // First, so that on close its cleanup frees the page before the return-focus cleanup below runs
  // (React runs cleanups in declaration order; focus() on an inert element does nothing).
  useInertOutside(root)

  useEffect(() => {
    const target = initialFocus?.current ?? document.getElementById(labelledBy)
    target?.focus()
  }, [contentKey, initialFocus, labelledBy])

  const returnFocusKey = returnFocus.join(',')
  useEffect(() => {
    return () => {
      const pointer = document.body.classList.contains('tc-using-mouse')
      const selectors = returnFocusKey.split(',')
      for (const selector of pointer ? selectors.slice(0, 1) : selectors) {
        const el = document.querySelector<HTMLElement>(selector)
        if (el != null && !(el as HTMLButtonElement).disabled) {
          el.focus()
          return
        }
      }
    }
  }, [returnFocusKey])

  useEffect(() => {
    if (onEscape == null) {
      return
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onEscape])

  return (
    <div
      ref={root}
      role='alertdialog'
      aria-modal='true'
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className='font-body text-text bg-scrim fixed start-0 top-0 z-1000 flex h-full w-full overflow-y-auto p-8'
    >
      <div className='border-border bg-surface rounded-card m-auto w-96 max-w-sm border p-8 shadow-2xl'>{children}</div>
    </div>
  )
}

export default ModalDialog
