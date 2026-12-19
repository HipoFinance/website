import { observer } from 'mobx-react-lite'
import { useEffect, useState } from 'react'
// TokenStats is an interface, so it must be a type-only import: a value import compiles but has
// no runtime binding, which breaks island hydration in dev.
import { type Model, type StatsRange, type TokenStats } from './Model'
import { ChartsStore } from './charts/ChartsStore'
import LineChart, { type ChartSeriesInput, type LineChartProps } from './charts/LineChart'
import RangeSelector from './charts/RangeSelector'
import { computeDelta, type Delta } from './charts/delta'
import { deriveHgramPrice } from './charts/derived'
import type { ChartPoint } from './charts/prometheus'
import { nodes } from './Interpolate'
import { dirOf } from '../../i18n/locale.ts'

interface Props {
  model: Model
}

// Line colors come from the @theme tokens so the charts stay in step with the rest of the app.
const accentColor = 'var(--color-accent)'
const positiveColor = 'var(--color-positive)'
const inkColor = 'var(--color-text)'
// For a series that is context rather than the headline. The same warm grey the chart already uses
// for its own axis labels (--chart-ink), so a subordinate line reads as subordinate on either ground.
const mutedColor = 'var(--color-text-faint)'
const accentAreaFill = 'var(--accent-wash)'

interface StatCardProps {
  value?: string
  label: string
  caption?: string
  accent?: boolean
  // Already rendered for this card: `delta` is the formatted "▲ +3.2% over 1W" line (undefined when it
  // could not be computed from the history already fetched, or is flat), `exact` the "exactly …" line.
  delta?: { text: string; direction: 'up' | 'down' }
  exact?: string
}

// A delta is rendered only when it could actually be computed from the history already fetched
// for the selected range; otherwise the line is omitted rather than invented. `exact` is an
// always-shown selectable line under everything else — the precise figure behind the compact
// headline, there to be copied.
const StatCard = ({ value, label, caption, accent, delta, exact }: StatCardProps) => (
  <div className='border-border bg-surface rounded-card border px-6 py-5'>
    <div
      className={'font-display num text-display-sm font-heading ' + (accent === true ? 'text-positive' : 'text-text')}
    >
      {value ?? '—'}
    </div>
    <div className='text-text-muted text-sm'>{label}</div>
    {delta != null ? (
      <div className={'text-label pt-1 font-medium ' + (delta.direction === 'up' ? 'text-positive' : 'text-accent')}>
        {delta.text.split(/([▲▼])/).map((part, i) =>
          part === '▲' || part === '▼' ? (
            <span key={i} aria-hidden='true'>
              {part}
            </span>
          ) : (
            part
          ),
        )}
      </div>
    ) : (
      caption != null && <div className='text-text-faint text-label pt-1 font-medium'>{caption}</div>
    )}
    {exact != null && <div className='text-text-faint text-label pt-1'>{exact}</div>}
  </div>
)

interface RowProps {
  label: string
  value?: string
  accent?: 'up' | 'down'
}

// The figure moves under its label only when the two cannot share a line even with the label broken at
// its spaces (long labels at a large text size): the label starts from no width (basis-0) and grows, so the
// row wraps at the label's longest word, not at its full length.
const Row = ({ label, value, accent }: RowProps) => (
  <div className='flex flex-row flex-wrap gap-x-2'>
    <p className='grow basis-0'>{label}</p>
    <p
      className={
        'num ms-auto font-medium ' +
        (accent === 'up' ? 'text-positive' : accent === 'down' ? 'text-accent' : 'text-text')
      }
    >
      {value ?? '—'}
    </p>
  </div>
)

interface SectionProps {
  model: Model
  title: string
  stats: TokenStats
  showSupply?: boolean
  showHolders?: boolean
}

const Section = observer(({ model, title, stats, showSupply, showHolders }: SectionProps) => {
  const t = model.t
  return (
    <div className='border-border bg-surface text-text-muted rounded-card flex flex-col gap-2.5 border p-6 text-sm'>
      <h2 className='font-display text-text font-heading pb-1 text-[1.125rem]'>{title}</h2>
      <Row label={t('app.statsPage.price')} value={stats.price} />
      <Row
        label={t('app.statsPage.change24h')}
        value={stats.change24h}
        accent={stats.isChangePositive ? 'up' : 'down'}
      />
      <Row label={t('app.statsPage.marketCap')} value={stats.marketCap} />
      {showHolders === true && <Row label={t('app.statsPage.holders')} value={stats.holders} />}
      {showSupply === true && <Row label={t('app.statsPage.circulatingSupply')} value={stats.supply} />}
    </div>
  )
})

// Only this wrapper reads the hovered time, so a pointer move re-renders the charts and not the page. When
// the page read it, every move rebuilt each series array and every chart redrew from scratch (about 145 ms
// a move on a slow phone).
const HoverLineChart = observer(({ store, ...props }: Omit<LineChartProps, 'hoveredTs'> & { store: ChartsStore }) => (
  <LineChart {...props} hoveredTs={store.hoveredTs} />
))

const StatsPage = observer(({ model }: Props) => {
  const [chartsStore] = useState(() => new ChartsStore(model))
  const t = model.t

  // Opening the page refreshes the gauge figures; the charts store busts its cache on creation,
  // so both data sources are fresh on every visit without a manual Refresh button.
  useEffect(() => {
    model.loadHipoGauge()
    return () => chartsStore.dispose()
  }, [model, chartsStore])

  const range = model.statsRange
  const rangeLabel = chartsStore.rangeLabel

  // Every figure goes through the Model's locale-aware wrappers (spec §E), so the charts follow the
  // page locale like the rest of the island: digits, separators, percent placement, compact
  // notation, calendar and time format.
  // The chart cards are dir="ltr" (LineChart.tsx), so in fa and ar a label needs its own right-to-left
  // isolate: unwrapped, a date or "۱۰ میلیون" reads in the wrong order. The RLM after the FSI is for
  // Chrome, which splits the first digit off an isolate that starts with a digit inside a left-to-right
  // box ("۱۱ میلیون GRAM" drew as "۱ میلیون۱ GRAM"). The shared isolate() is left as it is: in the
  // right-to-left boxes elsewhere it draws correctly.
  const rtl = dirOf(model.locale) === 'rtl'
  const chartIsolate = (s: string) => (rtl ? '\u2068\u200f' + s + '\u2069' : s)
  const formatApy = (v: number) => model.formatPercent(v / 100)
  const formatCompactAxis = (v: number, digits: number) => chartIsolate(model.formatCompact(v, digits))
  const formatCount = (v: number) => model.formatNumber(v, { maximumFractionDigits: 0 })
  const formatStakedValue = (v: number) =>
    model.t('app.model.gram', { amount: chartIsolate(model.formatCompact(v, 1)) })
  const formatRateValue = (v: number) => model.formatRate(v)
  const formatPrice = (v: number) => model.formatUsdPrice(v)
  const xTickFormat = (ts: number) => chartIsolate(formatXTick(model, range, ts))
  const tableTimeFormat = (ts: number) =>
    chartIsolate(model.formatDate(ts * 1000, { dateStyle: 'medium', timeStyle: 'short' }))
  // The hovered sample's time at the precision its range actually has: a 1y chart samples once a day,
  // so printing 00:00 would claim a resolution the data does not have; a 24h window crosses midnight,
  // so the day can never be dropped either.
  const hoverTimeFormat = (ts: number) => chartIsolate(formatHoverTime(model, range, ts))
  // "+3.2%" / "+0.4 pp": one decimal, explicit sign, as the chart legends always showed.
  const formatDelta = (delta: Delta) => {
    const digits = { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'always' as const }
    if (delta.unit === 'pp') {
      return t('app.chart.deltaPp', { value: model.isolate(model.formatNumber(delta.value, digits)) })
    }
    return model.formatNumber(delta.value / 100, { style: 'percent', ...digits })
  }
  // The stat cards' "▲ +3.2% over 1W" line; nothing for flat or uncomputable.
  const cardDelta = (delta: Delta | undefined) => {
    if (delta == null || delta.direction === 'flat') {
      return undefined
    }
    const text = t('app.statsPage.deltaOver', {
      delta: (delta.direction === 'up' ? '▲ ' : '▼ ') + model.isolate(formatDelta(delta)),
      range: rangeLabel,
    })
    return { text, direction: delta.direction }
  }

  // Every chart ends at the store's one shared live instant, with its own live value there (carried
  // flat when it has none), so the shared crosshair runs to the end of all of them. The cards' deltas
  // read the same points as their charts.
  const series = chartsStore.series
  const live = chartsStore.live
  const withLive = chartsStore.withLive
  const stakedPoints: ChartPoint[] = withLive(series?.hipo_treasury_total_coins ?? [], live.staked)
  const holdersPoints: ChartPoint[] = withLive(series?.hipo_hton_holders_count ?? [], live.holders)
  const hpoHoldersPoints: ChartPoint[] = withLive(series?.hipo_hpo_holders_count ?? [], live.hpoHolders)
  const rateGrid: ChartPoint[] = series?.hipo_treasury_hton_rate ?? []
  const ratePoints: ChartPoint[] = withLive(rateGrid, live.rate)
  const hasHistory = chartsStore.status === 'done' || chartsStore.status === 'refreshing'

  // Two series on one chart, and the pairing is the point. The published APY averages two
  // settlement releases, which is what makes it steady and also what makes it impossible to
  // reconcile against what a single round paid. Users reported that gap as a bug: on 2026-09-07 a
  // round returned 10.7% because two borrowers missed it and a third had max_factor
  // misconfigured, the next paid 16.8%, and the headline read 13.7%. Drawn together, the dip and
  // the recovery are one obvious shape instead of a discrepancy.
  //
  // The per-round line is the context, not the headline, and saying so took two corrections
  // (2026-09-21). It was given --color-text, the highest-contrast colour on the page, against the
  // published average's green — and being listed second it was PAINTED second, i.e. on top. Both
  // are fixed: a faint warm grey here, and LineChart now paints series back to front so series[0]
  // always lands on top. Second in this array means subordinate; it no longer means in front.
  const latestApyPoints: ChartPoint[] = withLive(series?.hipo_treasury_latest_apy ?? [], live.latestApy)
  const apySeries: ChartSeriesInput[] = [
    {
      key: 'apy',
      name: t('app.statsPage.seriesApy'),
      color: positiveColor,
      valueClass: 'text-positive',
      points: withLive(series?.hipo_treasury_apy ?? [], live.apy),
    },
    ...(latestApyPoints.length > 1
      ? [
          {
            key: 'latestApy',
            name: t('app.statsPage.seriesLatestApy'),
            color: mutedColor,
            valueClass: 'text-text-faint',
            points: latestApyPoints,
          },
        ]
      : []),
  ]

  // How much could leave the pool right now. Sawtooths across the round cycle rather than
  // trending, which is worth knowing before reading a dip as trouble: a round's stake returns from
  // the elector and this jumps, the next round is funded and it drops, deposits in between raise
  // it again. A floor that stays near zero across a whole cycle would be the thing to worry about.
  //
  // GRAM rather than hGRAM. get_max_burnable_tokens derives tokens FROM (balance - reserve -
  // borrowers' stake) at the current rate, so the two are one quantity in two units and the rate
  // moves ~0.03% per round -- plotting both would draw the same line twice. GRAM is the primary
  // one, matches the TVL chart above, and is what a staker is actually asking.
  const liquidityPoints: ChartPoint[] = withLive(series?.hipo_treasury_instant_liquidity ?? [], live.liquidity)
  const liquiditySeries: ChartSeriesInput[] = [
    { key: 'liquidity', name: t('app.statsPage.seriesLiquidity'), color: accentColor, points: liquidityPoints },
  ]
  const stakedSeries: ChartSeriesInput[] = [
    { key: 'staked', name: t('app.statsPage.seriesStaked'), color: accentColor, points: stakedPoints },
  ]
  const holdersSeries: ChartSeriesInput[] = [
    { key: 'holders', name: t('app.statsPage.seriesHolders'), color: inkColor, points: holdersPoints },
  ]
  const hpoHoldersSeries: ChartSeriesInput[] = [
    { key: 'hpoHolders', name: t('app.statsPage.seriesHpoHolders'), color: inkColor, points: hpoHoldersPoints },
  ]
  const rateSeries: ChartSeriesInput[] = [
    { key: 'rate', name: t('app.statsPage.seriesRate'), color: accentColor, points: ratePoints },
  ]
  // hGRAM's line is GRAM's line times the redemption rate plotted just above, not the
  // hipo_hton_current_price series — see deriveHgramPrice for why that series is not trusted. The
  // metric is still fetched (the Prometheus query string is matched byte-for-byte by the proxy
  // allowlist, so it is not free to edit) and is simply no longer what this chart draws.
  // deriveHgramPrice joins GRAM and the rate on exact timestamps, so it gets the raw grids; the live
  // point is added to its result.
  const gramGrid: ChartPoint[] = series?.hipo_ton_current_price ?? []
  const gramPricePoints: ChartPoint[] = withLive(gramGrid, live.gramPrice)
  const hgramPricePoints: ChartPoint[] = withLive(deriveHgramPrice(gramGrid, rateGrid), live.hgramPrice)
  const priceSeries: ChartSeriesInput[] = [
    { key: 'hgram', name: 'hGRAM', color: accentColor, points: hgramPricePoints },
    { key: 'gram', name: 'GRAM', color: inkColor, points: gramPricePoints },
  ]
  // Green when the range ended at or above where it started, coral when below: the rule of the
  // /hpo/ page's chart (hpo-sparkline.ts), and the same first-to-last delta this card shows beside
  // the title, so the line and the figure never disagree (Behrang, 2026-12-05).
  const hpoPoints: ChartPoint[] = withLive(series?.hipo_hpo_current_price ?? [], live.hpoPrice)
  const hpoDirection = computeDelta(hpoPoints, '%')?.direction
  const hpoSeries: ChartSeriesInput[] = [
    {
      key: 'hpo',
      name: 'HPO',
      color: hpoDirection === 'down' ? accentColor : positiveColor,
      points: hpoPoints,
    },
  ]

  const tvlLabel =
    model.statsTvlUsdFormatted != null
      ? t('app.statsPage.tvlLabelWithUsd', { usd: model.isolate(model.statsTvlUsdFormatted) })
      : t('app.statsPage.tvlLabel')

  const chartCommon = {
    status: chartsStore.status,
    domainStart: chartsStore.domainStart,
    domainEnd: chartsStore.liveDomainEnd,
    maxGapSeconds: chartsStore.maxGapSeconds,
    deltaFormat: formatDelta,
    rangeLabel,
    t,
    xTickFormat,
    tableTimeFormat,
    hoverTimeFormat,
    store: chartsStore,
    onHover: chartsStore.setHoveredTs,
    onRetry: chartsStore.retry,
  }

  return (
    <div className='font-body text-text mx-auto w-full max-w-[1232px] px-4 pt-6 pb-8 sm:px-6'>
      <div className='flex flex-row flex-wrap items-baseline justify-between gap-3 pb-7'>
        <div>
          <h1 className='font-display sm:text-display font-heading mb-1.5 text-3xl'>{t('app.statsPage.title')}</h1>
          <p className='text-text-muted text-base'>{t('app.statsPage.subtitle')}</p>
        </div>
        <RangeSelector value={model.statsRange} onChange={model.setStatsRange} t={t} />
      </div>

      <div className='grid grid-cols-1 gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          value={model.statsStakedCompact}
          label={tvlLabel}
          delta={cardDelta(hasHistory ? computeDelta(stakedPoints, '%') : model.seededDelta('staked'))}
          exact={
            model.statsStakedExact != null
              ? t('app.statsPage.exactly', {
                  value: model.isolate(model.withUnit('app.model.gram', model.statsStakedExact)),
                })
              : undefined
          }
        />
        <StatCard
          value={model.statsApyFormatted}
          label={t('app.statsPage.apyWindow')}
          caption={
            model.protocolFee != null
              ? t('app.statsPage.stakingFee', { fee: model.isolate(model.protocolFee) })
              : undefined
          }
          accent
        />
        <StatCard
          value={model.statsHoldersFormatted}
          label={t('app.statsPage.activeStakers')}
          delta={cardDelta(hasHistory ? computeDelta(holdersPoints, '%') : model.seededDelta('holders'))}
        />
        <StatCard
          value={model.statsRateFormatted}
          label={t('app.statsPage.rateLabel')}
          caption={t('app.statsPage.onlyGoesUp')}
          delta={cardDelta(hasHistory ? computeDelta(ratePoints, '%') : model.seededDelta('rate'))}
        />
      </div>

      {(model.hgramStats != null || model.hpoStats != null || model.gramStats != null) && (
        <div className='grid grid-cols-1 gap-4 pb-6 sm:grid-cols-2 lg:grid-cols-3'>
          {model.hgramStats != null && (
            <Section model={model} title='hGRAM' stats={model.hgramStats} showSupply showHolders />
          )}
          {model.hpoStats != null && (
            <Section model={model} title='HPO' stats={model.hpoStats} showSupply showHolders />
          )}
          {model.gramStats != null && <Section model={model} title='GRAM' stats={model.gramStats} />}
        </div>
      )}

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <HoverLineChart
          title={t('app.statsPage.chartTvl')}
          series={stakedSeries}
          areaFill={accentAreaFill}
          valueFormat={formatStakedValue}
          axisFormat={formatCompactAxis}
          deltaUnit='%'
          {...chartCommon}
        />
        <HoverLineChart
          title={t('app.statsPage.chartApy')}
          series={apySeries}
          stepped
          valueFormat={formatApy}
          deltaUnit='pp'
          {...chartCommon}
        />
        {liquidityPoints.length > 1 && (
          <HoverLineChart
            title={t('app.statsPage.chartLiquidity')}
            caption={t('app.statsPage.chartLiquidityNote')}
            series={liquiditySeries}
            areaFill={accentAreaFill}
            valueFormat={formatStakedValue}
            axisFormat={formatCompactAxis}
            deltaUnit='%'
            hideDelta
            {...chartCommon}
          />
        )}
        <HoverLineChart
          title={t('app.statsPage.activeStakers')}
          series={holdersSeries}
          valueFormat={formatCount}
          axisFormat={formatCompactAxis}
          deltaUnit='%'
          {...chartCommon}
        />
        <HoverLineChart
          title={t('app.statsPage.rateLabel')}
          series={rateSeries}
          areaFill={accentAreaFill}
          valueFormat={formatRateValue}
          deltaUnit='%'
          {...chartCommon}
        />
        <HoverLineChart
          title={t('app.statsPage.chartPrices')}
          caption={t('app.statsPage.chartPricesNote')}
          series={priceSeries}
          valueFormat={formatPrice}
          deltaUnit='%'
          {...chartCommon}
        />
        <HoverLineChart
          title={t('app.statsPage.chartHpoPrice')}
          series={hpoSeries}
          valueFormat={formatPrice}
          deltaUnit='%'
          {...chartCommon}
        />
        <HoverLineChart
          title={t('app.statsPage.chartHpoHolders')}
          series={hpoHoldersSeries}
          valueFormat={formatCount}
          axisFormat={formatCompactAxis}
          deltaUnit='%'
          {...chartCommon}
        />
      </div>

      <div className='text-text-faint flex flex-row flex-wrap gap-x-6 gap-y-2 pt-6 text-sm'>
        <span>{t('app.statsPage.refreshNote')}</span>
        <a className='text-accent hover:text-accent-hover' href={model.explorerHref} target='hipo_explorer'>
          {t('app.statsPage.treasuryOnExplorer')} <span className='inline-block rtl:-scale-x-100'>→</span>
        </a>
        <a
          className='text-accent hover:text-accent-hover'
          href='https://github.com/HipoFinance'
          target='_blank'
          rel='noopener noreferrer'
        >
          {t('app.statsPage.sourceOnGithub')} <span className='inline-block rtl:-scale-x-100'>→</span>
        </a>
        <a className='text-accent hover:text-accent-hover' href='https://stats.hipo.finance' target='hipo_stats'>
          {t('app.statsPage.moreStats')} <span className='inline-block rtl:-scale-x-100'>→</span>
        </a>
        {/* /vs/ carries the realized-return comparison against other liquid staking protocols. It
            is a static page outside the island's route table, so this is a plain localized href
            rather than model.navigateToPage. */}
        <a className='text-accent hover:text-accent-hover' href={model.localizedPath('/vs/')}>
          {t('app.statsPage.compareProtocols')} <span className='inline-block rtl:-scale-x-100'>→</span>
        </a>
        {/* /borrowing/ is an island page, but a plain localized href like /vs/ above keeps this a normal link.
            In the Mini App, data-open-outside sends it to the browser like the other links in this row, so
            the reader gets the full page with its FAQ; TmaApp's borrowing screen still serves a /borrowing/
            URL opened inside the Mini App another way. The attribute does nothing on the website. */}
        <a
          className='text-accent hover:text-accent-hover'
          href={model.localizedPath('/borrowing/')}
          data-open-outside=''
        >
          {t('app.statsPage.borrowingAuction')} <span className='inline-block rtl:-scale-x-100'>→</span>
        </a>
      </div>
    </div>
  )
})

// Chart x-axis ticks: time of day for 24h, weekday for a week, day+month for 1–3 months, month for
// a year — all through the locale's own calendar and digits.
function formatXTick(model: Model, range: StatsRange, ts: number): string {
  const date = ts * 1000
  if (range === '24h') {
    return model.formatDate(date, { hour: '2-digit', minute: '2-digit', hour12: false })
  }
  if (range === '7d') {
    return model.formatDate(date, { weekday: 'short', day: 'numeric' })
  }
  if (range === '30d' || range === '90d') {
    return model.formatDate(date, { day: 'numeric', month: 'short' })
  }
  return model.formatDate(date, { month: 'short' })
}

function formatHoverTime(model: Model, range: StatsRange, ts: number): string {
  const date = ts * 1000
  if (range === '1y') {
    return model.formatDate(date, { year: 'numeric', month: 'short', day: 'numeric' })
  }
  return model.formatDate(date, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
}

export default StatsPage
