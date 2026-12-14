import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { observer } from 'mobx-react-lite'
import { Coins, Gift, ChartLine, type LucideIcon } from 'lucide-react'
import { CLUB_ON, Model } from './Model'
import LanguageSwitcher from './LanguageSwitcher'
import HpoIcon from './HpoIcon'
import WalletMenu from './WalletMenu'

interface Props {
  model: Model
}

type Page = 'stake' | 'reward' | 'club' | 'stats' | 'defi' | 'hpo'

// The four main items, the same in the inline nav and the bottom tab bar: Stake, the Club slot,
// Stats, HPO. Same list as SiteHeader.astro and shell/ShellHeader.astro — keep the three in
// sync. The tab icons are the mini app's (TmaTabs), HPO is the one-colour coin. Labels are catalog
// keys, resolved through model.t at render time; hrefs are bare paths, model.localizedPath prefixes
// the current locale. Items with an appPage stay inside the app's own navigation (no page load);
// HPO is one too, its page is an app page whose island renders only this header.
// The second slot is Rewards before the launch commit and the Club after it (CLUB_ON).
const mainItems: { href: string; label: string; appPage?: Page; icon?: LucideIcon }[] = [
  { href: '/stake/', label: 'app.nav.stake', appPage: 'stake', icon: Coins },
  CLUB_ON
    ? { href: '/club/', label: 'app.nav.club', appPage: 'club', icon: Gift }
    : { href: '/rewards/', label: 'app.nav.rewards', appPage: 'reward', icon: Gift },
  { href: '/stats/', label: 'app.nav.stats', appPage: 'stats', icon: ChartLine },
  { href: '/hpo/', label: 'app.nav.hpo', appPage: 'hpo' },
]

// Secondary links: only in the hamburger menu, under the main items. The blog is English-only
// (hreflang on other locales, as in SiteFooter.astro) and has no locale prefix.
const secondaryLinks: { href: string; label: string; appPage?: Page; blog?: boolean }[] = [
  // DeFi is a page of links to other services, so it sits with the secondary links; it stays inside
  // the app's own navigation (no page load).
  { href: '/defi/', label: 'app.nav.defi', appPage: 'defi' },
  { href: '/docs/', label: 'app.nav.docs' },
  { href: '/faq/', label: 'app.nav.faq' },
  { href: '/blog/', label: 'app.nav.blog', blog: true },
]

const Header = observer(({ model }: Props) => {
  const [menuOpen, setMenuOpen] = useState(false)

  // Turns off pull-to-refresh while the menu is open: Firefox mobile was reading a tap on a lower
  // menu item as the refresh gesture, because the gesture is armed whenever the document is at
  // scroll top. The rule is html.menu-open in global.css, which the app pages also load, and
  // SiteHeader.astro's script sets the same class on the static pages.
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', menuOpen)
    return () => document.documentElement.classList.remove('menu-open')
  }, [menuOpen])

  // A click anywhere outside the menu and its toggle button closes the menu, as does Escape. The
  // toggle is left out so its own onClick does the toggling; links inside close it in siteLinkClick.
  const menuRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen) {
      return
    }
    const onClick = (e: globalThis.MouseEvent) => {
      const target = e.target as Node
      if (!menuRef.current?.contains(target) && !toggleRef.current?.contains(target)) {
        setMenuOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const isActive = (appPage?: Page) => appPage != null && model.activePage === appPage

  const siteLinkClick = (appPage?: Page) => (e: MouseEvent) => {
    setMenuOpen(false)
    // A modified or non-primary click stays the browser's: a new tab or window, as on a plain link.
    if (appPage == null || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return
    }
    e.preventDefault()
    model.navigateToPage(appPage)
  }

  return (
    <header className='font-body text-text w-full'>
      {/* Below sm the header is one row: logo (no wordmark) · language (globe and two-letter code) ·
          wallet pill or the short Connect · menu. The switcher stays in the bar, never in the menu
          (specs/language-switcher-rollout.md, Amendment 1). ShellHeader.astro mirrors this exactly. */}
      <div className='relative mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-6 py-5 max-sm:px-4 max-sm:py-3 md:px-12'>
        <a href={model.localizedPath('/')} className='flex flex-none items-center gap-2.5'>
          <img src='/images/hipo.svg' alt='' className='logo-on-dark size-9' />
          <img src='/images/hipo-light.svg' alt='' className='logo-on-light size-9' />
          <span className='font-wordmark text-2xl font-semibold max-sm:sr-only'>Hipo</span>
        </a>

        <nav
          aria-label={model.t('app.header.siteNav')}
          className='text-text-muted text-body hidden items-center gap-6 font-medium lg:flex'
        >
          {mainItems.map(({ href, label, appPage }) => (
            <a
              key={href}
              href={model.localizedPath(href)}
              className={'fc-chosen ' + (isActive(appPage) ? 'text-accent' : 'hover:text-accent')}
              aria-current={isActive(appPage) ? 'page' : undefined}
              onClick={siteLinkClick(appPage)}
            >
              {model.t(label)}
            </a>
          ))}
        </nav>

        <div className='flex min-w-0 items-center gap-4 max-sm:gap-2'>
          {model.activePage !== 'borrowers' && <LanguageSwitcher model={model} />}

          {model.isWalletConnected ? (
            // Below 22.5rem (360px at the default text size, wider when the reader's is larger) the row
            // has room for the address's tail only: the head is UQ/EQ plus two characters, the tail is
            // what tells two wallets apart, and the pill's label keeps both.
            <WalletMenu
              model={model}
              headClassName='max-[22.5rem]:hidden'
              pillClassName='border-border bg-surface text-text-muted hover:text-accent min-h-11 cursor-pointer rounded-full border px-4 py-2.5 text-sm font-medium whitespace-nowrap max-sm:px-3'
            />
          ) : (
            // Pressing Connect fetches the wallet layer before the modal can open, and a stored
            // session is restored on open, which can take a while on a slow network; meanwhile the
            // button dims, says "Connecting…" and stops taking presses.
            <button
              type='button'
              disabled={model.isConnectBusy}
              aria-busy={model.isConnectBusy}
              className='fc-button bg-accent-fill text-on-accent hover:bg-accent-fill-hover min-h-11 cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap disabled:cursor-progress disabled:opacity-70 max-sm:px-4 max-[22.5rem]:px-3'
              onClick={model.connect}
            >
              {model.isConnectBusy ? (
                // "Connecting…" does not fit the row below 22.5rem (360px at the default text size,
                // wider when the reader's is larger; a stored session is restored on every load, for
                // up to 8 s); there the short label stays, dimmed, and aria-busy says it is working.
                <>
                  <span className='max-[22.5rem]:hidden'>{model.t('app.common.connecting')}</span>
                  <span className='hidden max-[22.5rem]:inline'>{model.t('app.tma.connect')}</span>
                </>
              ) : (
                <>
                  <span className='sm:hidden'>{model.t('app.tma.connect')}</span>
                  <span className='max-sm:hidden'>{model.t('app.common.connectWallet')}</span>
                </>
              )}
            </button>
          )}

          <button
            ref={toggleRef}
            type='button'
            className='text-text cursor-pointer lg:hidden'
            title={model.t('app.header.toggleMenu')}
            aria-label={model.t('app.header.toggleMenu')}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? 'app-menu' : undefined}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className='size-6' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
              <path strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' d='M4 6h16M4 12h16M4 18h16' />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div ref={menuRef} id='app-menu' className='px-6 pb-4 max-sm:px-4 lg:hidden'>
          <nav
            aria-label={model.t('app.header.siteNav')}
            className='text-text-muted text-body flex flex-col gap-1 font-medium'
          >
            {secondaryLinks.map(({ href, label, appPage, blog }) => (
              <a
                key={href}
                href={blog ? href : model.localizedPath(href)}
                hrefLang={blog && model.locale !== 'en' ? 'en' : undefined}
                className={
                  'fc-chosen hover:bg-surface hover:text-accent rounded-lg px-3 py-2.5' +
                  (isActive(appPage) ? ' text-accent' : '')
                }
                aria-current={isActive(appPage) ? 'page' : undefined}
                onClick={siteLinkClick(appPage)}
              >
                {model.t(label)}
              </a>
            ))}
          </nav>
        </div>
      )}

      {/* Bottom tab bar: the four main items within thumb's reach below lg, where the inline nav is
          hidden. The hamburger (also below lg only) carries DeFi and the secondary links. */}
      <nav
        aria-label={model.t('app.header.appSections')}
        className='border-border bg-surface-deep fixed start-0 end-0 bottom-0 z-10 flex w-full flex-row border-t select-none lg:hidden'
      >
        {mainItems.map(({ href, label, appPage, icon: Icon }) => {
          const active = isActive(appPage)
          const className =
            'fc-chosen flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-1.5 text-xs font-medium ' +
            (active ? 'text-accent' : 'text-text-muted hover:text-accent')
          const content = (
            <>
              {Icon ? <Icon className='size-[18px]' aria-hidden='true' /> : <HpoIcon className='size-[18px]' />}
              <span className='max-w-full text-center wrap-anywhere hyphens-auto'>{model.t(label)}</span>
            </>
          )
          return appPage != null ? (
            <button
              key={href}
              type='button'
              aria-label={model.t(label)}
              aria-current={active ? 'page' : undefined}
              className={className}
              onClick={() => {
                model.navigateToPage(appPage)
              }}
            >
              {content}
            </button>
          ) : (
            <a key={href} href={model.localizedPath(href)} aria-label={model.t(label)} className={className}>
              {content}
            </a>
          )
        })}
      </nav>
    </header>
  )
})

export default Header
