#!/usr/bin/env node
// Dependency-free assertions for src/components/app/borrowers/borrowers.ts.
//
//   node --experimental-strip-types scripts/borrowers-selftest.mjs
//
// (Node >= 22.12; on Node >= 23.6 type stripping is on by default and the flag is accepted as a no-op.)

import assert from 'node:assert/strict'
import { Address } from '@ton/core'
import {
  compareRank,
  rowOf,
  rowsOf,
  rowsInContractOrder,
  totalsOf,
  seatRateHundredths,
  ratePerMillion,
  commonValue,
  friendlyAddress,
  shortAddress,
  loanStatusOf,
  highestSeatRateHundredths,
  lowestSeatRateHundredths,
  compareLoans,
  sortLoans,
  auctionViewOf,
  countdownParts,
  returningOf,
  nextRoundCapacity,
  outlooksOf,
  cutoffIndex,
} from '../src/components/app/borrowers/borrowers.ts'

let count = 0
function test(name, fn) {
  fn()
  count++
  console.log('ok  ' + name)
}

const G = 1_000_000_000n
const request = (loan, seatFee, extra = {}) => ({
  minPayment: 0n,
  borrowerRewardShare: 1799n,
  loanAmount: loan * G,
  accrueAmount: 0n,
  stakeAmount: 1000n * G,
  seatFee: seatFee == null ? undefined : seatFee * G,
  ...extra,
})
const dict = (entries) => ({
  keys: () => entries.map(([k]) => k),
  get: (k) => entries.find(([key]) => key === k)?.[1],
})

test('ranking: higher seat rate first', () => {
  // 100 GRAM on 1,000,000 is 100 per million; 90 on 1,000,000 is 90 per million
  const rows = rowsOf(
    dict([
      [1n, request(1_000_000n, 90n)],
      [2n, request(1_000_000n, 100n)],
    ]),
  )
  assert.deepEqual(
    rows.map((r) => r.key),
    [2n, 1n],
  )
})

test('ranking: compares rates, not fees', () => {
  // 60 on 500,000 is 120 per million and beats 100 on 1,000,000
  const rows = rowsOf(
    dict([
      [1n, request(1_000_000n, 100n)],
      [2n, request(500_000n, 60n)],
    ]),
  )
  assert.equal(rows[0].key, 2n)
})

test('ranking: a tie goes to the smaller loan, then the lower address', () => {
  const tie = rowsOf(
    dict([
      [1n, request(2_000_000n, 200n)],
      [2n, request(1_000_000n, 100n)],
    ]),
  )
  assert.equal(tie[0].key, 2n)
  const same = rowsOf(
    dict([
      [9n, request(1_000_000n, 100n)],
      [3n, request(1_000_000n, 100n)],
    ]),
  )
  assert.deepEqual(
    same.map((r) => r.key),
    [3n, 9n],
  )
})

test('ranking: exact on rates a float would call equal', () => {
  // 1 nano apart over loans near 10^15 nano: equal as doubles, different as bigints
  const a = rowOf(1n, { ...request(1_000_000n, 100n), seatFee: 100n * G + 1n })
  const b = rowOf(2n, request(1_000_000n, 100n))
  assert.ok(compareRank(a, b) < 0)
  assert.ok(compareRank(b, a) > 0)
})

test('contract order: one bucket, the lower address decides', () => {
  const requests = dict([
    [9n, request(1_000_000n, 100n)],
    [3n, request(1_000_000n, 100n)],
  ])
  const sorted = dict([
    [
      500n,
      dict([
        [9n, 1],
        [3n, 1],
      ]),
    ],
  ])
  assert.deepEqual(
    rowsInContractOrder(requests, sorted).map((r) => r.key),
    [3n, 9n],
  )
})

test('contract order: sorted wins over cross-multiplication', () => {
  // by rate 2 would lead; the sorted dict puts bucket 20 (address 1) above bucket 10 (address 2)
  const requests = dict([
    [1n, request(1_000_000n, 90n)],
    [2n, request(1_000_000n, 100n)],
    [7n, request(1_000_000n, 50n)],
  ])
  const sorted = dict([
    [10n, dict([[2n, 1]])],
    [20n, dict([[1n, 1]])],
  ])
  // 7n is in no bucket: it goes last
  assert.deepEqual(
    rowsInContractOrder(requests, sorted).map((r) => r.key),
    [1n, 2n, 7n],
  )
  assert.deepEqual(
    rowsInContractOrder(requests, undefined).map((r) => r.key),
    [2n, 1n, 7n],
  )
})

test('a top-up leaves the seat rate alone: F / L, and ranks by it', () => {
  // since the December 2026 bundle the top-up pays no seat fee: L 1,155,088.95, A 4,398.11, F 57.97 is 50.19
  // per million, not 50.00 (round 1798000392 showed 54.00 as 49.57 before this)
  const L = 1_155_088_950_000_000n
  const A = 4_398_110_000_000n
  const F = 57_970_000_000n
  const withTopUp = rowOf(1n, { ...request(0n, undefined), loanAmount: L, accrueAmount: A, seatFee: F })
  assert.equal(withTopUp.rateBase, L)
  assert.equal(withTopUp.lent, L + A)
  assert.equal(seatRateHundredths(withTopUp.seatFee, withTopUp.rateBase), 5019n)
  // 50.19 per million beats 50.10, top-up or not
  const other = rowOf(2n, { ...request(1_000_000n, undefined), seatFee: 50_100_000_000n })
  assert.ok(compareRank(withTopUp, other) < 0)
})

test('a missing seat fee ranks last, and is not read as 0 in totals', () => {
  const rows = rowsOf(
    dict([
      [1n, request(1_000_000n, undefined)],
      [2n, request(2_000_000n, 1n)],
    ]),
  )
  assert.equal(rows[0].key, 2n)
  assert.equal(rows[1].seatFee, undefined)
  assert.equal(totalsOf(rows).seatFees, undefined)
  assert.equal(seatRateHundredths(undefined, 1_000_000n * G), undefined)
})

test('totals sum in nanoGRAM', () => {
  const rows = rowsOf(
    dict([
      [1n, request(850_000n, 43n, { accrueAmount: 5n * G })],
      [2n, request(2_100_000n, 105n)],
    ]),
  )
  const totals = totalsOf(rows)
  assert.equal(totals.count, 2)
  assert.equal(totals.loan, 2_950_000n * G)
  assert.equal(totals.topUp, 5n * G)
  assert.equal(totals.lent, 2_950_005n * G)
  assert.equal(totals.collateral, 2000n * G)
  assert.equal(totals.seatFees, 148n * G)
  assert.equal(rows.find((r) => r.key === 1n).totalStake, (850_000n + 5n + 1000n) * G)
  assert.deepEqual(totalsOf([]), {
    count: 0,
    loan: 0n,
    topUp: 0n,
    collateral: 0n,
    lent: 0n,
    seatFees: 0n,
  })
})

test('seat rate in GRAM per million, two decimals, half up', () => {
  assert.equal(seatRateHundredths(50n * G, 1_000_000n * G), 5000n) // 50.00
  assert.equal(seatRateHundredths(43n * G, 850_000n * G), 5059n) // 50.588... -> 50.59
  assert.equal(seatRateHundredths(105n * G, 2_100_000n * G), 5000n)
  // exactly 0.005 per million rounds half up to 0.01; one nano less rounds down to 0.00
  assert.equal(seatRateHundredths(5_000_000n, 1_000_000n * G), 1n)
  assert.equal(seatRateHundredths(4_999_999n, 1_000_000n * G), 0n)
  assert.equal(seatRateHundredths(1n, 0n), undefined)
})

test('treasury rates: nanoGRAM per GRAM is thousandths of GRAM per million', () => {
  assert.equal(ratePerMillion(50000n), 50)
  assert.equal(ratePerMillion(585938n), 585.938)
  assert.equal(ratePerMillion(undefined), undefined)
})

test('commonValue', () => {
  const rows = [rowOf(1n, request(1n, 1n)), rowOf(2n, request(2n, 1n))]
  assert.equal(
    commonValue(rows, (r) => r.rewardShare),
    1799n,
  )
  assert.equal(
    commonValue([rowOf(3n, request(1n, 1n, { borrowerRewardShare: 5n })), ...rows], (r) => r.rewardShare),
    undefined,
  )
  assert.equal(
    commonValue([], (r) => r.rewardShare),
    undefined,
  )
})

test('friendly address matches @ton/core (non-bounceable, URL-safe)', () => {
  for (const hex of [
    '0'.repeat(64),
    'f'.repeat(64),
    '83dfd552e63729b472fcbcc8c45ebcc6691702558b68ec7527e1ba403a0f31a8',
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ]) {
    const expected = new Address(0, Buffer.from(hex, 'hex')).toString({ bounceable: false, urlSafe: true })
    assert.equal(friendlyAddress(BigInt('0x' + hex)), expected)
  }
  assert.equal(friendlyAddress(0n).length, 48)
})

test('short address', () => {
  assert.equal(shortAddress('UQAbcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKL'), 'UQAbcd…GHIJKL')
  assert.equal(shortAddress('short'), 'short')
})

const cap = (extra = {}) => ({
  balance: 100_000n * G,
  totalBorrowersStake: 0n,
  bidCount: 0n,
  requestLoanFee: 0n,
  totalUnstaking: 0n,
  totalCoins: 1000n * G,
  totalTokens: 1000n * G,
  previousTotalStaked: 0n,
  roundsImbalance: 84n,
  returning: 0n,
  ...extra,
})

test('capacity: the imbalance cap binds', () => {
  // now = 100,000 - 10 = 99,990; max = (99,990 + 1,000) * 341 / 512 = 67,258.something
  const v = nextRoundCapacity(cap({ previousTotalStaked: 1000n * G }))
  assert.equal(v, ((99_990n * G + 1000n * G) * 341n) / 512n)
  assert.ok(v < 99_990n * G)
})

test('capacity: the cap does not bind', () => {
  const v = nextRoundCapacity(cap({ previousTotalStaked: 1_000_000n * G }))
  assert.equal(v, 99_990n * G)
})

test('capacity: reserve for unstaking, fees and borrowers stake', () => {
  const v = nextRoundCapacity(
    cap({
      previousTotalStaked: 1_000_000n * G,
      totalUnstaking: 500n * G,
      totalCoins: 2000n * G,
      totalTokens: 1000n * G,
      bidCount: 3n,
      requestLoanFee: 2n * G,
      totalBorrowersStake: 90n * G,
    }),
  )
  // reserved = 500 * 2000 / 1000 = 1000
  assert.equal(v, (100_000n - 10n - 90n - 6n - 1000n) * G)
})

test('capacity: no tokens means no reserve', () => {
  const v = nextRoundCapacity(cap({ totalTokens: 0n, totalUnstaking: 5n * G, previousTotalStaked: 1_000_000n * G }))
  assert.equal(v, 99_990n * G)
})

test('capacity: clamps at zero', () => {
  assert.equal(nextRoundCapacity(cap({ balance: 5n * G })), 0n)
})

test('returning: states 4 and 5, other states ignored', () => {
  const staked = dict([[1n, request(100n, 1n, { minPayment: 2n * G, accrueAmount: 10n * G })]])
  const recovering = dict([[2n, request(50n, 1n, { minPayment: 1n * G })]])
  assert.equal(returningOf([{ state: 4, totalStaked: 500n * G, staked, recovering }]), 502n * G)
  assert.equal(returningOf([{ state: 5, staked, recovering }]), (100n + 10n + 2n + 50n + 1n) * G)
  assert.equal(returningOf([2, 3, 0, 1].map((state) => ({ state, totalStaked: 9n * G, staked }))), 0n)
})

test('loan status by state', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(loanStatusOf), ['deciding', 'won', 'validating', 'held', 'returning'])
  assert.deepEqual([0, 6, 7, undefined].map(loanStatusOf), [undefined, undefined, undefined, undefined])
})

test('highest seat rate over bids', () => {
  const rows = [rowOf(1n, request(1_000_000n, 90n)), rowOf(2n, request(1_000_000n, 100n)), rowOf(3n, request(5n, null))]
  assert.equal(highestSeatRateHundredths(rows), 10000n)
  assert.equal(highestSeatRateHundredths([rowOf(3n, request(5n, null))]), undefined)
})

test('lowest seat rate over rows', () => {
  const rows = [rowOf(1n, request(1_000_000n, 90n)), rowOf(2n, request(1_000_000n, 100n)), rowOf(3n, request(5n, null))]
  assert.equal(lowestSeatRateHundredths(rows), 9000n)
  assert.equal(lowestSeatRateHundredths([rowOf(3n, request(5n, null))]), undefined)
  assert.equal(lowestSeatRateHundredths([]), undefined)
})

test('active loans: newest round first, then highest seat rate, then GRAM lent, then address', () => {
  const older = { since: 100n }
  const newer = { since: 200n }
  const items = [
    { round: older, row: rowOf(7n, request(100n, 9n)) },
    { round: newer, row: rowOf(5n, request(100n, 5n)) },
    // 6 GRAM over a 100 loan is 6/100: the 50 top-up does not lower it
    { round: newer, row: rowOf(2n, request(100n, 6n, { accrueAmount: 50n * G })) },
    { round: newer, row: rowOf(1n, request(100n, 8n)) },
    { round: newer, row: rowOf(4n, request(200n, 10n)) },
    { round: newer, row: rowOf(3n, request(100n, 5n)) },
    { round: newer, row: rowOf(9n, request(300n, undefined)) },
  ]
  // rates in the newer round: 8/100, 6/100, 5/100 (key 4 at 10/200 lent most, then keys 3, 5); no seat fee
  // last; then the older round
  assert.deepEqual(
    sortLoans(items).map((i) => i.row.key),
    [1n, 2n, 4n, 3n, 5n, 9n, 7n],
  )
  assert.ok(compareLoans({ since: 200n, row: items[1].row }, { since: 100n, row: items[0].row }) < 0)
  assert.equal(compareLoans({ since: 200n, row: items[1].row }, { since: 200n, row: items[1].row }), 0)
  // the input is not changed
  assert.deepEqual(
    items.map((i) => i.row.key),
    [7n, 5n, 2n, 1n, 4n, 3n, 9n],
  )
})

test('auction view: live with an open round or a status 0 probe, results otherwise, loading without an answer', () => {
  assert.equal(auctionViewOf(true, undefined), 'live')
  assert.equal(auctionViewOf(true, 2n), 'live')
  assert.equal(auctionViewOf(false, 0n), 'live')
  assert.equal(auctionViewOf(false, 1n), 'results')
  assert.equal(auctionViewOf(false, 2n), 'results')
  assert.equal(auctionViewOf(false, undefined), 'loading')
})

test('countdown format', () => {
  assert.deepEqual(countdownParts(17 * 3600 + 7 * 60 + 23), { h: 17, m: 7, s: 23 })
  assert.deepEqual(countdownParts(0), { h: 0, m: 0, s: 0 })
  assert.deepEqual(countdownParts(-5), { h: 0, m: 0, s: 0 })
  assert.deepEqual(countdownParts(59.9), { h: 0, m: 0, s: 59 })
  assert.deepEqual(countdownParts(26 * 3600 + 5), { h: 26, m: 0, s: 5 })
})

// bids in rank order, loans in thousands of GRAM; capacity and minimum loan in the same unit
const walk = (loans, capacity, minLoan) => {
  const K = 1000n * G
  const rows = loans.map((loan, i) => rowOf(BigInt(i + 1), request(BigInt(loan) * 1000n, 100n)))
  const outlooks = outlooksOf(rows, BigInt(capacity) * K, minLoan == null ? undefined : BigInt(minLoan) * K)
  return [
    outlooks.map((o) => (o.kind === 'partial' ? 'partial ' + o.lent / K : o.kind)).join(', '),
    cutoffIndex(outlooks),
  ]
}

test('bid outlook: the contract order walk and the cut-off line', () => {
  assert.deepEqual(walk([], 5000, 700), ['', undefined])
  // all fit, the last one exactly
  assert.deepEqual(walk([2000, 3000], 5000, 700), ['full, full', undefined])
  // the first that does not fit gets what is left, then nothing is left
  assert.deepEqual(walk([2000, 2000, 2000, 700], 5000, 700), ['full, full, partial 1000, none', 2])
  // exactly the minimum loan left is still lent
  assert.deepEqual(walk([2000, 2000, 700], 2700, 700), ['full, partial 700, none', 1])
  // less than the minimum loan left: refunded
  assert.deepEqual(walk([2000, 2000, 700], 2699, 700), ['full, none, none', 0])
  // a partial loan for the last bid: nobody is below it, so no line
  assert.deepEqual(walk([2000, 2000], 3000, 700), ['full, partial 1000', undefined])
  // nothing to lend: no line above the first bid
  assert.deepEqual(walk([2000, 700], 0, 700), ['none, none', undefined])
  // a smaller bid (from before a rise of the minimum) fits below a refunded one: badges, no line
  assert.deepEqual(walk([2000, 2000, 500, 700], 2600, 700), ['full, none, full, none', undefined])
  // the minimum loan was not read: certain above the first bid that does not fit, unknown from it on
  assert.deepEqual(walk([2000, 2000, 700], 3000, undefined), ['full, unknown, unknown', undefined])
})

console.log(`\n${count} groups passed`)
