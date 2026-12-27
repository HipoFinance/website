// Telegram Mini App detection and chrome bootstrap.
//
// Detection runs in two tiers on purpose:
//
//  1. A synchronous probe of the launch parameters (`probeTmaMode` below). Telegram appends its
//     `tgWebApp*` params to the mini app URL fragment when it opens the webview, and
//     telegram-web-app.js persists a copy in sessionStorage under `__telegram__initParams`; those
//     two are exactly the signals the SDK itself keys on, so probing them needs no SDK. The same
//     probe also runs — duplicated, and marked as such — as an inline script in AppLayout.astro,
//     so the static marketing shell is hidden before the first paint instead of flashing while the
//     island loads. This module trusts that script's verdict (`window.__hipoTma`) whenever it is
//     present and only re-probes when it is not.
//
//  2. The authoritative confirmation from `@twa-dev/sdk` once it has loaded: real `initData`, or a
//     `platform` other than 'unknown'. A tier-1 positive that tier 2 contradicts is revoked.
//
// The SDK is imported dynamically, and only when tier 1 says "telegram": its bundled copy of
// telegram-web-app.js is ~126 KB of side-effectful script that posts four events (each one a
// console.log) and installs resize handlers the moment it is evaluated. None of that belongs on
// hipo.finance in a normal browser, so outside Telegram it is never fetched at all.
//
// Manual override, used for visual verification in a desktop browser: `?tma=1` forces the mini-app
// chrome without loading the SDK, and is remembered for the rest of the tab's session because
// in-app navigation drops the query string. `?tma=0` clears it again.

export type TmaMode = 'off' | 'forced' | 'telegram'

// The SDK is loaded by loadWebApp (./webapp.ts), which imports it dynamically and finds the WebApp
// whatever shape the bundler gives the CommonJS module; importing that small module loads no SDK.
import { loadWebApp, type TelegramWebApp } from './webapp.ts'

export const tmaClass = 'tma'

const sessionKey = 'hipo.tma'

interface TmaWindow extends Window {
  __hipoTma?: TmaMode
}

function isTmaMode(value: unknown): value is TmaMode {
  return value === 'off' || value === 'forced' || value === 'telegram'
}

// Keep in sync with the inline probe in src/layouts/AppLayout.astro.
export function probeTmaMode(): TmaMode {
  try {
    const override = new URLSearchParams(window.location.search).get('tma')
    if (override === '1') {
      window.sessionStorage.setItem(sessionKey, 'forced')
      return 'forced'
    }
    if (override === '0') {
      window.sessionStorage.removeItem(sessionKey)
      return 'off'
    }

    const remembered = window.sessionStorage.getItem(sessionKey)
    if (isTmaMode(remembered) && remembered !== 'off') {
      return remembered
    }

    const hash = window.location.hash
    if (hash.includes('tgWebAppPlatform=') || hash.includes('tgWebAppData=')) {
      return 'telegram'
    }

    // Set by telegram-web-app.js on the first load inside the webview, so a reload that no longer
    // carries the fragment is still recognised.
    const initParams = window.sessionStorage.getItem('__telegram__initParams')
    if (initParams != null && initParams.includes('tgWebAppPlatform')) {
      return 'telegram'
    }
  } catch {
    // sessionStorage throws when storage is blocked; treat that as "not a mini app".
  }
  return 'off'
}

export function detectTmaMode(): TmaMode {
  if (typeof window === 'undefined') {
    return 'off'
  }
  const early = (window as TmaWindow).__hipoTma
  return isTmaMode(early) ? early : probeTmaMode()
}

// The ClientRouter replaces every attribute of <html> on swap (see swapRootAttributes), so this
// has to be re-applied on each in-app navigation. Model.keepRuntimeStyles carries the class onto
// the incoming document during astro:before-swap — which is flash-free, because the class is then
// already there when the attributes are copied — and this listener is the belt-and-braces retry.
function applyTmaClass() {
  document.documentElement.classList.add(tmaClass)
}

function forget() {
  try {
    window.sessionStorage.removeItem(sessionKey)
  } catch {
    // ignored, see probeTmaMode
  }
}

function remember(mode: TmaMode) {
  try {
    window.sessionStorage.setItem(sessionKey, mode)
  } catch {
    // ignored, see probeTmaMode
  }
}

// Every Telegram method throws (`WebAppMethodUnsupported`) on clients older than the version that
// introduced it, and a few of them throw for other reasons too, so each call is both
// version-checked and wrapped: an old client must degrade to "Telegram's own colors", never to a
// broken app.
function guard(label: string, call: () => void) {
  try {
    call()
  } catch (e) {
    console.warn('[hipo] Telegram ' + label + ' is unavailable on this client', e)
  }
}

/**
 * The user's Telegram UI language from the launch data (`initDataUnsafe.user.language_code`: an
 * IETF-style tag such as 'en', 'fa' or 'pt'), for the mini-app locale override (spec §D). Only a
 * real Telegram webview has launch data, so anything but mode 'telegram' resolves to undefined — the
 * `?tma=1` preview included. Call it after initTelegramChrome has confirmed the webview: the dynamic
 * import below is then already evaluated and just returns the cached module, so nothing is loaded or
 * initialised twice. Undefined when the SDK is missing or the launch data carries no user.
 */
export async function telegramLanguageCode(mode: TmaMode): Promise<string | undefined> {
  if (mode !== 'telegram') {
    return undefined
  }
  try {
    const WebApp = await loadWebApp()
    const code: unknown = WebApp.initDataUnsafe?.user?.language_code
    return typeof code === 'string' && code !== '' ? code : undefined
  } catch {
    return undefined
  }
}

// The SDK once initTelegramChrome has loaded and confirmed it, so a link opens within the tap itself:
// awaiting even an already-loaded import would call Telegram after the click event has ended.
let loadedWebApp: TelegramWebApp | undefined

function openInTelegram(WebApp: TelegramWebApp, href: string): boolean {
  try {
    if (new URL(href).hostname === 't.me' && WebApp.isVersionAtLeast('6.1')) {
      WebApp.openTelegramLink(href)
    } else {
      WebApp.openLink(href)
    }
    return true
  } catch (e) {
    console.warn('[hipo] Telegram openLink is unavailable on this client', e)
    return false
  }
}

/**
 * Opens `href` (an absolute URL) outside the mini app: a t.me link in Telegram itself
 * (`openTelegramLink`, 6.1+; below that it would navigate the mini app away), any other link in
 * Telegram's in-app browser (`openLink`), and a new tab in the `?tma=1` preview or when the SDK fails.
 * Synchronous once the SDK has loaded; a tap before that waits for the import.
 */
export function openOutside(mode: TmaMode, href: string): void {
  if (mode === 'telegram') {
    if (loadedWebApp != null) {
      if (openInTelegram(loadedWebApp, href)) {
        return
      }
    } else {
      void loadWebApp().then(
        (WebApp) => {
          if (!openInTelegram(WebApp, href)) {
            window.open(href, '_blank', 'noopener')
          }
        },
        () => window.open(href, '_blank', 'noopener'),
      )
      return
    }
  }
  window.open(href, '_blank', 'noopener')
}

/**
 * Applies the mini-app chrome for the session: marks <html> so the static shell is hidden, and —
 * in a real Telegram webview — loads the SDK to blend Telegram's own chrome with ours.
 *
 * Resolves to false when the SDK contradicts the tier-1 detection, in which case the caller must
 * fall back to the normal web chrome.
 */
export async function initTelegramChrome(mode: TmaMode): Promise<boolean> {
  applyTmaClass()
  document.addEventListener('astro:after-swap', applyTmaClass)

  if (mode !== 'telegram') {
    return true
  }

  // Remembered before the SDK loads so a reload inside the webview keeps the chrome even if the
  // fragment is gone by then; dropped again below if this turns out not to be Telegram.
  remember('telegram')

  let WebApp: TelegramWebApp
  // Second line of defence behind Model.keepRuntimeStyles: if a swap still drops the viewport
  // variables from <html>, set them again from the SDK's own values.
  const restoreViewportVars = () => {
    const style = document.documentElement.style
    const vars: [string, number | undefined][] = [
      ['--tg-viewport-height', WebApp.viewportHeight],
      ['--tg-viewport-stable-height', WebApp.viewportStableHeight],
    ]
    for (const [name, value] of vars) {
      if (style.getPropertyValue(name) === '' && typeof value === 'number' && value > 0) {
        style.setProperty(name, `${value}px`)
      }
    }
  }
  try {
    WebApp = await loadWebApp()
  } catch (e) {
    // Chunk failed to load: keep the compact chrome (the launch params said this is a mini app)
    // and simply skip the Telegram-side calls.
    console.warn('[hipo] Telegram SDK failed to load', e)
    return true
  }

  document.addEventListener('astro:after-swap', restoreViewportVars)

  if (WebApp.initData === '' && WebApp.platform === 'unknown') {
    document.removeEventListener('astro:after-swap', applyTmaClass)
    document.removeEventListener('astro:after-swap', restoreViewportVars)
    document.documentElement.classList.remove(tmaClass)
    forget()
    return false
  }
  loadedWebApp = WebApp

  const atLeast = (version: string) => {
    try {
      return WebApp.isVersionAtLeast(version)
    } catch {
      return false
    }
  }

  guard('ready', () => {
    WebApp.ready()
  })
  guard('expand', () => {
    WebApp.expand()
  })
  // 8.0: when a minimized Mini App is opened again ('activated'), ask Telegram for the viewport once
  // more. Android reports the minimized bar's height as the stable one and does not send a new stable
  // height on restore, which left the shell bar-sized (see `.tma-shell` in app.css, whose max() is the
  // main fix). The request is what telegram-web-app.js itself sends at startup; WebView is its
  // untyped transport. Sent 500ms after the event, once the restore animation is over: the reply is
  // taken as stable, and one measured mid-animation would leave the shell short.
  if (atLeast('8.0')) {
    guard('onEvent activated', () => {
      WebApp.onEvent('activated', () => {
        window.setTimeout(() => {
          guard('web_app_request_viewport', () => {
            const view = (window as { Telegram?: { WebView?: { postEvent?: (event: string) => void } } }).Telegram
              ?.WebView
            view?.postEvent?.('web_app_request_viewport')
          })
        }, 500)
      })
    })
  }
  // The chrome Telegram paints around the mini app has to match whichever palette the page is
  // rendering (src/styles/global.css): --color-surface-deep for the bars, --color-bg behind the
  // content. Telegram gives no callback for a theme change mid-session, so this is read once at
  // startup, which is when the mini app is (re)opened anyway.
  const light = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches
  const barColor = light ? '#f1e9de' : '#171312'
  const backgroundColor = light ? '#faf6ef' : '#1f1b1a'

  // Hex colors for setHeaderColor arrived in Bot API 6.9; setBackgroundColor took them from 6.1.
  // Below those versions Telegram keeps the user's theme colors, which is an acceptable fallback.
  if (atLeast('6.9')) {
    guard('setHeaderColor', () => {
      WebApp.setHeaderColor(barColor)
    })
  }
  if (atLeast('6.1')) {
    guard('setBackgroundColor', () => {
      WebApp.setBackgroundColor(backgroundColor)
    })
  }
  // 7.10: the strip behind the home indicator, which sits under our own bottom tab row.
  if (atLeast('7.10')) {
    guard('setBottomBarColor', () => {
      WebApp.setBottomBarColor(barColor)
    })
  }
  // 7.7: without this, dragging the scrollable form downwards closes the mini app.
  if (atLeast('7.7')) {
    guard('disableVerticalSwipes', () => {
      WebApp.disableVerticalSwipes()
    })
  }

  // 6.9: ask to be allowed to message this user. Telegram only lets the bot write to someone who
  // has started it in a private chat or granted write access explicitly, and a user who arrived
  // through a direct mini-app link (t.me/HipoFinanceBot/app) has usually done neither — so without
  // this prompt they are unreachable. Fired last, after the chrome is settled, and only once per
  // webview session: requestWriteAccess throws WebAppWriteAccessRequested on a second call, which
  // guard() swallows.
  //
  // Users who already started the bot carry allow_write_to_pm, and re-asking them would spend a
  // popup for nothing. The field is real (Telegram sends it in initData) but missing from
  // @twa-dev/types, hence the cast.
  const user = WebApp.initDataUnsafe.user as
    (typeof WebApp.initDataUnsafe.user & { allow_write_to_pm?: boolean }) | undefined
  if (atLeast('6.9') && user?.allow_write_to_pm !== true) {
    guard('requestWriteAccess', () => {
      WebApp.requestWriteAccess()
    })
  }

  return true
}
