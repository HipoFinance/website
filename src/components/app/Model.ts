import { navigate } from 'astro:transitions/client'
// Types only. @tonconnect/ui and its @tonconnect/sdk dependency are ~750 KB of source — a third
// of this island — and nothing needs them until a wallet is actually in play, so the module is
// fetched by loadTonConnect() below rather than statically imported. See the changelog entry for
// 2026-08-29 (app island code splitting).
import type {
  TonConnectUI,
  Locales as TonConnectLanguage,
  EmbeddedSendTransactionResponse,
  SendTransactionRequest,
  SendTransactionResponse,
  TonConnectUiOptions,
} from '@tonconnect/ui'
import { action, autorun, computed, makeObservable, observable, observableRef, runInAction, when } from 'mobx'
// Types only, like @tonconnect/ui above. Every value from these packages comes through
// ./chain.ts, which loadChain() fetches on demand — they are roughly two thirds of what the
// island used to ship eagerly. See the changelog entry for 2026-08-29.
import type { Address, OpenedContract, TonClient4 } from '@ton/ton'
import type { Treasury, TreasuryConfig, Wallet, WalletState } from '@hipo-finance/sdk'
import type { SeededDelta, StatsSeed } from '../../data/stats.ts'
import { track } from './analytics'
import { detectTmaMode, initTelegramChrome, telegramLanguageCode, tmaClass, type TmaMode } from './tma/telegram'
import { DEFAULT_LOCALE, LOCALES, isReleased } from '../../i18n/registry.mjs'
import { dirOf, langOf, localizedPath, matchLocale, stripLocale, type Locale } from '../../i18n/locale.ts'
import { makeT, type Catalog, type Params, type Translator } from '../../i18n/make-t.ts'
import * as fmt from '../../i18n/format.ts'
// The English app catalog, bundled as the compile-time fallback (spec §D); other locales arrive through
// the #i18n-app JSON tag that AppLayout inlines into the static shell.
import enApp from '../../i18n/en/app.json'
import { clubBuilt } from '../../data/club-flag.mjs'

export type ActivePage = 'stake' | 'reward' | 'club' | 'stats' | 'defi' | 'hpo' | 'borrowers'

// The Club's four tabs (specs/club-website.md §1); the Leaderboard is a section of Overview.
export type ClubTab = 'overview' | 'rewards' | 'friends' | 'community'

// Whether this build has the Club (src/data/club-flag.mjs): its routes, and the Club nav item in place
// of Rewards. False until the launch commit, so the live site keeps today's Rewards page.
export const CLUB_ON = clubBuilt()

type ActiveTab = 'stake' | 'unstake'

export type StatsRange = '24h' | '7d' | '30d' | '90d' | '1y'

type UnstakeOption = 'best' | 'instant'

// What `send` handed to `waitForCompletion`, so the confirmation event can name the amount and the
// kind after the fact — by then `clearAmount` has run and `unstakeOption` may have been changed.
type PendingTx = { kind: 'stake' | 'unstake'; amountGram: number; unstakeType?: UnstakeOption }

// 'timeout': the validUntil window passed with the chain answering and the transaction never
// appearing. 'unreachable': we could not read the chain at all, which says nothing either way —
// keeping them apart matters, because telling someone their transaction did not happen when it did
// is the worst thing this screen can say.
// How a request that came back actually ended. 'done' is value in hand — hGRAM minted, or GRAM
// paid out. 'queued' is accepted and settling with the round, which is what the Full unstake
// option asks for and therefore the ordinary outcome, not an edge case. 'rejected' is the instant
// unstake rolling back for want of liquidity, and 'bounced' is the receiving contract refusing the
// message outright: both mean nothing moved, and they are kept apart because only one of them can
// honestly blame liquidity.
type TxOutcome = 'done' | 'queued' | 'rejected' | 'bounced'

// 'timeout': the validUntil window passed with the chain answering and the transaction never
// appearing. 'unreachable': we could not read the chain at all, which says nothing either way —
// keeping them apart matters, because telling someone their transaction did not happen when it did
// is the worst thing this screen can say.
type WaitForTransaction = 'no' | 'signed' | 'sent' | 'timeout' | 'unreachable' | TxOutcome

// The ops the protocol sends back to the visitor's own wallet address, from
// contract/contracts/imports/constants.fc. The wait used to skip straight past this field and
// match on query_id alone, which meant every one of them was announced as a success.
const opTransferNotification = 0x7362d09c // hGRAM minted and credited
const opWithdrawalNotification = 0xf0fa223b // GRAM paid out
const opOwnershipAssigned = 0x05138d91 // a bill — one nanoton, and a promise for settlement
const opGasExcess = 0xd53276db // change; on an unstake, the instant rollback

// Which claim wins when a single batch carries more than one of them. Value in hand beats a
// promise, and a promise beats a rollback — never the other way round.
const outcomeRank: Record<TxOutcome, number> = { done: 4, queued: 3, rejected: 2, bounced: 1 }
const strongerOutcome = (a: TxOutcome | undefined, b: TxOutcome | undefined) => {
  if (a == null) {
    return b
  }
  if (b == null) {
    return a
  }
  return outcomeRank[b] > outcomeRank[a] ? b : a
}

type AmountAlert = 'none' | 'stake-max' | 'unstake-max' | 'instant-unstake-max'

type WalletRewardsFetchState = 'init' | 'loading' | 'error' | 'done'

interface WalletRewards {
  clubLevel: number
  rewardCoefficients: number[]
  htonHpoRewardRate: number
  hpoSumRewards: number
  htonSumRewards: number
  stakeSumRewards?: number
  stakeRewardsSince?: Date
  htonTotalRewards?: number
  earnedRewards: EarnedReward[]
  season?: { number: number; start: Date; end?: Date }
  penaltyActive?: boolean
  claimedThisSeason?: boolean
  claims?: Claim[]
}

interface Claim {
  reference: string
  // The member's on-chain claim time (`claim_time`) when the server recorded it, else the time the
  // server handled the claim (`request_time`). Undefined when neither parsed: shown as unknown,
  // never in a season.
  time?: Date
  // Token units as JSON numbers, like the record the server stores: `sent` in HPO, `fee` in GRAM.
  sent: number
  fee: number
  txHash: string
}

// The season rule on the server dates a claim by `claim_time` when present, else `request_time`;
// the same choice here keeps "claimed on" and the season check in step with the backend.
function claimTime(claim: any): Date | undefined {
  for (const raw of [claim.claim_time, claim.request_time]) {
    const date = unixDate(raw)
    if (date != null) {
      return date
    }
  }
  return undefined
}

// A unix second from the wire as a Date, or undefined when it is not a positive number or is
// beyond the Date range (an Invalid Date would throw in formatDate at render time).
function unixDate(raw: any): Date | undefined {
  if (!Number.isFinite(+raw) || +raw <= 0) {
    return undefined
  }
  const date = new Date(+raw * 1_000)
  return Number.isFinite(date.getTime()) ? date : undefined
}

// The season block, kept only when its number is finite and its start is a valid date. A missing `end` means the
// season is open (its end is not set yet); an `end` that is present but invalid drops the block.
function parseSeason(season: any): { number: number; start: Date; end?: Date } | undefined {
  if (season == null || !Number.isFinite(+season.number)) {
    return undefined
  }
  const start = unixDate(season.start)
  if (start == null) {
    return undefined
  }
  if (season.end == null) {
    return { number: +season.number, start }
  }
  const end = unixDate(season.end)
  return end != null ? { number: +season.number, start, end } : undefined
}

interface EarnedReward {
  roundSince: Date
  time: Date
  stakeReward: number
  tonReward: number
  hpoReward: number
}

// Every field is optional on purpose — a missing market figure must degrade to a placeholder,
// never reject the response and blank the holders count with it.
interface HipoGaugeMarket {
  current_price?: { usd?: number }
  market_cap?: { usd?: number }
  total_volume?: { usd?: number }
  total_supply?: number
  circulating_supply?: number
  price_change_percentage_24h?: number
}

interface HipoGaugeToken {
  holders_count?: number
  market?: HipoGaugeMarket
}

interface HipoGaugeTreasury {
  current_tvl?: number
  current_apy?: number
  // A plain percentage number (0 for 0%), like current_apy — not the contract's /65535 ratio.
  protocol_fee?: number
}

// Wire shape of https://gauge.hipo.finance/data. This is the only place the pre-rename names
// appear: the endpoint still calls GRAM `ton` and hGRAM `hton`. toHipoGauge maps them so no
// other code has to know that.
interface HipoGaugeResponse {
  treasury?: HipoGaugeTreasury
  ton?: HipoGaugeToken
  hton?: HipoGaugeToken
  hpo?: HipoGaugeToken
}

interface HipoGauge {
  treasury?: HipoGaugeTreasury
  gram?: HipoGaugeToken
  hgram?: HipoGaugeToken
  hpo?: HipoGaugeToken
}

function toHipoGauge(response: HipoGaugeResponse): HipoGauge {
  return {
    treasury: response.treasury,
    gram: response.ton,
    hgram: response.hton,
    hpo: response.hpo,
  }
}

const updateHipoGaugeDelay = 5 * 60 * 1000
const retryHipoGaugeDelay = 5 * 1000
const retryWalletRewardsDelay = 5 * 1000
// 10s, not the 30s this was until 2026-09-03: balances and the rate felt stale, and a multisig
// order in particular lands whenever its last signature does, with no waitForCompletion watching
// for it. Not lower, for two reasons. The gateway allows 120 r/m per IP (rate=120r/m in the nginx
// repo's nginx.conf) and each tick fans out ~5-6 reads, which limit_req counts before the cache —
// so 10s is ~36 r/m and survives a second tab, where 5s would put two tabs over the limit and fail
// them over to the public endpoint. Block time is not the constraint — TON produces blocks in about
// 400ms, far below any poll we would run (hence waitForCompletionDelay below) — but /block/latest
// carries a 1-5s micro-cache upstream, so a sub-5s poll would partly re-read what it just got.
// Changing this means re-checking that headroom, and the comment in the nginx repo citing it.
const updateLastBlockDelay = 10 * 1000
// The cadence of the Stats, Rewards and Club pages. Most of Stats is gauge data on a 5 minute refresh
// and chart data on 300s, but two figures come off the block poller — statsRateFormatted, which has no
// gauge equivalent at all, and protocolFee. Rewards and Club show the hGRAM balance and the treasury
// rate, nothing that moves second to second. Matching the gauge means the pages move as one.
const updateLastBlockStatsDelay = 5 * 60 * 1000
const retryDelay = 3 * 1000

// A read that fails is retried on a fixed 1s gap, 30 times — half a minute for a hiccup to clear.
// Not to be confused with retryDelay above, which is how long a *whole* failed read waits before
// being scheduled again. Until 2026-08-25 the gap here was zero (`setTimeout(attempt)` with no
// delay), so all attempts burned within milliseconds of each other: any brief network failure
// during waitForCompletion exhausted them at once and told the user "Cannot find your transaction"
// seconds after a stake that had in fact landed on-chain.
// TON's validation round, and so Hipo's HPO reward interval. Duplicated from src/data/club.ts
// rather than imported, to keep this client island free of a build-time data module. The treasury
// used to publish this and no longer does -- its window_duration now spans two settlement releases
// -- so if rounds change length again, both copies need get_times. See roundsPerYear below.
const ROUND_SECONDS = 65536
const retryAttemptDelay = 1000
const retryAttempts = 30
// Block time is not what bounds this loop — the read endpoint's own ~1s cache is, so polling
// faster than that returns the same answer and only spends the gateway's rate limit. Measured
// 2026-09-10: at 250ms the wait loop ran at ~4.7 req/s against a 120r/m allowance and started
// drawing 429s on any wait longer than ~25s.
const waitForCompletionDelay = 1000
// How often send() looks for its own transaction on chain while the wallet has not answered yet.
// Slower than waitForCompletionDelay: this runs for every request, mostly in parallel with a
// wallet reply that arrives first anyway, and the gateway allows 120 reads a minute per IP.
const watchForSentDelay = 5 * 1000
const txValidUntil = 5 * 60
// How long a send waits for the wallet before offering a reconnect: a wallet that dropped the
// session never answers, and txValidUntil would otherwise keep the visitor waiting five minutes.
const walletNoAnswerDelay = 45
// What guardSession resolves with when send()'s chain watch finds the transaction before the wallet answers.
const LANDED: unique symbol = Symbol('landed')
// How long connectAndStake waits for onStatusChange to publish the freshly connected account
// before it starts reading the chain. The connection is already established by then, so this is
// a handful of microtasks in practice, never the full second.
const waitForAddressTimeout = 5000
// And how long it then waits for the first account read of that address, which is what settles
// whether the account is a multisig. Bounded so a slow endpoint falls through to the normal
// on-chain wait rather than stalling the dialog.
const waitForAccountTimeout = 15000

// Reads go to Hipo's own v4 gateway first and fall back to the public one automatically; see
// specs/ton-v4-read-endpoint.md. CORS on the primary is production-origin-only, so a localhost dev
// browser fails over to the public endpoint on its own, with no configuration.
const primaryEndpoint = 'https://v4.hipo.finance'
const fallbackEndpoint = 'https://mainnet-v4.tonhubapi.com'

// Forces one endpoint and disables failover, for testing a single endpoint through a tunnel or a
// mock: PUBLIC_TON_V4_ENDPOINT=http://localhost:3000 npm run dev
const forcedEndpoint = import.meta.env.PUBLIC_TON_V4_ENDPOINT as string | undefined

const tonClientTimeout = 5 * 1000
const endpointFailureThreshold = 3
const endpointProbeDelay = 60 * 1000

// A desynced liteserver keeps answering 200 with an old block, which no amount of retrying fixes,
// so a stale last block counts as the endpoint being down.
const staleBlockAge = 10 * 60 * 1000

// Tells the page that the app has its first figures: the first chain read is in, or the page reads nothing
// from the chain. Google Analytics (Analytics.astro) and the viewport prefetch (prefetch-when-settled.ts)
// wait for it on app pages, so that neither takes bandwidth from the app's own files and reads on a slow
// phone (specs/faster-app-page-loads.md). Fired once per page load; ClientRouter swaps keep the flag.
function signalAppReady() {
  const w = window as Window & { __hipoAppReady?: boolean }
  if (w.__hipoAppReady) return
  w.__hipoAppReady = true
  window.dispatchEvent(new Event('hipo:app-ready'))
}

// Both unset, or both set to the same account.
function sameAddress(a: Address | undefined, b: Address | undefined): boolean {
  return a == null ? b == null : b != null && a.equals(b)
}

function isStaleBlock(now: number): boolean {
  return Date.now() - now * 1000 > staleBlockAge
}

// Thrown when the wallet never answers a transaction request within its validUntil window,
// which happens when the wallet has silently dropped this dapp's session (e.g. after the
// same wallet connected to Hipo from another device or browser).
class StaleSessionError extends Error {}

// The "Transaction cost" line: what a stake or unstake really costs the user — the 0.1 GRAM gas
// prepayment minus what comes back, plus their wallet's own fees. Measured on mainnet 2026-11-09…14
// over the dApp-shaped flows: stake median 0.0025 GRAM (p90 0.0032, n=120); unstake Instant median
// 0.0035 (n=30), Full median 0.0073 (p90 0.0077, n=24, request plus its later payout). Rounded up past
// the p90 so the page rarely shows less than people pay; one unstake figure for both options, the
// larger (Full). Display only — the prepayment actually attached is the SDK's feeStake/feeUnstake.
const averageStakeFee = 4000000n
const averageUnstakeFee = 8000000n

// multisig-contract-v2 code hashes (base64, as returned by TonClient4), computed from the
// v2.0 build artifact; the same hash is registered as the multisig interface in tonkeeper/tongo
const multisigCodeHashes = ['09FNqaYn8Ow1MzQYKXYq+SuVQLIb8DZl+sCcK0bqu6w=']

// What the guidance dialog was opened with. The multisig user copies these values into an order that
// is signed minutes or days later, so they are frozen when the dialog opens rather than read live:
// a payload that changes after it was copied is a silent wrong-amount bug, and there is no wallet
// dialog here to catch it.
interface MultisigSnapshot {
  isStake: boolean
  // What the message carries (sendAmountInNano): GRAM for a stake, hGRAM for an unstake.
  amountInNano?: bigint
  unstakeOption: UnstakeOption
  queryId: bigint
}

const defaultActivePage: ActivePage = 'stake'
const defaultActiveTab: ActiveTab = 'stake'
const defaultStatsRange: StatsRange = '30d'

interface Route {
  path: string
  activePage: ActivePage
  activeTab?: ActiveTab
  clubTab?: ClubTab
}

// location.pathname is the single source of truth for app navigation. The island is mounted on
// these pages only (on /hpo/ it renders the header alone), so an unknown pathname keeps the defaults
// instead of guessing.
const routes: Route[] = [
  { path: '/stake/', activePage: 'stake', activeTab: 'stake' },
  { path: '/unstake/', activePage: 'stake', activeTab: 'unstake' },
  { path: '/rewards/', activePage: 'reward' },
  { path: '/stats/', activePage: 'stats' },
  { path: '/defi/', activePage: 'defi' },
  { path: '/hpo/', activePage: 'hpo' },
  { path: '/borrowing/', activePage: 'borrowers' },
  ...(CLUB_ON
    ? ([
        { path: '/club/', activePage: 'club', clubTab: 'overview' },
        { path: '/club/rewards/', activePage: 'club', clubTab: 'rewards' },
        { path: '/club/friends/', activePage: 'club', clubTab: 'friends' },
        { path: '/club/community/', activePage: 'club', clubTab: 'community' },
      ] satisfies Route[])
    : []),
]

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') + '/'
}

// Routes are matched with the locale prefix stripped (`/fa/stake/` → `/stake/`); navigateToPath adds
// the current locale back (spec §D).
function routeForPathname(pathname: string): Route | undefined {
  const path = normalizePath(stripLocale(pathname).path)
  return routes.find((route) => route.path === path)
}

// Whether a same-site path is an app page, which the Mini App can show (TmaApp's link handling).
export function isAppPath(pathname: string): boolean {
  return routeForPathname(pathname) != null
}

// A route without an activeTab keeps whichever tab is current, so returning to the stake page
// lands on the tab the user left it on, as the old #/tab= fragment did.
function routeForState(activePage: ActivePage, activeTab: ActiveTab, clubTab: ClubTab = 'overview'): Route {
  return (
    routes.find(
      (route) =>
        route.activePage === activePage &&
        (route.activeTab ?? activeTab) === activeTab &&
        (route.clubTab ?? clubTab) === clubTab,
    ) ?? routes[0]
  )
}

type ChainModule = typeof import('./chain')

// Resolved once the chain layer has been fetched. Reads below are either inside a path that
// awaited loadChain() or guarded by `isChainReady` / a state field that only exists after the
// load, so the non-null assertions are safe; `isChainReady` is the observable that makes MobX
// recompute the guarded getters when the module lands.
let chain: ChainModule | undefined
let chainPending: Promise<ChainModule> | undefined

function loadChain(): Promise<ChainModule> {
  chainPending ??= import('./chain').then((module) => {
    chain = module
    return module
  })
  return chainPending
}

type TonConnectModule = typeof import('@tonconnect/ui')

// Resolved once the wallet layer has been fetched; every use below is either inside a path that
// awaited loadTonConnect() or guarded by `tonConnectUI != null`, which implies the same.
let tonConnect: TonConnectModule | undefined
let tonConnectPending: Promise<TonConnectModule> | undefined

function loadTonConnect(): Promise<TonConnectModule> {
  tonConnectPending ??= import('@tonconnect/ui').then((module) => {
    tonConnect = module
    return module
  })
  return tonConnectPending
}

// The key @tonconnect/sdk keeps a restored bridge session under (verified against the installed
// package). Its presence is the cheap synchronous answer to "will this visitor's wallet come
// back?", which decides whether the wallet layer is fetched on load or left until they ask for
// it. Safari's private mode falls back to in-memory storage, where there is no stored session to
// restore anyway, so the miss is correct. Any throw (storage disabled) means the same: defer.
const tonConnectSessionKey = 'ton-connect-storage_bridge-connection'

function hasStoredWalletSession(): boolean {
  try {
    return window.localStorage.getItem(tonConnectSessionKey) != null
  } catch {
    return false
  }
}

// Thrown in place of TonConnect's own WalletNotConnectedError when there is no wallet layer yet to
// throw it; isNotConnectedError treats the two alike.
class NotConnectedError extends Error {}

function isNotConnectedError(e: unknown): boolean {
  return e instanceof NotConnectedError || (tonConnect != null && e instanceof tonConnect.WalletNotConnectedError)
}

// TonConnect's UI takes one fixed theme, so the site's `prefers-color-scheme` rule is translated
// into THEME.DARK / THEME.LIGHT here and kept in sync by Model.syncTonConnectTheme. matchMedia is
// guarded because this module is also imported in environments without it.
const tonConnectThemeQuery = () =>
  typeof window === 'undefined' || typeof window.matchMedia !== 'function'
    ? undefined
    : window.matchMedia('(prefers-color-scheme: light)')

const preferredTonConnectTheme = (module: TonConnectModule) =>
  tonConnectThemeQuery()?.matches === true ? module.THEME.LIGHT : module.THEME.DARK

// TonConnect's own connect-button widget is no longer rendered: the header draws a custom
// button from Model state instead (see Header.tsx), driven by openModal()/disconnect(). So no
// `buttonRootId` is passed to TonConnectUI and there is no #ton-connect-button root anymore.
//
// The widget root still is rendered by the island (App.tsx) so that TonConnect's own DOM lives
// inside the persisted element. Left to itself TonConnect appends div#tc-widget-root to
// document.body, which the ClientRouter replaces wholesale on every navigation, taking the
// wallet and transaction modals with it.
const tonConnectWidgetRootId = 'ton-connect-widget-root'

// How long the startup restore of a stored wallet session may hold the Connect buttons on
// "Connecting…" (see loadWallet). In Chromium it takes about two seconds.
const restoreTimeout = 8000

// How long a Connect press may go without TonConnect's window opening before the app says the wallet
// service can't be reached (walletPickerStuck). The window waits for the wallet list, and the
// list's host hangs on some filtered networks.
const walletPickerTimeout = 10000

// Resolves once the island has painted the given element. Replaces the old initTonConnect
// setTimeout self-poll, with the same 10 ms cadence.
function waitForElement(id: string): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (document.getElementById(id) != null) {
        resolve()
      } else {
        setTimeout(check, 10)
      }
    }
    check()
  })
}

// TonConnect UI has no public way to close its "Confirm the transaction" modal. Its close
// button calls setAction(null), which aborts the pending request (sendTransaction rejects with
// "Transaction was not sent") and raises TonConnect's "error" action, but its toasts render only
// inside TonConnect's own connect button, which this site does not mount, so nothing shows.
// Re-verify when bumping @tonconnect/ui. Tested in a browser with a wallet that never replies,
// against 5.0.1 on 2026-11-28 and 6.2.2 on 2026-12-27: the modal closed and sendTransaction
// rejected with "Transaction was not sent".
function closeTonConnectActionModal(): boolean {
  const button = document.querySelector<HTMLElement>('[data-tc-actions-modal-container] [data-tc-icon-button]')
  button?.click()
  return button != null
}

// Marks <html> while the Telegram locale override rewrites its lang/dir (see Model.syncLocale and
// keepRuntimeStyles below).
const localeOverrideAttribute = 'data-locale-override'

// Same problem one level up: TonConnect injects its stylesheet into <head> at runtime (goober), and
// since 6.0 also a data-tc-fonts stylesheet with its font faces, which it adds only once. The
// ClientRouter drops every head element the incoming document does not also carry.
// Handing those styles to the incoming document keeps them, node identity included, so goober
// keeps writing to a live stylesheet.
function keepRuntimeStyles(event: Event) {
  const newDocument = (event as Event & { newDocument?: Document }).newDocument
  if (newDocument == null) {
    return
  }
  document.head.querySelectorAll('style#_goober, style[data-tc-fonts]').forEach((style) => {
    newDocument.head.appendChild(style)
  })

  // TonConnect also mounts Solid portals (notification toasts, and — when its own connect
  // button widget is rendered — the connected-address dropdown) directly under document.body,
  // outside the widget root above, so the swap would orphan them. Adopt them into the incoming
  // body, node identity intact, to keep their reactivity working.
  //
  // Since the button widget was replaced by the header's own button, the dropdown portal is not
  // expected to appear at all; the selector is kept because matching nothing costs nothing,
  // while dropping it would silently orphan the portal if TonConnect ever reintroduces one.
  // The toast selector is load-bearing and must stay: toasts still portal to document.body.
  Array.from(document.body.children).forEach((el) => {
    if (el.tagName === 'DIV' && el.querySelector('[data-tc-dropdown-container], [data-tc-list-notifications]')) {
      newDocument.body.appendChild(el)
    }
  })

  // Carry TonConnect's input-modality marker onto the incoming body so its focus-ring
  // suppression (body.tc-using-mouse) holds across the swap itself.
  if (document.body.classList.contains('tc-using-mouse')) {
    newDocument.body.classList.add('tc-using-mouse')
  }

  // Same idea for the Telegram Mini App marker, one level up: the swap copies <html>'s attributes
  // from the incoming document wholesale, so writing the class there — rather than re-adding it
  // afterwards — is what keeps the static shell hidden without a flash mid-navigation.
  if (document.documentElement.classList.contains(tmaClass)) {
    newDocument.documentElement.classList.add(tmaClass)
  }

  // And for the Telegram locale override (Model.syncLocale): while it is active the live <html lang dir>
  // differ from what the (English) static page declares, and the swap would reset them to the incoming
  // document's — one frame of the wrong face and LTR before syncLocale re-applies them. Copy them across first,
  // marker included; only onto another default-locale page, since a page whose URL carries a locale
  // declares its own (correct) attributes and is not overridden.
  if (
    document.documentElement.hasAttribute(localeOverrideAttribute) &&
    localeOfLang(newDocument.documentElement.lang) === DEFAULT_LOCALE
  ) {
    newDocument.documentElement.setAttribute(localeOverrideAttribute, '')
    newDocument.documentElement.lang = document.documentElement.lang
    newDocument.documentElement.dir = document.documentElement.dir
  }

  // TonConnect's portal cleanup captured the body it originally mounted into and will call
  // removeChild on it (e.g. on disconnect) even though the portal now lives elsewhere. The old
  // body is abandoned after the swap, so make its removeChild forgiving instead of throwing.
  const oldBody = document.body
  const removeChild = oldBody.removeChild.bind(oldBody)
  oldBody.removeChild = (<T extends Node>(node: T): T => {
    try {
      return removeChild(node) as T
    } catch {
      node.parentNode?.removeChild(node)
      return node
    }
  }) as typeof oldBody.removeChild
}

// TonConnect suppresses its focus ring for mouse users by toggling 'tc-using-mouse' on the
// body (its own :focus-visible stand-in), but it binds those listeners to the body element
// that existed when it initialized — the ClientRouter replaces the body, so the tracking dies
// after the first navigation and every click paints the ring. Mirror the same toggling at the
// document level, which is never swapped. Still needed after the connect button was replaced:
// the wallet modal and the notification toasts are TonConnect's own UI and use the same rule.
function trackInputModality(event: Event) {
  if (event.type === 'mousedown') {
    document.body.classList.add('tc-using-mouse')
  } else if ((event as KeyboardEvent).key === 'Tab') {
    document.body.classList.remove('tc-using-mouse')
  }
}

// i18n (spec §D). The page locale is whatever <html lang> says — server-rendered by every layout from
// the registry, and copied onto the live document by the ClientRouter on each swap. Matches either the
// registry key or its BCP-47 tag, case-insensitively; anything else is English.
function localeOfLang(lang: string): Locale {
  lang = lang.toLowerCase()
  for (const key of Object.keys(LOCALES) as Locale[]) {
    if (key === lang || LOCALES[key].lang.toLowerCase() === lang) {
      return key
    }
  }
  return DEFAULT_LOCALE
}

// The locale the current page declares. While the Telegram override marker is set (syncLocale), the
// live lang/dir are the override's, not the page's — and the override only ever rewrites
// default-locale pages, so the declared locale is the default.
function readDocumentLocale(): Locale {
  if (typeof document === 'undefined') {
    return DEFAULT_LOCALE
  }
  if (document.documentElement.hasAttribute(localeOverrideAttribute)) {
    return DEFAULT_LOCALE
  }
  return localeOfLang(document.documentElement.lang)
}

// AppLayout inlines the locale's merged app catalog as <script type="application/json" id="i18n-app">
// (omitted for English, whose catalog is the bundled enApp). Read as text first so syncLocale can tell
// an unchanged catalog apart without re-parsing it on every swap.
const inlineCatalogId = 'i18n-app'
const emptyCatalog: Catalog = Object.freeze({})

// The gauge payload AppLayout bakes into the page (see src/data/gauge.ts). Reading it at
// construction is what lets the island's FIRST paint carry the same APY, staked and holder figures
// as the static shell it replaces — without it the island would mount showing dashes and then fill
// them in a moment later, which is a worse flash than the one the shell was added to remove.
// loadHipoGauge() still runs and takes over with fresher numbers.
const inlineGaugeId = 'gauge-data'

function readInlineGauge(): HipoGaugeResponse | undefined {
  if (typeof document === 'undefined') {
    return undefined
  }
  const text = document.getElementById(inlineGaugeId)?.textContent ?? ''
  if (text.trim() === '') {
    return undefined
  }
  try {
    const parsed: unknown = JSON.parse(text)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as HipoGaugeResponse)
      : undefined
  } catch {
    return undefined
  }
}

// Read once: the Model is constructed once per island and persists across ClientRouter swaps, and
// loadHipoGauge() owns every value from then on.
const inlineGauge = readInlineGauge()

// The Stats page's other build-time seed (src/data/stats.ts): the hGRAM/GRAM rate and the three
// "over 1M" deltas, none of which the gauge carries. Emitted on /stats/ only, so this is
// undefined everywhere else — and by the time a visitor navigates to /stats/ from another page,
// ChartsStore has the real history anyway.
const inlineStatsId = 'stats-data'

function readInlineStats(): StatsSeed | undefined {
  if (typeof document === 'undefined') {
    return undefined
  }
  const text = document.getElementById(inlineStatsId)?.textContent ?? ''
  if (text.trim() === '') {
    return undefined
  }
  try {
    const parsed: unknown = JSON.parse(text)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as StatsSeed) : undefined
  } catch {
    return undefined
  }
}

const inlineStats = readInlineStats()

function readInlineCatalogText(): string {
  if (typeof document === 'undefined') {
    return ''
  }
  return document.getElementById(inlineCatalogId)?.textContent ?? ''
}

function parseCatalog(text: string): Catalog {
  if (text.trim() === '') {
    return emptyCatalog
  }
  try {
    const parsed: unknown = JSON.parse(text)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Catalog) : emptyCatalog
  } catch {
    return emptyCatalog
  }
}

// TonConnect's UI speaks 'en' and 'ru' only; the registry's `tonconnect` column picks one per locale.
function tonConnectLanguage(locale: Locale): TonConnectLanguage {
  return LOCALES[locale].tonconnect === 'ru' ? 'ru' : 'en'
}

// Passed both at construction and with every language change: TonConnect's `uiOptions` setter merges
// `language` into its state but assigns `actionsConfiguration` wholesale (see `set uiOptions` in
// @tonconnect/ui), so leaving it out there would drop the Telegram return URL.
const tonConnectActionsConfiguration: NonNullable<TonConnectUiOptions['actionsConfiguration']> = {
  twaReturnUrl: 'https://t.me/HipoFinanceBot',
}

// What parseNumberInput emits and toNano may see: digits, at most one '.', digits ("12", "12.", "0.5").
const canonicalAmount = /^[0-9]+(\.[0-9]*)?$/

// A GRAM figure the visitor may type back into the field (the instant limit, the balance in GRAM),
// cut to the two decimals formatNano shows. Truncated, never rounded up: a figure shown a hair above
// the real limit would trip "Not enough hGRAM" or the liquidity alert when typed back.
const truncToShown = (nano: bigint): bigint => nano - (nano % 10_000_000n)

export class Model {
  initialized = false
  loading = false

  // observed state
  tonClient?: TonClient4
  address?: Address
  tonBalance?: bigint
  treasury?: OpenedContract<Treasury>
  treasuryState?: TreasuryConfig
  maxBurnableTokens?: bigint
  // The treasury's get_pending_take, read with treasuryState from the same block: the owing rounds'
  // reward, net of the governance fee, that a deposit's price counts (see depositTokensFor).
  pendingTake?: bigint
  walletAddress?: Address
  wallet?: OpenedContract<Wallet>
  walletState?: WalletState
  // Read from the URL at once, not only in init(): the island's first render comes before init()
  // (a passive effect, after the first paint), and with the default it would paint one frame of the
  // stake form above the HPO page's static content. applyPathState refines it.
  activePage: ActivePage = routeForPathname(window.location.pathname)?.activePage ?? defaultActivePage
  activeTab: ActiveTab = defaultActiveTab
  clubTab: ClubTab = 'overview'
  statsRange: StatsRange = defaultStatsRange
  // The amount input (spec §E). `amountRaw` is the text exactly as typed — the controlled input's value —
  // `amount` its canonical ASCII reading ("1234.5"; '' when the field is empty or unparseable) and
  // `amountInvalid` whether non-empty text failed to parse. Only setAmountToMax and a locale switch
  // rewrite amountRaw (from `amount`, via formatInput): rewriting it on every keystroke would turn a
  // half-typed thousands group into a decimal — see setAmount.
  amountRaw = ''
  amount = ''
  amountInvalid = false
  // The Max snapshot (specs/unstake-amount-in-gram.md). The unstake field is GRAM, but Max has to burn
  // the exact hGRAM balance: converting the GRAM it displays back to hGRAM gives balance − 1 nano-hGRAM
  // after rounding, and after a rate move it can ask for more than the wallet holds, which the wallet
  // refuses. So Max records the balance itself, and that is what is sent until the number in the field
  // changes (setAmount), the field is cleared, the tab changes (clearAmount) or the wallet changes
  // (setAddress). undefined whenever the field holds a typed amount, and always on the stake tab.
  amountMaxTokens: bigint | undefined = undefined
  unstakeOption: UnstakeOption = 'best'

  // The connected wallet's app name ('tonkeeper', 'mytonwallet', …) for the analytics events.
  // Deliberately not observable: no UI reads it, and making it so would re-render on connect.
  connectedWalletName?: string
  waitForTransaction: WaitForTransaction = 'no'
  // Which request the open dialog is about. Not read off the tab, which the visitor can still
  // move while it is open.
  waitKind: PendingTx['kind'] = 'stake'
  amountAlert: AmountAlert = 'none'
  ongoingRequests = 0
  errorMessage = ''
  isMultisig = false
  showMultisigGuidance = false
  multisigHint = false
  // Shown after the wallet app was handed a link. ton://transfer carries no sender, and Keeper
  // does not preselect the connected multisig, so this is the one thing the user must check.
  multisigWalletHint = false
  multisigSnapshot?: MultisigSnapshot
  holdersCount?: number = inlineGauge?.hton?.holders_count
  gauge?: HipoGauge = inlineGauge === undefined ? undefined : toHipoGauge(inlineGauge)
  isGaugeRefreshing = false
  // True while the wallet layer is being fetched, so the header's Connect button can show that the
  // press registered — on a slow connection the chunk is a few hundred KB.
  isWalletLoading = false
  // A Connect press is waiting for TonConnect's window to open (or the wallet to connect), so a
  // second press must not queue another continuation behind it.
  connectPending = false
  // The window did not open within walletPickerTimeout; WalletPickerNotice shows why.
  walletPickerStuck = false
  private pickerTimer: ReturnType<typeof setTimeout> | undefined
  // A send got no answer from the wallet within walletNoAnswerDelay; WalletNoAnswer offers a reconnect.
  walletNoAnswer = false
  private noAnswerTimer: ReturnType<typeof setTimeout> | undefined
  // The visitor pressed Reconnect, so the send that rejects because of it is not a multisig case.
  private reconnectRequested = false
  // Flips once ./chain.ts has landed. Observable because the amount field, the fee lines and the
  // staking-in-progress rows are all computed and must recompute when it does; until then they
  // report "not ready" rather than a wrong number, and StakeUnstake disables the form.
  isChainReady = false
  walletRewardsFetchState: WalletRewardsFetchState = 'init'
  walletRewards?: WalletRewards

  // i18n: the page locale and the inlined catalog for it (spec §D). Read at construction so the very
  // first render is already in the page's language, and re-read by syncLocale on every swap.
  locale: Locale = readDocumentLocale()
  catalogText = readInlineCatalogText()
  catalog: Catalog = parseCatalog(this.catalogText)

  // unobserved state
  // Telegram Mini App locale override (spec §D): the user's Telegram language and its catalog, set
  // once by applyTelegramLocale and applied by syncLocale whenever the URL carries no locale of its
  // own. Unobserved — only `locale`/`catalog` above render.
  telegramLocale?: Locale
  telegramCatalogText = ''
  // A ClientRouter navigation between astro:before-preparation and its astro:page-load. Unobserved.
  navigationInFlight = false
  tonConnectUI?: TonConnectUI
  // In flight fetch of the wallet layer, so concurrent callers share one load.
  walletPending?: Promise<void>
  lastBlock = 0
  // Endpoint state is deliberately not observable — nothing renders it — and in-memory only, so a
  // fresh page load always starts on the primary.
  tonEndpoint = ''
  tonEndpointFailures = 0
  timeoutEndpointProbe?: ReturnType<typeof setTimeout>
  timeoutReadLastBlock?: ReturnType<typeof setTimeout>
  timeoutErrorMessage?: ReturnType<typeof setTimeout>
  // True while the message shown is the network error, so a recovered read (or a page that never
  // reads) can clear it. A flag, not a text comparison: the catalog can change language meanwhile.
  errorIsNetwork = false
  timeoutHipoGauge?: ReturnType<typeof setTimeout>
  timeoutMultisigHint?: ReturnType<typeof setTimeout>
  timeoutDeepLink?: ReturnType<typeof setTimeout>
  cleanupDeepLink?: () => void
  timeoutWalletRewards?: ReturnType<typeof setTimeout>

  // Telegram Mini App chrome. Detected synchronously here — the Model is constructed during the
  // island's first render — so the compact chrome is what gets painted inside Telegram, and the
  // desktop chrome is never rendered there at all. See tma/telegram.ts for the two detection
  // tiers; `isTelegram` is observable only so a tier-2 disagreement can revoke it.
  readonly tmaMode: TmaMode = detectTmaMode()
  isTelegram = this.tmaMode !== 'off'

  readonly dedustSwapUrl = 'https://dedust.io/swap/EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w/TON'
  readonly dedustPoolUrl =
    'https://dedust.io/pools?by=tvl&assets=EQDQEUr0LPi8m6D6F0Wrvuok7tZbAcr0yn2Y7hK291MMzMjM&assets=EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w'
  readonly stonSwapUrl =
    'https://app.ston.fi/swap?chartVisible=false&ft=EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w&tt=EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c'
  readonly stonPoolUrl = 'https://app.ston.fi/pools/EQDjmQDt12Ys1-gyKZskDSIDAVQaciI3cIUpk46LCWtnKpGF'
  readonly toncoSwapUrl = 'https://app.tonco.io/#/swap?from=EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w&to=TON'
  readonly toncoPoolUrl = 'https://app.tonco.io/#/pool/EQCNtxsO6JYljVLkcJVt7hZZhkC50kMIFAZklE4zBby31RAR'
  readonly groypfiSwapUrl = 'https://groypfi.io/swap/ton/EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w'
  readonly swapCoffeeSwapUrl = 'https://swap.coffee/dex?ft=GRAM&st=EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w'
  // Wallet in Telegram became Walt on 2026-09-28 and moved to @walt; the old @wallet handle
  // still resolves today, but Telegram is giving that slot to its separate Gram Wallet
  // product, so staying on @wallet would eventually point this row at a different wallet.
  readonly waltUrl = 'https://t.me/walt?startattach'
  // MyTonWallet became "My Wallet" in June 2026 and moved to mywallet.io; the old host still
  // redirects here, but a partner link should name the brand it points at.
  readonly myWalletUrl = 'https://mywallet.io/get'
  readonly evaaLoanUrl = 'https://app.evaa.finance/'

  constructor() {
    makeObservable(this, {
      tonClient: observable,
      address: observable,
      tonBalance: observable,
      treasury: observable,
      treasuryState: observable,
      maxBurnableTokens: observable,
      pendingTake: observable,
      walletAddress: observable,
      wallet: observable,
      walletState: observable,
      activePage: observable,
      activeTab: observable,
      clubTab: observable,
      amountRaw: observable,
      amount: observable,
      amountInvalid: observable,
      amountMaxTokens: observable,
      unstakeOption: observable,
      waitForTransaction: observable,
      waitKind: observable,
      amountAlert: observable,
      ongoingRequests: observable,
      errorMessage: observable,
      isMultisig: observable,
      showMultisigGuidance: observable,
      multisigHint: observable,
      multisigWalletHint: observable,
      multisigSnapshot: observable,
      holdersCount: observable,
      gauge: observable,
      isGaugeRefreshing: observable,
      isWalletLoading: observable,
      connectPending: observable,
      walletPickerStuck: observable,
      walletNoAnswer: observable,
      isChainReady: observable,
      walletRewardsFetchState: observable,
      walletRewards: observable,
      statsRange: observable,
      isTelegram: observable,
      locale: observable,
      catalog: observableRef,

      translator: computed({ keepAlive: true }),
      isWalletConnected: computed,
      isStakeTabActive: computed,
      tonBalanceFormatted: computed,
      htonBalance: computed,
      htonBalanceFormatted: computed,
      maxBurnableTokensFormatted: computed,
      htonBalanceInGramFormatted: computed,
      unstakeMoreThanInstantBurnable: computed,
      htonBalanceInTon: computed,
      htonBalanceInTonAfterOneYear: computed,
      roundsPerYear: computed,
      profitAfterOneYear: computed,
      profitAfterOneYearOnLastLevel: computed,
      unstakingInProgressFormatted: computed,
      unstakingInProgressDetails: computed,
      nextRewardAt: computed,
      stakingInProgressFormatted: computed,
      stakingInProgressDetails: computed,
      maxAmount: computed,
      amountInNano: computed,
      unstakeTokensInNano: computed,
      sendAmountInNano: computed,
      isAmountValid: computed,
      isAmountPositive: computed,
      isButtonEnabled: computed,
      canConnectAndStake: computed,
      buttonLabel: computed,
      swapUrl: computed,
      youWillReceive: computed,
      youWillReceiveAmount: computed,
      youWillReceiveToken: computed,
      exchangeRate: computed,
      exchangeRateFormatted: computed,
      averageStakeFeeFormatted: computed,
      averageUnstakeFeeFormatted: computed,
      unstakeBestRemain: computed,
      stakeRemain: computed,
      explorerHref: computed,
      treasuryAddressFormatted: computed,
      connectedAddressFriendly: computed,
      connectedAddressShort: computed,
      multisigIsStake: computed,
      multisigComment: computed,
      multisigTransferAmount: computed,
      multisigTransferAmountFormatted: computed,
      activePath: computed,
      multisigDeepLink: computed,
      multisigMessage: computed,
      multisigPayload: computed,
      multisigPayloadDestination: computed,
      multisigPayloadAmountAscii: computed,
      multisigPayloadAmountFormatted: computed,
      multisigPayloadExplorerHref: computed,
      multisigPayloadDeepLink: computed,
      multisigSnapshotAmountFormatted: computed,
      multisigUnstakeOption: computed,
      apy: computed,
      apyFormatted: computed,
      protocolFee: computed,
      currentlyStaked: computed,
      holdersCountFormatted: computed,
      claimableRewardsFormatted: computed,
      totalEarnedFormatted: computed,
      totalHpoEarnedFormatted: computed,
      totalEarnedSinceFormatted: computed,

      useGauge: computed,
      statsApyFormatted: computed,
      latestApy: computed,
      latestApyFormatted: computed,
      statsStakedFormatted: computed,
      statsHoldersFormatted: computed,
      statsStakedCompact: computed,
      statsStakedExact: computed,
      statsTvlUsdFormatted: computed,
      statsRateFormatted: computed,
      derivedHgram: computed,
      hgramStats: computed,
      hpoStats: computed,
      gramStats: computed,

      setTonClient: action,
      setAddress: action,
      setActivePage: action,
      setActiveTab: action,
      applyPathState: action,
      setUnstakeOption: action,
      setAmount: action,
      setAmountToMax: action,
      clearAmount: action,
      relocalizeAmount: action,
      normalizeAmount: action,
      setWaitForTransaction: action,
      setWaitKind: action,
      setAmountAlert: action,
      beginRequest: action,
      endRequest: action,
      setErrorMessage: action,
      captureMultisigSnapshot: action,
      sendViaWalletApp: action,
      showMultisigFallback: action,
      openMultisigGuidance: action,
      hideMultisigWalletHint: action,
      closeMultisigGuidance: action,
      showMultisigHint: action,
      hideMultisigHint: action,
      setWalletRewardsFetchState: action,
      loadWalletRewards: action,
      setStatsRange: action,
      setTelegram: action,
      syncLocale: action,
    })
  }

  // ----------------------------------------------------------------------------------------------
  // i18n API for the views (spec §D/§E). Every method reads this.locale, so observers re-render on a
  // locale change for free.

  // Memoised per (locale, catalog): both are observables, so MobX recomputes exactly when either moves.
  get translator(): Translator {
    return makeT(this.locale, this.catalog, enApp)
  }

  t = (key: string, params?: Params): string => {
    return this.translator.t(key, params)
  }

  // `/stake/` → `/fa/stake/` for the current locale (English unprefixed); external URLs unchanged.
  localizedPath = (path: string): string => {
    return localizedPath(path, this.locale)
  }

  formatNumber = (value: number, opts?: Intl.NumberFormatOptions): string => {
    return fmt.formatNumber(this.locale, value, opts)
  }

  formatNano = (nano: bigint | number, digits = 2): string => {
    return fmt.formatNano(this.locale, nano, digits)
  }

  formatPercent = (ratio: number, digits = 2): string => {
    return fmt.formatPercent(this.locale, ratio, digits)
  }

  formatSignedPercent = (ratio: number): string => {
    return fmt.formatSignedPercent(this.locale, ratio)
  }

  formatCompact = (value: number, digits = 1): string => {
    return fmt.formatCompact(this.locale, value, digits)
  }

  formatUsd = (value: number, opts?: Intl.NumberFormatOptions): string => {
    return fmt.formatUsd(this.locale, value, opts)
  }

  // HPO trades around $0.002, so a fixed 2-decimal price would render it as $0.00: significant digits
  // below a dollar, up to 2 decimals (no padding — "$3", "$1,234.5") above. The charts on StatsPage
  // format prices through this too.
  formatUsdPrice = (value: number): string => {
    if (value < 1) {
      return this.formatUsd(value, { maximumSignificantDigits: 4 })
    }
    return this.formatUsd(value, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  }

  // "$1.2M" — market caps, volumes, TVL.
  formatUsdCompact = (value: number): string => {
    return this.formatUsd(value, { notation: 'compact', maximumFractionDigits: 1 })
  }

  formatRate = (value: number): string => {
    return fmt.formatRate(this.locale, value)
  }

  formatDate = (date: Date | number, opts: Intl.DateTimeFormatOptions): string => {
    return fmt.formatDate(this.locale, date, opts)
  }

  // "3h 20m" from the catalog templates app.format.duration.*; "0m" for nothing left.
  formatDuration = (seconds: number): string => {
    return fmt.formatDuration(this.translator, seconds)
  }

  // ASCII "1234.5" → the locale's digits and decimal symbol (what the amount input displays).
  formatInput = (ascii: string): string => {
    return fmt.formatInput(this.locale, ascii)
  }

  // Anything the user may type in this locale → ASCII "1234.5", or undefined when it is not a number.
  parseNumberInput = (raw: string): string | undefined => {
    return fmt.parseNumberInput(this.locale, raw)
  }

  // Bidi isolation (FSI … PDI) for values interpolated into Model-composed strings (spec §F), so
  // `≈ ۱,۲۳۴.۵ GRAM` keeps its reading order inside RTL text. Applied for RTL locales only: LTR text
  // needs none, and English output stays byte-identical to before.
  isolate = (s: string): string => {
    return dirOf(this.locale) === 'rtl' ? fmt.isolate(s) : s
  }

  // "{amount} GRAM" and friends: the unit templates live in the catalog (app.model.gram/hgram/hpo) so
  // translators control spacing and order; the amount is isolated for RTL.
  withUnit = (key: string, amount: string): string => {
    return this.t(key, { amount: this.isolate(amount) })
  }

  // Seconds left until an on-chain `stakeHeldUntil`, as "3h 20m"; undefined once under a minute
  // remains — exactly when the old formatRemain returned '' and its callers hid the label.
  remainUntil = (time: bigint): string | undefined => {
    const diff = Number(time) - Math.floor(Date.now() / 1000)
    return diff < 60 ? undefined : this.formatDuration(diff)
  }

  // Re-reads locale and catalog from the document: in init() and on astro:after-swap — before paint,
  // where astro:page-load would show one frame in the old language. The catalog is replaced only when
  // its JSON text actually changed, so English-to-English swaps leave every observer alone.
  //
  // An explicit URL locale always wins: the Telegram override below only fills in when the document
  // is unprefixed English, so a /fa/stake/ deep link inside the mini app still shows Farsi, and a
  // later swap back to an unprefixed page restores the Telegram language.
  //
  // When the override is in effect the document's own <html lang dir> (English, LTR) are wrong for
  // what the island renders — the per-script font faces in i18n-fonts.css key off html[lang], and the
  // logical/`rtl:` utilities off dir — so they are rewritten here, and marked so keepRuntimeStyles
  // carries them over the next swap. Pages whose URL carries the locale already declare the right
  // attributes and are left alone.
  syncLocale = () => {
    const documentLocale = readDocumentLocale()
    let locale = documentLocale
    let text = readInlineCatalogText()
    if (locale === DEFAULT_LOCALE && this.telegramLocale != null) {
      locale = this.telegramLocale
      text = this.telegramCatalogText
    }
    if (locale !== this.locale) {
      this.locale = locale
      this.applyTonConnectLanguage()
      this.relocalizeAmount()
    }
    if (text !== this.catalogText) {
      this.catalogText = text
      this.catalog = parseCatalog(text)
    }
    if (typeof document !== 'undefined') {
      const html = document.documentElement
      if (locale !== documentLocale) {
        html.setAttribute(localeOverrideAttribute, '')
        html.lang = langOf(locale)
        html.dir = dirOf(locale)
      } else if (html.hasAttribute(localeOverrideAttribute)) {
        // Not reachable today (the override, once set, is never lifted), kept so the marker can never
        // outlive the override: restore the page's own attributes.
        html.removeAttribute(localeOverrideAttribute)
        html.lang = langOf(locale)
        html.dir = dirOf(locale)
      }
    }
  }

  // The amount field after a locale switch: valid text is re-rendered from the canonical value in the
  // new locale's digits and decimal symbol; unparseable text is left as typed (nothing canonical to
  // render it from) but re-read under the new rules, so amountInvalid matches the new locale. While
  // the field has focus (the async Telegram override can land mid-typing) the text is never rewritten —
  // a controlled-input value change would jump the caret — only re-read.
  relocalizeAmount = () => {
    const focused = typeof document !== 'undefined' && document.activeElement?.id === 'amount'
    if (this.amountInvalid || focused) {
      this.setAmount(this.amountRaw)
    } else {
      this.amountRaw = this.formatInput(this.amount)
    }
  }

  // Blur normalisation: once the user leaves the field, show them the value the parser actually read.
  // "12,345" on the English page snaps to "12345", and one keystroke earlier, "12,34" would have snapped
  // to "12.34" — the 1000x step between two adjacent keystrokes (the German page reads "1.50" as 1.50
  // but "1.500" as 1500) is visible before the amount is sent rather than after. Only on blur: rewriting
  // per keystroke would jump the caret and make an unfinished thousands group unreachable (see setAmount).
  normalizeAmount = () => {
    if (!this.amountInvalid && this.amount !== '') {
      this.amountRaw = this.formatInput(this.amount)
    }
  }

  // Telegram Mini App locale override (spec §D, phase 5). The mini app's URL is fixed by BotFather
  // and never carries a locale, so inside a confirmed Telegram webview the user's Telegram language
  // (`initDataUnsafe.user.language_code`) picks the locale instead — without navigating, because
  // the static shell is hidden there anyway. Gated three times: only after initTelegramChrome
  // confirmed a real webview (telegramLanguageCode returns nothing otherwise, so this never runs on
  // the public web or in the ?tma=1 preview); only when the current URL is unprefixed (an explicit
  // locale in the URL wins); only for a released registry locale, whose catalog exists as the
  // static /i18n/<locale>.json (src/pages/i18n/[locale].json.ts). Any failure — unknown language,
  // fetch error, malformed JSON — leaves the island in English.
  applyTelegramLocale = async () => {
    if (stripLocale(window.location.pathname).locale !== DEFAULT_LOCALE) {
      return
    }
    const code = await telegramLanguageCode(this.tmaMode)
    if (code == null) {
      return
    }
    const candidates = (Object.keys(LOCALES) as Locale[]).filter((key) => isReleased(key))
    const locale = matchLocale(code, candidates)
    if (locale == null || locale === DEFAULT_LOCALE) {
      return
    }
    let text: string
    try {
      const response = await fetch('/i18n/' + locale + '.json')
      if (!response.ok) {
        return
      }
      text = await response.text()
    } catch (e) {
      console.warn('[hipo] app catalog for Telegram language "' + code + '" failed to load', e)
      return
    }
    if (parseCatalog(text) === emptyCatalog) {
      return
    }
    runInAction(() => {
      this.telegramLocale = locale
      this.telegramCatalogText = text
      this.syncLocale()
    })
    this.alignHpoLocale()
  }

  // The HPO tab is static page content in the URL's language (and hpo-data.js formats by html.lang),
  // while the island follows Telegram's language on an unprefixed URL, so an English /hpo/ under a
  // Telegram locale would show English text with Persian digits. It is replaced by the localized
  // /hpo/. Runs when the Telegram locale lands and on every astro:page-load; never while a navigation
  // is in flight (the replace would abort it, losing a tap, and the next page-load runs this again).
  // It cannot loop: the replaced URL carries the locale, so the next run finds nothing to do.
  alignHpoLocale = () => {
    const locale = this.telegramLocale
    if (!this.isTelegram || locale == null || this.navigationInFlight || this.activePage !== 'hpo') {
      return
    }
    if (stripLocale(window.location.pathname).locale !== DEFAULT_LOCALE) {
      return
    }
    void navigate(localizedPath('/hpo/', locale), { history: 'replace' })
  }

  startNavigation = () => {
    this.navigationInFlight = true
  }

  endNavigation = () => {
    this.navigationInFlight = false
    this.alignHpoLocale()
  }

  applyTonConnectLanguage = () => {
    if (this.tonConnectUI != null) {
      this.tonConnectUI.uiOptions = {
        language: tonConnectLanguage(this.locale),
        actionsConfiguration: tonConnectActionsConfiguration,
      }
    }
  }

  // ----------------------------------------------------------------------------------------------

  init() {
    if (this.initialized) {
      return
    }

    document.onvisibilitychange = this.controlBackgroundJobs
    this.controlBackgroundJobs()

    // The ClientRouter fires astro:page-load for the initial load, for every in-app navigation,
    // and for browser back/forward, so this one listener covers all three. Adding the same
    // function twice is a no-op, and init() itself runs only once per Model.
    document.addEventListener('astro:page-load', this.applyPathState)
    // After applyPathState (listeners run in order), so alignHpoLocale sees the new page.
    document.addEventListener('astro:before-preparation', this.startNavigation)
    document.addEventListener('astro:page-load', this.endNavigation)
    // The swap replaces the static page at once, but astro:page-load waits for the incoming page's
    // scripts, so without this the previous page's body (e.g. the stake form) would show above the
    // HPO content until they load. applyPathState is idempotent, so running it twice is fine.
    document.addEventListener('astro:after-swap', this.applyPathState)
    document.addEventListener('astro:before-swap', keepRuntimeStyles)
    document.addEventListener('astro:after-swap', this.syncLocale)
    document.addEventListener('mousedown', trackInputModality)
    document.addEventListener('keydown', trackInputModality)
    this.syncLocale()
    this.applyPathState()

    if (this.isTelegram) {
      void initTelegramChrome(this.tmaMode).then((confirmed) => {
        if (!confirmed) {
          this.setTelegram(false)
          // The launch params said Telegram, so Hpo.astro dropped the videos; the website gets them
          // back by a fresh copy of the page (no hash: it may hold the launch params). Not while a page
          // switch is under way: replacing would cancel the reader's tap (the videos return on the next visit).
          if (!this.navigationInFlight && this.activePage === 'hpo' && document.getElementById('watch') == null) {
            void navigate(window.location.pathname + window.location.search, { history: 'replace' })
          }
          return
        }
        void this.applyTelegramLocale()
      })
    }

    this.initTonConnect()
    this.loadHipoGauge()

    // /defi/ is a page of links and /hpo/ shows only the header: they read nothing from the chain,
    // so a visitor who lands there never fetches the chain layer at all (a stored wallet session
    // still loads it through ensureWallet()). Every other page starts it right away, and this stays
    // an autorun so navigating away from them starts it then.
    autorun(() => {
      if (this.activePage !== 'defi' && this.activePage !== 'hpo') {
        void this.ensureChain()
      }
    })
    if (this.activePage === 'defi' || this.activePage === 'hpo') {
      signalAppReady()
    }

    autorun(() => {
      this.connectTonEndpoint()
    })

    autorun(() => {
      void this.readLastBlock()
    })

    autorun(() => {
      const walletAddress = this.walletAddress
      const activePage = this.activePage
      const walletRewardsFetchState = this.walletRewardsFetchState
      if (walletAddress == null || activePage !== 'reward' || walletRewardsFetchState !== 'init') {
        return
      }
      this.loadWalletRewards()
    })

    this.initialized = true
  }

  get isWalletConnected() {
    return this.address != null
  }

  get isStakeTabActive() {
    return this.activeTab === 'stake'
  }

  get tonBalanceFormatted() {
    if (this.tonBalance != null) {
      return this.withUnit('app.model.gram', this.formatNano(this.tonBalance))
    }
  }

  get htonBalance() {
    return this.walletState?.tokens ?? 0n
  }

  get htonBalanceFormatted() {
    if (this.tonBalance != null) {
      return this.withUnit('app.model.hgram', this.formatNano(this.walletState?.tokens ?? 0n))
    }
  }

  // The instant limit in GRAM, the unstake field's unit: floor(M · C / T), where M is the treasury's
  // get_max_burnable_tokens in nano-hGRAM. Truncated to what is shown (truncToShown), so typing the
  // figure back converts to at most M and never trips the liquidity alert.
  get maxBurnableTokensFormatted() {
    const max = this.maxBurnableTokens
    const state = this.treasuryState
    if (max != null && state != null && state.totalTokens > 0n) {
      const gram = max > 0n ? (max * state.totalCoins) / state.totalTokens : 0n
      return this.t('app.model.maxInstantGram', { amount: this.isolate(this.formatNano(truncToShown(gram))) })
    }
  }

  // Compared in hGRAM, the unit the treasury's limit is in.
  get unstakeMoreThanInstantBurnable() {
    const tokens = this.unstakeTokensInNano
    const maxBurnableTokens = this.maxBurnableTokens
    return tokens != null && maxBurnableTokens != null && tokens > maxBurnableTokens
  }

  // The hGRAM balance as GRAM, for the Mini App's balance line beside the unstake field: the same
  // floor(b · C / T) that Max puts in the field, cut to the decimals shown (truncToShown).
  get htonBalanceInGramFormatted() {
    const state = this.treasuryState
    if (this.tonBalance != null && state != null && state.totalTokens > 0n) {
      const gram = ((this.walletState?.tokens ?? 0n) * state.totalCoins) / state.totalTokens
      return this.withUnit('app.model.approxGram', this.formatNano(truncToShown(gram)))
    }
  }

  get htonBalanceInTon() {
    const state = this.treasuryState
    if (state != null && this.walletState != null) {
      const rate = Number(state.totalCoins) / Number(state.totalTokens) || 1
      const balance = Number(this.walletState.tokens ?? 0n) * rate
      return this.withUnit('app.model.approxGram', this.formatNano(balance))
    }
  }

  get htonBalanceInTonAfterOneYear() {
    const apy = this.apy
    const state = this.treasuryState
    if (apy != null && state != null && this.walletState != null) {
      const rate = Number(state.totalCoins) / Number(state.totalTokens) || 1
      const balance = Number(this.walletState.tokens ?? 0n) * rate * (1 + apy)
      return this.withUnit('app.model.approxGram', this.formatNano(balance))
    }
  }

  // The HPO reward is paid once per validation round, so a year's worth of rewards is however
  // many rounds fit in a year. This wants a ROUND LENGTH, which is not the same thing as the
  // interval the exchange rate grew over -- see the apy getter, which wants the other one.
  //
  // This used to read the treasury's round_duration, which was one round while the rate pair
  // spanned one settlement. It no longer is: the treasury renamed that field window_duration and
  // widened it to span TWO settlement releases, so reading it here would say rounds take ~36h and
  // would halve every HPO projection on the page. The treasury does not publish a round length at
  // all now, so this uses the same constant src/data/club.ts does. If rounds ever change length
  // again -- they have before, they used to run ~36h -- both need get_times, and the HPO figures
  // will look off by a factor until then.
  get roundsPerYear() {
    const year = 365 * 24 * 60 * 60
    return year / ROUND_SECONDS
  }

  get profitAfterOneYear() {
    const apy = this.apy
    const state = this.treasuryState
    if (apy == null || state == null || this.walletState == null) {
      return
    }

    const exchangeRate = Number(state.totalCoins) / Number(state.totalTokens) || 1
    const rewardRate = this.walletRewards?.htonHpoRewardRate ?? 0
    const clubLevel = this.walletRewards?.clubLevel ?? 0
    const rewardCoefficients = this.walletRewards?.rewardCoefficients ?? [1]
    const rewardCoefficient = rewardCoefficients[clubLevel] ?? 0

    const hton = Number(this.walletState.tokens ?? 0n)
    const ton = hton * exchangeRate * apy
    const hpo = hton * exchangeRate * rewardRate * rewardCoefficient * this.roundsPerYear

    if (hpo > 0.01) {
      return this.t('app.model.gramPlusHpo', {
        gram: this.isolate(this.formatNano(ton)),
        hpo: this.isolate(this.formatNano(hpo)),
      })
    } else {
      return this.withUnit('app.model.gram', this.formatNano(ton))
    }
  }

  get profitAfterOneYearOnLastLevel() {
    const state = this.treasuryState
    if (state == null || this.walletState == null) {
      return
    }

    const exchangeRate = Number(state.totalCoins) / Number(state.totalTokens) || 1
    const rewardRate = this.walletRewards?.htonHpoRewardRate ?? 0
    const rewardCoefficients = this.walletRewards?.rewardCoefficients ?? [1]
    const rewardCoefficient = rewardCoefficients[rewardCoefficients.length - 1]

    const hton = Number(this.walletState.tokens ?? 0n)
    const hpo = hton * exchangeRate * rewardRate * rewardCoefficient * this.roundsPerYear

    return this.withUnit('app.model.hpo', this.formatNano(hpo))
  }

  get unstakingInProgressFormatted() {
    return this.withUnit('app.model.hgram', this.formatNano(this.walletState?.unstaking ?? 0n))
  }

  get unstakingInProgressDetails() {
    const value = this.walletState?.unstaking
    if (value == null || value === 0n || this.treasuryState == null) {
      return
    }
    let time = undefined
    const firstParticipationKey = this.treasuryState.participations.keys()[0] ?? 0n
    const firstParticipationValue = this.treasuryState.participations.get(firstParticipationKey)
    if ((firstParticipationValue?.state ?? chain!.ParticipationState.Open) >= chain!.ParticipationState.Staked) {
      time = firstParticipationValue?.stakeHeldUntil
    }
    return {
      amount: this.withUnit('app.model.hgram', this.formatNano(value)),
      estimated: time == null ? undefined : this.remainUntil(time),
    }
  }

  // When the next staking reward should land, as unix seconds: the stake-release time of the oldest
  // round that still holds stakes (Staked … Recovering). Once that time passes the stakes are
  // recovered and the round's reward enters the exchange rate, usually within minutes.
  get nextRewardAt(): number | undefined {
    if (!this.isChainReady || this.treasuryState == null) {
      return
    }
    const participations = this.treasuryState.participations
    let result: number | undefined
    for (const key of participations.keys()) {
      const value = participations.get(key)
      const state = value?.state ?? chain!.ParticipationState.Open
      const held = value?.stakeHeldUntil ?? 0n
      if (state < chain!.ParticipationState.Staked || state > chain!.ParticipationState.Recovering || held <= 0n) {
        continue
      }
      const until = Number(held)
      if (result === undefined || until < result) {
        result = until
      }
    }
    return result
  }

  get stakingInProgressFormatted() {
    let result = 0n
    if (!this.isChainReady) {
      return this.withUnit('app.model.gram', this.formatNano(result))
    }
    const empty = chain!.Dictionary.empty(chain!.Dictionary.Keys.BigUint(32), chain!.Dictionary.Values.BigVarUint(4))
    const staking = this.walletState?.staking ?? empty
    const times = staking.keys()
    for (const time of times) {
      const value = staking.get(time)
      if (value != null) {
        result += value
      }
    }
    return this.withUnit('app.model.gram', this.formatNano(result))
  }

  get stakingInProgressDetails() {
    const result: { amount: string; estimated: string | undefined }[] = []
    if (!this.isChainReady) {
      return result
    }
    const empty = chain!.Dictionary.empty(chain!.Dictionary.Keys.BigUint(32), chain!.Dictionary.Values.BigVarUint(4))
    const staking = this.walletState?.staking ?? empty
    const times = staking.keys()
    for (const time of times) {
      const value = staking.get(time)
      if (value != null) {
        const until = this.treasuryState?.participations.get(time)?.stakeHeldUntil ?? 0n
        result.push({
          amount: this.withUnit('app.model.gram', this.formatNano(value)),
          estimated: until === 0n ? undefined : this.remainUntil(until),
        })
      }
    }
    return result
  }

  get maxAmount() {
    const isStakeTabActive = this.isStakeTabActive
    const tonBalance = this.tonBalance
    const walletState = this.walletState
    if (isStakeTabActive) {
      // reserve enough GRAM for user's ton wallet storage fee + enough funds for future unstake
      return chain == null ? 0n : chain.maxAmountToStake(tonBalance ?? 0n)
    } else {
      // GRAM, the unstake field's unit: what the whole hGRAM balance pays at the current rate,
      // floor(b · C / T), rounded down as the treasury pays. What Max displays; what Max SENDS is the
      // balance itself (amountMaxTokens). 0 with no rate to convert with, as with no balance.
      const tokens = walletState?.tokens ?? 0n
      const state = this.treasuryState
      return state == null || state.totalTokens <= 0n ? 0n : (tokens * state.totalCoins) / state.totalTokens
    }
  }

  // `amount` is canonical ASCII ("1234.5") whenever the typed text parsed — see setAmount — so toNano gets
  // exactly what it accepts; text that did not parse (amountInvalid) is undefined, i.e. not sendable.
  // Only the canonical shape is let through: toNano itself would also take "0x10" or "-1". The string
  // is deliberately NOT re-parsed through parseNumberInput here — ASCII "1.500" would read as a German
  // thousands group. Empty stays 0n, which is what toNano('') always returned.
  get amountInNano() {
    // No chain layer yet means no toNano, and this is the money path: report "not sendable"
    // rather than improvising a decimal-to-nano conversion. init() starts the fetch immediately,
    // and StakeUnstake keeps the form disabled while isChainReady is false.
    if (this.amountInvalid) {
      return undefined
    }
    return this.nanoOf(this.amount)
  }

  // Canonical ASCII amount → nano, or undefined when it cannot be read (no chain layer, not canonical,
  // more decimals than toNano takes). '' is 0n.
  private nanoOf(text: string): bigint | undefined {
    if (!this.isChainReady) {
      return undefined
    }
    const amount = text.trim()
    if (amount === '') {
      return 0n
    }
    if (!canonicalAmount.test(amount)) {
      return undefined
    }
    try {
      return chain!.toNano(amount)
    } catch {
      return undefined
    }
  }

  // The hGRAM, in nano, that unstaking the field's GRAM burns: t = floor(g · T / C), rounded down like
  // the treasury's own muldiv, so the payout floor(t · C / T) never exceeds what was typed (it falls
  // short by at most ceil(C / T) nano-GRAM) and a typed g ≤ maxAmount never exceeds the balance. The
  // Max snapshot, when set, is sent as is. undefined when there is no amount or no rate to convert with.
  get unstakeTokensInNano() {
    if (this.amountMaxTokens != null) {
      return this.amountMaxTokens
    }
    const nano = this.amountInNano
    const state = this.treasuryState
    if (nano == null || state == null || state.totalCoins <= 0n) {
      return undefined
    }
    return (nano * state.totalTokens) / state.totalCoins
  }

  // What the transaction carries: GRAM to deposit on the stake tab, hGRAM to burn on the unstake tab.
  get sendAmountInNano() {
    return this.isStakeTabActive ? this.amountInNano : this.unstakeTokensInNano
  }

  get isAmountValid() {
    // While the chain layer is still downloading, amountInNano is undefined for want of toNano —
    // not because the visitor typed something wrong. Painting the field in its error colour then
    // would be a lie, so only the parse flag counts until the converter is here. isAmountPositive
    // stays false either way, so the stake button remains disabled.
    if (!this.isChainReady) {
      return !this.amountInvalid
    }
    const nano = this.amountInNano
    if (nano == null || nano < 0n) {
      return false
    }
    if (this.tonBalance == null) {
      return true
    }
    if (this.isStakeTabActive) {
      return nano <= this.maxAmount
    }
    // Unstake: checked in hGRAM, the unit the wallet contract checks (0 < amount ≤ tokens). An amount
    // that cannot be converted yet is not painted invalid; isAmountPositive keeps it from being sent.
    const tokens = this.unstakeTokensInNano
    return tokens == null || tokens <= (this.walletState?.tokens ?? 0n)
  }

  // On the unstake tab the hGRAM must be known and above zero too: without a rate nothing can be sent
  // (and a multisig order would be frozen without an amount), and dust that floors to 0 hGRAM would
  // only bounce off the wallet.
  get isAmountPositive() {
    const nano = this.amountInNano
    if (nano == null || nano <= 0n) {
      return false
    }
    if (this.isStakeTabActive) {
      return true
    }
    const tokens = this.unstakeTokensInNano
    return tokens != null && tokens > 0n
  }

  // While a stored session restores, a Connect press would only wait for it (see connect), so the
  // button takes none until the answer is in.
  get isButtonEnabled() {
    return this.isWalletConnected ? this.isAmountPositive : !this.isConnectBusy
  }

  // A deposit goes to the fixed treasury address, so nothing in it depends on which wallet is
  // about to connect — which is what lets TonConnect fold it into the connect URL and ask once
  // (see connectAndStake). An unstake can never qualify: it is addressed to the user's own hGRAM
  // wallet, whose address is only known once we have the owner. So this is stake-only, and only
  // once an amount is in the field — with an empty field the button stays a plain Connect, which
  // is still the way to see a balance and use Max before deciding on an amount.
  get canConnectAndStake() {
    return (
      // While the wallet layer is loading, "not connected" is not yet an answer — a stored session
      // may still be restoring. Offering to connect then would sign the visitor out, so the button
      // stays a plain Connect until the question is settled.
      !this.isWalletLoading &&
      !this.isWalletConnected &&
      this.isStakeTabActive &&
      this.isAmountValid &&
      this.isAmountPositive
    )
  }

  get buttonLabel() {
    if (this.isWalletConnected) {
      if (this.isStakeTabActive) {
        return this.t('app.model.buttonStake')
      } else {
        return this.t('app.model.buttonUnstake')
      }
    } else if (this.isConnectBusy) {
      return this.t('app.common.connecting')
    } else if (this.canConnectAndStake) {
      return this.t('app.model.buttonConnectAndStake')
    } else {
      return this.t('app.model.buttonConnect')
    }
  }

  get swapUrl() {
    let url = 'https://groypfi.io/swap/EQDPdq8xjAhytYqfGSX8KcFWIReCufsB9Wdg0pLlYSO_h76w/ton'
    // The swap sells hGRAM, so it gets the hGRAM the unstake would burn, not the field's GRAM.
    const tokens = this.unstakeTokensInNano
    if (!this.isStakeTabActive && this.isAmountValid && this.isAmountPositive && tokens != null) {
      url += '?amount=' + chain!.fromNano(tokens)
    }
    return url
  }

  // The hGRAM figure under the field: on the stake tab the hGRAM a deposit mints (an estimate), on
  // the unstake tab the hGRAM the unstake burns (unstakeTokensInNano, the amount sent — shown to two
  // decimals like the hGRAM balance, while the message carries it to the nano).
  // Undefined until the exchange rate is known, and an empty string while there is no valid positive
  // amount — the mini app renders that case as a plain 0, the desktop form as the bare token name
  // (see youWillReceive).
  get youWillReceiveAmount() {
    const rate = this.exchangeRate
    const nano = this.amountInNano
    if (rate == null) {
      return
    } else if (nano == null || !this.isAmountValid || !this.isAmountPositive) {
      return ''
    } else if (this.isStakeTabActive) {
      const tokens = this.depositTokensFor(nano)
      return tokens == null ? '' : this.formatNano(tokens)
    } else {
      const tokens = this.unstakeTokensInNano
      return tokens == null ? '' : this.formatNano(tokens)
    }
  }

  // The hGRAM, in nano, that a deposit of `nano` GRAM mints: floor(c · T / (C + P)), the treasury's
  // own muldiv since its 2026-11-28 release, where P is pendingTake. A deposit's coins can't be lent
  // in the rounds already owing their reward, so it is priced as if that reward were already booked.
  // undefined until both the state and the pending take are read.
  depositTokensFor(nano: bigint) {
    const state = this.treasuryState
    const pendingTake = this.pendingTake
    if (state == null || pendingTake == null || state.totalCoins + pendingTake <= 0n) {
      return undefined
    }
    return (nano * state.totalTokens) / (state.totalCoins + pendingTake)
  }

  // Both tabs: the field is GRAM, the figure under it hGRAM.
  get youWillReceiveToken() {
    return 'hGRAM'
  }

  // Desktop. The stake estimate gets its "~"; the unstake figure is the amount sent (rounded only for
  // display), so it gets none.
  get youWillReceive() {
    const amount = this.youWillReceiveAmount
    if (amount == null) {
      return
    }
    if (amount === '') {
      return this.youWillReceiveToken
    }
    return this.isStakeTabActive
      ? this.t('app.model.youWillReceive', { amount: this.isolate(amount), token: this.youWillReceiveToken })
      : this.withUnit('app.model.hgram', amount)
  }

  // The stake tab's rate is the deposit price, which counts pendingTake (see depositTokensFor), so it
  // stays undefined until that is read; the unstake tab's is the plain rate an unstake pays at.
  get exchangeRate() {
    const state = this.treasuryState
    if (state != null) {
      if (this.isStakeTabActive) {
        const pendingTake = this.pendingTake
        return pendingTake == null ? undefined : Number(state.totalTokens) / Number(state.totalCoins + pendingTake) || 1
      } else {
        return Number(state.totalCoins) / Number(state.totalTokens) || 1
      }
    }
  }

  // GRAM per hGRAM: on the stake tab the price a deposit pays, (C + P) / T, on the unstake tab C / T.
  get exchangeRateFormatted() {
    const state = this.treasuryState
    if (state != null) {
      const pendingTake = this.isStakeTabActive ? this.pendingTake : 0n
      if (pendingTake == null) {
        return
      }
      const rate = (Number(state.totalCoins + pendingTake) / Number(state.totalTokens)) * 1000000000 || 1
      return this.t('app.model.rate', { rate: this.isolate(this.formatNano(rate, 4)) })
    }
  }

  get averageStakeFeeFormatted() {
    if (this.treasuryState != null) {
      return this.withUnit('app.model.gram', this.formatNano(averageStakeFee, 3))
    }
  }

  get averageUnstakeFeeFormatted() {
    if (this.treasuryState != null) {
      return this.withUnit('app.model.gram', this.formatNano(averageUnstakeFee, 3))
    }
  }

  get unstakeBestRemain() {
    const participations = this.treasuryState?.participations
    if (participations != null) {
      // Skip an open round: under the treasury's soft close its stakeHeldUntil is the auction close, not a hold time.
      const keys = participations
        .keys()
        .filter(
          (key) => (participations.get(key)?.state ?? chain!.ParticipationState.Open) > chain!.ParticipationState.Open,
        )
        .sort()
      const remain = this.remainUntil(participations.get(keys[0] ?? 0n)?.stakeHeldUntil ?? 0n)
      if (remain != null) {
        return this.t('app.model.receiveGramIn', { remain: this.isolate(remain) })
      }
    }
  }

  get stakeRemain() {
    const participations = this.treasuryState?.participations
    const instantMint = this.treasuryState?.instantMint ?? true
    if (participations != null && !instantMint) {
      const keys = participations.keys().sort()
      keys.reverse()
      for (const key of keys) {
        const participation = participations.get(key)
        const state = participation?.state
        if (
          participation?.stakeHeldUntil != null &&
          state != null &&
          state > chain!.ParticipationState.Open &&
          state < chain!.ParticipationState.Burning
        ) {
          const remain = this.remainUntil(participation.stakeHeldUntil)
          if (remain != null) {
            return this.t('app.model.receiveHgramIn', { remain: this.isolate(remain) })
          }
        }
      }
    }
  }

  get explorerHref() {
    return 'https://tonviewer.com/' + this.treasuryAddressFormatted
  }

  // Reads isChainReady so this recomputes when the chain layer lands; the '' fallback is the same
  // one that was already here for a missing address.
  get treasuryAddressFormatted() {
    return this.isChainReady ? (chain!.treasuryAddress?.toString() ?? '') : ''
  }

  // The tab the dialog was opened on. Navigating tabs behind an open dialog must not rewrite the
  // order the user is halfway through copying, so the snapshot wins while it exists.
  get multisigIsStake() {
    return this.multisigSnapshot?.isStake ?? this.isStakeTabActive
  }

  get multisigComment() {
    return this.multisigIsStake ? 'd' : 'w'
  }

  get multisigTransferAmount() {
    const snapshot = this.multisigSnapshot
    if (!this.isChainReady || snapshot == null) {
      return undefined
    }
    if (snapshot.isStake) {
      return snapshot.amountInNano == null ? undefined : snapshot.amountInNano + chain!.feeStake
    }
    return chain!.feeUnstake
  }

  // ASCII digits on purpose: the user retypes this into a multisig UI that takes nothing else.
  get multisigTransferAmountFormatted() {
    const amount = this.multisigTransferAmount
    if (amount != null) {
      return this.withUnit('app.model.gram', fmt.formatAsciiNano(amount))
    }
  }

  // Unbounceable (UQ…), the customary form for wallet addresses.
  get connectedAddressFriendly() {
    return this.address?.toString({ bounceable: false }) ?? ''
  }

  get connectedAddressShort() {
    const friendly = this.connectedAddressFriendly
    if (friendly === '') {
      return ''
    }
    return friendly.slice(0, 4) + '…' + friendly.slice(-4)
  }

  // The scheme the order link is opened with. `ton://` is generic: Telegram Desktop, Keeper and
  // other TON apps all register it, and the OS hands the link to whichever claimed it last — on one
  // tester's machine that was Telegram ("Invalid address"), on another nothing owned it at all.
  // Keeper also registers its own `tonkeeper://`, and its handler splits the path without looking at
  // the scheme, so the same link under that scheme reaches Keeper and only Keeper. It reports itself
  // as `tonkeeper` (mobile) or `tonkeeper-pro` (desktop and web); any other wallet keeps `ton://`,
  // with the copy-fields fallback behind it.
  get multisigLinkScheme() {
    const name = this.connectedWalletName
    return name === 'tonkeeper' || name === 'tonkeeper-pro' ? 'tonkeeper://' : 'ton://'
  }

  get multisigDeepLink() {
    const address = this.treasuryAddressFormatted
    if (address === '') {
      return undefined
    }
    let link = this.multisigLinkScheme + 'transfer/' + address + '?text=' + this.multisigComment
    const amount = this.multisigTransferAmount
    if (amount != null) {
      link =
        this.multisigLinkScheme +
        'transfer/' +
        address +
        '?amount=' +
        amount.toString() +
        '&text=' +
        this.multisigComment
    }
    return link
  }

  // The exact message the TonConnect path would have sent, built from the frozen snapshot with the
  // same SDK helpers — so the copied order and a signed transaction can never disagree. Reads
  // isChainReady like the other guarded getters: no chain layer means no message, not a wrong one.
  get multisigMessage() {
    const snapshot = this.multisigSnapshot
    if (!this.isChainReady || snapshot == null || snapshot.amountInNano == null) {
      return undefined
    }
    if (snapshot.isStake) {
      const treasury = this.treasury
      return treasury == null
        ? undefined
        : chain!.createDepositMessage(treasury.address, snapshot.amountInNano, snapshot.queryId)
    }
    // An owner-specific destination, and that is the safety property: this message is only accepted
    // by the hGRAM wallet of the multisig it was built for, so a transfer sent from the wrong wallet
    // bounces instead of burning that wallet's balance the way a 'w' comment would.
    const walletAddress = this.walletAddress
    return walletAddress == null
      ? undefined
      : chain!.createUnstakeMessage(walletAddress, snapshot.amountInNano, snapshot.unstakeOption, snapshot.queryId)
  }

  get multisigPayload() {
    return this.multisigMessage?.payload
  }

  get multisigPayloadDestination() {
    return this.multisigMessage?.address
  }

  // ASCII digits on purpose, like multisigTransferAmountFormatted: retyped into a multisig UI.
  // Bare, because this one goes in a copy field next to a "TON Amount" label that supplies the unit.
  get multisigPayloadAmountAscii() {
    const amount = this.multisigMessage?.amount
    return amount == null ? undefined : fmt.formatAsciiNano(BigInt(amount))
  }

  // The same figure with its unit, for the sentence rather than the copy field.
  get multisigPayloadAmountFormatted() {
    const amount = this.multisigPayloadAmountAscii
    if (amount != null) {
      return this.withUnit('app.model.gram', amount)
    }
  }

  get multisigPayloadExplorerHref() {
    const address = this.multisigPayloadDestination
    return address == null ? undefined : 'https://tonviewer.com/' + address
  }

  // A transfer link carries the body as standard base64 — not base64url — percent-encoded, and
  // requires `amount` whenever `bin` is present (docs.ton.org, "Deep Links"). So the SDK's payload
  // goes in unchanged apart from encodeURIComponent; unlike the text-comment link above, which gets
  // away with raw interpolation only because its comment is a single ASCII letter.
  get multisigPayloadDeepLink() {
    const message = this.multisigMessage
    if (message?.payload == null) {
      return undefined
    }
    return (
      this.multisigLinkScheme +
      'transfer/' +
      message.address +
      '?amount=' +
      message.amount +
      '&bin=' +
      encodeURIComponent(message.payload)
    )
  }

  // What the order unstakes, in hGRAM — the snapshot's amount, not the live field.
  get multisigSnapshotAmountFormatted() {
    const amount = this.multisigSnapshot?.amountInNano
    return amount == null ? undefined : this.withUnit('app.model.hgram', fmt.formatAsciiNano(amount))
  }

  // Which rate option the snapshot froze, so the dialog can name it — the user cannot see the
  // on-screen toggle once they are in their multisig UI.
  get multisigUnstakeOption() {
    return this.multisigSnapshot?.unstakeOption
  }

  // The SDK has computeApy() and this deliberately does not call it. Importing any VALUE from
  // @hipo-finance/sdk here pulls the package's barrel -- and @ton/core with it -- into the EAGER
  // island chunk, where the Buffer polyfill has not run: it is a static import at the top of
  // chain.ts, which is fetched on demand. The TON code then evaluates with no window.Buffer, the
  // island throws, and every app page silently fails to hydrate. That shipped on 2026-09-08 and
  // took hipo.finance/stats down; see the changelog entry for that date.
  //
  // Purity is not the deciding factor, and assuming it was is exactly how this broke. computeApy
  // really is a pure function of three bigints, but it is reached through an entry point that
  // evaluates the chain libraries. Keep this file to `import type` from those packages.
  //
  // The arithmetic below must match the SDK's. It annualises over window_duration -- two
  // settlement releases, about two rounds, and NOT roundsPerYear above.
  get apy() {
    const state = this.treasuryState
    if (state == null) {
      return
    }
    const duration = Number(state.windowDuration)
    if (duration <= 0) {
      return
    }
    const year = 365 * 24 * 60 * 60
    const compoundingFrequency = year / duration
    const growth = Number(state.currentRate) / Number(state.previousRate)
    return Math.pow(growth, compoundingFrequency) - 1
  }

  get apyFormatted() {
    if (this.apy != null) {
      return this.formatPercent(this.apy)
    }
  }

  // The APY of the SINGLE most recent settlement release, where `apy` above averages the last two.
  //
  // This is the number a staker can reconcile against what they actually earned, and the averaged
  // one is not. On 2026-09-07 two borrowers missed a round and a third had max_factor
  // misconfigured: that round returned 10.7% against a fortnight of 16-17%, the next was back at
  // 16.8%, and the headline showed 13.7% -- correct, and nothing like either round. Users reported
  // it as a bug. It goes in the APY tooltip rather than beside the headline, because the reason the
  // window was widened in the first place was that this figure swings several points for reasons
  // that say nothing about the protocol.
  //
  // Same three observations the treasury publishes: previousRate -> midRate -> currentRate. This
  // pair is the newer half.
  //
  // The SDK has computeLatestApy() and this deliberately does not call it, for the reason spelled
  // out above the `apy` getter: importing a VALUE from that package pulls @ton/core into the eager
  // island chunk, ahead of the Buffer polyfill, and every app page stops hydrating.
  get latestApy() {
    const state = this.treasuryState
    if (state == null) {
      return
    }
    const duration = Number(state.lastSettledRound - state.midRound)
    if (duration <= 0 || state.midRate <= 0n) {
      return
    }
    const year = 365 * 24 * 60 * 60
    const growth = Number(state.currentRate) / Number(state.midRate)
    return Math.pow(growth, year / duration) - 1
  }

  get latestApyFormatted() {
    if (this.latestApy != null) {
      return this.formatPercent(this.latestApy)
    }
  }

  get protocolFee() {
    const governanceFee = this.treasuryState?.governanceFee
    if (governanceFee != null) {
      return this.formatPercent(Number(governanceFee) / 65535)
    }
    // Same contract → gauge fallback as statsApyFormatted below, and the same reason: the gauge
    // answers before the block poller has read the treasury. 0 is a real fee, so no `> 0` guard.
    const fee = this.gauge?.treasury?.protocol_fee
    if (this.useGauge && fee != null) {
      return this.formatPercent(fee / 100)
    }
  }

  get currentlyStaked() {
    if (this.treasuryState != null) {
      return this.withUnit(
        'app.model.gram',
        this.formatNumber(Number(this.treasuryState.totalCoins) / 1000000000, { maximumFractionDigits: 0 }),
      )
    }
  }

  get holdersCountFormatted() {
    if (this.holdersCount != null) {
      return this.formatCompact(this.holdersCount)
    } else {
      return '—'
    }
  }

  // Fall back to the contract whenever the gauge has not answered yet. `gauge` is never cleared
  // on failure, so a failed refresh keeps the last good values rather than flipping the panel
  // mid-session.
  get useGauge() {
    return this.gauge != null
  }

  // Unobserved: the seed is read once at module load and never changes.
  readonly statsSeed = inlineStats

  // The build-time delta for one of the three cards, or undefined once it would be misleading.
  // The card's line names its window ("▲ +3.2% over 1M"), so the seed is only good while the
  // selected range is still the one it was computed for; switching to 24H drops back to nothing
  // until ChartsStore has that range's history.
  seededDelta = (key: 'staked' | 'holders' | 'rate'): SeededDelta | undefined => {
    return this.statsSeed?.range === this.statsRange ? this.statsSeed.deltas[key] : undefined
  }

  // The stats getters below prefer the on-chain treasury state and fall back to the gauge, not
  // the other way around: the gauge lags the chain, and the displayed figure should be the
  // contract's. The gauge still fills the first paint (it answers before the block poller has
  // read the treasury), then the on-chain value takes over when it arrives.
  get statsApyFormatted() {
    if (this.apyFormatted != null) {
      return this.apyFormatted
    }
    const apy = this.gauge?.treasury?.current_apy
    if (this.useGauge && apy != null) {
      return this.formatPercent(apy / 100)
    }
  }

  get statsStakedFormatted() {
    if (this.currentlyStaked != null) {
      return this.currentlyStaked
    }
    const tvl = this.gauge?.treasury?.current_tvl
    if (this.useGauge && tvl != null) {
      return this.withUnit('app.model.gram', this.formatNano(tvl, 0))
    }
  }

  // Holders has no contract equivalent — the treasury has no getter for it — so unlike APY and
  // Staked it cannot fall back; it degrades to a dash until the gauge answers.
  get statsHoldersFormatted() {
    const holders = this.useGauge ? this.gauge?.hgram?.holders_count : undefined
    return holders != null ? this.formatCompact(holders) : '—'
  }

  // Same figure as statsStakedFormatted, abbreviated for the Stats page's headline card
  // ("1.54M" rather than "1,540,000 GRAM"), with the unit carried by the card's label.
  get statsStakedCompact() {
    if (this.treasuryState != null) {
      return this.formatCompact(Number(this.treasuryState.totalCoins) / 1000000000)
    }
    const tvl = this.gauge?.treasury?.current_tvl
    if (this.useGauge && tvl != null) {
      return this.formatCompact(tvl / 1000000000)
    }
  }

  // The same figure to the full GRAM ("8,285,160"), shown as selectable text on the staked card —
  // the team copies the exact number from here when talking to the community. Formatted for the
  // page locale like every other number (spec §E); the team reads the English site.
  get statsStakedExact() {
    if (this.treasuryState != null) {
      return this.formatNumber(Number(this.treasuryState.totalCoins) / 1000000000, { maximumFractionDigits: 0 })
    }
    const tvl = this.gauge?.treasury?.current_tvl
    if (this.useGauge && tvl != null) {
      return this.formatNumber(tvl / 1000000000, { maximumFractionDigits: 0 })
    }
  }

  // TVL in dollars: staked GRAM priced at the gauge's GRAM quote. The GRAM amount prefers the
  // on-chain treasury state like the getters above; the price can only come from the gauge, so
  // this stays undefined (and the label omits it) until the gauge has answered.
  get statsTvlUsdFormatted() {
    const price = this.gauge?.gram?.market?.current_price?.usd
    if (!this.useGauge || price == null) {
      return undefined
    }
    if (this.treasuryState != null) {
      return this.formatUsdCompact((Number(this.treasuryState.totalCoins) / 1000000000) * price)
    }
    const tvl = this.gauge?.treasury?.current_tvl
    if (tvl != null) {
      return this.formatUsdCompact((tvl / 1000000000) * price)
    }
  }

  // The protocol rate — how much GRAM one hGRAM redeems for — straight from treasury state, the
  // same C / T as the unstake form's "Exchange rate" row (the stake form shows the deposit price).
  //
  // It is deliberately NOT the ratio of the gauge's two USD quotes, which this used to prefer: that
  // ratio is a market price, it trades below 1 (it read 0.9627 on the live card), and it flatly
  // contradicts both the real rate and the card's "only goes up" caption. There is no fallback on
  // purpose — until the block poller has read the treasury this is undefined, and the card renders
  // a dash rather than a number that is not the rate. controlBackgroundJobs keeps that poller
  // running on the Stats page for exactly this reason.
  get statsRateFormatted() {
    const state = this.treasuryState
    if (state != null) {
      return this.formatRate(Number(state.totalCoins) / Number(state.totalTokens) || 1)
    }
    // The gauge has no rate, so this is the one card figure that needs the Prometheus seed. Same
    // quantity the rate chart plots (hipo_treasury_hton_rate), so the card and its delta agree.
    if (this.statsSeed?.rate != null) {
      return this.formatRate(this.statsSeed.rate)
    }
  }

  get hgramStats() {
    return this.useGauge ? this.tokenStats(this.derivedHgram) : undefined
  }

  // hGRAM's figures, computed from GRAM's and the treasury's redemption rate instead of taken from
  // the gauge's hGRAM block — the same substitution the price chart makes, and for the same reason
  // (see charts/derived.ts): that block is a volume-weighted average of DEX tickers, one of which
  // has been reporting its pool inverted, and it has had hGRAM trading below GRAM, which the
  // protocol does not allow.
  //
  // Shaped like a gauge token so tokenStats formats it identically, and holders_count is passed
  // through untouched — that one comes from TonApi and was never in doubt. Falls back to the gauge
  // whole when there is no treasury state to convert with, which is the case for the first moments
  // after the island mounts.
  //
  // The gauge derives the same figures server-side now, so this is belt and braces rather than the
  // only fix — but the two deploy independently, and this is the half that is true the moment it
  // ships.
  get derivedHgram(): HipoGaugeToken | undefined {
    const hgram = this.gauge?.hgram
    const gram = this.gauge?.gram?.market
    const state = this.treasuryState
    const price = gram?.current_price?.usd

    if (price == null || state == null) {
      return hgram
    }

    const rate = Number(state.totalCoins) / Number(state.totalTokens)
    const supply = Number(state.totalTokens) / 1000000000
    if (!(rate >= 1) || !(supply > 0)) {
      return hgram
    }

    return {
      holders_count: hgram?.holders_count,
      market: {
        current_price: { usd: price * rate },
        // price × supply, written against total_coins because the treasury already holds that
        // product exactly: the GRAM staked here IS what backs every hGRAM.
        market_cap: { usd: (price * Number(state.totalCoins)) / 1000000000 },
        // Trade flow across venues, which nothing here measures. Left out so the row reads "—"
        // rather than "$0".
        total_volume: undefined,
        total_supply: supply,
        circulating_supply: supply,
        price_change_percentage_24h: this.hgramChange24h(gram?.price_change_percentage_24h),
      },
    }
  }

  // A day of holding hGRAM is a day of holding GRAM plus a day of the rate rising, and the card
  // shows two decimal places of a percent, so the second term is visible: at a 13% APY it is
  // +0.034 pp. Same arithmetic the gauge does, so the two agree to the digit.
  hgramChange24h = (gramChange?: number): number | undefined => {
    if (gramChange == null) {
      return undefined
    }
    const apy = this.gauge?.treasury?.current_apy
    const growth = apy != null && apy > -100 ? Math.pow(1 + apy / 100, 1 / 365) : 1
    return ((1 + gramChange / 100) * growth - 1) * 100
  }

  get hpoStats() {
    return this.useGauge ? this.tokenStats(this.gauge?.hpo) : undefined
  }

  get gramStats() {
    return this.useGauge ? this.tokenStats(this.gauge?.gram) : undefined
  }

  // Every field is optional: a partial gauge response must render what it has rather than blank the
  // whole section. The gauge's 24h change is in percent units, hence the /100.
  tokenStats = (token?: HipoGaugeToken): TokenStats | undefined => {
    if (token == null) {
      return undefined
    }
    const market = token.market
    const change = market?.price_change_percentage_24h
    return {
      price: market?.current_price?.usd != null ? this.formatUsdPrice(market.current_price.usd) : undefined,
      change24h: change != null ? this.formatSignedPercent(change / 100) : undefined,
      isChangePositive: (change ?? 0) >= 0,
      marketCap: market?.market_cap?.usd != null ? this.formatUsdCompact(market.market_cap.usd) : undefined,
      supply: market?.circulating_supply != null ? this.formatCompact(market.circulating_supply) : undefined,
      holders: token.holders_count != null ? this.formatCompact(token.holders_count) : undefined,
    }
  }

  // The claim button's label itself is now static ("Claim Rewards" — see Reward.tsx); this feeds
  // the muted caption shown above the button instead, so a long amount no longer stretches the
  // button on mobile. Same GRAM-only / HPO-only / both-with-"+" branching as before, undefined
  // (no caption) when nothing clears the 0.01 dust threshold.
  get claimableRewardsFormatted(): { hpo?: string; gram?: string } {
    const rewards = this.walletRewards
    const result: { hpo?: string; gram?: string } = {}
    if (rewards == null) {
      return result
    }
    if (rewards.htonSumRewards > 0.01) {
      result.hpo = this.withUnit(
        'app.model.hpo',
        this.formatNumber(rewards.htonSumRewards, { maximumFractionDigits: 2 }),
      )
    }
    if (rewards.hpoSumRewards > 0.01) {
      result.gram = this.withUnit(
        'app.model.gram',
        this.formatNumber(rewards.hpoSumRewards, { maximumFractionDigits: 2 }),
      )
    }
    return result
  }

  // The season card: undefined until the backend sends `season`, which hides the card.
  get season() {
    return this.walletRewards?.season
  }

  // True when the season has no end set yet; its end date is still to be announced.
  get seasonOpen() {
    return this.season != null && this.season.end == null
  }

  // Whole days to the season end, rounded up, never below 0.
  get seasonDaysLeft() {
    const end = this.season?.end
    if (end == null) {
      return undefined
    }
    return Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86_400_000))
  }

  // Whole hours to the season end, rounded up, never below 0; shown when under one day is left.
  get seasonHoursLeft() {
    const end = this.season?.end
    if (end == null) {
      return undefined
    }
    return Math.max(0, Math.ceil((end.getTime() - Date.now()) / 3_600_000))
  }

  // True when the season ends within the next 24 hours, so the card counts hours instead of days.
  get seasonUnderOneDay() {
    const end = this.season?.end
    if (end == null) {
      return false
    }
    const left = end.getTime() - Date.now()
    return left > 0 && left < 86_400_000
  }

  get seasonEndFormatted() {
    const end = this.season?.end
    if (end == null) {
      return undefined
    }
    return this.formatDate(end, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    })
  }

  // Penalty wins over the other two: the upgrade would not apply.
  get seasonStatus(): 'penalty' | 'claimed' | 'notClaimed' | undefined {
    const rewards = this.walletRewards
    if (rewards?.season == null) {
      return undefined
    }
    if (rewards.penaltyActive) {
      return 'penalty'
    }
    if (rewards.claimedThisSeason == null) {
      return undefined
    }
    return rewards.claimedThisSeason ? 'claimed' : 'notClaimed'
  }

  get lastClaimFormatted() {
    const rewards = this.walletRewards
    const season = rewards?.season
    // The records come newest-inserted first, which is not always newest by time: prefer one of this season.
    const claim =
      rewards?.claims?.find(
        (c) =>
          season != null && c.time != null && c.time >= season.start && (season.end == null || c.time < season.end),
      ) ?? rewards?.claims?.[0]
    if (claim == null) {
      return undefined
    }
    return {
      date: claim.time != null ? this.formatDate(claim.time, { year: 'numeric', month: 'long', day: 'numeric' }) : '—',
      amount: this.withUnit('app.model.hpo', this.formatNumber(claim.sent, { maximumFractionDigits: 2 })),
    }
  }

  get seasonClaims() {
    return (this.walletRewards?.claims ?? []).map((claim) => ({
      date: claim.time != null ? this.formatDate(claim.time, { year: 'numeric', month: 'long', day: 'numeric' }) : '—',
      amount: this.formatNumber(claim.sent, { maximumFractionDigits: 2 }),
      fee: this.formatNumber(claim.fee, { maximumFractionDigits: 2 }),
      url: claim.txHash !== '' ? 'https://tonviewer.com/transaction/' + encodeURIComponent(claim.txHash) : undefined,
      key: claim.reference || claim.txHash,
    }))
  }

  // stake_sum_rewards comes back in the same unit as each earned_rewards[].stake_reward — already
  // in whole GRAM, not nano — so this is formatted like the other *_sum_rewards totals rather than
  // through formatNano. The backend always sends this once wallet rewards have loaded, so undefined
  // here means only "not loaded yet" (Row then shows its placeholder) — zero and dust format like
  // any other amount rather than hiding the row.
  get totalEarnedFormatted() {
    if (this.walletRewards == null) {
      return undefined
    }
    return this.withUnit(
      'app.model.gram',
      this.formatNumber(this.walletRewards.stakeSumRewards ?? 0, { maximumFractionDigits: 2 }),
    )
  }

  // hton_total_rewards is the wallet's LIFETIME HPO earned for holding hGRAM, reward coefficient
  // already applied, in the same unit as earned_rewards[].hpo_reward — whole HPO, not nano. Unlike
  // hton_sum_rewards (the claimable counter, which resets on claim), this one never resets. As with
  // totalEarnedFormatted, undefined means only "not loaded yet"; zero and dust are shown as-is.
  get totalHpoEarnedFormatted() {
    if (this.walletRewards == null) {
      return undefined
    }
    return this.withUnit(
      'app.model.hpo',
      this.formatNumber(this.walletRewards.htonTotalRewards ?? 0, { maximumFractionDigits: 2 }),
    )
  }

  // Same options as the visible (non-title) reward.time in Reward.tsx's per-round rows, which should
  // format through model.formatDate as well so the two agree in every locale. Stays undefined until
  // the date itself is known, independent of the two totals above.
  get totalEarnedSinceFormatted() {
    const since = this.walletRewards?.stakeRewardsSince
    if (since != null) {
      return this.formatDate(since, { month: 'long', day: '2-digit' })
    }
  }

  setLoading(v: boolean) {
    this.loading = v
  }

  setTonClient = (endpoint: string) => {
    this.tonClient = new chain!.TonClient4({ endpoint, timeout: tonClientTimeout })
  }

  // TonConnect re-emits onStatusChange for the SAME account — connection restore, bridge
  // reconnect, the injected wallet re-sending `connect` on unlock. Those are not wallet changes,
  // and treating them as one wiped every wallet-derived value below (balances, walletAddress, and
  // walletRewards) mid-session, leaving /rewards/ back at its unhydrated state.
  setAddress = (address?: Address) => {
    if (sameAddress(this.address, address)) {
      return
    }
    clearTimeout(this.timeoutWalletRewards)
    this.address = address
    this.tonBalance = undefined
    this.isMultisig = false
    this.showMultisigGuidance = false
    this.multisigHint = false
    this.multisigWalletHint = false
    this.multisigSnapshot = undefined
    // Another wallet's balance; the field's GRAM is converted again from here on.
    this.amountMaxTokens = undefined
    this.walletAddress = undefined
    this.wallet = undefined
    this.walletState = undefined
    this.lastBlock = 0
    this.walletRewardsFetchState = 'init'
    this.walletRewards = undefined
  }

  // No scrollTo here anymore: a page switch is a real navigation now, so the ClientRouter scrolls
  // to the top going forward and restores the previous position on back/forward.
  setActivePage = (activePage: ActivePage) => {
    if (this.activePage !== activePage) {
      this.activePage = activePage
      this.controlBackgroundJobs()
    }
  }

  setStatsRange = (statsRange: StatsRange) => {
    this.statsRange = statsRange
  }

  // Only ever called to revoke: the launch parameters said Telegram, the SDK then said otherwise.
  setTelegram = (isTelegram: boolean) => {
    this.isTelegram = isTelegram
  }

  setActiveTab = (activeTab: ActiveTab) => {
    if (this.activeTab !== activeTab) {
      this.activeTab = activeTab
      this.clearAmount()
    }
  }

  // Reads the state back out of the URL, never the other way around: every in-app page switch
  // goes through navigate(), and this runs on the astro:page-load it produces. The equality
  // guards in setActivePage/setActiveTab keep it a no-op when nothing changed.
  applyPathState = () => {
    const route = routeForPathname(window.location.pathname)
    if (route == null) {
      return
    }
    this.setActivePage(route.activePage)
    if (route.activeTab != null) {
      this.setActiveTab(route.activeTab)
    }
    if (route.clubTab != null && this.clubTab !== route.clubTab) {
      this.clubTab = route.clubTab
    }
  }

  // The bare (unprefixed) route for the current page and tab — what the language switcher links to in
  // each locale. Derived from observable state, not location.pathname, so observers re-render on
  // in-app navigation.
  get activePath(): string {
    return routeForState(this.activePage, this.activeTab, this.clubTab).path
  }

  navigateToPage = (activePage: ActivePage) => {
    this.navigateToPath(
      routeForState(activePage, this.activeTab, activePage === 'club' ? 'overview' : this.clubTab).path,
    )
  }

  navigateToClubTab = (clubTab: ClubTab) => {
    this.navigateToPath(routeForState('club', this.activeTab, clubTab).path)
  }

  navigateToTab = (activeTab: ActiveTab) => {
    this.navigateToPath(routeForState('stake', activeTab).path)
  }

  // navigate() falls back to a full page load when no ClientRouter is present, so this works
  // even if the island is ever mounted on a page without view transitions. The route table holds
  // bare paths; the current locale's prefix is added here (and replaced, if `path` carried one).
  navigateToPath = (path: string) => {
    const target = localizedPath(path, this.locale)
    if (normalizePath(window.location.pathname) === target) {
      return
    }
    void navigate(target)
  }

  setUnstakeOption = (unstakeOption: UnstakeOption) => {
    if (this.unstakeOption !== unstakeOption) {
      this.unstakeOption = unstakeOption
    }
  }

  // The amount input's handler. The text stays in the field exactly as typed (the view renders
  // `amountRaw`) and the WHOLE string is re-read on every keystroke — native or ASCII digits, any
  // separator the locale uses (spec §E) — into canonical ASCII `amount`. Text that does not parse,
  // including a second thousands group the user is still typing ("1,234,5" is not yet 3 digits after
  // the second comma, on the way to "1,234,567"), marks amountInvalid: the field turns the invalid
  // colour and amountInNano is undefined, so it can never be sent as a thousand-fold smaller number.
  // Rewriting the field from the canonical value on each keystroke (as an earlier version did) would do
  // exactly that: a lone group mark has no digits after it yet, so it can only ever read as a decimal,
  // and once formatted back as the locale's decimal symbol the grouping is unreachable — fa "۱٬۰۰۰"
  // became 1.000 GRAM, never 1000.
  //
  // A second guard sits in front of that: a single character appended onto a viable state that leaves
  // no valid amount reachable (fmt.isViablePrefix) is refused outright, so the field can no longer
  // accumulate a dead string like "0,,,546164," (reported 2026-09-01) — the second comma is simply
  // never accepted. Both extra terms on the condition are load-bearing:
  //   - `raw.length === this.amountRaw.length + 1 && raw.startsWith(this.amountRaw)` restricts the
  //     guard to a single-character append. Anything else — a paste, or a deletion — goes through
  //     unfiltered, so backspacing OUT of a dead state still works: deleting the "4" from "1,234.5"
  //     gives "1,23.5", which is itself dead, but it must still land in the field for the next
  //     backspace to reach it.
  //   - `fmt.isViablePrefix(this.locale, this.amountRaw)` requires the state being typed onto to have
  //     been viable itself. Without it, a paste that is already dead (or a value carried over from a
  //     locale switch) would refuse every subsequent keystroke and the field would feel frozen — this
  //     way it only blocks the keystroke that FIRST kills viability, exactly once.
  // relocalizeAmount passes this same amountRaw back through setAmount unchanged, so the guard's
  // append check never fires for it (raw.length is never amountRaw.length + 1). setAmountToMax and
  // normalizeAmount don't call setAmount at all — they write formatInput's output straight into
  // amountRaw, which always parses.
  setAmount = (raw: string) => {
    if (
      raw.length === this.amountRaw.length + 1 &&
      raw.startsWith(this.amountRaw) &&
      !fmt.isViablePrefix(this.locale, raw) &&
      fmt.isViablePrefix(this.locale, this.amountRaw)
    ) {
      return
    }
    const before = this.amount
    this.amountRaw = raw
    if (raw.trim() === '') {
      this.amount = ''
      this.amountInvalid = false
    } else {
      const parsed = this.parseNumberInput(raw)
      this.amount = parsed ?? ''
      this.amountInvalid = parsed === undefined
    }
    // The Max snapshot outlives only a re-read that leaves the number as it was: an input event with
    // an unchanged value, relocalizeAmount re-reading the same amount, "105.5" → "105.50". Dropping it
    // there would send balance − 1 nano-hGRAM (see amountMaxTokens).
    if (this.amountMaxTokens != null) {
      const now = this.amountInvalid ? undefined : this.nanoOf(this.amount)
      if (now == null || now !== this.nanoOf(before)) {
        this.amountMaxTokens = undefined
      }
    }
  }

  setAmountToMax = () => {
    if (!this.isChainReady) {
      return
    }
    const max = this.maxAmount
    this.amount = chain!.fromNano(max)
    this.amountRaw = this.formatInput(this.amount)
    this.amountInvalid = false
    // Unstake: remember the exact balance that GRAM figure stands for (see amountMaxTokens). Not when
    // it reads 0 — no balance, or no rate to convert with — which is the field as it always was then.
    this.amountMaxTokens = !this.isStakeTabActive && max > 0n ? (this.walletState?.tokens ?? 0n) : undefined
  }

  clearAmount = () => {
    this.amountRaw = ''
    this.amount = ''
    this.amountInvalid = false
    this.amountMaxTokens = undefined
  }

  setWaitForTransaction = (wait: WaitForTransaction) => {
    this.waitForTransaction = wait
  }

  setWaitKind = (kind: PendingTx['kind']) => {
    this.waitKind = kind
  }

  setAmountAlert = (amountAlert: AmountAlert) => {
    this.amountAlert = amountAlert
  }

  beginRequest = () => {
    this.ongoingRequests += 1
  }

  endRequest = () => {
    this.ongoingRequests -= 1
  }

  // No delay: the message stays until it is replaced, cleared, or the person closes it.
  setErrorMessage = (errorMessage: string, delay?: number) => {
    this.errorMessage = errorMessage
    this.errorIsNetwork = false
    clearTimeout(this.timeoutErrorMessage)
    if (errorMessage !== '' && delay != null) {
      this.timeoutErrorMessage = setTimeout(() => {
        this.setErrorMessage('')
      }, delay)
    }
  }

  // Frozen here, not read live — see MultisigSnapshot. An amount that does not currently convert
  // is recorded as absent, which is what makes the fallback ask for one instead of guessing.
  captureMultisigSnapshot = () => {
    this.multisigSnapshot = {
      isStake: this.isStakeTabActive,
      amountInNano: this.isAmountValid && this.isAmountPositive ? this.sendAmountInNano : undefined,
      unstakeOption: this.unstakeOption,
      queryId: generateRandomQueryId(),
    }
  }

  // The multisig path. Keeper turns this link into a multisig order that keeps the payload and
  // waits for the remaining signatures, so the happy path is one press and no dialog at all.
  sendViaWalletApp = () => {
    this.captureMultisigSnapshot()
    const link = this.multisigPayloadDeepLink
    if (link == null) {
      this.multisigHint = false
      this.showMultisigGuidance = true
      return
    }
    this.multisigHint = false
    this.showMultisigGuidance = false
    this.multisigWalletHint = true
    clearTimeout(this.timeoutDeepLink)
    this.cleanupDeepLink?.()

    // Handing over a link is fire-and-forget: nothing reports back whether an app took it. The page
    // going away is the only evidence one did, and it has to be watched for rather than sampled at
    // the end — a hidden page's timers can be deferred until it is foregrounded, and a callback
    // that only looked at that moment would see a visible page and wrongly conclude nothing opened.
    let handedOver = false
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handedOver = true
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    this.cleanupDeepLink = () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      this.cleanupDeepLink = undefined
    }

    window.location.href = link

    this.timeoutDeepLink = setTimeout(() => {
      this.cleanupDeepLink?.()
      if (handedOver || document.visibilityState !== 'visible' || !document.hasFocus()) {
        // The order is the wallet app's now, so the field has done its job. Cleared here rather
        // than on completion the way the TonConnect path does it, because a multisig request can
        // sit for days waiting on its remaining signatures — there is nothing to wait for.
        this.clearAmount()
      } else {
        // Nothing took the link: a desktop browser with no handler for the scheme, or a wallet that
        // ignores the scheme. The snapshot is deliberately not recaptured, so the order shown is
        // the one the link carried, down to the query id — and the amount stays in the field,
        // since the user has not finished with it yet.
        this.showMultisigFallback()
      }
    }, 2500)
  }

  showMultisigFallback = () => {
    this.multisigHint = false
    this.showMultisigGuidance = true
  }

  openMultisigGuidance = () => {
    this.captureMultisigSnapshot()
    this.multisigHint = false
    this.showMultisigGuidance = true
  }

  closeMultisigGuidance = () => {
    this.showMultisigGuidance = false
    this.multisigSnapshot = undefined
  }

  hideMultisigWalletHint = () => {
    this.multisigWalletHint = false
  }

  showMultisigHint = () => {
    this.multisigHint = true
    clearTimeout(this.timeoutMultisigHint)
    this.timeoutMultisigHint = setTimeout(() => {
      this.hideMultisigHint()
    }, 15000)
  }

  hideMultisigHint = () => {
    this.multisigHint = false
    clearTimeout(this.timeoutMultisigHint)
  }

  setWalletRewardsFetchState = (state: WalletRewardsFetchState) => {
    this.walletRewardsFetchState = state
  }

  loadWalletRewards = async () => {
    const address = this.address
    if (address == null || this.walletRewardsFetchState === 'loading') {
      return
    }

    this.setWalletRewardsFetchState('loading')

    const url = 'https://api.hipogang.io/wallet-rewards?address=' + address.toString()

    try {
      this.beginRequest()

      const rewards = await fetch(url, { headers: { Accept: 'application/json' } })
        .then((res) => res.json())
        .then((res) => {
          const ok = res?.ok ?? false
          const rewards = res?.result
          if (!ok) {
            throw new Error()
          } else {
            return rewards
          }
        })

      const walletRewards: WalletRewards = {
        clubLevel: rewards.club_level,
        rewardCoefficients: rewards.reward_coefficients,
        htonHpoRewardRate: rewards.hton_hpo_reward_rate,
        hpoSumRewards: +rewards.hpo_sum_rewards,
        htonSumRewards: +rewards.hton_sum_rewards,
        stakeSumRewards: rewards.stake_sum_rewards != null ? +rewards.stake_sum_rewards : undefined,
        stakeRewardsSince:
          // 0 means "no history yet" on the wire, not the epoch.
          +rewards.stake_rewards_since > 0 ? new Date(+rewards.stake_rewards_since * 1_000) : undefined,
        htonTotalRewards: rewards.hton_total_rewards != null ? +rewards.hton_total_rewards : undefined,
        season: parseSeason(rewards.season),
        penaltyActive: rewards.penalty_active != null ? !!rewards.penalty_active : undefined,
        claimedThisSeason: rewards.claimed_this_season != null ? !!rewards.claimed_this_season : undefined,
        claims: Array.isArray(rewards.hton_reward_withdrawals)
          ? rewards.hton_reward_withdrawals
              .filter((claim: any) => claim != null && typeof claim === 'object')
              .map((claim: any) => ({
                reference: String(claim.reference ?? ''),
                time: claimTime(claim),
                sent: +claim.sent || 0,
                fee: +claim.fee || 0,
                txHash: String(claim.tx_hash ?? ''),
              }))
          : undefined,
        earnedRewards: rewards.earned_rewards
          .filter((reward: any) => +reward.ton_reward > 0 || +reward.hpo_reward > 0)
          .map((reward: any) => ({
            roundSince: new Date(reward.round_since * 1_000),
            time: new Date(reward.time * 1_000),
            stakeReward: +reward.stake_reward || 0,
            tonReward: +reward.ton_reward || 0,
            hpoReward: +reward.hpo_reward || 0,
          })),
      }

      // The wallet changed while this was in flight: setAddress re-armed the load for the new one.
      if (!sameAddress(address, this.address)) {
        return
      }
      runInAction(() => {
        this.walletRewards = walletRewards
      })

      this.setWalletRewardsFetchState('done')
    } catch {
      if (!sameAddress(address, this.address)) {
        return
      }
      // The endpoint has no caching and briefly 503s during a backend deploy, so 'error' must not
      // be terminal. Dropping back to 'init' re-arms the autorun above, which refetches; any data
      // already on screen stays on screen meanwhile (this catch never clears walletRewards).
      this.setWalletRewardsFetchState('error')
      clearTimeout(this.timeoutWalletRewards)
      this.timeoutWalletRewards = setTimeout(() => {
        this.setWalletRewardsFetchState('init')
      }, retryWalletRewardsDelay)
    } finally {
      this.endRequest()
    }
  }

  // TonAccess is dead, so the endpoint is picked here instead of discovered: primary first, with
  // automatic failover to the public one. Runs once, from an autorun with no observable inputs.
  // Reading isChainReady inside the autorun that calls this is what restarts the polling chain
  // once ./chain.ts lands: setTonClient needs TonClient4, and the readLastBlock autorun then
  // re-runs off the `tonClient` observable it sets.
  connectTonEndpoint = () => {
    if (!this.isChainReady) {
      return
    }
    this.switchTonEndpoint(forcedEndpoint ?? primaryEndpoint)
  }

  // A swap is just a new TonClient4 — cheap and stateless — and the polling autoruns restart
  // themselves off the observable client. lastBlock resets because the "older block" guard below
  // compares against a seqno the previous endpoint reported, and the two are minutes apart at
  // worst; without the reset a swap-back to a slightly lagging primary would fail every read.
  switchTonEndpoint = (endpoint: string) => {
    if (this.tonEndpoint === endpoint) {
      return
    }
    this.tonEndpoint = endpoint
    this.tonEndpointFailures = 0
    this.lastBlock = 0
    this.setTonClient(endpoint)
  }

  // Called after retry() has already exhausted its attempts, so only whole failed read cycles
  // count, and only consecutive ones — every successful read zeroes the counter.
  countTonEndpointFailure = () => {
    this.tonEndpointFailures += 1
    if (this.tonEndpointFailures >= endpointFailureThreshold) {
      this.failOverTonEndpoint()
    }
  }

  // Returns whether it swapped, so a caller mid-read can abandon its cycle: the swap has already
  // restarted the read on the other endpoint.
  failOverTonEndpoint = (): boolean => {
    if (forcedEndpoint != null || this.tonEndpoint !== primaryEndpoint) {
      return false
    }
    this.switchTonEndpoint(fallbackEndpoint)
    this.scheduleTonEndpointProbe()
    return true
  }

  scheduleTonEndpointProbe = () => {
    clearTimeout(this.timeoutEndpointProbe)
    this.timeoutEndpointProbe = setTimeout(() => void this.probeTonEndpoint(), endpointProbeDelay)
  }

  // Probes through a throwaway client of its own — a single GET /block/latest, no retry() — so it
  // can never disturb the reads in flight on the active one.
  probeTonEndpoint = async () => {
    if (this.tonEndpoint !== fallbackEndpoint) {
      return
    }
    try {
      const client = new chain!.TonClient4({ endpoint: primaryEndpoint, timeout: tonClientTimeout })
      const lastBlock = await client.getLastBlock()
      if (isStaleBlock(lastBlock.now)) {
        throw new Error('stale block')
      }
      this.switchTonEndpoint(primaryEndpoint)
    } catch {
      this.scheduleTonEndpointProbe()
    }
  }

  // The stake form needs a live view: balances, the rate and the fee lines move under someone who
  // is mid-decision. Stats, Rewards and Club are snapshots to read, so they poll at the 5 minute
  // cadence instead — they cannot stop reading altogether (the rate has no gauge fallback; the
  // balance comes off the chain). Arriving on them reads once at once: the readLastBlock autorun
  // re-runs on the page change (and on a wallet connect). resume() does the same on every polling page,
  // on an in-app navigation and when the tab regains visibility. The failure path in readLastBlock
  // deliberately does not come through here — a read that failed must still be retried on
  // retryDelay, or a page would sit on an error with nothing to clear it.
  scheduleNextBlockRead = () => {
    clearTimeout(this.timeoutReadLastBlock)
    const slow = this.activePage === 'stats' || this.activePage === 'reward' || this.activePage === 'club'
    const delay = slow ? updateLastBlockStatsDelay : updateLastBlockDelay
    this.timeoutReadLastBlock = setTimeout(() => void this.readLastBlock(), delay)
  }

  readLastBlock = async () => {
    const tonClient = this.tonClient
    const address = this.address
    // Read before the document.hidden check, so the autorun in init() tracks the page even when its
    // first run comes while the tab is hidden (a page opened in a background tab).
    const activePage = this.activePage
    clearTimeout(this.timeoutReadLastBlock)
    // /hpo/ shows only the header and /defi/ is a list of links: neither needs a balance or contract
    // state, so they neither read nor re-arm the timer — whichever path brought us here (the autorun in
    // init() re-runs on every page change, a pending transaction's finally, the retry). Leaving them
    // re-runs the autorun, which reads at once (specs/one-header-across-site.md, phase 2).
    if (document.hidden || activePage === 'hpo' || activePage === 'defi') {
      // These pages never read, so nothing would ever clear a network error carried over to them.
      if (!document.hidden && this.errorIsNetwork) {
        this.setErrorMessage('')
      }
      return
    }
    this.scheduleNextBlockRead()

    if (tonClient == null || chain?.treasuryAddress == null) {
      runInAction(() => {
        this.tonBalance = undefined
        this.treasury = undefined
        this.treasuryState = undefined
        this.pendingTake = undefined
        this.walletAddress = undefined
        this.wallet = undefined
        this.walletState = undefined
      })
      return
    }

    try {
      this.beginRequest()
      const lastBlockInfo = await retry(() => tonClient.getLastBlock())
      // Up but stale is the failure an HTTP status can't show, and retrying never clears it, so it
      // swaps at once instead of waiting out the threshold. Nothing to do if the swap is refused
      // (already on the fallback, or overridden): a stale block still reads correctly.
      if (isStaleBlock(lastBlockInfo.now) && this.failOverTonEndpoint()) {
        return
      }
      this.tonEndpointFailures = 0
      const lastBlock = lastBlockInfo.last.seqno
      if (lastBlock < this.lastBlock) {
        throw new Error('older block')
      }
      const treasury = tonClient.openAt(lastBlock, chain!.Treasury.createFromAddress(chain!.treasuryAddress))

      const readTreasuryState = retry(treasury.getTreasuryState)

      const readMaxBurnableTokens = retry(treasury.getMaxBurnableTokens)

      const readPendingTake = retry(treasury.getPendingTake).then((value) => value.pendingTake)

      const readAccountInfo =
        address == null
          ? Promise.resolve(undefined)
          : retry(() => tonClient.getAccountLite(lastBlock, address)).then((value) => ({
              tonBalance: BigInt(value.account.balance.coins),
              codeHash: value.account.state.type === 'active' ? value.account.state.codeHash : undefined,
            }))

      const lastParent = this.treasuryState?.parent
      const readWallet: Promise<[Address, OpenedContract<Wallet>, Model['walletState']] | undefined> =
        address == null || lastParent == null
          ? Promise.resolve(undefined)
          : // setAddress clears walletAddress, so one present while the address is still this read's
            // own was found for it; one from another wallet (switched away and back) is looked up again
            (sameAddress(address, this.address) && this.walletAddress != null
              ? Promise.resolve(this.walletAddress)
              : retry(() =>
                  tonClient.openAt(lastBlock, chain!.Parent.createFromAddress(lastParent)).getWalletAddress(address),
                )
            ).then(async (walletAddress) => {
              const wallet = tonClient.openAt(lastBlock, chain!.Wallet.createFromAddress(walletAddress))
              const walletState = await wallet.getWalletState().catch((e: unknown) => {
                if (e instanceof Error && 'message' in e && e.message === 'Exit code: -256') {
                  return undefined // wallet does not exists
                } else {
                  throw e
                }
              })
              return [walletAddress, wallet, walletState]
            })

      const parallel: [
        Promise<TreasuryConfig>,
        Promise<bigint>,
        Promise<{ tonBalance: bigint; codeHash: string | undefined } | undefined>,
        Promise<[Address, OpenedContract<Wallet>, Model['walletState']] | undefined>,
        Promise<bigint>,
      ] = [readTreasuryState, readMaxBurnableTokens, readAccountInfo, readWallet, readPendingTake]
      const [treasuryState, maxBurnableTokens, accountInfo, hton, pendingTake] = await Promise.all(parallel)
      let [walletAddress, wallet, walletState] = hton ?? []

      if (walletAddress == null && address != null && treasuryState.parent != null) {
        try {
          const openedParent = tonClient.openAt(lastBlock, chain!.Parent.createFromAddress(treasuryState.parent))
          ;[walletAddress, wallet, walletState] = await retry(() => openedParent.getWalletAddress(address)).then(
            async (walletAddress) => {
              const wallet = tonClient.openAt(lastBlock, chain!.Wallet.createFromAddress(walletAddress))
              const walletState = await wallet.getWalletState().catch((e: unknown) => {
                if (e instanceof Error && 'message' in e && e.message === 'Exit code: -256') {
                  return undefined // wallet does not exists
                } else {
                  throw e
                }
              })
              return [walletAddress, wallet, walletState]
            },
          )
        } catch {
          // ignore
        }
      }

      // The wallet changed while this read was in flight. Its wallet fields belong to the old address,
      // and walletAddress would stick (later reads reuse it); the read setAddress started replaces it.
      if (!sameAddress(address, this.address)) {
        return
      }
      runInAction(() => {
        this.tonBalance = accountInfo?.tonBalance
        this.isMultisig = accountInfo?.codeHash != null && multisigCodeHashes.includes(accountInfo.codeHash)
        this.treasury = treasury
        this.treasuryState = treasuryState
        this.maxBurnableTokens = maxBurnableTokens
        this.pendingTake = pendingTake
        this.walletAddress = walletAddress
        this.wallet = wallet
        this.walletState = walletState
        this.lastBlock = lastBlock
        // The network answered again: drop its error, but not an unrelated one.
        if (this.errorIsNetwork) {
          this.setErrorMessage('')
        }
      })
      signalAppReady()
    } catch {
      if (!sameAddress(address, this.address)) {
        return
      }
      // /hpo/ and /defi/ show nothing read from the chain, so a read that fails there (one already in
      // flight when the page changed, or a failover's restarted read) says nothing to the visitor.
      if (this.activePage !== 'hpo' && this.activePage !== 'defi') {
        this.setErrorMessage(this.t('app.model.errorTonAccess'))
        this.errorIsNetwork = true
      }
      clearTimeout(this.timeoutReadLastBlock)
      this.timeoutReadLastBlock = setTimeout(() => void this.readLastBlock(), retryDelay)
      // Last, so that a failover's restarted read owns the timer, not this retry.
      this.countTonEndpointFailure()
    } finally {
      this.endRequest()
    }
  }

  pause = () => {
    clearTimeout(this.timeoutDeepLink)
    this.cleanupDeepLink?.()
    clearTimeout(this.timeoutReadLastBlock)
    clearTimeout(this.timeoutEndpointProbe)
  }

  // Re-arming the probe here is what keeps it a single self-scheduling chain: paused with the rest
  // of the polling, and never duplicated by a page swap or a visibility change.
  resume = () => {
    void this.readLastBlock()
    if (this.tonEndpoint === fallbackEndpoint) {
      this.scheduleTonEndpointProbe()
    }
  }

  // The block poller feeds the stake form and — since the rate card must show the protocol rate or
  // nothing at all (see statsRateFormatted) — the Stats page too. Every other page pauses it.
  // Every page that polls resumes when the tab is shown again; before 2026-11-14 only Stake and Stats did, so
  // Rewards and Club stopped reading for good after the tab had been hidden once.
  controlBackgroundJobs = () => {
    const polls = ['stake', 'stats', 'reward', 'club', 'borrowers'].includes(this.activePage)
    if (!document.hidden && polls) {
      this.resume()
    } else {
      this.pause()
    }
  }

  // The wallet keeps only one session per dapp, so connecting to Hipo from another device
  // or browser silently drops this one while the UI still shows the wallet as connected.
  // A request over a dropped session never gets an answer, so bound every request by its
  // validUntil window and drop the stale session when the wallet stays silent.
  //
  // `landed`, when given, resolves true once the transaction is seen on chain (see watchForSent).
  // That counts as the wallet's answer: the race ends with LANDED, the session is left alone, and
  // the request's own later rejection is ignored.
  private guardSession<T>(tonConnectUI: TonConnectUI, send: Promise<T>): Promise<T>
  private guardSession<T>(
    tonConnectUI: TonConnectUI,
    send: Promise<T>,
    landed: Promise<boolean>,
  ): Promise<T | typeof LANDED>
  private async guardSession<T>(
    tonConnectUI: TonConnectUI,
    send: Promise<T>,
    landed?: Promise<boolean>,
  ): Promise<T | typeof LANDED> {
    let timer: ReturnType<typeof setTimeout> | undefined = undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new StaleSessionError())
      }, txValidUntil * 1000)
    })
    const races: Promise<T | typeof LANDED>[] = [send, timeout]
    if (landed != null) {
      races.push(landed.then((found) => (found ? LANDED : new Promise<never>(() => undefined))))
    }

    try {
      const result = await Promise.race(races)
      if (result === LANDED) {
        send.catch(() => undefined)
      }
      return result
    } catch (e) {
      send.catch(() => undefined)
      if (e instanceof StaleSessionError || isNotConnectedError(e)) {
        void tonConnectUI.disconnect()
        this.setErrorMessage(this.t('app.model.errorSessionExpired'))
      }
      throw e
    } finally {
      clearTimeout(timer)
    }
  }

  guardedSendTransaction = (tx: SendTransactionRequest): Promise<SendTransactionResponse> => {
    const tonConnectUI = this.tonConnectUI
    if (tonConnectUI == null) {
      return Promise.reject(new NotConnectedError())
    }
    return this.guardSession(tonConnectUI, tonConnectUI.sendTransaction(tx))
  }

  // The same, also watching the chain: resolves with LANDED when `landed` finds the transaction
  // before the wallet answers. See guardSession.
  guardedSendTransactionWatched = (
    tx: SendTransactionRequest,
    landed: Promise<boolean>,
  ): Promise<SendTransactionResponse | typeof LANDED> => {
    const tonConnectUI = this.tonConnectUI
    if (tonConnectUI == null) {
      return Promise.reject(new NotConnectedError())
    }
    return this.guardSession(tonConnectUI, tonConnectUI.sendTransaction(tx), landed)
  }

  // The connect-and-stake half of the same guard. With enableEmbeddedRequest the call no longer
  // throws when no wallet is connected: it opens the connect modal and folds the deposit into the
  // connect URL, so the wallet asks once for both. It resolves to an envelope rather than a
  // response — see connectAndStake for what the three outcomes mean.
  guardedSendEmbeddedTransaction = (tx: SendTransactionRequest): Promise<EmbeddedSendTransactionResponse> => {
    const tonConnectUI = this.tonConnectUI
    if (tonConnectUI == null) {
      return Promise.reject(new NotConnectedError())
    }
    return this.guardSession(tonConnectUI, tonConnectUI.sendTransaction(tx, { enableEmbeddedRequest: true }))
  }

  send = () => {
    // GRAM on the stake tab, hGRAM on the unstake tab — see sendAmountInNano.
    const amountInNano = this.sendAmountInNano
    if (
      this.address != null &&
      this.isAmountValid &&
      this.isAmountPositive &&
      amountInNano != null &&
      amountInNano > 0n &&
      this.treasury != null &&
      this.wallet != null &&
      this.tonConnectUI != null &&
      this.tonBalance != null
    ) {
      if (this.isMultisig) {
        this.sendViaWalletApp()
        return
      }

      const queryId = generateRandomQueryId()

      const message = this.isStakeTabActive
        ? chain!.createDepositMessage(this.treasury.address, amountInNano, queryId)
        : chain!.createUnstakeMessage(this.wallet.address, amountInNano, this.unstakeOption, queryId)

      const tx: SendTransactionRequest = {
        validUntil: Math.floor(Date.now() / 1000) + txValidUntil,
        network: tonConnect!.CHAIN.MAINNET,
        from: this.address.toRawString(),
        messages: [message],
      }
      // Read before sending: `clearAmount` runs on completion, and the unstake option is a live
      // control the user can still move while the wallet dialog is open.
      const isStake = this.isStakeTabActive
      const pending: PendingTx = {
        kind: isStake ? 'stake' : 'unstake',
        // hGRAM for an unstake, GRAM for a stake — the spec asks for `amount_gram` on both.
        amountGram: Number(chain!.fromNano(amountInNano)),
        unstakeType: isStake ? undefined : this.unstakeOption,
      }
      // Fired here rather than on success, so the funnel counts everyone who reached the wallet
      // dialog — the ones who never sign are exactly the number worth knowing.
      if (isStake) {
        track('stake_initiated', { amount_gram: pending.amountGram })
      }

      // The wallet may sign and broadcast without its reply ever reaching us (seen with Keeper,
      // 2026-11-28), so the chain is watched too; see watchForSent.
      const watch = new AbortController()
      const landed = this.watchForSent(queryId, watch.signal)
      const sender = this.address
      this.reconnectRequested = false
      this.startNoAnswerTimer()
      void this.guardedSendTransactionWatched(tx, landed).then(
        (response) => {
          this.clearNoAnswer()
          watch.abort()
          if (response === LANDED) {
            closeTonConnectActionModal()
          }
          return this.waitForCompletion(queryId, pending).then(() => {
            this.clearAmount()
          })
        },
        (e: unknown) => {
          this.clearNoAnswer()
          if (this.reconnectRequested) {
            // The visitor gave up on this request, but the wallet may have signed it anyway (its
            // reply lost, as with Keeper on 2026-11-28). Keep watching the chain until validUntil
            // passes, so a deposit that lands is shown and not made twice.
            void landed.then((found) => {
              if (!found) {
                return
              }
              // waitForCompletion reads the connected address. Back on the same wallet, show the
              // progress; otherwise just empty the field, so the same amount is not sent again.
              if (this.address?.equals(sender) === true) {
                return this.waitForCompletion(queryId, pending).then(() => {
                  this.clearAmount()
                })
              }
              this.clearAmount()
            })
            return
          }
          watch.abort()
          if (!(e instanceof StaleSessionError) && !isNotConnectedError(e)) {
            this.showMultisigHint()
          }
        },
      )
    }
  }

  // Whether the wallet that just connected can read an embedded request at all. TonConnect's own
  // desktop and Telegram flows check this before folding one in, but its multi-wallet mobile link
  // does not: it cannot know which wallet will answer, so it attaches the request either way and
  // marks it dispatched. Believing that for a wallet with no EmbeddedRequest feature would put the
  // visitor in front of a five-minute wait for a deposit no wallet ever saw.
  private get walletTookEmbeddedRequest() {
    const features = this.tonConnectUI?.wallet?.device.features
    return features?.some((feature) => typeof feature === 'object' && feature.name === 'EmbeddedRequest') ?? false
  }

  // One wallet round-trip instead of two: the deposit rides inside the connect URL, so the wallet
  // shows the connection and the transaction on a single screen. TonConnect only folds it in when
  // the chosen wallet advertises the EmbeddedRequest feature and the encoded URL stays under its
  // 1024-character budget (a deposit request is well under 300), and only over the http bridge —
  // injected extensions and WalletConnect never take this path. Every other case simply connects,
  // which leaves the visitor exactly where the old Connect button left them.
  connectAndStake = () => {
    if (!this.beginConnect()) {
      return
    }
    void this.ensureWalletSettled().then(() => {
      // A stored session finished restoring while the press was in flight, so this is an ordinary
      // Stake after all. send() needs the first account read of the restored address before it will
      // do anything, so wait for that rather than drop the press on the floor.
      if (this.isWalletConnected) {
        this.endConnect()
        void when(() => this.tonBalance != null, { timeout: waitForAccountTimeout })
          .then(() => {
            this.send()
          })
          .catch(() => undefined)
        return
      }

      const tonConnectUI = this.tonConnectUI
      const treasury = this.treasury
      const amountInNano = this.amountInNano

      // Chain or treasury still missing: fall back to a plain connect rather than guess an amount.
      if (tonConnectUI == null || treasury == null || amountInNano == null || amountInNano <= 0n) {
        void tonConnectUI?.openModal().then(this.endConnect)
        return
      }

      const queryId = generateRandomQueryId()
      const tx: SendTransactionRequest = {
        validUntil: Math.floor(Date.now() / 1000) + txValidUntil,
        network: tonConnect!.CHAIN.MAINNET,
        // No `from`: the account is only known once the connect half of this same call resolves.
        messages: [chain!.createDepositMessage(treasury.address, amountInNano, queryId)],
      }
      const pending: PendingTx = { kind: 'stake', amountGram: Number(chain!.fromNano(amountInNano)) }

      // The wallet service is reached once its list is in. Inside a wallet's own browser no window
      // opens, so this, not the window, ends the press.
      void tonConnectUI.getWallets().then(this.endConnect, () => undefined)
      void this.guardedSendEmbeddedTransaction(tx).then(
        async (result) => {
          // `dispatched` means the deposit travelled in the connect URL but no signed result came
          // back — the wallet may already have submitted it. Resending would risk staking twice,
          // so hand it to waitForCompletion instead: it decides by finding this queryId on chain,
          // which is how the normal path decides too, and ends in the same timeout dialog if it
          // never lands. `dispatched: false` means the wallet never saw the deposit at all; the
          // visitor is now connected and the button is a plain Stake from here.
          if (!result.hasResponse && !(result.connectResult.dispatched && this.walletTookEmbeddedRequest)) {
            return
          }
          // Fired once the deposit actually reached the wallet, not on the press: unlike the
          // connected path, a press here can end in a bare connect, and counting those would
          // double up against the Stake press that follows.
          track('stake_initiated', { amount_gram: pending.amountGram })
          // onStatusChange sets the address as the connection completes, but waitForCompletion
          // reads the chain as the connected account, so give it the moment it needs rather than
          // report an unreachable network.
          await when(() => this.address != null, { timeout: waitForAddressTimeout }).catch(() => undefined)

          // Whether the account is a multisig is only knowable once it is connected, so unlike
          // send() this path cannot route around one up front. A multisig wallet won't sign a
          // TonConnect request at all, and waiting five minutes to discover that is no answer:
          // once the first account read settles the question, say so instead.
          if (!result.hasResponse) {
            await when(() => this.tonBalance != null, { timeout: waitForAccountTimeout }).catch(() => undefined)
            if (this.isMultisig) {
              this.showMultisigHint()
              return
            }
          }

          await this.waitForCompletion(queryId, pending)
          this.clearAmount()
        },
        (e: unknown) => {
          // Same reading as the connected path, minus one case it can't have: this press also
          // covers the connect step, and closing the wallet picker rejects here too. Nothing was
          // ever signed then, so the multisig hint — which exists to explain a wallet that takes
          // a transaction and never returns it — would be answering a question nobody asked.
          if (this.address != null && !(e instanceof StaleSessionError) && !isNotConnectedError(e)) {
            this.showMultisigHint()
          }
        },
      )
    })
  }

  // The head block is the only mutable read in this loop, and it arrives old. The gateway caches
  // it with nginx's `use_stale updating` plus a 5s browser max-age, so a visitor who has been
  // sitting on /stake/ polling every 10s is handed a block 12-16s behind the chain — and every
  // read below is pinned to that seqno, so the whole wait inherits the lag. Measured 2026-09-10
  // against v4.hipo.finance: 12.4s median as the app asks for it, 2-3s with both caches defeated.
  // Hence a URL neither layer has seen. TonClient4 stays the fallback rather than the default,
  // because it is the one that goes through the caches; it also owns failover, so a fetch that
  // fails for any reason hands the question back to it rather than guessing.
  private readHeadSeqno = async (tonClient: TonClient4, retries = retryAttempts): Promise<number> => {
    const endpoint = this.tonEndpoint
    if (endpoint !== '') {
      try {
        const response = await fetch(`${endpoint}/block/latest?_=${Date.now().toString()}`, { cache: 'no-store' })
        if (response.ok) {
          const seqno = ((await response.json()) as { last?: { seqno?: number } }).last?.seqno
          if (typeof seqno === 'number') {
            return seqno
          }
        }
      } catch {
        // Fall through to the client below.
      }
    }
    return (await retry(() => tonClient.getLastBlock(), retries)).last.seqno
  }

  // Whether this request's transaction shows up on chain, whatever the wallet says. The wallet
  // signed and broadcast but its bridge reply was lost (seen with Keeper, 2026-11-28), so the chain
  // is the other way to learn the request went out. Never throws; false when aborted, when the
  // validUntil window passes, or when there is no client or address to look with.
  private watchForSent = async (queryId: bigint, signal: AbortSignal): Promise<boolean> => {
    const tonClient = this.tonClient
    const address = this.address
    if (tonClient == null || address == null) {
      return false
    }
    const deadline = Date.now() + txValidUntil * 1000
    let scannedSeqno = 0
    // The newest lt scanned so far. Unset until the first successful read; that first batch is
    // scanned too, so a transaction that landed before it is not missed.
    let baseline: string | undefined = undefined
    let started = false

    while (!signal.aborted && Date.now() < deadline) {
      await sleep(watchForSentDelay)
      if (signal.aborted) {
        return false
      }
      try {
        const seqno = await this.readHeadSeqno(tonClient, 1)
        if (signal.aborted) {
          return false
        }
        if (seqno === scannedSeqno) {
          continue
        }
        const last = (await tonClient.getAccountLite(seqno, address)).account.last
        if (signal.aborted) {
          return false
        }
        scannedSeqno = seqno
        if (last == null || (started && last.lt === baseline)) {
          started = true
          continue
        }
        const txs = await tonClient.getAccountTransactions(address, BigInt(last.lt), Buffer.from(last.hash, 'base64'))
        started = true
        baseline = last.lt
        for (const txBlock of txs) {
          const outMessage = txBlock.tx.outMessages.get(0)
          if (outMessage == null) {
            continue
          }
          const outPayload = outMessage.body.beginParse()
          if (outPayload.remainingBits >= 32 + 64) {
            outPayload.skip(32)
            if (outPayload.loadUintBig(64) === queryId) {
              return true
            }
          }
        }
      } catch {
        // A failed read just waits for the next turn.
        continue
      }
    }
    return false
  }

  // What a message arriving back at the visitor's own wallet says actually happened. Read from
  // the request that was sent, not the tab, because the tab is a live control the visitor can
  // still move while this dialog is open.
  private outcomeOf = (op: number, kind: PendingTx['kind']): TxOutcome | undefined => {
    switch (op) {
      case opTransferNotification:
      case opWithdrawalNotification:
        return 'done'
      case opOwnershipAssigned:
        // A bill. The request is accepted and pays out when the round settles, which is exactly
        // what the Full unstake option asks for — so this is the ordinary outcome there, not an
        // edge case. A deposit only lands here if instant_mint is ever turned off.
        return 'queued'
      case opGasExcess:
        // On an unstake this is the instant rollback: liquidity fell short between the estimate
        // and the burn, and nothing moved. On a deposit the same op is just change coming back
        // and says nothing about the outcome, so it is not an answer.
        return kind === 'stake' ? undefined : 'rejected'
      default:
        return undefined
    }
  }

  waitForCompletion = async (queryId: bigint, pending?: PendingTx) => {
    const tonClient = this.tonClient
    const address = this.address
    // The tab can move under a wait that is already running, so the request's own kind is what
    // decides how its answer is read.
    const kind: PendingTx['kind'] = pending?.kind ?? (this.isStakeTabActive ? 'stake' : 'unstake')
    this.setWaitKind(kind)

    if (tonClient == null || address == null) {
      this.setWaitForTransaction('unreachable')
      return
    }

    this.setWaitForTransaction('signed')

    try {
      clearTimeout(this.timeoutReadLastBlock)

      // Poll until the transaction's validUntil window has passed, after which it can
      // no longer land on-chain.
      const deadline = Date.now() + txValidUntil * 1000

      // Whether the chain answered even once. A wait that never managed a single read cannot claim
      // the transaction is missing — only that we could not look.
      let everRead = false

      // The account cannot have changed until the head moves, and the two reads below are the
      // expensive half of an iteration. Scanning the same block again answers the same question.
      let scannedSeqno = 0

      while (Date.now() < deadline) {
        await sleep(waitForCompletionDelay)

        let txs
        try {
          const lastBlock = await this.readHeadSeqno(tonClient)
          if (lastBlock === scannedSeqno) {
            continue
          }
          scannedSeqno = lastBlock
          const last = (await retry(() => tonClient.getAccountLite(lastBlock, address))).account.last
          everRead = true
          if (last == null) {
            continue
          }
          txs = await retry(() =>
            tonClient.getAccountTransactions(address, BigInt(last.lt), Buffer.from(last.hash, 'base64')),
          )
        } catch {
          // One failed read says nothing about the transaction, so keep polling until validUntil
          // passes rather than abandoning the wait. Before 2026-08-25 this rejection escaped to the
          // catch below and ended the wait seconds after a stake that had in fact landed.
          continue
        }

        // Transactions come back newest-first and one batch can hold several messages from this
        // queryId, so read the whole batch and then decide, rather than believing whichever the
        // endpoint happened to return first.
        let outcome: TxOutcome | undefined

        for (const txBlock of txs) {
          const tx = txBlock.tx
          if (tx.description.type !== 'generic' || tx.inMessage == null) {
            continue
          }

          const info = tx.inMessage.info
          const inPayload = tx.inMessage.body.beginParse()
          if (info.type === 'internal' && info.bounced) {
            // A bounce carries 0xFFFFFFFF and then the first 256 bits of the message that was
            // refused, so the queryId is one field further in than usual. Read the plain way it
            // parses as op 0xFFFFFFFF with the original op standing where the queryId belongs,
            // matches nothing, and leaves the visitor watching a spinner for the full validUntil
            // window before being told the transaction could not be found — about a request that
            // failed in the same second.
            if (inPayload.remainingBits >= 32 + 32 + 64) {
              inPayload.skip(32 + 32)
              if (inPayload.loadUintBig(64) === queryId) {
                outcome = strongerOutcome(outcome, 'bounced')
                continue
              }
            }
          } else if (info.type === 'internal' && inPayload.remainingBits >= 32 + 64) {
            const op = inPayload.loadUint(32)
            if (inPayload.loadUintBig(64) === queryId) {
              outcome = strongerOutcome(outcome, this.outcomeOf(op, kind))
              continue
            }
          }

          const outMessage = tx.outMessages.get(0)
          if (outcome == null && this.waitForTransaction === 'signed' && outMessage != null) {
            const outPayload = outMessage.body.beginParse()
            if (outPayload.remainingBits >= 32 + 64) {
              outPayload.skip(32)
              if (outPayload.loadUintBig(64) === queryId) {
                this.setWaitForTransaction('sent')
                break
              }
            }
          }
        }

        if (outcome != null) {
          // Say so first. The refresh below is four contract reads that only update the balances
          // behind the dialog, and holding the message for them added half a second to two
          // seconds to every stake.
          this.setWaitForTransaction(outcome)
          await this.readLastBlock()
          clearTimeout(this.timeoutReadLastBlock)
          if (pending != null && (outcome === 'done' || outcome === 'queued')) {
            track(kind === 'stake' ? 'stake_confirmed' : 'unstake_confirmed', {
              amount_gram: pending.amountGram,
              wallet_name: kind === 'stake' ? this.connectedWalletName : undefined,
              unstake_type: pending.unstakeType,
              // Without this the funnel counts a Full unstake as completed the moment its bill is
              // issued, and a Full unstake is most of them. A rollback is not counted at all.
              settlement: outcome === 'done' ? 'instant' : 'queued',
            })
          }
          return
        }
      }

      this.setWaitForTransaction(everRead ? 'timeout' : 'unreachable')
    } catch {
      this.setWaitForTransaction('unreachable')
    } finally {
      this.scheduleNextBlockRead()
    }
  }

  // Called on init. A visitor with a stored session gets the wallet layer fetched straight away,
  // so the header's pill resolves to their address without them doing anything — that restore is
  // the only reason this ran eagerly before. Everyone else pays nothing until they press Connect,
  // which is the whole point: on a first visit the ~750 KB never loads at all.
  initTonConnect = () => {
    if (hasStoredWalletSession()) {
      void this.ensureWallet()
    }
  }

  // Fetches the chain layer (once). Started from init() on every page but /defi/, which needs no
  // chain data at all, and from ensureWallet(), because reading a connected account's address
  // needs Address.parseRaw.
  ensureChain = async (): Promise<void> => {
    if (this.isChainReady) {
      return
    }
    await loadChain()
    runInAction(() => {
      this.isChainReady = true
    })
  }

  // Fetches the wallet layer (once) and constructs TonConnectUI (once). Every caller awaits this
  // before touching `tonConnectUI`.
  ensureWallet = (): Promise<void> => {
    // The pending load is checked first because loadWallet sets tonConnectUI part-way through, and
    // the rest of it — waiting for a stored session to restore — is exactly the part a second
    // caller must not skip.
    if (this.walletPending != null) {
      return this.walletPending
    }
    if (this.tonConnectUI != null) {
      return Promise.resolve()
    }
    runInAction(() => {
      this.isWalletLoading = true
    })
    this.walletPending = this.loadWallet().finally(() => {
      this.walletPending = undefined
      runInAction(() => {
        this.isWalletLoading = false
      })
    })
    return this.walletPending
  }

  // ensureWallet, then the end of a stored session's restore, however long it takes. loadWallet stops
  // waiting for the restore after restoreTimeout so the buttons come back, but a press must still
  // not act in that window: openModal or a send would race the restore, and the connect it starts
  // overwrites the stored session (a browser-extension wallet is signed out). This costs a press
  // no extra wait in practice: openModal and the embedded send wait for the same wallet list the
  // restore waits for. Every action that may open the picker or connect goes through this.
  ensureWalletSettled = async (): Promise<void> => {
    await this.ensureWallet()
    await this.tonConnectUI?.connectionRestored.catch(() => undefined)
  }

  private loadWallet = async (): Promise<void> => {
    // connectWallet's onStatusChange parses the account address, so the chain layer has to be in
    // place before TonConnect can report a wallet.
    const [module] = await Promise.all([loadTonConnect(), this.ensureChain()])
    // TonConnect mounts into the widget root, which the island renders (App.tsx). On a very early
    // call the React tree may not have painted it yet; the old initTonConnect polled for exactly
    // this reason, so keep waiting rather than letting TonConnect fall back to document.body.
    await waitForElement(tonConnectWidgetRootId)
    if (this.tonConnectUI == null) {
      this.connectWallet(module)
    }
    // A stored session is not restored the moment TonConnectUI exists, and until it has settled the
    // app is neither connected nor safely disconnected. Acting in that window is destructive:
    // TonConnect.connect aborts the restore in flight and writes a pending record over the stored
    // session, so a returning visitor is signed out and the wallet opens with nothing to approve —
    // and sendTransaction, seeing `connected === false`, takes that same connect path instead of
    // sending. So the load is not finished until the answer is in, or until restoreTimeout: the
    // restore first fetches TonConnect's wallet list, and a fetch that hangs (seen in Safari) would
    // otherwise leave the buttons on "Connecting…" for good. After the timeout the restore goes on
    // in the background and onStatusChange still shows the wallet when it arrives; a press meanwhile
    // waits for it in ensureWalletSettled. A rejection only means "not connected".
    const restored = this.tonConnectUI?.connectionRestored
    if (restored != null && hasStoredWalletSession()) {
      let timer: ReturnType<typeof setTimeout> | undefined
      await Promise.race([
        restored.catch(() => undefined),
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, restoreTimeout)
        }),
      ])
      clearTimeout(timer)
    }
  }

  get isConnectBusy() {
    return this.isWalletLoading || this.connectPending
  }

  // Starts watching a press that may open TonConnect's window: false when one is already pending.
  // If the window has not opened and no wallet has connected within walletPickerTimeout, the press
  // stops being pending and walletPickerStuck is set. One timer at a time.
  beginConnect = (): boolean => {
    if (this.connectPending) {
      return false
    }
    runInAction(() => {
      this.connectPending = true
    })
    this.startPickerWatch()
    return true
  }

  // The timer half of beginConnect, for presses that run their own flow (the Club's proof request).
  startPickerWatch = () => {
    clearTimeout(this.pickerTimer)
    runInAction(() => {
      this.walletPickerStuck = false
    })
    this.pickerTimer = setTimeout(() => {
      runInAction(() => {
        this.connectPending = false
        if (!this.isWalletConnected && this.tonConnectUI?.modalState.status !== 'opened') {
          this.walletPickerStuck = true
        }
      })
    }, walletPickerTimeout)
  }

  // The window opened, the wallet connected, or the visitor dismissed the message.
  endConnect = () => {
    clearTimeout(this.pickerTimer)
    runInAction(() => {
      this.connectPending = false
      this.walletPickerStuck = false
    })
  }

  connect = () => {
    if (!this.beginConnect()) {
      return
    }
    void this.ensureWalletSettled().then(() => {
      // A stored session may have restored while the press was in flight. Opening the picker now
      // would throw the connection that just arrived away.
      if (this.isWalletConnected) {
        this.endConnect()
        return
      }
      // openModal resolves once the wallet list is in, whether it opened the window or (inside a
      // wallet's own browser, where there is none) called the injected wallet: the wallet service
      // was reached, so the "picker stuck" message has nothing left to say.
      void this.tonConnectUI?.openModal().then(this.endConnect)
    })
  }

  // Arms the "no answer from your wallet" hint for the send that is going out.
  startNoAnswerTimer = () => {
    clearTimeout(this.noAnswerTimer)
    runInAction(() => {
      this.walletNoAnswer = false
    })
    this.noAnswerTimer = setTimeout(() => {
      runInAction(() => {
        this.walletNoAnswer = true
      })
    }, walletNoAnswerDelay * 1000)
  }

  // Also called from send()'s promise handlers, which run outside any action.
  clearNoAnswer = () => {
    clearTimeout(this.noAnswerTimer)
    runInAction(() => {
      this.walletNoAnswer = false
    })
  }

  // Drops the session the wallet no longer answers on and opens the picker again.
  reconnectAfterNoAnswer = async () => {
    this.clearNoAnswer()
    this.reconnectRequested = true
    // Aborts the pending request inside TonConnect; it rejects with "Transaction was not sent".
    closeTonConnectActionModal()
    if (this.tonConnectUI?.connected) {
      await this.tonConnectUI.disconnect().catch(() => undefined)
      // connect() returns early while an address is set; don't rely on onStatusChange having run.
      await when(() => !this.isWalletConnected, { timeout: 3000 }).catch(() => undefined)
    }
    this.connect()
  }

  // Drives the header's custom wallet pill. TonConnect's own button widget (which used to own
  // this action through its dropdown) is no longer rendered.
  disconnect = () => {
    if (this.tonConnectUI != null) {
      void this.tonConnectUI.disconnect()
    }
  }

  connectWallet = (module: TonConnectModule) => {
    this.tonConnectUI = new module.TonConnectUI({
      // Our own connector, for one option TonConnectUI does not pass on: the wallet list from our
      // copy (scripts/wallets-list.mjs). config.ton.org hangs on some filtered networks and the SDK
      // fetches it with no timeout, so the window and the session restore waited for it forever.
      // The rest is what TonConnectUI would build from manifestUrl, less its analytics environment.
      connector: new module.TonConnect({
        manifestUrl: 'https://hipo.finance/tonconnect-manifest.json',
        walletsListSource: '/tonconnect/wallets-v2.json',
      }),
      // No buttonRootId on purpose: the header renders its own wallet button.
      widgetRootId: tonConnectWidgetRootId,
      actionsConfiguration: tonConnectActionsConfiguration,
      // 'en' or 'ru' per the registry; applyTonConnectLanguage re-sets it when the locale changes.
      language: tonConnectLanguage(this.locale),
      // Both palettes are supplied and the active one follows the OS setting, like the rest of
      // the site (src/styles/global.css). These are hand copies of the tokens; the token list in
      // .claude/rules/styling.md names them, so keep them equal to it. TonConnect has no "system" theme of its own, so the
      // media query is read here and re-applied on change via uiOptions.
      uiPreferences: {
        theme: preferredTonConnectTheme(module),
        colorsSet: {
          [module.THEME.DARK]: {
            connectButton: {
              background: '#ff7e73',
              foreground: '#2b1410',
            },
            background: {
              primary: '#2a2523', // dialog background
              secondary: '#3a322e', // menu item hover background
              qr: '#f3ede8',
              tint: '#3a322e',
              segment: '#2a2523',
            },
            text: {
              primary: '#f3ede8', // dialog text
              secondary: '#b8ada6', // dialog subtitle
            },
            icon: {
              primary: '#f3ede8', // browser extension icon
              secondary: '#b8ada6', // dialog close
              tertiary: '#f3ede8', // loading indicator
              success: '#4ade80', // success notification color
              error: '#ff7e73', // error notification color
            },
            constant: {
              black: '#1f1b1a', // qrcode color
              white: '#1f1b1a', // ton connect footer
            },
            accent: '#ff7e73', // coral
          },
          [module.THEME.LIGHT]: {
            // connectButton and `accent` are the coral fill with dark text on it, so they are the
            // brand coral here too; everything that is a page surface or a piece of text flips.
            connectButton: {
              background: '#ff7e73',
              foreground: '#2b1410',
            },
            background: {
              primary: '#ffffff', // dialog background
              secondary: '#faf6ef', // menu item hover background
              qr: '#ffffff',
              tint: '#f1e9de',
              segment: '#ffffff',
            },
            text: {
              primary: '#291f20', // dialog text
              secondary: '#6e5f57', // dialog subtitle
            },
            icon: {
              primary: '#291f20', // browser extension icon
              secondary: '#6e5f57', // dialog close
              tertiary: '#291f20', // loading indicator
              success: '#0e883e', // success notification color
              error: '#c03930', // error notification color
            },
            constant: {
              black: '#291f20', // qrcode color
              white: '#ffffff', // ton connect footer
            },
            accent: '#ff7e73', // coral
          },
        },
      },
    })
    // TonConnect replays onStatusChange on page load while it restores a stored session. Those are
    // not connections the visitor just made, and counting them would bury the funnel's first step
    // under returning users. `connectionRestored` settles once that replay is over, so a wallet
    // arriving after it is a real connect.
    let restored = false
    void this.tonConnectUI.connectionRestored.then(() => {
      restored = true
    })
    this.tonConnectUI.onStatusChange((wallet) => {
      const address = wallet == null ? undefined : chain!.Address.parseRaw(wallet.account.address)
      const isNewAddress = address != null && (this.address == null || !this.address.equals(address))
      this.connectedWalletName = wallet?.device.appName
      this.setAddress(address)
      if (wallet != null) {
        this.endConnect()
      }
      if (isNewAddress) {
        // Registration onto the reward member list is /register-wallet's job; /wallet-rewards is a read.
        void this.registerWallet(address)
      }
      if (restored && isNewAddress) {
        track('wallet_connect', { wallet_name: wallet?.device.appName })
      }
    })
    this.tonConnectUI.onModalStateChange((state) => {
      if (state.status === 'opened') {
        this.endConnect()
      }
    })
    // The modal is long-lived (it survives ClientRouter swaps, see keepRuntimeStyles), so a
    // scheme change while the app is open has to be pushed into it.
    tonConnectThemeQuery()?.addEventListener('change', this.syncTonConnectTheme)
  }

  // Raw forms of the addresses already registered (or refused) in this page load; not observable.
  private registeredWallets = new Set<string>()

  // POSTs the wallet to /register-wallet once per page load. A network error, a 5xx or a 404 is retried
  // after 5 s, 30 s and 2 min; a refusal is final. Not counted in ongoingRequests (no spinner).
  private registerWallet = async (address: Address) => {
    const key = address.toRawString()
    if (this.registeredWallets.has(key)) {
      return
    }
    this.registeredWallets.add(key)
    const url = 'https://api.hipogang.io/register-wallet?address=' + address.toString()
    const delays = [5_000, 30_000, 120_000]
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(url, { method: 'POST' })
        if (res.status < 500 && res.status !== 404) {
          return // ok:true, or a refusal: either way it is remembered and not retried
        }
      } catch {
        // network error: retry below
      }
      if (attempt >= delays.length) {
        return
      }
      await new Promise<void>((resolve) => setTimeout(resolve, delays[attempt]))
      if (!sameAddress(address, this.address)) {
        this.registeredWallets.delete(key)
        return
      }
    }
  }

  syncTonConnectTheme = () => {
    if (this.tonConnectUI != null) {
      // actionsConfiguration is re-sent for the same reason applyTonConnectLanguage re-sends it:
      // the uiOptions setter assigns that field wholesale, so omitting it drops twaReturnUrl.
      this.tonConnectUI.uiOptions = {
        uiPreferences: { theme: preferredTonConnectTheme(tonConnect!) },
        actionsConfiguration: tonConnectActionsConfiguration,
      }
    }
  }

  // Also the refresh button's handler. clearTimeout on entry means a manual call cancels the
  // pending automatic refresh and restarts the countdown, which is exactly the behaviour wanted.
  loadHipoGauge = () => {
    if (this.isGaugeRefreshing) {
      return
    }
    clearTimeout(this.timeoutHipoGauge)
    runInAction(() => {
      this.isGaugeRefreshing = true
    })
    fetch('https://gauge.hipo.finance/data')
      .then((res) => res.json())
      .then((res: { ok: boolean; result: HipoGaugeResponse }) => {
        // Guard unchanged from before this endpoint fed anything but the holders count: a
        // response without it is still treated as invalid, and every other field is optional.
        const holdersCount = res.result?.hton?.holders_count
        if (res.ok && holdersCount != null && holdersCount >= 0) {
          runInAction(() => {
            this.holdersCount = holdersCount
            this.gauge = toHipoGauge(res.result)
            this.isGaugeRefreshing = false
          })
          clearTimeout(this.timeoutHipoGauge)
          this.timeoutHipoGauge = setTimeout(this.loadHipoGauge, updateHipoGaugeDelay)
        } else {
          throw new Error('invalid response')
        }
      })
      .catch(() => {
        // Deliberately does not clear `gauge`: the last good figures stay on screen instead of
        // the panel flipping to contract values mid-session.
        runInAction(() => {
          this.isGaugeRefreshing = false
        })
        clearTimeout(this.timeoutHipoGauge)
        this.timeoutHipoGauge = setTimeout(this.loadHipoGauge, retryHipoGaugeDelay)
      })
  }
}

export interface TokenStats {
  price?: string
  change24h?: string
  isChangePositive: boolean
  marketCap?: string
  supply?: string
  holders?: string
}

function generateRandomQueryId(): bigint {
  const randomArray = new BigUint64Array(1)
  crypto.getRandomValues(randomArray)
  return randomArray[0]
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function retry<T>(fn: () => Promise<T>, retries = retryAttempts): Promise<T> {
  return new Promise(function (resolve, reject) {
    let err: Error | undefined
    const attempt = () => {
      if (retries < retryAttempts) {
        console.warn('retry', retries)
      }
      if (retries <= 0) {
        reject(err ?? new Error())
      } else {
        fn()
          .then(resolve)
          .catch((e: unknown) => {
            retries -= 1
            err = e as Error
            setTimeout(attempt, retryAttemptDelay)
          })
      }
    }
    attempt()
  })
}
