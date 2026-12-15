import { observer } from 'mobx-react-lite'
import { Model } from '../Model'
import { nodes } from '../Interpolate'
import WalletMenu from '../WalletMenu'

interface Props {
  model: Model
}

// Telegram draws its own bar above this one ("Close · Hipo · ⋯"), so this row carries no logo
// wordmark and no navigation — just where you are, the two live numbers that matter, and the
// wallet. (No language dropdown here either: the row is already full on a phone, and the mini
// app's locale comes from Telegram — spec §D, phase 5.)
const TmaHeader = observer(({ model }: Props) => {
  const t = model.t
  let title = model.isStakeTabActive ? t('app.stake.titleStake') : t('app.stake.titleUnstake')
  if (model.activePage === 'reward') {
    title = t('app.nav.rewards')
  } else if (model.activePage === 'club') {
    title = t('app.nav.club')
  } else if (model.activePage === 'stats') {
    title = t('app.nav.stats')
  } else if (model.activePage === 'defi') {
    title = t('app.nav.defi')
  } else if (model.activePage === 'hpo') {
    title = t('app.nav.hpo')
  } else if (model.activePage === 'borrowers') {
    // The Stats link's own words, which every locale has in app.json (specs/borrowing-in-mini-app.md).
    title = t('app.statsPage.borrowingAuction')
  }

  // Stake leaves its own <h1> out in the Mini App (StakeUnstake.tsx), and the Club's <h1> lives in its desktop
  // header, which the Mini App doesn't render (ClubPage.tsx), so on those two the header's name is the page's <h1>.
  const hasOwnH1 = model.activePage !== 'stake' && model.activePage !== 'club'

  return (
    <header className='flex shrink-0 flex-row items-center gap-2.5 px-4 pt-3.5 pb-2'>
      <img src='/images/hipo.svg' alt='Hipo' className='logo-on-dark h-[34px] w-[34px] shrink-0' />
      <img src='/images/hipo-light.svg' alt='Hipo' className='logo-on-light h-[34px] w-[34px] shrink-0' />

      <div className='min-w-0'>
        {hasOwnH1 ? (
          <div className='font-display text-lead font-heading truncate leading-tight'>{title}</div>
        ) : (
          <h1 className='font-display text-lead font-heading truncate leading-tight'>{title}</h1>
        )}
        {/* statsApyFormatted falls back to the gauge while the slower on-chain treasury state
            (which protocolFee still needs) is loading, so the subline fills fast either way. */}
        <div className='text-text-muted truncate text-xs'>
          {nodes(t('app.tma.subline'), {
            apy: <bdi className='num'>{model.statsApyFormatted ?? '—'}</bdi>,
            fee: <bdi className='num'>{model.protocolFee ?? '—'}</bdi>,
          })}
        </div>
      </div>

      {model.isWalletConnected ? (
        <WalletMenu
          model={model}
          className='ms-auto'
          pillClassName='border-border bg-surface text-text-muted min-h-[34px] cursor-pointer rounded-full border px-3 py-[7px] text-xs font-medium'
        />
      ) : (
        // A stored session is restored on open, which can take a while on a slow network; a press
        // meanwhile would only wait for it, so the pill says so and takes no presses.
        <button
          type='button'
          disabled={model.isConnectBusy}
          aria-busy={model.isConnectBusy}
          className='border-border bg-surface text-accent ms-auto flex min-h-[34px] shrink-0 cursor-pointer items-center rounded-full border px-3 py-[7px] text-xs font-semibold disabled:cursor-progress disabled:opacity-70'
          onClick={model.connect}
        >
          {model.isConnectBusy ? t('app.common.connecting') : t('app.tma.connect')}
        </button>
      )}
    </header>
  )
})

export default TmaHeader
