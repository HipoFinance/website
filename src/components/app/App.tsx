import { observer } from 'mobx-react-lite'
import type { ReactNode } from 'react'

import Header from './Header.tsx'
import StakeUnstake from './StakeUnstake.tsx'
import Defi from './Defi.tsx'
import Reward from './Reward.tsx'
import StatsPage from './StatsPage.tsx'
import Wait from './Wait.tsx'
import Stats from './Stats.tsx'
import LoadingIndicator from './LoadingIndicator.tsx'
import ErrorDisplay from './ErrorDisplay.tsx'
import WalletPickerNotice from './WalletPickerNotice.tsx'
import { Model } from './Model'
import { useRef, useEffect, useLayoutEffect } from 'react'
import AmountAlert from './AmountAlert.tsx'
import MultisigGuidance from './MultisigGuidance.tsx'
import TmaApp from './tma/TmaApp.tsx'
import ClubLoader from './ClubLoader.tsx'

const App = observer(() => {
  const modelRef = useRef<Model | null>(null)
  if (!modelRef.current) {
    modelRef.current = new Model()
  }
  const model = modelRef.current

  useEffect(() => {
    model.init()
  }, [model])

  // The static shell renders a loading placeholder (AppLayout's [data-app-loading]) so slow
  // connections see that an app is coming; drop it as soon as this island is live, and again
  // after every ClientRouter navigation, since each swapped-in page carries a fresh copy.
  //
  // useLayoutEffect, not useEffect, and that distinction is the whole point: React flushes passive
  // effects after the browser has painted, so a useEffect here left a frame in which this island's
  // tree and the shell were BOTH laid out. The island renders into <astro-island>, which precedes
  // [data-app-loading] in AppLayout's markup, so that frame is a document roughly twice its real
  // height — and on /rewards/ and /defi/, whose shell is a header inside `min-h-screen`, removing
  // it then pulls the content up by about a viewport. A layout effect runs before that paint, so
  // the shell is gone in the same frame the island first appears in and nothing shifts.
  useLayoutEffect(() => {
    const clear = () => {
      document.querySelectorAll('[data-app-loading]').forEach((el) => {
        el.remove()
      })
    }
    clear()
    // After a swap, before the view transition captures the new page: on astro:page-load alone the
    // incoming shell header was in that capture, so the cross-fade showed a second header under the
    // island's for about half a second — longest on /hpo/, whose page scripts delay page-load.
    // page-load stays as a fallback for a navigation without a swap event.
    document.addEventListener('astro:after-swap', clear)
    document.addEventListener('astro:page-load', clear)
    return () => {
      document.removeEventListener('astro:after-swap', clear)
      document.removeEventListener('astro:page-load', clear)
    }
  }, [])

  let page: ReactNode = (
    <>
      <StakeUnstake model={model} />
      <MultisigGuidance model={model} />
      <Stats model={model} />
    </>
  )

  if (model.activePage === 'defi') {
    page = <Defi model={model} />
  } else if (model.activePage === 'reward') {
    page = <Reward model={model} />
  } else if (model.activePage === 'club') {
    page = <ClubLoader model={model} />
  } else if (model.activePage === 'stats') {
    page = <StatsPage model={model} />
  } else if (model.activePage === 'hpo') {
    // Header only: the HPO content is static Astro below the island.
    page = null
  }

  // Inside the Telegram webview the whole desktop chrome is replaced by the compact one; outside
  // it this branch is never taken and the app renders exactly as before. TmaApp is imported
  // statically rather than lazily on purpose: it is a few KB of markup next to this island's
  // megabyte of TON libraries, and lazy-loading it would put a chunk fetch in front of the mini
  // app's first paint, which is the case that matters most.
  //
  // The overlays and the TonConnect root below are shared by both chromes rather than duplicated
  // inside each, so that a late chrome switch (tier-2 detection revoking a false positive, see
  // tma/telegram.ts) can never remount the element TonConnect has already mounted into.
  //
  // The chrome is inert while a dialog (Wait, AmountAlert) is open, so Tab and screen readers stay in it.
  const inert = model.waitForTransaction !== 'no' || model.amountAlert !== 'none' ? true : undefined
  const chrome = model.isTelegram ? (
    // A plain block div: its parent is the island's display: contents element and .tma-shell sets its own height.
    <div inert={inert}>
      <TmaApp model={model} />
    </div>
  ) : (
    // No min-h-screen on /hpo/: its content is static Astro below the island, and a screen-tall
    // wrapper would leave a gap. Keep in sync with shell/AppShell.astro.
    <div className={model.activePage === 'hpo' ? 'flex flex-col' : 'flex min-h-screen flex-col'} inert={inert}>
      <Header model={model} />
      {page != null && (
        <main id='main' className='flex flex-1 flex-col'>
          {page}
        </main>
      )}
    </div>
  )

  return (
    <>
      {chrome}
      {/* Rendered outside the active page so a pending transaction's modal survives a page
          switch, including browser back/forward, instead of unmounting with the stake widget. */}
      <Wait model={model} />
      <AmountAlert model={model} />
      <LoadingIndicator model={model} />
      <ErrorDisplay model={model} />
      <WalletPickerNotice model={model} />
      {/* TonConnect renders its modals here (see tonConnectWidgetRootId in Model.ts). It has to
          be inside the island: its default root is appended to document.body, which the
          ClientRouter replaces on every navigation. */}
      <div id='ton-connect-widget-root'></div>
    </>
  )
})

export default App
