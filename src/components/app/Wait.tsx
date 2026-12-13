import { observer } from 'mobx-react-lite'
import { useRef } from 'react'
import { Model } from './Model'
import ModalDialog from './ModalDialog'

interface Props {
  model: Model
}

const Wait = observer(({ model }: Props) => {
  const t = model.t
  const okayRef = useRef<HTMLButtonElement>(null)
  let img
  let progress
  let heading
  let message
  let button
  if (model.waitForTransaction === 'signed' || model.waitForTransaction === 'sent') {
    img = <img src='/images/app/loading-dark.svg' alt='' className='m-4 mx-auto h-16 animate-spin' />
    // Indeterminate, and no longer split by 'signed' vs 'sent'. Both mean the same thing to someone
    // watching — in flight — and the protocol no longer leaves a gap between them worth drawing;
    // see the note above the keyframes in app.css.
    progress = (
      <div
        className='border-border relative my-4 h-1 w-full overflow-hidden rounded-full border'
        role='progressbar'
        aria-busy='true'
        aria-label={t('app.wait.finalizingTitle')}
      >
        <div className='bg-accent-fill wait-progress h-full rounded-full'></div>
      </div>
    )
    heading = (
      <h1 id='wait-title' tabIndex={-1} className='font-display font-heading text-center text-xl outline-none'>
        {t('app.wait.finalizingTitle')}
      </h1>
    )
    message = (
      <p id='wait-message' className='text-text-muted mt-4 text-center text-sm'>
        {t('app.wait.finalizingMessage')}
      </p>
    )
  } else if (model.waitForTransaction === 'timeout' || model.waitForTransaction === 'unreachable') {
    // Same shape, different claim. 'timeout' means the chain was answering and the transaction never
    // showed up; 'unreachable' means we never got to look, so it may well have gone through — and
    // saying otherwise on a screen about someone's money is the mistake worth avoiding here.
    const unreachable = model.waitForTransaction === 'unreachable'
    img = <img src='/images/app/warning-dark.svg' alt='' className='m-4 mx-auto h-16' />
    progress = <></>
    heading = (
      <h1 id='wait-title' tabIndex={-1} className='font-display font-heading text-center text-xl outline-none'>
        {t(unreachable ? 'app.wait.unreachableTitle' : 'app.wait.timeoutTitle')}
      </h1>
    )
    message = (
      <p id='wait-message' className='text-text-muted mt-4 text-center text-sm'>
        {t(unreachable ? 'app.wait.unreachableMessage' : 'app.wait.timeoutMessage')}
      </p>
    )
    button = (
      <button
        ref={okayRef}
        className='fc-button bg-accent-fill text-on-accent hover:bg-accent-fill-hover mt-6 h-14 w-full cursor-pointer rounded-2xl text-lg font-semibold'
        onClick={() => {
          model.setWaitForTransaction('no')
        }}
      >
        {t('app.common.okay')}
      </button>
    )
  } else if (model.waitForTransaction === 'bounced') {
    // The receiving contract refused the message and it bounced straight back, which returns the
    // value with it. Kept apart from 'rejected' because that one blames instant liquidity, and
    // this one cannot: nothing about the pool was the problem.
    const stake = model.waitKind === 'stake'
    img = <img src='/images/app/warning-dark.svg' alt='' className='m-4 mx-auto h-16' />
    progress = <></>
    heading = (
      <h1 id='wait-title' tabIndex={-1} className='font-display font-heading text-center text-xl outline-none'>
        {t(stake ? 'app.wait.bouncedStakeTitle' : 'app.wait.bouncedUnstakeTitle')}
      </h1>
    )
    message = (
      <p id='wait-message' className='text-text-muted mt-4 text-center text-sm'>
        {t(stake ? 'app.wait.bouncedStakeMessage' : 'app.wait.bouncedUnstakeMessage')}
      </p>
    )
    button = (
      <button
        ref={okayRef}
        className='fc-button bg-accent-fill text-on-accent hover:bg-accent-fill-hover mt-6 h-14 w-full cursor-pointer rounded-2xl text-lg font-semibold'
        onClick={() => {
          model.setWaitForTransaction('no')
        }}
      >
        {t('app.common.okay')}
      </button>
    )
  } else if (model.waitForTransaction === 'rejected') {
    // The instant unstake rolled back for want of liquidity. Nothing moved, and the balance is
    // exactly as it was — which is the opposite of what this screen used to say here.
    img = <img src='/images/app/warning-dark.svg' alt='' className='m-4 mx-auto h-16' />
    progress = <></>
    heading = (
      <h1 id='wait-title' tabIndex={-1} className='font-display font-heading text-center text-xl outline-none'>
        {t('app.wait.rejectedTitle')}
      </h1>
    )
    message = (
      <p id='wait-message' className='text-text-muted mt-4 text-center text-sm'>
        {t('app.wait.rejectedMessage')}
      </p>
    )
    button = (
      <button
        ref={okayRef}
        className='fc-button bg-accent-fill text-on-accent hover:bg-accent-fill-hover mt-6 h-14 w-full cursor-pointer rounded-2xl text-lg font-semibold'
        onClick={() => {
          model.setWaitForTransaction('no')
        }}
      >
        {t('app.common.okay')}
      </button>
    )
  } else if (model.waitForTransaction === 'done' || model.waitForTransaction === 'queued') {
    // 'queued' is a bill: the request is accepted and pays out when the round settles. That is
    // what the Full unstake option asks for, so it is the ordinary outcome there rather than an
    // edge case — and it is not the same claim as 'done', which means the value has moved.
    const stake = model.waitKind === 'stake'
    const queued = model.waitForTransaction === 'queued'
    img = <img src='/images/app/logo-dark.svg' alt='' className='m-4 mx-auto h-32' />
    progress = <></>
    heading = (
      <h1 id='wait-title' tabIndex={-1} className='font-display font-heading text-center text-xl outline-none'>
        {queued
          ? t(stake ? 'app.wait.queuedStakeTitle' : 'app.wait.queuedUnstakeTitle')
          : t(stake ? 'app.wait.stakedTitle' : 'app.wait.unstakedTitle')}
      </h1>
    )
    message = queued ? (
      <p id='wait-message' className='text-text-muted mt-4 text-center text-sm'>
        {t(stake ? 'app.wait.queuedStakeMessage' : 'app.wait.queuedUnstakeMessage')}
      </p>
    ) : undefined
    button = (
      <button
        ref={okayRef}
        className='fc-button bg-accent-fill text-on-accent hover:bg-accent-fill-hover mt-6 h-14 w-full cursor-pointer rounded-2xl text-lg font-semibold'
        onClick={() => {
          model.setWaitForTransaction('no')
        }}
      >
        {t('app.common.okay')}
      </button>
    )
  }

  if (model.waitForTransaction !== 'no') {
    const finalizing = model.waitForTransaction === 'signed' || model.waitForTransaction === 'sent'
    return (
      <ModalDialog
        labelledBy='wait-title'
        describedBy={message != null ? 'wait-message' : undefined}
        contentKey={model.waitForTransaction}
        initialFocus={button != null ? okayRef : undefined}
        onEscape={
          finalizing
            ? undefined
            : () => {
                model.setWaitForTransaction('no')
              }
        }
        returnFocus={['#submit', '#amount']}
      >
        {img}
        {progress}
        {heading}
        {message}
        {button}
      </ModalDialog>
    )
  }
})

export default Wait
