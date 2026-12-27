import { observer } from 'mobx-react-lite'
import { X } from 'lucide-react'
import { Model } from './Model'

interface Props {
  model: Model
}

// Shown when a send has had no answer from the wallet for a while (see walletNoAnswer in Model.ts):
// a wallet that dropped the TonConnect session never replies. It sits above TonConnect's confirm
// window (z-index 1000), which stays open over the page, so the visitor can still reach it. On a
// phone it sits at the top, because that window is a sheet along the bottom edge.
//
// Clicks stop here: TonConnect closes its confirm window, and so aborts the request, on any click
// that reaches document.body from outside that window. Closing this hint must leave the request
// waiting.
const WalletNoAnswer = observer(({ model }: Props) => {
  if (!model.walletNoAnswer) {
    return null
  }
  return (
    <div
      role='alert'
      data-keep-live=''
      onClick={(e) => {
        e.stopPropagation()
      }}
      className='font-body bg-accent-fill text-on-accent fixed inset-x-0 top-[calc(1rem+env(safe-area-inset-top))] z-[1001] mx-auto flex w-[min(28rem,calc(100vw-2rem))] items-start gap-2 rounded-2xl p-3 drop-shadow sm:top-auto sm:bottom-4'
    >
      <p className='flex-1 text-sm'>{model.t('app.wallet.noAnswer')}</p>
      <button
        type='button'
        className='shrink-0 cursor-pointer self-center rounded-xl px-3 py-1 text-sm font-semibold underline'
        onClick={() => void model.reconnectAfterNoAnswer()}
      >
        {model.t('app.wallet.reconnect')}
      </button>
      <button
        type='button'
        aria-label={model.t('app.common.close')}
        className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full'
        onClick={model.clearNoAnswer}
      >
        <X className='size-4' aria-hidden='true' />
      </button>
    </div>
  )
})

export default WalletNoAnswer
