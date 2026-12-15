// Viewport prefetch that starts only once the page has settled, so it does not take bandwidth from the app's
// own files and reads on a slow phone: the load event, then on an app page (one with the island) the app's
// first chain read (`hipo:app-ready` from Model.ts), or 10 s from navigation if that comes first; then an
// idle moment. Analytics.astro waits the same way. astro.config.mjs sets the prefetch default strategy to 'tap', so a
// touch before then still gets a head start. See specs/faster-app-page-loads.md.
import { prefetch } from 'astro:prefetch'

const watched = new WeakSet<HTMLAnchorElement>()
const timeouts = new WeakMap<HTMLAnchorElement, ReturnType<typeof setTimeout>>()
let observer: IntersectionObserver | undefined

function whenIdle(callback: () => void) {
  if ('requestIdleCallback' in window) window.requestIdleCallback(callback, { timeout: 3000 })
  else setTimeout(callback, 1000)
}

function whenLoaded(callback: () => void) {
  if (document.readyState === 'complete') callback()
  else window.addEventListener('load', callback, { once: true })
}

function createObserver() {
  return new IntersectionObserver((entries, self) => {
    for (const entry of entries) {
      const anchor = entry.target as HTMLAnchorElement
      const timeout = timeouts.get(anchor)
      if (timeout) {
        clearTimeout(timeout)
        timeouts.delete(anchor)
      }
      if (entry.isIntersecting) {
        timeouts.set(
          anchor,
          setTimeout(() => {
            self.unobserve(anchor)
            timeouts.delete(anchor)
            prefetch(anchor.href)
          }, 300),
        )
      }
    }
  })
}

function scan() {
  for (const anchor of document.getElementsByTagName('a')) {
    // An <a> inside an SVG has no string href; Astro's own strategies skip it the same way.
    if (!(anchor instanceof HTMLAnchorElement) || watched.has(anchor) || anchor.dataset.astroPrefetch === 'false')
      continue
    let url: URL
    try {
      url = new URL(anchor.href, location.href)
    } catch {
      continue
    }
    if (url.origin !== location.origin || url.pathname === location.pathname) continue
    watched.add(anchor)
    observer ??= createObserver()
    observer.observe(anchor)
  }
}

function whenAppReady(callback: () => void) {
  const w = window as Window & { __hipoAppReady?: boolean }
  if (!document.querySelector('astro-island') || w.__hipoAppReady) return callback()
  window.addEventListener('hipo:app-ready', callback, { once: true })
}

whenLoaded(() => whenAppReady(() => whenIdle(scan)))
// At most 10 s from navigation in any case, like Analytics.astro: the HPO page's videos hold its load event
// back to about 18 s on a slow phone. A second scan finds nothing new to watch.
setTimeout(() => whenIdle(scan), Math.max(0, 10000 - performance.now()))

// astro:page-load also fires on the first load, which the scan above already covers.
let firstLoad = false
document.addEventListener('astro:page-load', () => {
  if (!firstLoad) {
    firstLoad = true
    return
  }
  whenIdle(scan)
})
