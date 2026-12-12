import { observer } from 'mobx-react-lite'
import { X } from 'lucide-react'
import { Model } from './Model'

interface Props {
  model: Model
}

// The role='alert' container stays mounted so a screen reader reads each message once, when the box
// appears inside it.
const ErrorDisplay = observer(({ model }: Props) => {
  return (
    <div role='alert' data-keep-live=''>
      {model.errorMessage !== '' && (
        <div className='font-body bg-accent-fill text-on-accent fixed start-6 bottom-20 z-50 flex max-w-[min(40rem,calc(100vw-3rem))] rounded-2xl p-2 drop-shadow sm:bottom-2'>
          <img src='/images/app/error.svg' alt='' className='h-6' />
          <p className='mx-1'>{model.errorMessage}</p>
          <button
            type='button'
            aria-label={model.t('app.common.close')}
            className='ms-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full'
            onClick={() => {
              model.setErrorMessage('')
            }}
          >
            <X className='size-4' aria-hidden='true' />
          </button>
        </div>
      )}
    </div>
  )
})

export default ErrorDisplay
