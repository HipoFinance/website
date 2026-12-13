import { observer } from 'mobx-react-lite'
import { LOCALES, publicLocales } from '../../i18n/registry.mjs'
import { langOf, localeCode, localizedPath } from '../../i18n/locale.ts'
import { Model } from './Model'
import { LOCALE_KEY, PREF_KEY } from '../../scripts/locale-keys.js'

// Spec §J: a picked language is remembered twice over — LOCALE_KEY so the one-time "Read this in …?"
// suggestion (banner.js, same key) never re-asks, PREF_KEY so a later visit lands in that language
// (LocalePreference.astro). Storage may be blocked; the link works regardless.
function rememberLocale(locale: string) {
  try {
    localStorage.setItem(LOCALE_KEY, locale)
    localStorage.setItem(PREF_KEY, locale)
  } catch {
    // ignore
  }
}

interface Props {
  model: Model
  className?: string
}

// The island's language dropdown (spec §J): the React twin of src/components/LanguageSwitcher.astro.
// Lists `public` locales only and renders nothing until at least two are public, so exposing a
// language is a registry edit, not a code change. Plain <details>/<summary>, real <a href> per
// locale built from localizedPath(model.activePath, locale) so it round-trips `/fa/stake/` ↔ `/stake/`
// — activePath is MobX state, so the hrefs follow in-app navigation (location.pathname would not).
const LanguageSwitcher = observer(({ model, className }: Props) => {
  const locales = publicLocales()
  if (locales.length < 2) {
    return null
  }
  const path = model.activePath
  const label = model.t('app.header.language')
  return (
    // Below 22.5rem the globe sits close to the logo, so a list hung from it would run off the
    // screen at a large text size; there the list hangs from the header row's end instead (the row
    // is the positioned box), 1rem in from the edge like the row's own padding.
    <details
      data-i18n-switcher
      className={'group relative max-[22.5rem]:static' + (className == null ? '' : ' ' + className)}
    >
      <summary
        className='text-text-muted hover:text-accent flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden'
        title={label}
      >
        <span className='sr-only'>{label}: </span>
        <svg className='size-4 shrink-0' fill='none' stroke='currentColor' strokeWidth='1.8' viewBox='0 0 24 24'>
          <circle cx='12' cy='12' r='9' />
          <path strokeLinecap='round' d='M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' />
        </svg>
        {/* Below sm the header bar is tight, so a two-letter code replaces the name, and below 22.5rem
            (360px at the default text size, wider when the reader's is larger) the globe stands alone. The name stays in the accessibility tree at every width; the code is
            decoration. */}
        <span className='max-sm:sr-only'>{LOCALES[model.locale].label}</span>
        <span aria-hidden='true' className='max-[22.5rem]:hidden sm:hidden'>
          {localeCode(model.locale)}
        </span>
        <svg
          className='size-3 shrink-0 transition-transform group-open:rotate-180 max-[22.5rem]:hidden'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          viewBox='0 0 24 24'
        >
          <path strokeLinecap='round' strokeLinejoin='round' d='m6 9 6 6 6-6' />
        </svg>
      </summary>
      <ul className='border-border bg-surface absolute end-0 top-full z-20 mt-2 max-h-[min(60vh,22rem)] min-w-40 overflow-y-auto rounded-xl border py-1.5 shadow-lg max-[22.5rem]:end-4'>
        {locales.map((l) => {
          const current = l === model.locale
          return (
            <li key={l}>
              <a
                href={localizedPath(path, l)}
                hrefLang={langOf(l)}
                lang={langOf(l)}
                aria-current={current ? 'page' : undefined}
                onClick={(e) => {
                  rememberLocale(l)
                  // The island persists across ClientRouter swaps, so an open panel would arrive on the
                  // new page still open.
                  e.currentTarget.closest('details')?.removeAttribute('open')
                }}
                className={
                  'fc-chosen hover:bg-surface-deep hover:text-accent block px-4 py-2 text-sm ' +
                  (current ? 'text-accent' : 'text-text-muted')
                }
              >
                {LOCALES[l].label}
              </a>
            </li>
          )
        })}
      </ul>
    </details>
  )
})

export default LanguageSwitcher
