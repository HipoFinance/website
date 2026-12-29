// Display-only helpers for /borrowing/: they turn the treasury's stored loan requests into rows, a ranking
// and totals, and format a rate. Nothing here sends anything or touches the chain. Every sum is bigint
// nanoGRAM; a figure is converted for display only by the caller. A figure the treasury did not return
// stays `undefined`, so the page hides it instead of showing 0.
//
// Pure and dependency-free (types only), so scripts/borrowers-selftest.mjs can load it with Node's type
// stripping. The shapes below are the structural subset of the SDK's `Request` and `Dictionary`.

export interface RequestLike {
  /** The pool floor the loan owes. */
  minPayment: bigint
  borrowerRewardShare: bigint
  loanAmount: bigint
  accrueAmount: bigint
  stakeAmount: bigint
  /** Absent on a request stored before the treasury's seat fee release. */
  seatFee?: bigint
}

export interface DictLike<V> {
  keys(): bigint[]
  get(key: bigint): V | undefined
}

// Where a loan is in its round: `staked` from the stake sent to the elector until the round's recovery
// starts, `recovering` while its result is awaited.
export type LoanPhase = 'staked' | 'recovering'

export interface LoanRow {
  /** The borrower's address hash on the basechain, the key of the treasury's dictionary. */
  key: bigint
  phase?: LoanPhase
  loan: bigint
  topUp: bigint
  collateral: bigint
  seatFee: bigint | undefined
  poolFloor: bigint
  rewardShare: bigint
  /** loan + top-up + collateral */
  totalStake: bigint
  /** loan + top-up: the GRAM the pool lent on this loan. */
  lent: bigint
  /**
   * The loan: what the seat rate is read over. Since the treasury's December 2026 bundle the top-up is
   * share-only and pays no seat fee: a decided request keeps the seat fee of its bid, so the rate is F / L.
   */
  rateBase: bigint
}

export function rowOf(key: bigint, request: RequestLike, phase?: LoanPhase): LoanRow {
  return {
    key,
    phase,
    loan: request.loanAmount,
    topUp: request.accrueAmount,
    collateral: request.stakeAmount,
    seatFee: request.seatFee,
    poolFloor: request.minPayment,
    rewardShare: request.borrowerRewardShare,
    totalStake: request.loanAmount + request.accrueAmount + request.stakeAmount,
    lent: request.loanAmount + request.accrueAmount,
    rateBase: request.loanAmount,
  }
}

// An exact comparison, not the contract's order (an open round's bids use `sorted`, see rowsInContractOrder):
// the higher seat rate first (F over the loan, by cross-multiplication, so no rounding
// enters), on a tie the smaller loan, then the lower address. A row without a seat fee ranks after every row
// that has one. Returns a negative number when `a` goes first.
export function compareRank(a: LoanRow, b: LoanRow): number {
  const fa = a.seatFee
  const fb = b.seatFee
  if (fa != null && fb != null && a.rateBase > 0n && b.rateBase > 0n) {
    const left = fa * b.rateBase
    const right = fb * a.rateBase
    if (left !== right) {
      return left > right ? -1 : 1
    }
  } else if (fa != null && a.rateBase > 0n && (fb == null || b.rateBase <= 0n)) {
    return -1
  } else if (fb != null && b.rateBase > 0n && (fa == null || a.rateBase <= 0n)) {
    return 1
  }
  if (a.loan !== b.loan) {
    return a.loan < b.loan ? -1 : 1
  }
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0
}

// The order decide_loan_requests serves an open round's bids in, read from the participation's `sorted` dict:
// bucket keys from the highest down, and inside a bucket the borrower address keys ascending. A bid that is in
// `requests` but in no bucket (it should not happen) goes after, in the cross-multiplication order. Without
// `sorted` the whole list is in that order.
export function rowsInContractOrder(
  requests: DictLike<RequestLike> | undefined,
  sorted: DictLike<DictLike<unknown>> | undefined,
): LoanRow[] {
  const rows = rowsOf(requests)
  if (sorted == null) {
    return rows
  }
  const byKey = new Map(rows.map((row) => [row.key, row]))
  const ordered: LoanRow[] = []
  const buckets = sorted.keys().sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
  for (const bucketKey of buckets) {
    const addresses = (sorted.get(bucketKey)?.keys() ?? []).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    for (const address of addresses) {
      const row = byKey.get(address)
      if (row != null) {
        ordered.push(row)
        byKey.delete(address)
      }
    }
  }
  return [...ordered, ...rows.filter((row) => byKey.has(row.key))]
}

export function rowsOf(dict: DictLike<RequestLike> | undefined, phase?: LoanPhase): LoanRow[] {
  if (dict == null) {
    return []
  }
  const rows: LoanRow[] = []
  for (const key of dict.keys()) {
    const request = dict.get(key)
    if (request != null) {
      rows.push(rowOf(key, request, phase))
    }
  }
  return rows.sort(compareRank)
}

export interface Totals {
  count: number
  loan: bigint
  topUp: bigint
  collateral: bigint
  /** loan + top-up: the pool's GRAM out on loan */
  lent: bigint
  /** Undefined when any row lacks a seat fee: a partial sum would understate it. */
  seatFees: bigint | undefined
}

export function totalsOf(rows: LoanRow[]): Totals {
  let loan = 0n
  let topUp = 0n
  let collateral = 0n
  let seatFees: bigint | undefined = 0n
  for (const row of rows) {
    loan += row.loan
    topUp += row.topUp
    collateral += row.collateral
    seatFees = seatFees == null || row.seatFee == null ? undefined : seatFees + row.seatFee
  }
  return { count: rows.length, loan, topUp, collateral, lent: loan + topUp, seatFees }
}

// The seat rate, F × 10^6 / L, in GRAM per million GRAM lent, as hundredths rounded half up (so 5000 is
// 50.00). Undefined when the seat fee is missing or the loan is not positive.
export function seatRateHundredths(seatFee: bigint | undefined, loan: bigint): bigint | undefined {
  if (seatFee == null || loan <= 0n) {
    return undefined
  }
  return (seatFee * 200_000_000n + loan) / (2n * loan)
}

// A treasury rate in nanoGRAM per GRAM lent is thousandths of a GRAM per million GRAM lent: 50000 is
// 50 GRAM per million, 585938 is 585.938. Returned as a plain number of GRAM per million (exact to 3
// decimals); undefined when the treasury did not return the rate.
export function ratePerMillion(rate: bigint | undefined): number | undefined {
  return rate == null ? undefined : Number(rate) / 1000
}

// The single value of `pick` across the rows, or undefined when there are none or they differ.
export function commonValue(rows: LoanRow[], pick: (row: LoanRow) => bigint): bigint | undefined {
  const first = rows[0]
  if (first == null) {
    return undefined
  }
  const value = pick(first)
  return rows.every((row) => pick(row) === value) ? value : undefined
}

// The status badge of a loan by its round's participation state (the SDK's ParticipationState number):
// 1 distributing, 2 staked (won, round not started), 3 validating, 4 held, 5 recovering. Other states have no
// loans to badge.
export type LoanStatus = 'deciding' | 'won' | 'validating' | 'held' | 'returning'

export function loanStatusOf(state: number | undefined): LoanStatus | undefined {
  switch (state) {
    case 1:
      return 'deciding'
    case 2:
      return 'won'
    case 3:
      return 'validating'
    case 4:
      return 'held'
    case 5:
      return 'returning'
    default:
      return undefined
  }
}

// The highest seat rate among bids, in hundredths of a GRAM per million (see seatRateHundredths). Undefined
// when no bid has a seat fee.
export function highestSeatRateHundredths(rows: LoanRow[]): bigint | undefined {
  let best: bigint | undefined
  for (const row of rows) {
    const rate = seatRateHundredths(row.seatFee, row.rateBase)
    if (rate != null && (best == null || rate > best)) {
      best = rate
    }
  }
  return best
}

// The lowest seat rate among rows, in the same hundredths as highestSeatRateHundredths. Undefined when no row
// has a seat fee.
export function lowestSeatRateHundredths(rows: LoanRow[]): bigint | undefined {
  let best: bigint | undefined
  for (const row of rows) {
    const rate = seatRateHundredths(row.seatFee, row.rateBase)
    if (rate != null && (best == null || rate < best)) {
      best = rate
    }
  }
  return best
}

// The active loans' order: the newest round first; inside a round the highest seat rate first, compared
// exactly as seat fee / loan, with a loan that has no seat fee last; then the most GRAM lent
// (loan + top-up); on a tie the lower address. Returns a negative number when `a` goes first.
export function compareLoans(a: { since: bigint; row: LoanRow }, b: { since: bigint; row: LoanRow }): number {
  if (a.since !== b.since) {
    return a.since > b.since ? -1 : 1
  }
  const feeA = a.row.rateBase > 0n ? a.row.seatFee : undefined
  const feeB = b.row.rateBase > 0n ? b.row.seatFee : undefined
  if (feeA == null || feeB == null) {
    if (feeA != null) {
      return -1
    }
    if (feeB != null) {
      return 1
    }
  } else {
    const left = feeA * b.row.rateBase
    const right = feeB * a.row.rateBase
    if (left !== right) {
      return left > right ? -1 : 1
    }
  }
  if (a.row.lent !== b.row.lent) {
    return a.row.lent > b.row.lent ? -1 : 1
  }
  return a.row.key < b.row.key ? -1 : a.row.key > b.row.key ? 1 : 0
}

export function sortLoans<T extends { round: { since: bigint }; row: LoanRow }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    compareLoans({ since: a.round.since, row: a.row }, { since: b.round.since, row: b.row }),
  )
}

// Which half of the auction box a reader sees. Live while a round takes bids (an open round exists), or while
// the next round takes bids and nobody has bid yet (get_auction_close for it answers status 0); results
// otherwise, from the decision until the next auction opens. With no open round and no answer yet it is
// 'loading', so the box never shows results by guess.
export type AuctionView = 'live' | 'results' | 'loading'

export function auctionViewOf(hasOpenRound: boolean, nextRoundStatus: bigint | undefined): AuctionView {
  if (hasOpenRound || nextRoundStatus === 0n) {
    return 'live'
  }
  return nextRoundStatus == null ? 'loading' : 'results'
}

// A countdown in whole seconds as hour, minute and second parts; never negative, hours are not capped at 24.
export function countdownParts(seconds: number): { h: number; m: number; s: number } {
  const total = Math.max(0, Math.floor(seconds))
  return {
    h: Math.floor(total / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  }
}

// ---------------------------------------------------------------------------------- next round capacity

export interface ParticipationLike {
  state: number
  totalStaked?: bigint
  staked?: DictLike<RequestLike>
  recovering?: DictLike<RequestLike>
}

function requestsOf(dict: DictLike<RequestLike> | undefined): RequestLike[] {
  return (dict?.keys() ?? []).flatMap((key) => {
    const request = dict?.get(key)
    return request == null ? [] : [request]
  })
}

// GRAM that is on its way back to the treasury before the round is decided (treasury.fc fb8dda2, lines
// 1155-1189). A held round (4): its total stake, which is normally back by the decision, plus the pool
// floors of its loans. A recovering round (5): per loan, the loan, the top-up and the pool floor, since
// that is what stays in the treasury at settlement. Other states: 0.
export function returningOf(participations: ParticipationLike[]): bigint {
  let sum = 0n
  for (const p of participations) {
    if (p.state === 4) {
      sum += p.totalStaked ?? 0n
      for (const r of requestsOf(p.staked)) {
        sum += r.minPayment
      }
    } else if (p.state === 5) {
      for (const r of [...requestsOf(p.staked), ...requestsOf(p.recovering)]) {
        sum += r.loanAmount + r.accrueAmount + r.minPayment
      }
    }
  }
  return sum
}

export interface CapacityInput {
  /** treasury account balance, nanoGRAM */
  balance: bigint
  totalBorrowersStake: bigint
  /** the open round's request count (requests.keys().length) */
  bidCount: bigint
  requestLoanFee: bigint
  totalUnstaking: bigint
  totalCoins: bigint
  totalTokens: bigint
  /** totalStaked of the participation with the largest key below the open round, 0 if none */
  previousTotalStaked: bigint
  roundsImbalance: bigint
  /** see returningOf */
  returning: bigint
}

// What the next round can lend, if nothing is staked or unstaked before it is decided: the treasury's free
// GRAM now (balance plus what returns, minus the 10 GRAM kept, the borrowers' stake, the prepaid fee of each
// bid and the GRAM reserved for unstaking), capped by the imbalance rule against the previous round's stake.
// bidCount * requestLoanFee stands in for the contract's prepaid request-fee counter (the SDK's
// totalRequestFees since 8.5); it is within a few GRAM.
export function nextRoundCapacity(i: CapacityInput): bigint {
  const reserved = i.totalTokens > 0n ? (i.totalUnstaking * i.totalCoins) / i.totalTokens : 0n
  const free =
    i.balance + i.returning - 10_000_000_000n - i.totalBorrowersStake - i.bidCount * i.requestLoanFee - reserved
  const availableNow = free > 0n ? free : 0n
  const availableMax = ((availableNow + i.previousTotalStaked) * (i.roundsImbalance + 257n)) / 512n
  return availableNow < availableMax ? availableNow : availableMax
}

// ------------------------------------------------------------------------------------------- bid outlook

// What a bid would get if the loans were chosen now: `full` its whole loan, `partial` what is left, `none`
// a refund. `unknown` when the minimum loan was not read, so a partial loan and a refund can't be told apart.
export type Outlook = { kind: 'full' } | { kind: 'partial'; lent: bigint } | { kind: 'none' } | { kind: 'unknown' }

// decide_loan_requests' walk over the bids, given in the contract's order (rowsInContractOrder). A bid that
// fits is lent whole. The first that does not gets what is left, if that is at least the minimum loan, and
// then nothing is left. If less is left, the bid is refunded and the walk goes on. The contract also asks
// that a partial loan with its collateral makes a stake the elector takes. That is not checked here: it holds
// while the minimum loan (700,000 GRAM in December 2026) is above the network's minimum stake (300,000).
export function outlooksOf(bids: LoanRow[], capacity: bigint, minLoan: bigint | undefined): Outlook[] {
  let available = capacity
  let unknown = false
  return bids.map((bid): Outlook => {
    if (unknown) {
      return { kind: 'unknown' }
    }
    if (available >= bid.loan) {
      available -= bid.loan
      return { kind: 'full' }
    }
    if (minLoan == null) {
      unknown = true
      return { kind: 'unknown' }
    }
    if (available > 0n && available >= minLoan) {
      const lent = available
      available = 0n
      return { kind: 'partial', lent }
    }
    return { kind: 'none' }
  })
}

// The index of the bid the cut-off line goes under: the last one that gets a loan, when every bid above it
// gets one too and every bid below gets none. Undefined when no single line parts them: all of them or none
// of them get a loan, a smaller bid fits below a refunded one, or an outlook is unknown.
export function cutoffIndex(outlooks: Outlook[]): number | undefined {
  const first = outlooks.findIndex((o) => o.kind === 'none')
  if (first <= 0 || outlooks.some((o, i) => o.kind === 'unknown' || (i > first && o.kind !== 'none'))) {
    return undefined
  }
  return first - 1
}

// ---------------------------------------------------------------------------------------------- addresses

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function crc16(bytes: number[]): number {
  let crc = 0
  for (const byte of bytes) {
    crc ^= byte << 8
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc
}

// The user-friendly form of a basechain address from its 256-bit hash: non-bounceable, URL-safe, the form
// wallets show ("UQ…"). Borrowers are basechain wallets (the treasury creates their address with the base
// workchain, contracts/treasury.fc).
export function friendlyAddress(hash: bigint, workchain = 0): string {
  const bytes: number[] = [0x51, workchain & 0xff]
  for (let i = 31; i >= 0; i--) {
    bytes.push(Number((hash >> BigInt(i * 8)) & 0xffn))
  }
  const crc = crc16(bytes)
  bytes.push(crc >> 8, crc & 0xff)
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2]
    out += BASE64URL[(n >> 18) & 63] + BASE64URL[(n >> 12) & 63] + BASE64URL[(n >> 6) & 63] + BASE64URL[n & 63]
  }
  return out
}

export function shortAddress(address: string): string {
  return address.length <= 13 ? address : address.slice(0, 6) + '…' + address.slice(-6)
}
