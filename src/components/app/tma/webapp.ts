// Loads Telegram's WebApp object from @twa-dev/sdk, whatever shape the bundler gives the module.
//
// The SDK is CommonJS (`exports.default = WebApp`, with __esModule). Vite 7 handed it over with
// `.default` as the WebApp; Vite 8 (Astro 7) hands over the whole exports object as `.default`, so
// the WebApp is at `.default.default`. Reading `.default` alone then gives an object with no
// initData, and the Mini App took itself for a plain browser: no Telegram login, no Telegram chrome
// (2026-12-17). The SDK's own file sets window.Telegram.WebApp, the last fallback here.
export type TelegramWebApp = (typeof import('@twa-dev/sdk'))['default']

function isWebApp(value: unknown): value is TelegramWebApp {
  return value != null && typeof value === 'object' && 'initData' in value && 'platform' in value
}

/** Imports the SDK and returns its WebApp. Rejects when the chunk fails to load or holds no WebApp. */
export async function loadWebApp(): Promise<TelegramWebApp> {
  const mod: unknown = await import('@twa-dev/sdk')
  const first = (mod as { default?: unknown } | null)?.default
  const second = (first as { default?: unknown } | null)?.default
  const fromWindow = (window as unknown as { Telegram?: { WebApp?: unknown } }).Telegram?.WebApp
  for (const candidate of [first, second, fromWindow]) {
    if (isWebApp(candidate)) {
      return candidate
    }
  }
  throw new Error('Telegram WebApp not found in @twa-dev/sdk')
}
