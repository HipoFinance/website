// The build-time half of the /vs/ realized-APY comparison: it reads the backfilled dataset, tops
// it up from the gauge, and turns the result into the sampled growth series the page draws.
//
// The geometry and the arithmetic live in ./lst-geometry.ts, which deliberately imports nothing
// from here — that module is also loaded by the browser, and this one pulls in a 169 KB JSON.
//
// See specs/realized-apy-comparison.md. The measurement is `rate(t) / rate(t0)` per protocol,
// where the rate is the total GRAM a protocol holds over the liquid tokens it has issued. Nothing
// here is advertised, projected or annualized — the factors are what the chain returned.
//
// TWO SOURCES, ONE RULE. `lst-rates.json` is a two-year backfill committed to this repo;
// `gauge.hipo.finance/lst-rates` is a live tail that gauge appends one reading to per UTC day.
// They can never disagree, because **the committed file is authoritative for every date it
// contains and the gauge supplies only dates after its last one**. That is the whole conflict
// resolution — there is no merge, no preference order to get wrong, and re-cutting the baseline
// simply moves the boundary forward.
import rates from './lst-rates.json' with { type: 'json' }
import { COMPARED, type GrowthSeries, type Protocol } from './lst-geometry.ts'

// Every 7th day, plus the final day. A realized-growth curve is monotone and very smooth, so ~105
// points draw the same line as 731 — and this array is inlined into the HTML of every locale's
// page, where the difference is 3 KB against 22 KB. The endpoints are exact either way, which is
// what the headline figures are read from.
const STRIDE = 7

// Override at dev/build time to point at a local or mock gauge, the same way
// src/data/prometheus-query.ts allows for Prometheus:
//   PUBLIC_LST_TAIL_URL=http://localhost:8787/lst-rates npm run build
const TAIL_URL = (import.meta.env.PUBLIC_LST_TAIL_URL as string | undefined) ?? 'https://gauge.hipo.finance/lst-rates'
// Long enough for a cold gauge, short enough that an unreachable host cannot stall a deploy.
const FETCH_TIMEOUT_MS = 10000

const PROTOCOLS = ['hipo', ...COMPARED] as Protocol[]

interface DailySample {
  staked: string
  supply: string
}

interface TailResponse {
  ok?: boolean
  result?: { protocols?: Record<string, { samples?: Record<string, DailySample> }> }
}

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const dayMs = 86400000

/**
 * The gauge's live tail, or undefined. Never rejects and never fails the build: without it the
 * comparison simply ends on the baseline's last day, which is correct, just older.
 */
async function fetchTail(): Promise<Record<string, Record<string, DailySample>> | undefined> {
  try {
    const res = await fetch(TAIL_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      // The gauge host sits behind Cloudflare, which answers a bare Node fetch's default
      // user-agent with a challenge. Identify the build instead of looking like a bot.
      headers: { 'user-agent': 'hipo-website-build (+https://hipo.finance)' },
    })
    if (!res.ok) {
      throw new Error('HTTP ' + res.status)
    }
    const body = (await res.json()) as TailResponse
    if (body.ok !== true || body.result?.protocols === undefined) {
      throw new Error('unexpected payload')
    }
    const out: Record<string, Record<string, DailySample>> = {}
    for (const [id, entry] of Object.entries(body.result.protocols)) {
      out[id] = entry.samples ?? {}
    }
    return out
  } catch (e) {
    console.warn('[lst] gauge tail unavailable, /vs/ will end at the committed baseline:', (e as Error).message)
    return undefined
  }
}

let pending: Promise<GrowthSeries> | undefined
let pendingTail: ReturnType<typeof fetchTail> | undefined

/** The gauge tail, fetched once per build and shared by growthSeries() and measuredApy(). */
function tailOnce() {
  if (pendingTail === undefined) {
    pendingTail = fetchTail()
  }
  return pendingTail
}

/** The sampled growth series, computed once per build and shared by every prerendered page. */
export function growthSeries(): Promise<GrowthSeries> {
  if (pending === undefined) {
    pending = buildSeries()
  }
  return pending
}

async function buildSeries(): Promise<GrowthSeries> {
  const baselineStart = Date.parse(rates.start + 'T00:00:00Z')
  const baselineEnd = baselineStart + (rates.days - 1) * dayMs
  const tail = await tailOnce()

  // How far past the baseline the gauge can carry us. A tail date at or before the baseline's last
  // day is ignored outright rather than compared — see the rule in this file's header.
  let end = baselineEnd
  if (tail !== undefined) {
    // Only the protocols actually drawn, not every id the tail carries (it also has e.g. `bemo`,
    // `kton`, which PROTOCOLS excludes). An untracked protocol getting a sample for a day the drawn
    // ones lack must not be able to extend the window past them: `stakeOutcome` reads the last
    // index unconditionally, and that is where every headline GRAM figure comes from — one drawn
    // protocol missing that day would render as NaN.
    for (const id of PROTOCOLS) {
      const samples = tail[id]
      if (samples === undefined) {
        continue
      }
      for (const date of Object.keys(samples)) {
        const ms = Date.parse(date + 'T00:00:00Z')
        if (Number.isFinite(ms) && ms > end) {
          end = ms
        }
      }
    }
  }

  // A contiguous day grid, so the x-axis stays linear in time even when the gauge missed a day.
  // A day nothing covers becomes NaN and the chart draws a gap rather than a straight line
  // through it.
  let total = Math.round((end - baselineStart) / dayMs) + 1
  const days: string[] = []
  for (let i = 0; i < total; i++) {
    days.push(isoDay(baselineStart + i * dayMs))
  }

  const growth = {} as Record<Protocol, number[]>
  for (const id of PROTOCOLS) {
    const baseline = (rates.protocols as Record<string, { staked: (string | null)[]; supply: (string | null)[] }>)[id]
    const tailSamples = tail?.[id] ?? {}

    const rate: number[] = []
    for (let i = 0; i < total; i++) {
      let staked: string | null | undefined
      let supply: string | null | undefined
      if (i < rates.days) {
        staked = baseline.staked[i]
        supply = baseline.supply[i]
      } else {
        const sample = tailSamples[days[i]]
        staked = sample?.staked
        supply = sample?.supply
      }
      rate.push(staked == null || supply == null ? Number.NaN : Number(staked) / Number(supply))
    }

    const base = rate[0]
    if (!Number.isFinite(base)) {
      throw new Error(`lst: ${id} has no rate on the first day of the window — it cannot anchor a growth series`)
    }
    // Rounded to 7 places: at the largest offered stake that is a hundredth of a GRAM, and it is
    // what keeps the inlined payload small.
    rate.forEach((v, i) => {
      rate[i] = Number.isFinite(v) ? Math.round((v / base) * 1e7) / 1e7 : Number.NaN
    })
    growth[id] = rate
  }

  // `end` above is already scanned across PROTOCOLS only, so the grid cannot end past all of them —
  // but one DRAWN protocol can still lack the grid's final day while another has it (its own tail
  // sample can land a day short of the one that set `end`), leaving a NaN at the last index. That
  // index is where `stakeOutcome` reads every headline GRAM figure unconditionally, so it must be
  // finite for every protocol in PROTOCOLS. Trim the TAIL only, walking back from the end: interior
  // NaNs are measurement gaps that R9 says to draw as a break, and must survive untouched.
  let lastCovered = total - 1
  while (lastCovered >= 0 && PROTOCOLS.some((id) => !Number.isFinite(growth[id][lastCovered]))) {
    lastCovered--
  }
  if (lastCovered < 0) {
    throw new Error('lst: no day in the window is covered by every drawn protocol')
  }
  if (lastCovered < total - 1) {
    total = lastCovered + 1
    days.length = total
    for (const id of PROTOCOLS) {
      growth[id].length = total
    }
  }

  // Sample down, always keeping the last day: it is where every headline figure is read from.
  const indices: number[] = []
  for (let i = 0; i < total; i += STRIDE) {
    indices.push(i)
  }
  if (indices[indices.length - 1] !== total - 1) {
    indices.push(total - 1)
  }

  const sampled = {} as Record<Protocol, number[]>
  for (const id of PROTOCOLS) {
    sampled[id] = indices.map((i) => growth[id][i])
  }

  const lastBaseline = isoDay(baselineEnd)
  if (days[days.length - 1] !== lastBaseline) {
    console.log(`[lst] gauge tail carried the comparison from ${lastBaseline} to ${days[days.length - 1]}`)
  }

  return { days: indices.map((i) => days[i]), growth: sampled }
}

export interface MeasuredApy {
  /** `(rTo / rFrom) ^ (365 / realDays) − 1`, as a fraction. */
  apy: number
  /** ISO day of the earlier rate: the nearest day with a rate at or before `to` − `days`. */
  from: string
  /** ISO day of the later rate. */
  to: string
  /** The real number of days between `from` and `to`. */
  realDays: number
  /** The exchange rate, staked / supply, on `from` and on `to`. */
  rFrom: number
  rTo: number
}

/** How many days before `to` − `days` measuredApy() looks for a sample before giving up. */
const MAX_STEP_BACK = 7

async function rateReader(id: Protocol) {
  const baselineStart = Date.parse(rates.start + 'T00:00:00Z')
  const baselineEnd = baselineStart + (rates.days - 1) * dayMs
  const baseline = (rates.protocols as Record<string, { staked: (string | null)[]; supply: (string | null)[] }>)[id]
  const tailSamples = (await tailOnce())?.[id] ?? {}

  const rateOn = (day: string): number => {
    const ms = Date.parse(day + 'T00:00:00Z')
    let staked: string | null | undefined
    let supply: string | null | undefined
    if (ms < baselineStart) {
      return Number.NaN
    }
    if (ms <= baselineEnd) {
      const i = Math.round((ms - baselineStart) / dayMs)
      staked = baseline.staked[i]
      supply = baseline.supply[i]
    } else {
      staked = tailSamples[day]?.staked
      supply = tailSamples[day]?.supply
    }
    return staked == null || supply == null ? Number.NaN : Number(staked) / Number(supply)
  }

  // Walk back from the newest day any source knows to the newest one with a rate.
  const latestDay = (): string | undefined => {
    let latest = baselineEnd
    for (const date of Object.keys(tailSamples)) {
      const ms = Date.parse(date + 'T00:00:00Z')
      if (Number.isFinite(ms) && ms > latest) {
        latest = ms
      }
    }
    for (; latest >= baselineStart; latest -= dayMs) {
      if (Number.isFinite(rateOn(isoDay(latest)))) {
        return isoDay(latest)
      }
    }
    return undefined
  }
  return { rateOn, latestDay }
}

/** The protocol's latest day with a rate, or undefined when it has none. */
export async function latestRateDay(id: Protocol): Promise<string | undefined> {
  return (await rateReader(id)).latestDay()
}

/**
 * The measured APY of one protocol over about `days` days, from the same merged daily samples
 * growthSeries() reads (the committed baseline first, the gauge tail only for later dates). `to` is
 * `toDay`, or the latest day the protocol has a rate for; `from` is the nearest day with a rate at or
 * before `to` − `days`, at most 7 days further back, and the APY uses the real days between them.
 * Returns undefined, with one warning, when there is no rate on `to` or no `from` in reach.
 */
export async function measuredApy(id: Protocol, days: number, toDay?: string): Promise<MeasuredApy | undefined> {
  const { rateOn, latestDay } = await rateReader(id)
  const to = toDay ?? latestDay()
  const rTo = to === undefined ? Number.NaN : rateOn(to)
  if (to === undefined || !Number.isFinite(rTo)) {
    console.warn(`lst: ${id} has no rate on ${to ?? 'any day'}, cannot measure ${days} days`)
    return undefined
  }
  const toMs = Date.parse(to + 'T00:00:00Z')
  for (let back = 0; back <= MAX_STEP_BACK; back++) {
    const fromMs = toMs - (days + back) * dayMs
    const from = isoDay(fromMs)
    const rFrom = rateOn(from)
    if (Number.isFinite(rFrom)) {
      const realDays = days + back
      return { apy: Math.pow(rTo / rFrom, 365 / realDays) - 1, from, to, realDays, rFrom, rTo }
    }
  }
  console.warn(
    `lst: ${id} has no rate within ${MAX_STEP_BACK} days before ${isoDay(toMs - days * dayMs)}, cannot measure ${days} days to ${to}`,
  )
  return undefined
}

// Telegram's staking pool (stGram), identified 2026-12-03: specs/compare-pages-update-telegram-pool.md.
export const TELEGRAM_POOL = 'EQCPzr5yEMsRQXs4NJv9rOKPcTuhFHnnRIPWEbyH_2uV8r3f'
export const TELEGRAM_JETTON = '0:59a68c9f29d93a333252dd1f6c6fbcb9ac6bc5ac975147d8ac7d662c0f30d49d'
// Test builds only: point this at an unreachable host to check the announced fallback.
const TONAPI_URL = process.env.COMPARE_TONAPI_URL ?? 'https://tonapi.io'
const TONCENTER_URL = process.env.COMPARE_TONCENTER_URL ?? 'https://toncenter.com'

export interface PoolEstimate {
  /** Tonviewer's "Estimated APY", as a fraction (0.0808 = 8.08%). */
  apy: number
  /** UTC day it was read, YYYY-MM-DD. */
  readOn: string
}

let pendingEstimate: Promise<PoolEstimate | undefined> | undefined

/**
 * Tonviewer's estimated APY for Telegram's pool, read once per build from tonapi (the service Tonviewer
 * shows). Never throws: undefined when it cannot be read or is not a plausible percentage (0.5 to 100; a
 * fraction such as 0.08 sent by mistake is refused rather than shown as 0.1%).
 */
export function telegramEstimate(): Promise<PoolEstimate | undefined> {
  if (pendingEstimate === undefined) {
    pendingEstimate = (async () => {
      try {
        const res = await fetch(`${TONAPI_URL}/v2/staking/pool/${TELEGRAM_POOL}`, {
          headers: { 'user-agent': 'hipo-website-build (+https://hipo.finance)' },
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        })
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const apy = ((await res.json()) as { pool?: { apy?: unknown } }).pool?.apy
        if (typeof apy !== 'number' || !Number.isFinite(apy) || apy < 0.5 || apy >= 100) {
          throw new Error(`implausible apy ${String(apy)}`)
        }
        return { apy: apy / 100, readOn: isoDay(Date.now()) }
      } catch (e) {
        console.warn(
          '[lst] Tonviewer estimate for Telegram unavailable, showing the announced APY:',
          (e as Error).message,
        )
        return undefined
      }
    })()
  }
  return pendingEstimate
}

let pendingFee: Promise<number | undefined> | undefined

/**
 * Telegram's pool governance fee as read from the contract (get_pool_full_data, stack index 11, the
 * same pool contract as Tonstakers). Only "is it zero" is used. Never throws: undefined when unread.
 */
export function telegramFee(): Promise<number | undefined> {
  if (pendingFee === undefined) {
    pendingFee = (async () => {
      try {
        const res = await fetch(`${TONCENTER_URL}/api/v3/runGetMethod`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'user-agent': 'hipo-website-build (+https://hipo.finance)' },
          body: JSON.stringify({ address: TELEGRAM_POOL, method: 'get_pool_full_data', stack: [] }),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        })
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        const body = (await res.json()) as { exit_code?: number; stack?: { type: string; value: unknown }[] }
        const entry = body.stack?.[11]
        if (body.exit_code !== 0 || entry?.type !== 'num' || typeof entry.value !== 'string') {
          throw new Error('unexpected get_pool_full_data result')
        }
        return Number(BigInt(entry.value))
      } catch (e) {
        console.warn('[lst] Telegram pool fee unavailable:', (e as Error).message)
        return undefined
      }
    })()
  }
  return pendingFee
}
