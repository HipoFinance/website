import { makeAutoObservable, reaction, runInAction } from 'mobx'
import { type Model } from '../Model'
import { bustCache, queryRange, type ChartPoint, RANGE_LABEL_KEYS, stepFor, type SeriesMap } from './prometheus'

export type ChartFetchStatus = 'loading' | 'refreshing' | 'error' | 'empty' | 'done'

const autoRefreshDelay = 300 * 1000

// Page-scoped store: created once per StatsPage mount (see StatsPage.tsx) and disposed on
// unmount. Fetching, chart state, and the crosshair all live here rather than on Model, which
// only holds the range that's part of app navigation state.
export class ChartsStore {
  status: ChartFetchStatus = 'loading'
  series?: SeriesMap
  domainStart = 0
  domainEnd = 0
  hoveredTs: number | null = null
  // The one instant every chart ends at, so the shared crosshair runs to the end of all of them.
  liveTs: number | undefined = undefined
  // True once a gauge load has replaced the build-time seed, so a gauge figure is known to be live.
  private gaugeLive = false

  private readonly model: Model
  private abortController?: AbortController
  private seq = 0
  private lastFetchAt = 0
  private refreshTimer?: ReturnType<typeof setInterval>
  private readonly disposeReaction: () => void
  private readonly disposeLiveReaction: () => void
  private readonly initialGauge: Model['gauge']

  constructor(model: Model) {
    this.model = model
    this.initialGauge = model.gauge

    makeAutoObservable<
      ChartsStore,
      | 'model'
      | 'abortController'
      | 'seq'
      | 'lastFetchAt'
      | 'refreshTimer'
      | 'disposeReaction'
      | 'disposeLiveReaction'
      | 'initialGauge'
      | 'withLive'
      | 'onVisibilityChange'
    >(this, {
      model: false,
      abortController: false,
      seq: false,
      lastFetchAt: false,
      refreshTimer: false,
      disposeReaction: false,
      disposeLiveReaction: false,
      initialGauge: false,
      withLive: false,
      onVisibilityChange: false,
    })

    this.disposeReaction = reaction(
      () => this.model.statsRange,
      () => this.load(),
    )

    // Each chain read and each gauge load replaces these objects, so a read is stamped even when its
    // figures are unchanged. Not fired immediately, and gaugeLive exists, because the first gauge
    // value can be the build-time seed inlined in the HTML, which is not live (StatsPage loads the
    // gauge on mount, so a live one follows at once). The one shared stamp is what keeps every chart
    // ending at the same instant for the shared crosshair. A value can be up to one poll (5 min)
    // older than the stamp.
    this.disposeLiveReaction = reaction(
      () => [this.model.treasuryState, this.model.maxBurnableTokens, this.model.gauge] as const,
      ([, , gauge]) => {
        if (gauge !== this.initialGauge) {
          this.gaugeLive = true
        }
        this.liveTs = Math.floor(Date.now() / 1000)
      },
    )

    // Opening the Stats page constructs a fresh store, so this first load busts the module-level
    // cache: every visit shows fresh data. Range switches (the reaction above) still use the
    // cache to keep toggling back and forth cheap.
    this.load({ bustCache: true })

    this.refreshTimer = setInterval(() => {
      if (!document.hidden) {
        // queryRange caches for 300 s from when the fetch resolved, so a refresh without the bust
        // would usually get the old result back and the chart would never move.
        this.load({ bustCache: true })
      }
    }, autoRefreshDelay)

    // The headline cards re-read on visibility (Model.resume), so without this the chart lags them by
    // up to the interval. Only when the data is older than the interval, so a quick tab switch does
    // not refetch.
    document.addEventListener('visibilitychange', this.onVisibilityChange)
  }

  private onVisibilityChange = () => {
    if (!document.hidden && Date.now() - this.lastFetchAt >= autoRefreshDelay) {
      this.load({ bustCache: true })
    }
  }

  get step(): number {
    return stepFor(this.model.statsRange)
  }

  // Line paths break when a gap exceeds this many seconds, so an outage reads as a gap rather
  // than an interpolated straight line.
  get maxGapSeconds(): number {
    return this.step * 2.5
  }

  get liveDomainEnd(): number {
    const ts = this.liveTs
    if (ts != null && ts > this.domainEnd && ts - this.domainEnd <= this.step * 2.5) {
      return ts
    }
    return this.domainEnd
  }

  // Live values, each in the unit of its Prometheus series: GRAM for staked and liquidity, percent
  // for the APYs, USD for prices. A figure is undefined when its source has not been read.
  get live() {
    const m = this.model
    const state = m.treasuryState
    const gauge = this.gaugeLive ? m.gauge : undefined
    const finite = (v: number | undefined): number | undefined => (v != null && Number.isFinite(v) ? v : undefined)
    // TVL, the rate and the prices are never 0; a 0 is a missing value and is carried flat instead of
    // drawing a drop to zero. Liquidity, holders and the APYs can be 0.
    const positive = (v: number | undefined): number | undefined =>
      v != null && Number.isFinite(v) && v > 0 ? v : undefined

    const tvl = gauge?.treasury?.current_tvl
    const staked = state != null ? Number(state.totalCoins) / 1e9 : tvl != null ? tvl / 1e9 : undefined

    // The exporter writes -1 for "no value".
    const gaugeApy = gauge?.treasury?.current_apy
    const apy = m.apy != null ? m.apy * 100 : gaugeApy != null && gaugeApy >= 0 ? gaugeApy : undefined
    const latestApy = m.latestApy != null ? m.latestApy * 100 : undefined

    // BigInt floor division, as the gauge exporter computes hipo_treasury_instant_liquidity.
    const liquidity =
      state != null && m.maxBurnableTokens != null && state.totalTokens > 0n
        ? Number((m.maxBurnableTokens * state.totalCoins) / state.totalTokens) / 1e9
        : undefined

    // The same float as statsRateFormatted and the exporter.
    const rate =
      state != null && state.totalTokens > 0n ? Number(state.totalCoins) / Number(state.totalTokens) : undefined

    const gramPrice = gauge?.gram?.market?.current_price?.usd
    // What Model.derivedHgram shows on the card.
    const hgramPrice =
      gramPrice != null && rate != null && Number.isFinite(rate) && rate >= 1 ? gramPrice * rate : undefined

    return {
      staked: positive(staked),
      apy: finite(apy),
      latestApy: finite(latestApy),
      liquidity: finite(liquidity),
      rate: positive(rate),
      holders: finite(gauge?.hgram?.holders_count),
      hpoHolders: finite(gauge?.hpo?.holders_count),
      gramPrice: positive(gramPrice),
      hgramPrice: positive(hgramPrice),
      hpoPrice: positive(gauge?.hpo?.market?.current_price?.usd),
    }
  }

  // Ends a series at the shared live instant. Two rules. A series in an outage is not extended, so a
  // gap stays a gap. A series with no live value is carried flat from its last point, so every chart
  // still ends at the same instant (Behrang's call, 2026-12-14: the crosshair stopping on some
  // charts felt jumpy).
  withLive = (grid: ChartPoint[], liveValue: number | undefined): ChartPoint[] => {
    const end = this.liveDomainEnd
    const last = grid[grid.length - 1]
    if (end <= this.domainEnd || last == null || last.t < end - this.maxGapSeconds) {
      return grid
    }
    const v = liveValue != null && Number.isFinite(liveValue) ? liveValue : last.v
    return [...grid, { t: end, v }]
  }

  // Translated through the Model so it follows a locale change like everything else.
  get rangeLabel(): string {
    return this.model.t(RANGE_LABEL_KEYS[this.model.statsRange])
  }

  setHoveredTs = (ts: number | null) => {
    this.hoveredTs = ts
  }

  load = (opts: { bustCache?: boolean } = {}) => {
    const range = this.model.statsRange
    const seq = ++this.seq

    this.abortController?.abort()
    const controller = new AbortController()
    this.abortController = controller

    if (opts.bustCache === true) {
      bustCache(range)
    }
    // Keep any existing chart on screen (opacity-60 + spinner, handled by LineChart) rather than
    // flashing a skeleton over it — only a genuinely first load shows the skeleton.
    this.status = this.series == null ? 'loading' : 'refreshing'

    queryRange(range, controller.signal, opts)
      .then((result) => {
        if (seq !== this.seq) {
          return
        }
        runInAction(() => {
          // When the data was fetched, not when this call resolved: a cache hit returns older data.
          this.lastFetchAt = result.fetchedAt
          this.series = result.series
          this.domainStart = result.start
          this.domainEnd = result.end
          const hasData = Object.values(result.series).some((points) => (points?.length ?? 0) > 0)
          this.status = hasData ? 'done' : 'empty'
        })
      })
      .catch(() => {
        if (seq !== this.seq || controller.signal.aborted) {
          return
        }
        runInAction(() => {
          // Same rule as the gauge figures: a failed refresh keeps the last good data on screen.
          // The error card is only for having nothing to show at all.
          this.status = this.series == null ? 'error' : 'done'
        })
      })
  }

  retry = () => {
    this.load({ bustCache: true })
  }

  dispose = () => {
    this.abortController?.abort()
    if (this.refreshTimer != null) {
      clearInterval(this.refreshTimer)
    }
    this.disposeReaction()
    this.disposeLiveReaction()
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
  }
}
