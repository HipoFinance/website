// Display-only helpers for /borrowers/: they turn the treasury's stored loan requests into rows, a ranking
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
  /**
   * loan + top-up: what the seat fee is spread over. A decided request stores its seat fee scaled with the
   * top-up (F' = F (L + A) / L), so the seat fee per GRAM lent is F / (L + A). A bid has no top-up.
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
    rateBase: request.loanAmount + request.accrueAmount,
  }
}

// An exact comparison, not the contract's order (an open round's bids use `sorted`, see rowsInContractOrder):
// the higher seat fee per GRAM lent first (F over loan + top-up, by cross-multiplication, so no rounding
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
