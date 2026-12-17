#!/usr/bin/env node
// Hipo Fund on-chain snapshot (specs/hipo-fund-onchain-reports.md, tmp/hipo-fund/hipo-fund-snapshot-spec-v2.md).
// Prints the holdings tables, the IPS limits and the Sources block that go into
// src/content/docs/hipo-fund/quarterly-report-*.md, so a report is one command plus a short narrative.
// Reporting tool only — never wired into `prebuild`, because the build must not depend on the network.
//
//   node scripts/hipo-fund-snapshot.mjs                          T = now - 2 h
//   node scripts/hipo-fund-snapshot.mjs --at 2026-12-14          T = 12:00 UTC that day
//   node scripts/hipo-fund-snapshot.mjs --time 2026-11-23T08:46:59Z   an exact T (ISO-8601 UTC)
//   node scripts/hipo-fund-snapshot.mjs --time <T> --seqno N --eth-block N --base-block N --btc-height H
//                                                                pin blocks (a pin requires --at or --time)
//   node scripts/hipo-fund-snapshot.mjs --compare 2025-12-18     also diff against that date (on-chain + as published)
//   node scripts/hipo-fund-snapshot.mjs --json                   machine-readable, for diffing two runs
//
// There is no single block across chains, so the snapshot uses ONE UTC timestamp T. For TON, Ethereum, Base and
// Bitcoin it takes the last block at or before T, reads the chain there, and prints every block number. The
// Sources block ends with a reproduce line (T plus the four pins) that gives the same output when run again.
//
// Environment: ETH_RPC_URL and BASE_RPC_URL (archive-capable JSON-RPC endpoints, required), TONCENTER_API_KEY
// (optional). They are read from the environment only, and every line printed passes through mask().
//
// Facts this script exists to get right:
//
// 1. THE FUND HOLDS ASSETS ON FOUR CHAINS: TON (multisig hipofund.ton; the legacy wallet UQBwGlrp… held fund
//    assets until its `fundUntil` time, 2026-09-09 08:33:57 UTC, and is a transit wallet only since: it is no
//    longer counted, but it is still read and printed in the Notes so a stray deposit shows up), an Ethereum and
//    Base Safe, and Bitcoin. The December 18, 2025 report aggregated 9,000,000 HPO (multisig) + 23,524.435767 (legacy).
// 2. aTOKENS ACCRUE WITHOUT EVENTS. They are read with balanceOf() at the block, never by summing Transfers.
// 3. NEVER INVENT A NUMBER. Every value here is fetched, or it is printed as UNAVAILABLE and the process
//    exits non-zero. There is no cache, no fallback price, no "approximately". A JSON-RPC error inside an HTTP
//    200 is UNAVAILABLE, never 0. A report is never published with an UNAVAILABLE in it.
// 4. A LIMIT BREACH IS REPORTED, NOT HIDDEN. BREACH does not change the exit code; missing data does.
//
// Zero new dependencies: raw fetch for every HTTP call plus @ton/core — already a direct dependency — for
// encoding the get_wallet_address argument and decoding the address cell it returns.

import { Address, Cell, beginCell } from '@ton/core'

// ------------------------------------------------------------------------------------------------ constants

// The wallets the fund holds TON assets in. The legacy one is documented on /docs/hipo-fund/ as the
// "previous wallet". It held fund assets until `fundUntil` (unix seconds, 2026-09-09 08:33:57 UTC, when it sent
// its last HPO and USDT to the multisig). When the TON block read is before that it is counted; at or after it, a
// transit wallet: not in holdings, totals or the custody limit, but still read and printed in the Notes.
const WALLETS = [
  { name: 'Multisig (hipofund.ton)', address: 'EQDa2GcC9KwiWIL6jmrGp2ulhC7hnNo8DUunEtkMKe4r_Dnr', multisig: true },
  {
    name: 'Legacy wallet',
    address: 'UQBwGlrpvnLzWM1qOXW2DPe99mg1W5pcf2R_uxSeDiVDdLfG',
    multisig: false,
    fundUntil: 1788942837,
  },
]

// The HPO/hGRAM pools whose reserves give Hipo's HPO price (same formula as the gauge, actor/hpomarket.go).
const STON_POOL = 'EQAqzDWPpbZbu2Prs3UCG9QFqOAOwuOf0JwweZ--owY4BEmz'
const DEDUST_POOL = 'EQCXJu7zUBQILdzt1nIzz_NhDfVZ-FyEdnccFDYDPRaAqfqU'

// The asset allowlist. Both wallets also receive spam jettons ("LOCKED GRAM", "GRAM AIRDROP", TONRAGE,
// STAR) — assets are included by being on this list, never by a price or verification heuristic.
const ASSETS = [
  { symbol: 'USDT', master: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs', decimals: 6, price: 'usdt' },
  { symbol: 'HPO', master: 'EQDQEUr0LPi8m6D6F0Wrvuok7tZbAcr0yn2Y7hK291MMzMjM', decimals: 9, price: 'hpo' },
  { symbol: 'hGRAM', master: 'EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w', decimals: 9, price: 'hgram' },
]

// Hipo's treasury. get_treasury_state field 0 is totalCoins (GRAM backing) and field 1 is totalTokens
// (hGRAM minted); their ratio is the protocol redemption rate, read from the same block as the balances.
const TREASURY = 'EQCLyZHP4Xe8fpchQz76O-_RmUhaVc_9BAoGyJrwJrcbz2eZ'

// The Safe holds assets on Ethereum and Base at the same address.
const SAFE = '0xaAf440f8E7E45Bf63a19fE29107E240B9844a173'
const AAVE_POOL = '0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2'
const ETH_TOKENS = {
  aEthUSDC: '0x98C23E9d8f34FEFb1B7BD6a91B7FF122F4e16F5c',
  USDC: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
}
const BASE_USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'

// Every address the fund has used, so past dates come out right. Add any new change or receive address here.
const BTC_ADDRESSES = [
  { address: 'bc1qpk3g8saskt89acwa976hvzjv8jrcqdn0d2lpf9l9a5ksrj0akfnsxneedc', legacy: false },
  { address: 'bc1qzuwj3wm88qhnpw7zw4kyk0jdmph0v7h7m7z2dstttx4mzm7hm4es43qk2w', legacy: true },
  { address: 'bc1qqz9mds6pfak0sg8l79h28nf6cwvaasl08zh6xc8jwl3sthmtzhgqfgg3jp', legacy: true },
  { address: 'bc1qce5ftgna5g34kaup44ucvlmu5wtj9cyxuf507n2l8apnxrma9rcqdec3w7', legacy: true },
]

const TONCENTER_V2 = 'https://toncenter.com/api/v2'
const TONCENTER_V3 = 'https://toncenter.com/api/v3'
const MEMPOOL = 'https://mempool.space'

// Unsolicited airdrops from marketing groups; the fund confirmed none is a holding (Dec 2026).
// Jetton master addresses (raw form), the same field the coverage scan compares with the allowlist.
const IGNORED_TON_JETTONS = new Set(
  [
    '0:0648f50201de988b1f76590a311b989b147951eb1f62f4407ee13f841eefd24c', // STAR
    '0:e7c93fca6935c376869a5166a97c9326e60b9e140c906285bce76fa60b94d748', // GRAM Unlock (legacy)
    '0:015e29e20bbd44b016ec5bea1bcff8366e6c66ca7b0ec7e9c9074a582293313a', // VlSlT
    '0:45c1798c9cfa555bcef3c65edc2ad88e4454b18df643542bb5aa8cfe2b5a0abf', // TONRAGE
    '0:96ac7227c26684b175761b7330264794ebbd322f63c22d6c1f92d7c24e93bf20', // GRAM AT GRAMEVENT.ORG
    '0:a776f942109e008ade67edcb08d0523844d1ff64393715aa2547f14285923b66', // PLAGUE
    '0:ca74d5d1dfed4681ebc04bf572e062c7de3a526e09ad1d5adbff7f3db195de9f', // GRAM Unlock (multisig)
  ].map((address) => address.toLowerCase()),
)

// Bitcoin txs whose outputs to unlisted addresses are understood, with the reason.
const EXPLAINED_BTC_TXS = new Map([
  ['d1eeb81325f09b9a55005b75ba4723a54db1106c5fcff6328eaf47f6ef7ed2d4', 'Sparrow wallet set-up, abandoned (Sep 2026)'],
  ['7859453d520140d70418ee87d4a4938326c50701613366f1b0a4c79a85887522', 'Sparrow wallet set-up, abandoned (Sep 2026)'],
])
const COINGECKO = 'https://api.coingecko.com/api/v3'
const CG_IDS = { gram: 'the-open-network', hpo: 'hipo-governance-token', btc: 'bitcoin', eth: 'ethereum' }

const CHAINS = {
  ethereum: { name: 'Ethereum', env: 'ETH_RPC_URL', avgBlockSeconds: 12 },
  base: { name: 'Base', env: 'BASE_RPC_URL', avgBlockSeconds: 2 },
}

// Max distance T - blockTime, in seconds, per chain.
const MAX_LAG = { TON: 60, Ethereum: 60, Base: 60, Bitcoin: 3 * 3600 }
const MIN_BTC_CONFIRMATIONS = 6

// The August 2026 report AS PUBLISHED. Quoted, never recomputed: restating it would silently rewrite history.
const AUGUST_2026 = {
  date: 'August 24, 2026',
  block: 88063277,
  blockTime: '2026-08-23 20:51:50 UTC',
  total: 98776.51,
  rows: [
    { symbol: 'USDT', amount: 66157.0, usd: 66157.0, pct: 66.98 },
    { symbol: 'HPO', amount: 9023524.44, usd: 22116.74, pct: 22.39 },
    { symbol: 'hGRAM', amount: 6000.9, usd: 10442.15, pct: 10.57 },
    { symbol: 'GRAM', amount: 40.3, usd: 60.62, pct: 0.06 },
  ],
}

// The allocation rows, in print order. Rows in HIDE_ZERO print only when non-zero (after a successful read).
const ROWS = [
  { id: 'USDT', chain: 'TON', decimals: 6 },
  { id: 'HPO', chain: 'TON', decimals: 9 },
  { id: 'hGRAM', chain: 'TON', decimals: 9 },
  { id: 'GRAM', chain: 'TON', decimals: 9 },
  { id: 'BTC', chain: 'Bitcoin', decimals: 8 },
  { id: 'aEthUSDC', chain: 'Ethereum', decimals: 6 },
  { id: 'USDC', chain: 'Ethereum', decimals: 6 },
  { id: 'ETH', chain: 'Ethereum', decimals: 18 },
  { id: 'Base USDC', chain: 'Base', decimals: 6 },
  { id: 'Base ETH', chain: 'Base', decimals: 18 },
]
const PEGGED = new Set(['USDT', 'aEthUSDC', 'USDC', 'Base USDC'])
const HIDE_ZERO = new Set(['aEthUSDC', 'USDC', 'ETH', 'Base USDC', 'Base ETH'])

const RETRIES = 5
const RATE_LIMIT_BACKOFF = 35000

// ------------------------------------------------------------------------------------------------ masking

// One function masks every secret. Everything that is printed passes through it: console.log and console.error
// are wrapped below, so Markdown, JSON, the Sources block, UNAVAILABLE lines and the soft-failure log are covered.
function secretStrings() {
  const out = new Set()
  const add = (value) => {
    if (typeof value === 'string' && value.length >= 4) {
      out.add(value)
    }
  }
  // A path segment or query value is a secret only when it looks like a token: long, or letters and digits mixed.
  // Hostnames and plain words ("ethereum", "base", "v2") are never masked, or JSON keys would collide.
  const looksLikeToken = (part) => part.length >= 16 || (part.length >= 12 && /\d/.test(part) && /[a-zA-Z]/.test(part))
  add(process.env.TONCENTER_API_KEY)
  for (const name of ['ETH_RPC_URL', 'BASE_RPC_URL']) {
    const value = process.env[name]
    if (!value) {
      continue
    }
    add(value)
    for (const part of value.split(/[/?&=#@:]/)) {
      if (looksLikeToken(part)) {
        add(part)
      }
    }
    try {
      const url = new URL(value)
      add(url.password)
    } catch {
      // Not a URL: the whole value and its token-like parts are already masked.
    }
  }
  return [...out].sort((a, b) => b.length - a.length)
}

const SECRETS = secretStrings()

function mask(text) {
  let result = String(text)
  for (const secret of SECRETS) {
    result = result.split(secret).join('***')
  }
  return result
}

for (const method of ['log', 'error']) {
  const original = console[method].bind(console)
  console[method] = (...args) => original(...args.map((arg) => (typeof arg === 'string' ? mask(arg) : arg)))
}

// ------------------------------------------------------------------------------------------------ util

const sources = []
let degraded = false

// `call` is a URL, or for JSON-RPC "<chain> <method> <params>" — never the endpoint URL.
function record(call, note) {
  sources.push({ call, note })
}

// Marks an input as unobtainable. The run continues so the operator sees the whole picture at once, but the
// process exits non-zero and every cell that depended on it renders as UNAVAILABLE.
function unavailable(what, reason) {
  degraded = true
  process.exitCode = 1
  console.error(`UNAVAILABLE: ${what} — ${reason}`)
  return undefined
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Minimum gap between calls per host. toncenter without a key refuses after 2-3 calls (429).
const lastCall = new Map()
function gapFor(host) {
  if (host === 'toncenter.com') {
    return process.env.TONCENTER_API_KEY ? 250 : 1150
  }
  if (host === 'api.coingecko.com' || host === 'tonapi.io') {
    return 2000
  }
  if (host === 'mempool.space') {
    return 120
  }
  return 0
}

// Never throws: a malformed URL must not surface as an uncaught TypeError carrying the raw input.
function hostOf(url) {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

async function pace(url) {
  const host = hostOf(url)
  const wait = (lastCall.get(host) ?? 0) + gapFor(host) - Date.now()
  lastCall.set(host, Math.max(Date.now(), Date.now() + wait))
  if (wait > 0) {
    await sleep(wait)
  }
}

function headersFor(url, extra = {}) {
  const headers = { accept: 'application/json', ...extra }
  if (process.env.TONCENTER_API_KEY && hostOf(url) === 'toncenter.com') {
    headers['X-API-Key'] = process.env.TONCENTER_API_KEY
  }
  return headers
}

// `soft` fetches contribute no figure to the report (only the coverage scan), so their failure must not
// mark the run degraded — and must not clear a real failure recorded elsewhere. `init` carries a JSON-RPC POST.
async function fetchJson(url, what, soft = false, init = {}) {
  let lastError = ''
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    let rateLimited = false
    try {
      await pace(url)
      const res = await fetch(url, {
        ...init,
        headers: headersFor(url, init.headers),
        signal: AbortSignal.timeout(30000),
      })
      if (res.ok) {
        const parsed = await res.json()
        // CoinGecko can report its rate limit inside a 200 body.
        if (parsed?.status?.error_code !== 429) {
          return parsed
        }
        lastError = 'rate limited (429 in body)'
        rateLimited = true
      } else {
        lastError = `HTTP ${res.status}`
        rateLimited = res.status === 429
        // 429/5xx are worth waiting out; a 4xx that is not a rate limit will not fix itself.
        if (!rateLimited && res.status < 500) {
          break
        }
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
    if (attempt < RETRIES) {
      // CoinGecko's free tier resets on roughly a minute; toncenter recovers within seconds.
      const host = hostOf(url)
      const base = rateLimited ? (host === 'toncenter.com' ? 2000 : RATE_LIMIT_BACKOFF) : 1500
      await sleep(base * attempt)
    }
  }
  if (soft) {
    console.error(`(soft) could not fetch ${what} — ${url} → ${lastError}`)
    return undefined
  }
  unavailable(what, `${url} → ${lastError}`)
  return undefined
}

// Exact decimal string from a BigInt of base units — never via Number, because 9,023,524,435,767,465
// nano-HPO is above Number.MAX_SAFE_INTEGER and would round.
function units(raw, decimals) {
  const negative = raw < 0n
  const digits = (negative ? -raw : raw).toString().padStart(decimals + 1, '0')
  const whole = digits.slice(0, digits.length - decimals)
  const fraction = decimals === 0 ? '' : '.' + digits.slice(digits.length - decimals)
  return (negative ? '-' : '') + whole + fraction
}

const asNumber = (raw, decimals) => Number(units(raw, decimals))

function group(value, dp) {
  if (value === undefined || !Number.isFinite(value)) {
    return 'UNAVAILABLE'
  }
  return value.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })
}

const usd = (value) => (value === undefined ? 'UNAVAILABLE' : '$' + group(value, 2))
const pct = (value) => (value === undefined ? 'UNAVAILABLE' : group(value, 2) + '%')
const iso = (unix) => new Date(unix * 1000).toISOString().replace('.000', '')
// Half-up to cents. value * 100 carries binary noise (1.005 * 100 = 100.49999999999999), so it is cleaned to
// 15 significant digits first; that makes 1.005 -> 1.01, 100.005 -> 100.01 and 9961.765 -> 9961.77.
const round2 = (value) => Math.round(Number((value * 100).toPrecision(15))) / 100

// Cents of a $1-pegged balance straight from its BigInt base units, half-up, with no floating point.
function pegCents(raw, decimals) {
  const scale = 10n ** BigInt(decimals)
  return Number((raw * 100n + scale / 2n) / scale) / 100
}

// Trims trailing zeros so 6,000.902364275 prints in full but 9,000,000 does not print as 9,000,000.000000000.
// The sign is carried separately: (-0).toLocaleString() is "0", which would silently flip a small negative
// delta such as -0.5 GRAM into +0.5.
function amount(value) {
  if (value === undefined) {
    return 'UNAVAILABLE'
  }
  const negative = value.startsWith('-')
  const [whole, fraction = ''] = (negative ? value.slice(1) : value).split('.')
  const trimmed = fraction.replace(/0+$/, '')
  const head = BigInt(whole).toLocaleString('en-US')
  return (negative ? '-' : '') + (trimmed ? `${head}.${trimmed}` : head)
}

// A block is usable when it is at or before T and within the chain's lag bound, pinned or not.
function checkBlock(chain, block, T, pinned) {
  const what = `${chain} block ${block.number}${pinned ? ' (pinned)' : ''}`
  if (block.time > T) {
    return unavailable(what, `block time ${iso(block.time)} is after T ${iso(T)}`)
  }
  const lag = T - block.time
  if (lag > MAX_LAG[chain]) {
    return unavailable(what, `lag ${lag} s to T exceeds the ${MAX_LAG[chain]} s bound`)
  }
  return { chain, ...block, lag, maxLag: MAX_LAG[chain], pinned }
}

// ------------------------------------------------------------------------------------------------ ton

const tonUrl = (address) => Address.parse(address).toString({ urlSafe: true })

async function resolveTon(T, pin) {
  const query = pin !== undefined ? `seqno=${pin}&limit=1` : `end_utime=${T}&sort=desc&limit=1`
  const url = `${TONCENTER_V3}/blocks?workchain=-1&${query}`
  const body = await fetchJson(url, 'TON masterchain block')
  if (body === undefined) {
    return undefined
  }
  const block = body.blocks?.[0]
  if (block === undefined) {
    return unavailable('TON masterchain block', `${url} → no such masterchain block`)
  }
  const found = { number: Number(block.seqno), hash: block.root_hash, time: Number(block.gen_utime) }
  record(url, `TON masterchain block → seqno ${found.number} at ${iso(found.time)}`)
  return checkBlock('TON', found, T, pin !== undefined)
}

// Returns the get-method stack, or null when the method does not run at this block (an uninitialised jetton
// wallet, say) — the caller decides whether that means "zero" or "missing".
async function runMethod(seqno, address, method, stack = [], what = method) {
  const url = `${TONCENTER_V2}/runGetMethod`
  const body = await fetchJson(`${url}`, what, false, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address, method, stack, seqno }),
  })
  if (body === undefined) {
    return undefined
  }
  const exitCode = body.result?.exit_code
  record(`${url} ${method} ${address} seqno ${seqno}`, `${method} on ${address} → exit_code ${exitCode}`)
  if (body.ok !== true) {
    return unavailable(what, `runGetMethod ${method} on ${address} → ok=${body.ok}`)
  }
  if (exitCode === 0) {
    return body.result.stack
  }
  // Exit -13 is an uninitialised account (a real zero for a jetton wallet). Any other failure is not a zero.
  return exitCode === -13 ? null : unavailable(what, `${method} on ${address} exited with code ${exitCode}`)
}

async function nativeBalance(seqno, address) {
  const url = `${TONCENTER_V2}/getAddressBalance?address=${tonUrl(address)}&seqno=${seqno}`
  const body = await fetchJson(url, `GRAM balance of ${address}`)
  if (body === undefined) {
    return undefined
  }
  if (body.ok !== true || !/^\d+$/.test(String(body.result))) {
    return unavailable(`GRAM balance of ${address}`, `${url} → unexpected body`)
  }
  record(url, `GRAM balance of ${address} → ${units(BigInt(body.result), 9)}`)
  return BigInt(body.result)
}

// Derived on-chain rather than hard-coded, so the script stays correct if the fund moves to a third wallet.
async function jettonBalance(seqno, master, owner) {
  const boc = beginCell().storeAddress(Address.parse(owner)).endCell().toBoc().toString('base64')
  const derived = await runMethod(
    seqno,
    master,
    'get_wallet_address',
    [['tvm.Slice', boc]],
    `jetton wallet of ${owner}`,
  )
  if (derived === undefined) {
    return undefined
  }
  if (derived === null) {
    return unavailable(`jetton wallet of ${owner}`, 'get_wallet_address returned a non-zero exit code')
  }
  const wallet = Cell.fromBase64(derived[0][1].bytes).beginParse().loadAddress().toString({ urlSafe: true })
  const data = await runMethod(seqno, wallet, 'get_wallet_data', [], `jetton balance of ${wallet}`)
  if (data === undefined) {
    return undefined
  }
  // Uninitialised at this block = the wallet never held this jetton yet. That is a real zero, not an outage.
  return { wallet, raw: data === null ? 0n : BigInt(data[0][1]) }
}

async function exchangeRate(seqno) {
  const state = await runMethod(seqno, TREASURY, 'get_treasury_state', [], 'hGRAM exchange rate')
  if (state === undefined) {
    return undefined
  }
  if (state === null) {
    return unavailable('hGRAM exchange rate', 'get_treasury_state returned a non-zero exit code')
  }
  const totalCoins = BigInt(state[0][1])
  const totalTokens = BigInt(state[1][1])
  if (totalTokens === 0n) {
    return unavailable('hGRAM exchange rate', 'totalTokens is zero')
  }
  return { totalCoins, totalTokens, rate: asNumber(totalCoins, 9) / asNumber(totalTokens, 9) }
}

// The jetton wallet of `owner` for `master`, derived on-chain (get_wallet_address). undefined = unavailable.
async function jettonWalletOf(seqno, master, owner) {
  const boc = beginCell().storeAddress(Address.parse(owner)).endCell().toBoc().toString('base64')
  const derived = await runMethod(
    seqno,
    master,
    'get_wallet_address',
    [['tvm.Slice', boc]],
    `jetton wallet of ${owner}`,
  )
  return derived ? Cell.fromBase64(derived[0][1].bytes).beginParse().loadAddress() : undefined
}

// Hipo's HPO price at the block: (hGRAM in both pools / HPO in both pools) x treasury rate x GRAM/USD. The token
// order of each pool is derived from the chain, never assumed. Any failed read makes the whole price undefined.
async function hpoPoolPrice(seqno, rate, gramUsd) {
  const hpoMaster = ASSETS.find((a) => a.symbol === 'HPO').master
  const hgramMaster = ASSETS.find((a) => a.symbol === 'hGRAM').master
  const what = 'HPO price from the pools'
  try {
    // STON.fi v2: stack 1 router, 3 reserve0, 4 reserve1, 5 token0 wallet, 6 token1 wallet.
    const ston = await runMethod(seqno, STON_POOL, 'get_pool_data', [], 'STON.fi pool data')
    if (!ston) {
      return ston === null ? unavailable(what, 'STON.fi get_pool_data did not run') : undefined
    }
    const addr = (entry) => Cell.fromBase64(entry[1].bytes).beginParse().loadAddress()
    const router = addr(ston[1]).toString({ urlSafe: true })
    const hpoWallet = await jettonWalletOf(seqno, hpoMaster, router)
    const hgramWallet = await jettonWalletOf(seqno, hgramMaster, router)
    if (!hpoWallet || !hgramWallet) {
      return unavailable(what, 'router jetton wallets of HPO and hGRAM could not be derived')
    }
    const [s0, s1] = [BigInt(ston[3][1]), BigInt(ston[4][1])]
    const [w0, w1] = [addr(ston[5]), addr(ston[6])]
    let stonSide
    if (w0.equals(hpoWallet) && w1.equals(hgramWallet)) {
      stonSide = { hpo: s0, hgram: s1, order: 'token0 = HPO, token1 = hGRAM' }
    } else if (w0.equals(hgramWallet) && w1.equals(hpoWallet)) {
      stonSide = { hpo: s1, hgram: s0, order: 'token0 = hGRAM, token1 = HPO' }
    } else {
      return unavailable(what, 'STON.fi pool token wallets match neither HPO nor hGRAM at the router')
    }

    // DeDust: get_reserves -> [reserve0, reserve1]; get_assets -> two asset slices (4-bit type 1 = jetton,
    // int8 workchain, 256-bit address).
    const dedustReserves = await runMethod(seqno, DEDUST_POOL, 'get_reserves', [], 'DeDust pool reserves')
    const dedustAssets = await runMethod(seqno, DEDUST_POOL, 'get_assets', [], 'DeDust pool assets')
    if (!dedustReserves || !dedustAssets) {
      return dedustReserves === undefined || dedustAssets === undefined
        ? undefined
        : unavailable(what, 'DeDust get_reserves or get_assets did not run')
    }
    const asset = (entry) => {
      const slice = Cell.fromBase64(entry[1].bytes).beginParse()
      if (slice.loadUint(4) !== 1) {
        throw new Error('DeDust asset is not a jetton')
      }
      const workchain = slice.loadInt(8)
      return new Address(workchain, Buffer.from(slice.loadUintBig(256).toString(16).padStart(64, '0'), 'hex'))
    }
    const [d0, d1] = [BigInt(dedustReserves[0][1]), BigInt(dedustReserves[1][1])]
    const [a0, a1] = [asset(dedustAssets[0]), asset(dedustAssets[1])]
    const [hpoM, hgramM] = [Address.parse(hpoMaster), Address.parse(hgramMaster)]
    let dedustSide
    if (a0.equals(hpoM) && a1.equals(hgramM)) {
      dedustSide = { hpo: d0, hgram: d1, order: 'asset0 = HPO, asset1 = hGRAM' }
    } else if (a0.equals(hgramM) && a1.equals(hpoM)) {
      dedustSide = { hpo: d1, hgram: d0, order: 'asset0 = hGRAM, asset1 = HPO' }
    } else {
      return unavailable(what, 'DeDust pool assets match neither HPO nor hGRAM')
    }

    const hpoSum = stonSide.hpo + dedustSide.hpo
    const hgramSum = stonSide.hgram + dedustSide.hgram
    if (hpoSum <= 0n || hgramSum <= 0n) {
      return unavailable(what, 'the pools hold no HPO or no hGRAM')
    }
    const ratio = asNumber(hgramSum, 9) / asNumber(hpoSum, 9)
    return { seqno, ston: stonSide, dedust: dedustSide, hpoSum, hgramSum, ratio, usd: ratio * rate.rate * gramUsd }
  } catch (error) {
    return unavailable(what, error instanceof Error ? error.message : String(error))
  }
}

// ------------------------------------------------------------------------------------------------ evm

const hex = (n) => '0x' + BigInt(n).toString(16)
const pad32 = (address) => address.toLowerCase().replace('0x', '').padStart(64, '0')

// JSON-RPC over POST. A non-archive node answers HTTP 200 with an `error` in the body, so the body is checked,
// not just the status: any error is UNAVAILABLE, never 0. `quiet` skips the Sources record (binary search).
async function rpc(chainKey, method, params, what, quiet = false) {
  const chain = CHAINS[chainKey]
  const endpoint = process.env[chain.env]
  if (!endpoint) {
    return unavailable(what, `${chain.env} is not set`)
  }
  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    const body = await fetchJson(endpoint, what, true, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    })
    if (body === undefined) {
      return unavailable(what, `${chain.name} RPC request failed`)
    }
    if (body.error) {
      if (/rate limit|too many/i.test(String(body.error.message)) && attempt < RETRIES) {
        await sleep(1500 * attempt)
        continue
      }
      return unavailable(what, `${chain.name} RPC ${method} error ${body.error.code}: ${body.error.message}`)
    }
    if (body.result === undefined || body.result === null) {
      return unavailable(what, `${chain.name} RPC ${method} returned no result`)
    }
    if (!quiet) {
      record(
        `${chain.name} ${method} ${JSON.stringify(params)}`,
        `${what} → ${method === 'eth_getBlockByNumber' ? `hash ${body.result.hash} timestamp ${BigInt(body.result.timestamp)}` : JSON.stringify(body.result).slice(0, 96)}`,
      )
    }
    return body.result
  }
  return undefined
}

// A value read from the chain: '0x' (no contract, or a pruned state) is missing, never 0.
function toBig(result, what) {
  if (typeof result !== 'string' || !/^0x[0-9a-fA-F]+$/.test(result)) {
    return unavailable(what, `unexpected result ${JSON.stringify(result)}`)
  }
  return BigInt(result)
}

async function evmBlock(chainKey, number, quiet = false) {
  const result = await rpc(
    chainKey,
    'eth_getBlockByNumber',
    [hex(number), false],
    `${CHAINS[chainKey].name} block ${number}`,
    quiet,
  )
  if (result === undefined) {
    return undefined
  }
  return { number: Number(BigInt(result.number)), hash: result.hash, time: Number(BigInt(result.timestamp)) }
}

// The highest block whose timestamp is <= T. Block times only go up (after the Merge on Ethereum), so a
// bracket plus bisection is exact. The first guess uses the average block time to keep the call count small.
async function resolveEvm(chainKey, T, pin) {
  const chain = CHAINS[chainKey]
  if (!process.env[chain.env]) {
    return unavailable(`${chain.name} block`, `${chain.env} is not set`)
  }
  if (pin !== undefined) {
    const block = await evmBlock(chainKey, pin)
    return block && checkBlock(chain.name, block, T, true)
  }
  const latestHex = await rpc(chainKey, 'eth_blockNumber', [], `${chain.name} latest block`, true)
  if (latestHex === undefined) {
    return undefined
  }
  const cache = new Map()
  let calls = 0
  const at = async (n) => {
    if (!cache.has(n)) {
      calls++
      cache.set(n, await evmBlock(chainKey, n, true))
    }
    return cache.get(n)
  }
  const latest = Number(BigInt(latestHex))
  const top = await at(latest)
  if (top === undefined) {
    return undefined
  }
  let lo
  let hi
  if (top.time <= T) {
    lo = latest
    hi = latest
  } else {
    hi = latest
    lo = Math.max(0, latest - Math.ceil((top.time - T) / chain.avgBlockSeconds))
    let step = 1000
    for (;;) {
      const b = await at(lo)
      if (b === undefined) {
        return undefined
      }
      if (b.time <= T || lo === 0) {
        break
      }
      hi = lo
      lo = Math.max(0, lo - step)
      step *= 2
    }
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      const b = await at(mid)
      if (b === undefined) {
        return undefined
      }
      if (b.time <= T) {
        lo = mid
      } else {
        hi = mid
      }
    }
  }
  const block = await evmBlock(chainKey, lo)
  record(`${chain.name} search`, `block at or before ${iso(T)} found with ${calls} eth_getBlockByNumber calls → ${lo}`)
  return block && checkBlock(chain.name, block, T, false)
}

async function erc20(chainKey, token, blockNumber, what) {
  const result = await rpc(
    chainKey,
    'eth_call',
    [{ to: token, data: '0x70a08231' + pad32(SAFE) }, hex(blockNumber)],
    what,
  )
  return result === undefined ? undefined : toBig(result, what)
}

async function nativeEvm(chainKey, blockNumber, what) {
  const result = await rpc(chainKey, 'eth_getBalance', [SAFE, hex(blockNumber)], what)
  return result === undefined ? undefined : toBig(result, what)
}

// Aave v3 getUserAccountData(Safe): word 1 is totalDebtBase, which must be 0 (leverage check).
async function aaveDebt(blockNumber) {
  const what = 'Aave totalDebtBase of the Safe'
  const result = await rpc(
    'ethereum',
    'eth_call',
    [{ to: AAVE_POOL, data: '0xbf92857c' + pad32(SAFE) }, hex(blockNumber)],
    what,
  )
  if (result === undefined) {
    return undefined
  }
  if (typeof result !== 'string' || !/^0x[0-9a-fA-F]{384}$/.test(result)) {
    return unavailable(what, `unexpected getUserAccountData result ${JSON.stringify(result)}`)
  }
  return BigInt('0x' + result.slice(2 + 64, 2 + 128))
}

async function readEthereum(block) {
  if (block === undefined) {
    return { aEthUSDC: undefined, USDC: undefined, ETH: undefined, debtBase: undefined }
  }
  const n = block.number
  return {
    aEthUSDC: await erc20('ethereum', ETH_TOKENS.aEthUSDC, n, 'Aave aEthUSDC balanceOf(Safe)'),
    USDC: await erc20('ethereum', ETH_TOKENS.USDC, n, 'Ethereum USDC balanceOf(Safe)'),
    ETH: await nativeEvm('ethereum', n, 'Ethereum ETH balance of the Safe'),
    debtBase: await aaveDebt(n),
  }
}

async function readBase(block) {
  if (block === undefined) {
    return { USDC: undefined, ETH: undefined }
  }
  return {
    USDC: await erc20('base', BASE_USDC, block.number, 'Base USDC balanceOf(Safe)'),
    ETH: await nativeEvm('base', block.number, 'Base ETH balance of the Safe'),
  }
}

// ------------------------------------------------------------------------------------------------ bitcoin

async function resolveBtc(T, pin) {
  const tipUrl = `${MEMPOOL}/api/blocks/tip/height`
  const tip = await fetchJson(tipUrl, 'Bitcoin tip height')
  if (tip === undefined) {
    return undefined
  }
  record(tipUrl, `Bitcoin tip height → ${tip}`)
  let found
  if (pin !== undefined) {
    const url = `${MEMPOOL}/api/v1/blocks/${pin}`
    const body = await fetchJson(url, `Bitcoin block ${pin}`)
    const block = body?.find((b) => b.height === Number(pin))
    if (block === undefined) {
      return body === undefined ? undefined : unavailable(`Bitcoin block ${pin}`, `${url} → no such block`)
    }
    found = { number: block.height, hash: block.id, time: block.timestamp }
    record(url, `Bitcoin block ${pin} → ${iso(found.time)}`)
  } else {
    // The highest height whose header time is <= T. Header times are not monotonic, so this rule IS the
    // definition of the Bitcoin snapshot.
    const url = `${MEMPOOL}/api/v1/mining/blocks/timestamp/${T}`
    const body = await fetchJson(url, 'Bitcoin block at T')
    if (body === undefined) {
      return undefined
    }
    found = { number: body.height, hash: body.hash, time: Math.floor(Date.parse(body.timestamp) / 1000) }
    record(url, `Bitcoin block at or before ${iso(T)} → ${found.number}`)
  }
  const block = checkBlock('Bitcoin', found, T, pin !== undefined)
  if (block === undefined) {
    return undefined
  }
  const confirmations = tip - block.number + 1
  if (confirmations < MIN_BTC_CONFIRMATIONS) {
    return unavailable(
      `Bitcoin block ${block.number}`,
      `only ${confirmations} confirmations, need ${MIN_BTC_CONFIRMATIONS}`,
    )
  }
  return { ...block, tip, confirmations }
}

// Balance in satoshis (BigInt) at height H, confirmed txs only, from the full chain history of the address.
async function btcAddress(entry, block) {
  const { address } = entry
  const set = new Set(BTC_ADDRESSES.map((a) => a.address))
  const txs = []
  let last
  for (;;) {
    const url = `${MEMPOOL}/api/address/${address}/txs/chain${last ? '/' + last : ''}`
    const page = await fetchJson(url, `Bitcoin txs of ${address}`)
    if (page === undefined) {
      return undefined
    }
    txs.push(...page)
    if (page.length < 25) {
      record(`${MEMPOOL}/api/address/${address}/txs/chain`, `${txs.length} confirmed txs paged`)
      break
    }
    last = page[page.length - 1].txid
  }
  let sats = 0n
  const outgoing = []
  for (const tx of txs) {
    if (!tx.status?.confirmed || tx.status.block_height > block.number) {
      continue
    }
    let spends = false
    for (const vin of tx.vin) {
      if (vin.prevout?.scriptpubkey_address === address) {
        sats -= BigInt(vin.prevout.value)
      }
      if (set.has(vin.prevout?.scriptpubkey_address)) {
        spends = true
      }
    }
    for (const vout of tx.vout) {
      if (vout.scriptpubkey_address === address) {
        sats += BigInt(vout.value)
      }
    }
    if (spends && set.has(address)) {
      for (const [index, vout] of tx.vout.entries()) {
        if (vout.scriptpubkey_address && !set.has(vout.scriptpubkey_address)) {
          outgoing.push({
            txid: tx.txid,
            index,
            to: vout.scriptpubkey_address,
            sats: BigInt(vout.value),
            explained: EXPLAINED_BTC_TXS.get(tx.txid),
          })
        }
      }
    }
  }
  // When no confirmed tx lies above H, the balance at H is the address's current confirmed balance.
  if (!txs.some((tx) => tx.status?.confirmed && tx.status.block_height > block.number)) {
    const url = `${MEMPOOL}/api/address/${address}`
    const stats = await fetchJson(url, `Bitcoin address stats of ${address}`)
    if (stats === undefined) {
      return undefined
    }
    const expected = BigInt(stats.chain_stats.funded_txo_sum) - BigInt(stats.chain_stats.spent_txo_sum)
    if (expected !== sats) {
      return unavailable(`Bitcoin balance of ${address}`, `summed ${sats} sats but mempool.space reports ${expected}`)
    }
    record(url, `chain_stats cross-check of ${address} → ${expected} sats`)
  }
  return { address, legacy: entry.legacy, sats, outgoing }
}

async function readBitcoin(block) {
  if (block === undefined) {
    return undefined
  }
  const result = []
  for (const entry of BTC_ADDRESSES) {
    const read = await btcAddress(entry, block)
    if (read === undefined) {
      return undefined
    }
    result.push(read)
  }
  return result
}

// ------------------------------------------------------------------------------------------------ prices

// The hourly point nearest T, from a +/-3h window. USDT and USDC are not fetched: they are fixed at exactly
// 1.0000 by the stated methodology, and saying so is more honest than quoting a $0.9998 index tick.
async function price(id, atUnix, what) {
  const from = atUnix - 10800
  const to = atUnix + 10800
  const url = `${COINGECKO}/coins/${id}/market_chart/range?vs_currency=usd&from=${from}&to=${to}`
  const body = await fetchJson(url, what)
  if (body === undefined) {
    return undefined
  }
  // Recent windows return 5-minute points, older ones hourly only. Only whole-hour points are used, so a run
  // gives the same price whenever it is repeated.
  const points = (body.prices ?? []).filter((point) => point[0] % 3600000 === 0)
  if (points.length === 0) {
    return unavailable(what, `${url} → no hourly price points in the window`)
  }
  let best = points[0]
  for (const point of points) {
    if (Math.abs(point[0] / 1000 - atUnix) < Math.abs(best[0] / 1000 - atUnix)) {
      best = point
    }
  }
  record(url, `${what} → $${best[1]} at ${iso(Math.round(best[0] / 1000))}`)
  return { value: best[1], at: Math.round(best[0] / 1000) }
}

// ------------------------------------------------------------------------------------------------ coverage

// Advisory: it only raises flags and never supplies a value, so every failure here is soft (a warning, no change
// to the exit code). The allowlist only covers what the fund holds today, so a new LP, lending or vesting
// position must surface as an unexplained line rather than as silence.
async function coverageTon() {
  try {
    return await coverageTonScan()
  } catch (error) {
    console.error(`(soft) TON coverage scan failed — ${error instanceof Error ? error.message : String(error)}`)
    return undefined
  }
}

async function coverageTonScan() {
  const known = new Set(ASSETS.map((asset) => Address.parse(asset.master).toRawString()))
  const seen = []
  const ignored = new Set()
  for (const wallet of WALLETS) {
    let listed
    const tonapi = `https://tonapi.io/v2/accounts/${wallet.address}/jettons`
    const body = await fetchJson(tonapi, `jetton list of ${wallet.address}`, true)
    if (Array.isArray(body?.balances)) {
      record(tonapi, `jetton list of ${wallet.address} → ${body.balances.length} jettons`)
      listed = body.balances.map((entry) => ({
        master: Address.parse(entry.jetton.address).toRawString(),
        symbol: entry.jetton.symbol,
        raw: entry.balance,
      }))
    } else {
      const tc = `${TONCENTER_V3}/jetton/wallets?owner_address=${wallet.address}&limit=100`
      const alt = await fetchJson(tc, `jetton list of ${wallet.address} (fallback)`, true)
      if (!Array.isArray(alt?.jetton_wallets)) {
        console.error(`(soft) jetton list of ${wallet.address} has no jetton_wallets`)
        return undefined
      }
      record(tc, `jetton list of ${wallet.address} → ${alt.jetton_wallets.length} jettons (tonapi fallback)`)
      listed = alt.jetton_wallets.map((entry) => ({
        master: Address.parse(entry.jetton).toRawString(),
        symbol: entry.jetton,
        raw: entry.balance,
      }))
    }
    for (const entry of listed) {
      if (!known.has(entry.master) && BigInt(entry.raw) > 0n) {
        if (IGNORED_TON_JETTONS.has(entry.master.toLowerCase())) {
          ignored.add(`${wallet.name}|${entry.master}`)
          continue
        }
        seen.push({ wallet: wallet.name, symbol: entry.symbol, master: entry.master })
      }
    }
  }
  // tonapi returns jettons in no stable order; sort so two runs of the same block diff clean.
  seen.sort((a, b) => a.wallet.localeCompare(b.wallet) || a.master.localeCompare(b.master))
  return { list: seen, ignored: ignored.size }
}

// ERC-20s the Safe holds outside the allowlist, from Blockscout (current balances, a flag and not a value).
async function coverageEvm(host, allow) {
  const url = `https://${host}/api/v2/addresses/${SAFE}/token-balances`
  const body = await fetchJson(url, `${host} token balances`, true)
  if (!Array.isArray(body)) {
    return undefined
  }
  record(url, `token balances of the Safe → ${body.length} tokens`)
  const known = new Set(allow.map((a) => a.toLowerCase()))
  return body
    .filter(
      (entry) =>
        entry.token?.type === 'ERC-20' &&
        !known.has(String(entry.token.address_hash ?? entry.token.address).toLowerCase()) &&
        BigInt(entry.value ?? 0) > 0n,
    )
    .map((entry) => ({ symbol: entry.token.symbol, address: entry.token.address_hash ?? entry.token.address }))
    .sort((a, b) => a.address.localeCompare(b.address))
}

// ------------------------------------------------------------------------------------------------ hpo market cap

// Read at run time, not at T. Soft: a failed or malformed source is UNAVAILABLE (warning, exit code unchanged).
const positive = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0

async function marketSource(url, what, pick) {
  const body = await fetchJson(url, what, true)
  if (body === undefined) {
    return undefined
  }
  const figures = pick(body)
  if (!Object.values(figures).every(positive)) {
    console.error(`(soft) ${what} has a missing or non-positive figure — ${url}`)
    return undefined
  }
  record(url, `${what} → market cap $${figures.marketCap}, circulating ${figures.circulating}, price $${figures.price}`)
  return figures
}

async function readHpoMarketCap() {
  const readAt = Math.floor(Date.now() / 1000)
  const hipo = await marketSource('https://gauge.hipo.finance/data', 'HPO market data (Hipo gauge)', (body) => {
    const m = body?.result?.hpo?.market
    return { marketCap: m?.market_cap?.usd, circulating: m?.circulating_supply, price: m?.current_price?.usd }
  })
  const coingecko = await marketSource(
    `${COINGECKO}/coins/${CG_IDS.hpo}?localization=false&tickers=false&community_data=false&developer_data=false`,
    'HPO market data (CoinGecko)',
    (body) => {
      const m = body?.market_data
      return { marketCap: m?.market_cap?.usd, circulating: m?.circulating_supply, price: m?.current_price?.usd }
    },
  )
  return { readAt, hipo, coingecko }
}

// ------------------------------------------------------------------------------------------------ ips

// IPS §6 sleeves and §7 limits, with the asset mapping decided in spec v2 §9 Q1.
function ipsSection(rows, byWallet, btc, debtBase) {
  const v = Object.fromEntries(rows.map((row) => [row.id, row.usd]))
  if (rows.some((row) => row.usd === undefined) || byWallet === undefined || debtBase === undefined) {
    return undefined
  }
  const fund = rows.reduce((sum, row) => sum + row.usd, 0)
  if (fund <= 0) {
    return undefined
  }
  const nonHpo = fund - v.HPO
  // Rounded to 9 decimals so float noise can't turn an exact threshold (30.000000000000004%) into a breach; any real
  // excess is far above 1e-9 points (a fraction of a cent on this fund).
  const share = (value, base) => (base > 0 ? Math.round((value / base) * 100 * 1e9) / 1e9 : 0)
  const stable = v.USDT + v.aEthUSDC + v.USDC + v['Base USDC']
  // Q1a: the Reserve is an amount (10% of the non-HPO portfolio), taken from stablecoins.
  const reserve = Math.min(0.1 * nonHpo, stable)
  const ops = v.GRAM + v.ETH + v['Base ETH']
  const band = (name, value, target, lo, hi) => ({
    name,
    pct: share(value, nonHpo),
    target,
    lo,
    hi,
    status:
      share(value, nonHpo) < lo ? 'BREACH (below band)' : share(value, nonHpo) > hi ? 'BREACH (above band)' : 'PASS',
  })
  const sleeves = [
    band('Stablecoin yield (stablecoins less the Reserve)', stable - reserve, 45, 35, 55),
    band('Opportunity Reserve', reserve, 10, 5, 15),
    band('Bitcoin', v.BTC, 30, 20, 35),
    band('hGRAM', v.hGRAM, 12, 8, 18),
    band('Operating cash and gas', ops, 3, 2, 6),
  ]
  const deployed = share(v.aEthUSDC, nonHpo)
  const circle = v.USDC + v['Base USDC'] + v.aEthUSDC
  const positions = {
    USDT: v.USDT,
    BTC: v.BTC,
    aEthUSDC: v.aEthUSDC,
    USDC: v.USDC + v['Base USDC'],
    hGRAM: v.hGRAM,
    GRAM: v.GRAM,
    ETH: v.ETH + v['Base ETH'],
  }
  const [topName, topValue] = Object.entries(positions).sort((a, b) => b[1] - a[1])[0]
  const tether = v.USDT
  const aave = v.aEthUSDC
  const hipo = v.hGRAM
  // The legacy TON wallet, only while it was a fund wallet (TON block before its fundUntil). The retired Bitcoin addresses
  // are not counted here: they belong to the previous 2-of-3 multisig, so they are not outside multisig custody.
  const outside = byWallet.legacyUsd
  const max = (op, value, limit) => ({
    value,
    limit,
    status: (op === '<=' ? value <= limit : op === '>=' ? value >= limit : value === limit) ? 'PASS' : 'BREACH',
  })
  const limits = [
    {
      name: 'Single protocol (Aave, Hipo)',
      ...max('<=', Math.max(share(aave, fund), share(hipo, fund)), 30),
      op: '<=',
      note: `Aave ${group(share(aave, fund), 2)}%, Hipo ${group(share(hipo, fund), 2)}%`,
    },
    {
      name: 'Single stablecoin issuer (Tether, Circle)',
      ...max('<=', Math.max(share(tether, fund), share(circle, fund)), 30),
      op: '<=',
      note: `Tether ${group(share(tether, fund), 2)}%, Circle ${group(share(circle, fund), 2)}%`,
    },
    {
      name: 'Single freezable issuer, all assets',
      ...max('<=', Math.max(share(tether, fund), share(circle, fund)), 30),
      op: '<=',
      note: 'Tether = USDT; Circle = USDC on both chains + aEthUSDC',
    },
    { name: 'Assets no issuer can freeze (BTC only)', ...max('>=', share(v.BTC, fund), 20), op: '>=', note: '' },
    { name: 'Single non-HPO position', ...max('<=', share(topValue, fund), 35), op: '<=', note: `largest: ${topName}` },
    { name: 'HPO', ...max('<=', share(v.HPO, fund), 25), op: '<=', note: 'reference cap' },
    {
      name: 'Assets outside multisig custody',
      ...max('=', share(outside, fund), 0),
      usd: outside,
      op: '=',
      note: byWallet.counted ? 'legacy TON wallet' : 'no fund wallet outside multisig (transit wallet not counted)',
    },
    {
      name: 'TON ecosystem (HPO + hGRAM + GRAM)',
      ...max('<=', share(v.HPO + v.hGRAM + v.GRAM, fund), 45),
      op: '<=',
      note: '',
    },
    { name: 'Leverage (Aave totalDebtBase)', ...max('=', Number(debtBase), 0), op: '=', note: 'raw base units' },
  ]
  return { fund, nonHpo, sleeves, deployed, hpo: { pct: share(v.HPO, fund) }, limits }
}

// ------------------------------------------------------------------------------------------------ snapshot

async function snapshot(T, pins) {
  const ton = await resolveTon(T, pins.seqno)
  const eth = await resolveEvm('ethereum', T, pins.ethBlock)
  const base = await resolveEvm('base', T, pins.baseBlock)
  const btcBlock = await resolveBtc(T, pins.btcHeight)

  const rate = ton && (await exchangeRate(ton.number))
  const prices = {
    gram: await price(CG_IDS.gram, T, 'GRAM/USD'),
    hpo: await price(CG_IDS.hpo, T, 'HPO/USD'),
    btc: await price(CG_IDS.btc, T, 'BTC/USD'),
    eth: await price(CG_IDS.eth, T, 'ETH/USD'),
    usdt: { value: 1.0, at: T },
  }

  const hpoPool = ton && rate && prices.gram ? await hpoPoolPrice(ton.number, rate, prices.gram.value) : undefined

  const hpoMarketCap = await readHpoMarketCap()

  // TON wallets. A missing read makes the holding missing: there is no `?? 0n`.
  const holdings = new Map()
  const perWallet = []
  for (const wallet of WALLETS) {
    // Decided by the time of the TON block the balances are read at, not by T: the block can be a few seconds before T,
    // and a wallet must be counted while the block still shows it holding fund assets.
    const counted = wallet.fundUntil === undefined || (ton ? ton.time : T) < wallet.fundUntil
    const row = { wallet: wallet.name, address: wallet.address, multisig: wallet.multisig, counted }
    if (ton === undefined) {
      row.GRAM = undefined
      for (const asset of ASSETS) {
        row[asset.symbol] = undefined
      }
    } else {
      row.GRAM = await nativeBalance(ton.number, wallet.address)
      for (const asset of ASSETS) {
        row[asset.symbol] = (await jettonBalance(ton.number, asset.master, wallet.address))?.raw
      }
    }
    perWallet.push(row)
  }
  for (const symbol of ['GRAM', ...ASSETS.map((asset) => asset.symbol)]) {
    holdings.set(
      symbol,
      perWallet.some((row) => row.counted && row[symbol] === undefined)
        ? undefined
        : perWallet.filter((row) => row.counted).reduce((sum, row) => sum + row[symbol], 0n),
    )
  }

  const ethRead = await readEthereum(eth)
  const baseRead = await readBase(base)
  const btcRead = await readBitcoin(btcBlock)
  holdings.set('BTC', btcRead && btcRead.reduce((sum, a) => sum + a.sats, 0n))
  holdings.set('aEthUSDC', ethRead.aEthUSDC)
  holdings.set('USDC', ethRead.USDC)
  holdings.set('ETH', ethRead.ETH)
  holdings.set('Base USDC', baseRead.USDC)
  holdings.set('Base ETH', baseRead.ETH)

  const priceOf = {
    USDT: 1.0,
    HPO: hpoPool?.usd,
    hGRAM: rate && prices.gram ? rate.rate * prices.gram.value : undefined,
    GRAM: prices.gram?.value,
    BTC: prices.btc?.value,
    aEthUSDC: 1.0,
    USDC: 1.0,
    ETH: prices.eth?.value,
    'Base USDC': 1.0,
    'Base ETH': prices.eth?.value,
  }

  const rows = ROWS.map(({ id, chain, decimals }) => {
    const raw = holdings.get(id)
    const unitPrice = priceOf[id]
    // Rounded to cents HERE, before the total is taken, so the published USD column adds up to the published
    // total exactly. Summing full precision and then rounding leaves the table off by a cent, and a table that
    // does not add up is the first thing a reader checks.
    const exact = raw === undefined || unitPrice === undefined ? undefined : asNumber(raw, decimals) * unitPrice
    return {
      id,
      symbol: id,
      chain,
      raw,
      decimals,
      amount: raw === undefined ? undefined : units(raw, decimals),
      price: unitPrice,
      usd: exact === undefined ? undefined : PEGGED.has(id) ? pegCents(raw, decimals) : round2(exact),
      hidden: HIDE_ZERO.has(id) && raw === 0n,
    }
  })

  const total = rows.every((row) => row.usd !== undefined)
    ? round2(rows.reduce((sum, row) => sum + row.usd, 0))
    : undefined
  for (const row of rows) {
    // Percentages come from the rounded values, to 2 decimals. They are printed as they come, even if the sum is not 100.00.
    row.pct = total === undefined || row.usd === undefined || total === 0 ? undefined : round2((row.usd / total) * 100)
  }

  // Values by custody, for the "outside multisig" limit.
  let byWallet
  if (rate !== undefined || ton !== undefined) {
    const legacy = perWallet.find((row) => !row.multisig)
    const parts = [
      ['GRAM', 9, priceOf.GRAM],
      ['USDT', 6, 1.0],
      ['HPO', 9, priceOf.HPO],
      ['hGRAM', 9, priceOf.hGRAM],
    ]
    byWallet = !legacy.counted
      ? { legacyUsd: 0, counted: false }
      : parts.every(([s, , p]) => legacy[s] !== undefined && p !== undefined)
        ? { legacyUsd: parts.reduce((sum, [s, d, p]) => sum + asNumber(legacy[s], d) * p, 0), counted: true }
        : undefined
  }
  const btcLegacy =
    btcRead && prices.btc
      ? {
          legacyUsd: btcRead
            .filter((a) => a.legacy)
            .reduce((sum, a) => sum + asNumber(a.sats, 8) * prices.btc.value, 0),
        }
      : undefined
  const ips = btcLegacy ? ipsSection(rows, byWallet, btcLegacy, ethRead.debtBase) : undefined

  // The same total with CoinGecko's HPO price, as the comparison line.
  const hpoRow = rows.find((row) => row.id === 'HPO')
  const totalCoingecko =
    total === undefined || hpoRow.raw === undefined || prices.hpo === undefined
      ? undefined
      : round2(total - hpoRow.usd + round2(asNumber(hpoRow.raw, 9) * prices.hpo.value))

  const blocks = { ton, ethereum: eth, base, bitcoin: btcBlock }
  const allBlocks = ton && eth && base && btcBlock
  const reproduce = allBlocks
    ? `node scripts/hipo-fund-snapshot.mjs ${at !== undefined ? `--at ${at}` : `--time ${iso(T)}`} --seqno ${ton.number} --eth-block ${eth.number} --base-block ${base.number} --btc-height ${btcBlock.number}`
    : undefined

  return {
    T,
    blocks,
    reproduce,
    rate,
    prices,
    hpoPool,
    totalCoingecko,
    perWallet,
    evm: { ethereum: ethRead, base: baseRead },
    btc: btcRead,
    rows,
    total,
    totalGram: total === undefined || prices.gram === undefined ? undefined : total / prices.gram.value,
    ips,
    hpoMarketCap,
    coverage: {
      ton: await coverageTon(),
      ethereum: await coverageEvm('eth.blockscout.com', Object.values(ETH_TOKENS)),
      base: await coverageEvm('base.blockscout.com', [BASE_USDC]),
      // A tx spending from several listed addresses is in each address's history: one entry per (txid, output).
      bitcoin: btcRead && [
        ...new Map(btcRead.flatMap((a) => a.outgoing).map((o) => [`${o.txid}:${o.index}`, o])).values(),
      ],
    },
  }
}

// ------------------------------------------------------------------------------------------------ render

function table(header, lines) {
  const widths = header.map((cell, index) => Math.max(cell.length, ...lines.map((line) => line[index].length)))
  const render = (cells) => '| ' + cells.map((cell, index) => cell.padEnd(widths[index])).join(' | ') + ' |'
  const rule = '| ' + widths.map((width) => '-'.repeat(width)).join(' | ') + ' |'
  return [render(header), rule, ...lines.map(render)].join('\n')
}

const shown = (snap) => snap.rows.filter((row) => !row.hidden)

function renderSnapshot(snap, label) {
  const out = []
  out.push(`### Portfolio Allocation (${label})`)
  out.push('')
  out.push(
    table(
      ['Asset', 'Chain', 'Amount', 'Allocation', 'Value (USD)'],
      shown(snap).map((row) => [row.symbol, row.chain, amount(row.amount), pct(row.pct), usd(row.usd)]),
    ),
  )
  out.push('')
  out.push(`Total: ${usd(snap.total)}`)
  out.push(`Total in GRAM: ${group(snap.totalGram, 2)} GRAM`)
  const pctSum = snap.total === undefined ? undefined : round2(shown(snap).reduce((sum, row) => sum + row.pct, 0))
  if (pctSum !== undefined && pctSum !== 100) {
    out.push(`Sum of the rounded percentages: ${group(pctSum, 2)}% (printed as it is)`)
  }
  out.push('')
  out.push('Per wallet (base units):')
  for (const row of snap.perWallet) {
    const cells = ['GRAM', ...ASSETS.map((asset) => asset.symbol)]
      .map((symbol) => `${symbol} ${row[symbol] === undefined ? 'UNAVAILABLE' : row[symbol].toString()}`)
      .join('  ')
    out.push(`  TON ${row.wallet}${row.counted ? '' : ' (transit wallet, not counted)'}: ${cells}`)
  }
  const e = snap.evm.ethereum
  const b = snap.evm.base
  const raw = (value) => (value === undefined ? 'UNAVAILABLE' : value.toString())
  out.push(
    `  Ethereum Safe ${SAFE}: aEthUSDC ${raw(e.aEthUSDC)}  USDC ${raw(e.USDC)}  ETH(wei) ${raw(e.ETH)}  Aave totalDebtBase ${raw(e.debtBase)}`,
  )
  out.push(`  Base Safe ${SAFE}: USDC ${raw(b.USDC)}  ETH(wei) ${raw(b.ETH)}`)
  if (snap.btc === undefined) {
    out.push('  Bitcoin: UNAVAILABLE')
  } else {
    for (const a of snap.btc) {
      if (!a.legacy || a.sats !== 0n) {
        out.push(`  Bitcoin ${a.address}: ${a.sats} sats`)
      }
    }
  }
  return out.join('\n')
}

function renderPublishedComparison(snap, label) {
  const bySymbol = new Map(snap.rows.map((row) => [row.symbol, row]))
  const prevBy = new Map(AUGUST_2026.rows.map((row) => [row.symbol, row]))
  const symbols = [...new Set([...shown(snap).map((row) => row.symbol), ...AUGUST_2026.rows.map((row) => row.symbol)])]
  const lines = symbols.map((symbol) => {
    const prev = prevBy.get(symbol)
    const now = bySymbol.get(symbol)
    return [
      symbol,
      prev ? group(prev.amount, 2) : '—',
      prev ? usd(prev.usd) : '—',
      prev ? pct(prev.pct) : '—',
      amount(now?.amount),
      usd(now?.usd),
      pct(now?.pct),
    ]
  })
  const delta = snap.total === undefined ? undefined : snap.total - AUGUST_2026.total
  const deltaPct = snap.total === undefined ? undefined : (snap.total / AUGUST_2026.total - 1) * 100
  const deltaCg = snap.totalCoingecko === undefined ? undefined : snap.totalCoingecko - AUGUST_2026.total
  const deltaCgPct = snap.totalCoingecko === undefined ? undefined : (snap.totalCoingecko / AUGUST_2026.total - 1) * 100
  const short = 'Aug'
  return [
    `### Comparison vs the ${AUGUST_2026.date} report (as published)`,
    '',
    table(
      ['Asset', `${short} amount`, `${short} USD`, `${short} %`, `${label} amount`, `${label} USD`, `${label} %`],
      lines,
    ),
    '',
    `Total: ${usd(AUGUST_2026.total)} → ${usd(snap.total)} = ${delta === undefined ? 'UNAVAILABLE' : (delta < 0 ? '-' : '+') + usd(Math.abs(delta))} (${deltaPct === undefined ? 'UNAVAILABLE' : (deltaPct < 0 ? '' : '+') + group(deltaPct, 2) + '%'})`,
    `Value on CoinGecko's HPO price only: ${usd(AUGUST_2026.total)} → ${usd(snap.totalCoingecko)} = ${deltaCg === undefined ? 'UNAVAILABLE' : (deltaCg < 0 ? '-' : '+') + usd(Math.abs(deltaCg))} (${deltaCgPct === undefined ? 'UNAVAILABLE' : (deltaCgPct < 0 ? '' : '+') + group(deltaCgPct, 2) + '%'})`,
  ].join('\n')
}

function renderOnChainComparison(snap, other, label, otherLabel) {
  const otherBy = new Map(other.rows.map((row) => [row.symbol, row]))
  return [
    `### On-chain comparison: ${otherLabel} → ${label}`,
    '',
    table(
      ['Asset', `${otherLabel} amount`, `${label} amount`, 'Change'],
      shown(snap).map((row) => {
        const prev = otherBy.get(row.symbol)
        const change =
          row.raw === undefined || prev?.raw === undefined
            ? 'UNAVAILABLE'
            : amount(units(row.raw - prev.raw, row.decimals))
        return [row.symbol, amount(prev?.amount), amount(row.amount), change]
      }),
    ),
  ].join('\n')
}

// Prints a share with 2 decimals, or 4 when 2 decimals would equal a threshold (so the printed number never
// contradicts a BREACH that was decided on the exact share).
// Enough decimals that the printed share never reads as exactly a threshold it is not: a status is decided on the
// exact share, so "30.00% <= 30% BREACH" must print as "30.0001%" (or more digits) instead.
function decimalsApart(value, thresholds) {
  for (const digits of [2, 4, 6, 8, 10, 12]) {
    if (!thresholds.some((t) => value !== t && Number(value.toFixed(digits)) === t)) {
      return digits
    }
  }
  return 12
}

function shareText(value, thresholds) {
  return group(value, decimalsApart(value, thresholds)) + '%'
}

function renderIps(snap) {
  const ips = snap.ips
  const out = ['### IPS limits (§6 target allocation, §7 concentration limits)', '']
  if (ips === undefined) {
    out.push('UNAVAILABLE — an input of the limits is missing. Do not publish.')
    return out.join('\n')
  }
  out.push('§6 sleeves, as a share of the non-HPO portfolio:', '')
  out.push(
    table(
      ['Sleeve', 'Share', 'Target', 'Band', 'Status'],
      ips.sleeves.map((s) => [s.name, shareText(s.pct, [s.lo, s.hi]), `${s.target}%`, `${s.lo}–${s.hi}%`, s.status]),
    ),
  )
  out.push('')
  out.push(`Of which deployed (aEthUSDC): ${pct(ips.deployed)} of the non-HPO portfolio.`)
  out.push(`HPO: ${pct(ips.hpo.pct)} of the fund against its 25% reference cap (§7 line below).`)
  out.push('')
  out.push('§7 limits, as a share of the whole fund (HPO included):', '')
  out.push(
    table(
      ['Limit', 'Value', 'Threshold', 'Status'],
      ips.limits.map((l) => [
        l.name + (l.note ? ` (${l.note})` : ''),
        l.name.startsWith('Leverage')
          ? l.value.toString()
          : l.usd !== undefined
            ? `${l.usd > 0 && round2(l.usd) === 0 ? '$' + l.usd.toPrecision(3) : usd(round2(l.usd))} (${group(l.value, Math.max(4, decimalsApart(l.value, [0])))}%)`
            : shareText(l.value, [l.limit]),
        `${l.op === '=' ? '=' : l.op === '<=' ? '≤' : '≥'} ${l.limit}${l.name.startsWith('Leverage') ? '' : '%'}`,
        l.status,
      ]),
    ),
  )
  return out.join('\n')
}

function renderHpoMarketCap(snap) {
  const m = snap.hpoMarketCap
  const hpoRow = snap.rows.find((row) => row.id === 'HPO')
  const hpoAmount = hpoRow?.raw === undefined ? undefined : asNumber(hpoRow.raw, hpoRow.decimals)
  const out = ['### HPO market cap (read at run time, not at T)', '', `Read at: ${iso(m.readAt)}`, '']
  const cell = (figures, f) => (figures === undefined ? 'UNAVAILABLE' : f(figures))
  const ofFund = (x) => (snap.total === undefined ? 'UNAVAILABLE' : pct((snap.total / x.marketCap) * 100))
  const ofSupply = (x) => (hpoAmount === undefined ? 'UNAVAILABLE' : pct((hpoAmount / x.circulating) * 100))
  out.push(
    table(
      ['Source', 'Market cap', 'Circulating supply', 'Price', 'Fund total / market cap', 'Fund HPO / circulating'],
      [
        ['Hipo', m.hipo],
        ['CoinGecko', m.coingecko],
      ].map(([name, f]) => [
        name,
        cell(f, (x) => usd(x.marketCap)),
        cell(f, (x) => group(x.circulating, 2)),
        cell(f, (x) => '$' + x.price.toPrecision(4)),
        cell(f, ofFund),
        cell(f, ofSupply),
      ]),
    ),
  )
  out.push('')
  out.push(
    "Hipo's figure is computed from the chain (hipo.finance/hpo); CoinGecko's circulating supply was reported at listing and is not updated.",
  )
  return out.join('\n')
}

function renderSources(snap) {
  const out = ['### Sources', '']
  const chainLabel = { ton: 'TON masterchain', ethereum: 'Ethereum', base: 'Base', bitcoin: 'Bitcoin' }
  for (const [key, label] of Object.entries(chainLabel)) {
    const b = snap.blocks[key]
    out.push(
      b === undefined
        ? `- ${label} block: UNAVAILABLE`
        : `- ${label} block: ${key === 'bitcoin' ? 'height' : key === 'ton' ? 'seqno' : 'number'} ${b.number}, hash ${b.hash}, time ${iso(b.time)}, lag ${b.lag} s to T (max ${b.maxLag} s)`,
    )
  }
  out.push(`- T: ${iso(snap.T)}`)
  out.push(
    `- hGRAM exchange rate: ${snap.rate === undefined ? 'UNAVAILABLE' : snap.rate.rate.toFixed(6)} GRAM/hGRAM` +
      (snap.rate === undefined
        ? ''
        : ` (totalCoins ${units(snap.rate.totalCoins, 9)} / totalTokens ${units(snap.rate.totalTokens, 9)})`),
  )
  for (const [key, label] of [
    ['gram', 'GRAM'],
    ['hpo', 'HPO'],
    ['btc', 'BTC'],
    ['eth', 'ETH'],
  ]) {
    const p = snap.prices[key]
    out.push(`- ${label}/USD: ${p === undefined ? 'UNAVAILABLE' : '$' + p.value + ' at ' + iso(p.at)} (CoinGecko)`)
  }
  out.push('- USDT/USD and USDC/USD: 1.0000 exactly (methodology, not fetched)')
  out.push('')
  out.push('Notes:')
  const pool = snap.hpoPool
  if (pool === undefined) {
    out.push("- HPO price from Hipo's pools: UNAVAILABLE")
  } else {
    const side = (name, s) => `${name}: HPO ${units(s.hpo, 9)}, hGRAM ${units(s.hgram, 9)} (${s.order})`
    out.push(`- HPO pool reads at TON seqno ${pool.seqno}:`)
    out.push(`  ${side('STON.fi v2 ' + STON_POOL, pool.ston)}`)
    out.push(`  ${side('DeDust ' + DEDUST_POOL, pool.dedust)}`)
    out.push(`  Merged: ${units(pool.hgramSum, 9)} hGRAM / ${units(pool.hpoSum, 9)} HPO = ${pool.ratio} hGRAM per HPO`)
    out.push(`  HPO price: $${pool.usd} = ratio x rate x GRAM/USD (used for the values above)`)
  }
  const cgHpo = snap.prices.hpo
  out.push(
    `- HPO price on CoinGecko: ${cgHpo === undefined ? 'UNAVAILABLE' : '$' + cgHpo.value} (comparison line only)`,
  )
  for (const row of snap.perWallet.filter((r) => !r.counted)) {
    const cells = ['GRAM', ...ASSETS.map((asset) => asset.symbol)]
      .map(
        (symbol) =>
          `${symbol} ${row[symbol] === undefined ? 'UNAVAILABLE' : units(row[symbol], symbol === 'USDT' ? 6 : 9)}`,
      )
      .join('  ')
    out.push(`- Transit wallet (not fund assets) ${row.address}: ${cells}`)
  }
  out.push('')
  out.push('Calls made:')
  for (const source of sources) {
    out.push(`  ${source.call}`)
    out.push(`    ${source.note}`)
  }
  out.push('')
  const c = snap.coverage
  out.push(
    c.ton === undefined
      ? 'TON coverage scan: not checked (tonapi and toncenter failed); verify holdings at tonviewer.com'
      : c.ton.list.length === 0
        ? c.ton.ignored > 0
          ? `TON coverage scan: no jettons outside the allowlist hold a non-zero balance, other than ${c.ton.ignored} known airdrop holdings left out (IGNORED_TON_JETTONS).`
          : 'TON coverage scan: no jettons outside the allowlist hold a non-zero balance.'
        : 'TON coverage scan — held but NOT valued (outside the allowlist):',
  )
  for (const entry of c.ton?.list ?? []) {
    out.push(`  ${entry.wallet}: ${entry.symbol} (${entry.master})`)
  }
  if (c.ton?.list.length > 0 && c.ton.ignored > 0) {
    out.push(`  (and ${c.ton.ignored} known airdrop holdings left out, IGNORED_TON_JETTONS)`)
  }
  for (const [key, label] of [
    ['ethereum', 'Ethereum'],
    ['base', 'Base'],
  ]) {
    const list = c[key]
    out.push(
      list === undefined
        ? `${label} coverage: not checked`
        : list.length === 0
          ? `${label} coverage scan: no ERC-20 outside the allowlist (Blockscout, current balances).`
          : `${label} coverage scan — held but NOT valued (outside the allowlist, Blockscout, current balances):`,
    )
    for (const entry of list ?? []) {
      out.push(`  ${entry.symbol} (${entry.address})`)
    }
  }
  if (c.bitcoin === undefined) {
    out.push('Bitcoin coverage scan: not checked')
  } else {
    const flagged = c.bitcoin.filter((o) => o.explained === undefined)
    const explained = c.bitcoin.filter((o) => o.explained !== undefined)
    out.push(
      flagged.length === 0
        ? 'Bitcoin coverage scan: no unexplained tx spending from a listed address pays an unlisted address.'
        : 'Bitcoin coverage scan — outputs of txs spending from a listed address to addresses not in BTC_ADDRESSES:',
    )
    for (const entry of flagged) {
      out.push(`  ${entry.txid} → ${entry.to}: ${entry.sats} sats`)
    }
    if (explained.length > 0) {
      out.push('Explained outputs to unlisted addresses:')
      for (const entry of explained) {
        out.push(`  ${entry.txid} → ${entry.to}: ${entry.sats} sats (${entry.explained})`)
      }
    }
    out.push('  A fresh receive address cannot be detected without the wallet xpub.')
  }
  out.push('')
  out.push(`Reproduce: ${snap.reproduce === undefined ? 'UNAVAILABLE' : snap.reproduce + (asJson ? ' --json' : '')}`)
  return out.join('\n')
}

function jsonSnapshot(snap, label) {
  const big = (value) => (value === undefined ? undefined : value.toString())
  const block = (b) =>
    b && {
      number: b.number,
      hash: b.hash,
      time: b.time,
      timeIso: iso(b.time),
      lag: b.lag,
      maxLag: b.maxLag,
    }
  return {
    label,
    T: snap.T,
    TIso: iso(snap.T),
    reproduce: snap.reproduce && snap.reproduce + (asJson ? ' --json' : ''),
    blocks: {
      ton: block(snap.blocks.ton),
      ethereum: block(snap.blocks.ethereum),
      base: block(snap.blocks.base),
      bitcoin: snap.blocks.bitcoin && {
        ...block(snap.blocks.bitcoin),
        tip: snap.blocks.bitcoin.tip,
        confirmations: snap.blocks.bitcoin.confirmations,
      },
    },
    hpoPrice: {
      hipoPools: snap.hpoPool && {
        seqno: snap.hpoPool.seqno,
        ston: {
          pool: STON_POOL,
          order: snap.hpoPool.ston.order,
          hpo: big(snap.hpoPool.ston.hpo),
          hgram: big(snap.hpoPool.ston.hgram),
        },
        dedust: {
          pool: DEDUST_POOL,
          order: snap.hpoPool.dedust.order,
          hpo: big(snap.hpoPool.dedust.hpo),
          hgram: big(snap.hpoPool.dedust.hgram),
        },
        hpoSum: big(snap.hpoPool.hpoSum),
        hgramSum: big(snap.hpoPool.hgramSum),
        hgramPerHpo: snap.hpoPool.ratio,
        usd: snap.hpoPool.usd,
      },
      coingeckoUsd: snap.prices.hpo?.value,
      totalOnCoingeckoHpo: snap.totalCoingecko,
    },
    rate: snap.rate && { ...snap.rate, totalCoins: big(snap.rate.totalCoins), totalTokens: big(snap.rate.totalTokens) },
    prices: Object.fromEntries(
      Object.entries(snap.prices).map(([key, p]) => [
        key,
        p && { value: p.value, sourceTime: p.at, sourceTimeIso: iso(p.at) },
      ]),
    ),
    wallets: {
      ton: snap.perWallet.map((row) => ({
        wallet: row.wallet,
        address: row.address,
        counted: row.counted,
        GRAM: big(row.GRAM),
        ...Object.fromEntries(ASSETS.map((asset) => [asset.symbol, big(row[asset.symbol])])),
      })),
      safe: {
        address: SAFE,
        ethereum: Object.fromEntries(Object.entries(snap.evm.ethereum).map(([k, v]) => [k, big(v)])),
        base: Object.fromEntries(Object.entries(snap.evm.base).map(([k, v]) => [k, big(v)])),
      },
      bitcoin: snap.btc && snap.btc.map((a) => ({ address: a.address, legacy: a.legacy, sats: big(a.sats) })),
    },
    rows: snap.rows.map((row) => ({ ...row, raw: big(row.raw) })),
    total: snap.total,
    totalGram: snap.totalGram,
    ips: snap.ips,
    hpoMarketCap: {
      readAt: snap.hpoMarketCap.readAt,
      readAtIso: iso(snap.hpoMarketCap.readAt),
      hipo: snap.hpoMarketCap.hipo ?? null,
      coingecko: snap.hpoMarketCap.coingecko ?? null,
    },
    coverage: {
      ton: snap.coverage.ton && snap.coverage.ton.list,
      tonIgnored: snap.coverage.ton && snap.coverage.ton.ignored,
      ethereum: snap.coverage.ethereum ?? 'not checked',
      base: snap.coverage.base ?? 'not checked',
      bitcoin: snap.coverage.bitcoin && snap.coverage.bitcoin.map((o) => ({ ...o, sats: big(o.sats) })),
    },
    sources,
  }
}

// ------------------------------------------------------------------------------------------------ main

const argv = process.argv.slice(2)
const flag = (name) => {
  const index = argv.indexOf(name)
  return index === -1 ? undefined : argv[index + 1]
}
const fail = (message) => {
  console.error(message)
  process.exit(1)
}
const at = flag('--at')
const time = flag('--time')
const compare = flag('--compare')
const asJson = argv.includes('--json')
const pins = {
  seqno: flag('--seqno'),
  ethBlock: flag('--eth-block'),
  baseBlock: flag('--base-block'),
  btcHeight: flag('--btc-height'),
}
for (const [name, value] of Object.entries(pins)) {
  if (value !== undefined && !/^\d+$/.test(value)) {
    fail(`Bad pin for ${name}: "${value}", expected a non-negative integer`)
  }
}
if (Object.values(pins).some((value) => value !== undefined) && at === undefined && time === undefined) {
  fail('A pin (--seqno, --eth-block, --base-block, --btc-height) requires --at or --time.')
}
if (at !== undefined && time !== undefined) {
  fail('Use --at or --time, not both.')
}

function parseT(atDate, isoTime) {
  if (isoTime !== undefined) {
    const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d+)?Z$/.exec(isoTime)
    const t = m ? Math.floor(Date.parse(isoTime) / 1000) : NaN
    // The date must round-trip: 2026-02-30T00:00:00Z would otherwise silently become 2 March.
    if (!Number.isFinite(t) || iso(t).slice(0, 19) !== m[1]) {
      fail(`Bad --time "${isoTime}", expected a real UTC time such as 2026-11-23T08:46:59Z`)
    }
    return t
  }
  if (atDate !== undefined) {
    const t = /^\d{4}-\d{2}-\d{2}$/.test(atDate) ? Math.floor(Date.parse(`${atDate}T12:00:00Z`) / 1000) : NaN
    if (!Number.isFinite(t) || iso(t).slice(0, 10) !== atDate) {
      fail(`Bad --at date "${atDate}", expected a real date as YYYY-MM-DD`)
    }
    return t
  }
  return Math.floor(Date.now() / 1000) - 7200
}

// The RPC endpoints must parse as http(s) URLs. Checked before any call, and the message never carries the value.
for (const chain of Object.values(CHAINS)) {
  const value = process.env[chain.env]
  if (value === undefined || value === '') {
    continue
  }
  let ok = false
  try {
    ok = ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    ok = false
  }
  if (!ok) {
    unavailable(`${chain.name} inputs`, `${chain.env} is not a valid http(s) URL`)
    console.error('\nRun is DEGRADED: at least one input was UNAVAILABLE. Do not publish these figures.')
    process.exit(1)
  }
}

const T = parseT(at, time)
if (T * 1000 > Date.now()) {
  fail(`T ${iso(T)} is in the future; there is no block to read.`)
}

const snap = await snapshot(T, pins)
const label = at ?? iso(T)

let other
if (compare !== undefined) {
  other = await snapshot(parseT(compare, undefined), {})
}

if (asJson) {
  console.log(JSON.stringify(jsonSnapshot(snap, label), null, 2))
} else {
  console.log(`## Hipo Fund snapshot — ${label}\n`)
  console.log(renderSnapshot(snap, `as of ${iso(T)}`))
  console.log('')
  console.log(renderPublishedComparison(snap, label))
  if (other !== undefined) {
    console.log('')
    console.log(renderOnChainComparison(snap, other, label, compare))
  }
  console.log('')
  console.log(renderIps(snap))
  console.log('')
  console.log(renderHpoMarketCap(snap))
  console.log('')
  console.log(renderSources(snap))
}

if (degraded) {
  console.error('\nRun is DEGRADED: at least one input was UNAVAILABLE. Do not publish these figures.')
  process.exit(1)
}
