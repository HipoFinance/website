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

// App.tsx makes the island's own chrome inert, but the static parts of the page sit outside the island
// (skip link, banner, the SEO copy, the footer). While any dialog is open, every sibling on the way from
// the island up to <body> is marked inert, and exactly those are unmarked when the last one closes.
// One marker for all dialogs: Wait can open while AmountAlert is up, and closing one must not free the
// page under the other. TonConnect's toast portals sit under <body> too and are left alone, so a toast
// can still be closed.
let openDialogs = 0
let island: Element | null = null
let marked: Element[] = []

const isTonConnectPortal = (el: Element) =>
  el.tagName === 'DIV' && el.querySelector('[data-tc-dropdown-container], [data-tc-list-notifications]') != null

const markOutside = () => {
  let node = island
  while (node != null && node !== document.body && node.parentElement != null) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (
        sibling !== node &&
        sibling.tagName !== 'SCRIPT' &&
        !sibling.hasAttribute('inert') &&
        !isTonConnectPortal(sibling)
      ) {
        sibling.setAttribute('inert', '')
        marked.push(sibling)
      }
    }
    node = node.parentElement
  }
}

const unmarkOutside = () => {
  for (const el of marked) {
    el.removeAttribute('inert')
  }
  marked = []
}

// The ClientRouter replaces <body> on back/forward while the persisted island (and a Wait it holds)
// carries over: mark the new page's static parts too.
// Unmark first: a TonConnect portal that was marked while still empty is carried into the new body by
// Model.keepRuntimeStyles and must not stay inert.
const remarkAfterSwap = () => {
  unmarkOutside()
  markOutside()
}

// The scrim and card shared by Wait and AmountAlert, as a modal alert dialog. Focus moves in on open,
// stays in while everything else is inert, and goes back to returnFocus on close.
const ModalDialog = ({ labelledBy, describedBy, contentKey, initialFocus, onEscape, returnFocus, children }: Props) => {
  const root = useRef<HTMLDivElement>(null)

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
    openDialogs += 1
    if (openDialogs === 1) {
      island = root.current?.closest('astro-island') ?? null
      markOutside()
      document.addEventListener('astro:after-swap', remarkAfterSwap)
    }
    return () => {
      openDialogs -= 1
      if (openDialogs === 0) {
        document.removeEventListener('astro:after-swap', remarkAfterSwap)
        unmarkOutside()
        island = null
      }
    }
  }, [])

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
