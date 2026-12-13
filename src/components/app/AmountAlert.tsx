import { observer } from 'mobx-react-lite'
import { useRef } from 'react'
import { Model } from './Model'
import ModalDialog from './ModalDialog'

interface Props {
  model: Model
}

const AmountAlert = observer(({ model }: Props) => {
  const t = model.t
  const okayRef = useRef<HTMLButtonElement>(null)
  let heading
  let message
  if (model.amountAlert === 'stake-max') {
    heading = t('app.amountAlert.insufficientFunds')
    message = t('app.amountAlert.notEnoughGram')
  } else if (model.amountAlert === 'unstake-max') {
    heading = t('app.amountAlert.insufficientFunds')
    message = t('app.amountAlert.notEnoughHgram')
  } else if (model.amountAlert === 'instant-unstake-max') {
    heading = t('app.amountAlert.insufficientLiquidity')
    message = t('app.amountAlert.notEnoughLiquidity')
  }

  if (model.amountAlert !== 'none') {
    // Returns focus to #amount through ModalDialog on unmount.
    const close = () => {
      model.setAmountAlert('none')
    }
    return (
      <ModalDialog
        labelledBy='amount-alert-title'
        describedBy='amount-alert-message'
        contentKey={model.amountAlert}
        initialFocus={okayRef}
        onEscape={close}
        returnFocus={['#amount']}
      >
        <img src='/images/app/warning-dark.svg' alt='' className='m-4 mx-auto h-16' />
        <h1
          id='amount-alert-title'
          tabIndex={-1}
          className='font-display font-heading text-center text-xl outline-none'
        >
          {heading}
        </h1>
        <p id='amount-alert-message' className='text-text-muted mt-4 text-center text-sm'>
          {message}
        </p>
        <button
          ref={okayRef}
          className='fc-button bg-accent-fill text-on-accent hover:bg-accent-fill-hover mt-6 h-14 w-full cursor-pointer rounded-2xl text-lg font-semibold'
          onClick={close}
        >
          {t('app.common.okay')}
        </button>
      </ModalDialog>
    )
  }
})

export default AmountAlert
