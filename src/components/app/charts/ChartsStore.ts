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
  hpoLive: ChartPoint | undefined = undefined
  stakedLive: ChartPoint | undefined = undefined

  private readonly model: Model
  private abortController?: AbortController
  private seq = 0
  private lastFetchAt = 0
  private refreshTimer?: ReturnType<typeof setInterval>
  private readonly disposeReaction: () => void
  private readonly disposeLiveReaction: () => void
  private readonly disposeStakedReaction: () => void

  constructor(model: Model) {
    this.model = model

    makeAutoObservable<
      ChartsStore,
      | 'model'
      | 'abortController'
      | 'seq'
      | 'lastFetchAt'
      | 'refreshTimer'
      | 'disposeReaction'
      | 'disposeLiveReaction'
      | 'disposeStakedReaction'
      | 'onVisibilityChange'
    >(this, {
      model: false,
      abortController: false,
      seq: false,
      lastFetchAt: false,
      refreshTimer: false,
      disposeReaction: false,
      disposeLiveReaction: false,
      disposeStakedReaction: false,
      onVisibilityChange: false,
    })

    this.disposeReaction = reaction(
      () => this.model.statsRange,
      () => this.load(),
    )

    // Not fired immediately: the first gauge value can be the build-time seed inlined in the HTML,
    // which is not live. StatsPage loads the gauge on mount, so a live value follows at once. Keyed on
    // the gauge object, which every load replaces, so an unchanged price is still stamped as fresh.
    this.disposeLiveReaction = reaction(
      () => this.model.gauge,
      (gauge) => {
        const v = gauge?.hpo?.market?.current_price?.usd
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          this.hpoLive = { t: Math.floor(Date.now() / 1000), v }
        }
      },
    )

    // Not fired immediately, for the same reason as above. Keyed on the objects, which each read
    // replaces, so an unchanged figure is still stamped as fresh. The precedence mirrors
    // Model.statsStakedCompact, so the line ends on the card's number.
    // The data function returns only the source the card uses, so a gauge refresh does not re-stamp a
    // treasury state read long ago (block reads pause on /hpo/, /defi/ and in a hidden tab).
    this.disposeStakedReaction = reaction(
      () => this.model.treasuryState ?? (this.model.useGauge ? this.model.gauge : undefined),
      () => {
        const treasuryState = this.model.treasuryState
        const tvl = this.model.gauge?.treasury?.current_tvl
        let v: number | undefined
        if (treasuryState != null) {
          v = Number(treasuryState.totalCoins) / 1e9
        } else if (this.model.useGauge && tvl != null) {
          v = tvl / 1e9
        }
        if (v != null && Number.isFinite(v) && v > 0) {
          this.stakedLive = { t: Math.floor(Date.now() / 1000), v }
        }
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

  // Mirrors hpo-sparkline.ts so the two HPO charts end at the same point: the live price is appended
  // when newer than the last grid point and within 2.5 steps of it.
  private liveAppended(grid: ChartPoint[], live: ChartPoint | undefined): ChartPoint | undefined {
    const last = grid[grid.length - 1]
    if (live != null && last != null && live.t > last.t && live.t - last.t <= this.step * 2.5) {
      return live
    }
    return undefined
  }

  private get hpoLiveAppended(): ChartPoint | undefined {
    return this.liveAppended(this.series?.hipo_hpo_current_price ?? [], this.hpoLive)
  }

  private get stakedLiveAppended(): ChartPoint | undefined {
    return this.liveAppended(this.series?.hipo_treasury_total_coins ?? [], this.stakedLive)
  }

  get stakedPoints(): ChartPoint[] {
    const grid = this.series?.hipo_treasury_total_coins ?? []
    const live = this.stakedLiveAppended
    return live == null ? grid : [...grid, live]
  }

  get stakedDomainEnd(): number {
    const live = this.stakedLiveAppended
    return live == null ? this.domainEnd : Math.max(this.domainEnd, live.t)
  }

  get hpoPoints(): ChartPoint[] {
    const grid = this.series?.hipo_hpo_current_price ?? []
    const live = this.hpoLiveAppended
    return live == null ? grid : [...grid, live]
  }

  get hpoDomainEnd(): number {
    const live = this.hpoLiveAppended
    return live == null ? this.domainEnd : Math.max(this.domainEnd, live.t)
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
    this.disposeStakedReaction()
    document.removeEventListener('visibilitychange', this.onVisibilityChange)
  }
}
