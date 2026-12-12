import { useState } from 'react'
import { observer } from 'mobx-react-lite'
import { CircleHelp } from 'lucide-react'
import { Model } from './Model'

interface Props {
  model: Model
}

interface TileProps {
  id: string
  label: string
  tooltip: string
  value?: string
  accent?: boolean
}

// Compact echo of the Stats page's cards, shown under the stake form. The explanatory copy that
// used to sit behind a question-mark bubble is carried by a "?" button here, the same as the fee
// help of the stake form; the full tooltips live on the Stats page. The label comes first in the
// DOM so a screen reader reads it before the number; flex-col-reverse (with justify-end, its top) keeps
// the number on top. The "?" sits in the tile's top corner, out of the label's line, so the label wraps
// as it did before; it is drawn in the label's colour (the fee help's white image vanishes on light).
const Tile = ({ id, label, tooltip, value, accent }: TileProps) => {
  // Escape hides the tooltip while its button keeps focus; hover or blur brings it back.
  const [tipHidden, setTipHidden] = useState(false)
  return (
    <div className='border-border bg-surface rounded-card relative flex flex-col-reverse justify-end border px-5 py-4'>
      <div>
        <p className='text-text-muted text-sm'>{label}</p>
        <button
          type='button'
          aria-label={label}
          aria-describedby={id}
          className='peer focus-visible:outline-accent text-text-muted hover:text-text absolute end-2 top-2 cursor-help rounded-full p-1 focus-visible:outline-2 focus-visible:outline-offset-[-2px]'
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setTipHidden(true)
            }
          }}
          onBlur={() => {
            setTipHidden(false)
          }}
          onMouseLeave={() => {
            setTipHidden(false)
          }}
        >
          <CircleHelp className='size-4' aria-hidden='true' />
        </button>
        <p
          id={id}
          role='tooltip'
          className={
            'border-border bg-surface-deep text-text-muted absolute inset-x-0 top-full z-10 mt-1 rounded-xl border p-4 text-xs font-normal shadow-xl ' +
            (tipHidden ? 'hidden' : 'hidden peer-hover:block peer-focus:block')
          }
        >
          {tooltip}
        </p>
      </div>
      <p className={'font-display num font-heading text-2xl ' + (accent === true ? 'text-positive' : 'text-text')}>
        {value ?? '—'}
      </p>
    </div>
  )
}

const Stats = observer(({ model }: Props) => {
  const t = model.t
  return (
    <div className='font-body text-text mx-auto w-full max-w-[1120px] px-6 pb-12'>
      <div className='mx-auto w-full max-w-[480px]'>
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
          <Tile
            id='stats-tip-apy'
            label={t('app.stats.apyWindow')}
            // The headline averages two rounds, which is what makes it steady and also what makes
            // it impossible to reconcile against a single round's earnings. The most recent round
            // on its own goes here: available to anyone who asks, out of the way of everyone who
            // does not. Appended rather than interpolated into apyTooltip because the same string
            // is rendered by the static shell at build time, where there is no live value and a
            // {latest} placeholder would survive into the HTML.
            tooltip={
              model.latestApyFormatted == null
                ? t('app.stats.apyTooltip')
                : `${t('app.stats.apyTooltip')} ${t('app.stats.apyTooltipLatest', {
                    latest: model.isolate(model.latestApyFormatted),
                  })}`
            }
            value={model.statsApyFormatted}
            accent
          />
          <Tile
            id='stats-tip-staked'
            label={t('app.stats.gramStaked')}
            tooltip={t('app.stats.gramStakedTooltip')}
            value={model.statsStakedCompact}
          />
          <Tile
            id='stats-tip-holders'
            label={t('app.stats.hgramHolders')}
            tooltip={t('app.stats.hgramHoldersTooltip')}
            value={model.statsHoldersFormatted}
          />
        </div>

        <div className='mt-4 flex flex-row justify-center'>
          <button
            className='text-text-faint hover:text-accent text-label cursor-pointer'
            onClick={() => {
              model.navigateToPage('stats')
            }}
          >
            {t('app.stats.moreStats')} <span className='inline-block rtl:-scale-x-100'>→</span>
          </button>
        </div>
      </div>
    </div>
  )
})

export default Stats
