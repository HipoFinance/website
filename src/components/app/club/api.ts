// The one adapter between the Club server's wire format and the page (specs/club-website.md §2).
// Spec 2 (`clubauth`, `clubstatus`, linking) and spec 2b (`cluboverview`, `clubrewards`,
// `clubfriends`, `clubleaderboard`, `clubsettings`) as built in club-server's game/redis/clubread.go,
// clublink.go and clubsession.go; `/wallet-rewards` as in currentwallet.go. If the server's format
// changes, this file changes and nothing else.
//
// Every mapper is defensive: a missing or mistyped field becomes undefined, never a guessed value.
// Amounts stay the server's decimal strings; parseHpoNano in clubTx.ts is the only reader of an
// amount a decision depends on.
import type { ServerPayIntent } from './payments.ts'

// ------------------------------------------------------------------------------------ primitives

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function int(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : undefined
}

// hpo_claim_min: whole HPO, 1 to 1000 (the server's bounds).
function claimMinHpo(value: unknown): number | undefined {
  const n = int(value)
  return n !== undefined && n >= 1 && n <= 1000 ? n : undefined
}

// gram_claim_min: the server's canonical decimal string, GRAM, 1 to 20: no leading zero, at most two
// decimals, no trailing zero ("1.5", not "1.50"); anything else is not a minimum.
const GRAM_MIN_PATTERN = /^[1-9][0-9]*(\.[0-9]?[1-9])?$/

/** The revenue minimum the page falls back to when the server's `gram_claim_min` is absent or invalid. */
export const DEFAULT_REVENUE_MIN = 10

export function parseGramMin(value: unknown): number | undefined {
  if (typeof value !== 'string' || !GRAM_MIN_PATTERN.test(value)) {
    return undefined
  }
  const n = Number(value)
  return n >= 1 && n <= 20 ? n : undefined
}

function bool(value: unknown): boolean {
  return value === true
}

function obj(value: unknown): Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

// ------------------------------------------------------------------------------------ replies

// The head of every Club reply (clubReply): ok, the refusal reason, the server's clock and, on a
// not_open reply after L, launching.
export interface ReplyHead {
  ok: boolean
  reason?: string
  now?: number
  launching: boolean
}

export function headOf(body: unknown): ReplyHead {
  const b = obj(body)
  return { ok: bool(b.ok), reason: str(b.reason), now: int(b.now), launching: bool(b.launching) }
}

export interface AuthReply extends ReplyHead {
  token?: string
  expiresAt?: number
  account?: string
}

export function toAuth(body: unknown): AuthReply {
  const b = obj(body)
  const account = int(b.account)
  return { ...headOf(b), token: str(b.token), expiresAt: int(b.expires_at), account: account?.toString() }
}

// `pay_in_progress` {target, level, valid_until, created, expires_at}: the server's open "payment in progress"
// record (decided 2026-10-27). Present with an unreadable target it still blocks (target 'unknown').
export function toPayInProgress(value: unknown): ServerPayIntent | undefined {
  if (value == null) {
    return undefined
  }
  const b = obj(value)
  return {
    target: b.target === 'claim' || b.target === 'upgrade' ? b.target : 'unknown',
    level: int(b.level),
    validUntil: int(b.valid_until),
    created: int(b.created),
    expiresAt: int(b.expires_at),
  }
}

// The clubpayintent reply (club-server clubpayintent.go): ok with the record written, or a refusal;
// `payment_in_progress` carries the open record. Both under `pay_in_progress`.
export interface PayIntentReply extends ReplyHead {
  open?: ServerPayIntent
}

export function toPayIntentReply(body: unknown): PayIntentReply {
  const b = obj(body)
  return { ...headOf(b), open: toPayInProgress(b.pay_in_progress) }
}

export type ClubState = 'ok' | 'grace' | 'suspended'

export interface ClubStatus extends ReplyHead {
  clubWallet?: string
  clubWalletMasked?: string
  pastWallets: string[]
  // 0-based, as on the wire; members see clubLevel + 1.
  clubLevel: number
  boost?: number
  minimum?: string
  state: string
  switchPending: boolean
  frozen: boolean
  notifyFailed: boolean
  payInProgress?: ServerPayIntent
  heldPayment?: HeldPayment
}

export function toStatus(body: unknown): ClubStatus {
  const b = obj(body)
  return {
    ...headOf(b),
    clubWallet: str(b.club_wallet),
    clubWalletMasked: str(b.club_wallet_masked),
    pastWallets: list(b.past_wallets).filter((w): w is string => typeof w === 'string'),
    clubLevel: int(b.club_level) ?? 0,
    boost: num(b.boost),
    minimum: str(b.minimum),
    state: str(b.state) ?? 'ok',
    switchPending: bool(b.switch_pending),
    frozen: bool(b.frozen),
    notifyFailed: bool(b.notify_failed),
    payInProgress: toPayInProgress(b.pay_in_progress),
    heldPayment: toHeldPayment(b.held_payment),
  }
}

export interface ClaimGate {
  ok: boolean
  reason?: string
  opensAt?: number
}

/**
 * The sentence of a claim gate reason: its catalog key `club.gate.<reason in camelCase>` and the time
 * its {date} names (the gate's `opens_at`, else `claims_open_at`), for a sentence that has one.
 */
export function gateMessage(
  reason: string,
  overview: { claim?: ClaimGate; claimsOpenAt?: number } | undefined,
): { key: string; dateAt?: number } {
  return {
    key: 'club.gate.' + reason.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
    dateAt: overview?.claim?.opensAt ?? overview?.claimsOpenAt,
  }
}

export interface ClaimRecord {
  amount?: number
  wallet?: string
  txHash?: string
  claimTime?: number
  requestTime?: number
}

function toClaimRecord(value: unknown): ClaimRecord {
  const b = obj(value)
  return {
    amount: num(b.amount),
    wallet: str(b.wallet),
    txHash: str(b.tx_hash),
    claimTime: int(b.claim_time),
    requestTime: int(b.request_time),
  }
}

export interface ClaimInProgress {
  amount?: string
  wallet?: string
  claimTime?: number
  // Not sent by the server today (ClubClaimInProgress has claim_time only); read if it appears.
  requestTime?: number
}

export interface Streams {
  staking?: string
  referral?: string
  community?: string
}

function toStreams(value: unknown): Streams | undefined {
  if (value == null) {
    return undefined
  }
  const b = obj(value)
  return { staking: str(b.staking), referral: str(b.referral), community: str(b.community) }
}

export interface WalletSplit {
  balanceHpo?: string
  balanceHpoDedust?: string
  balanceHpoStonfi?: string
  balanceHpoTonco?: string
  balanceHton?: string
  balanceHtonDedust?: string
  balanceHtonStonfi?: string
  balanceHtonTonco?: string
  balancesAt?: number
  lpAt?: number
  htonRank?: number
  htonHolders?: number
  hpoRank?: number
  hpoHolders?: number
}

export interface ClubRank {
  listed: boolean
  why?: string
  clubLevel: number
  rank?: number
  of?: number
  band?: number
  growth?: number
  buy?: { x: string; rank: number }
}

export interface ClubSettings {
  hideName: boolean
  alerts: boolean
  alertsUnreachable: boolean
}

function toSettings(value: unknown): ClubSettings {
  const b = obj(value)
  return { hideName: bool(b.hide_name), alerts: bool(b.alerts), alertsUnreachable: bool(b.alerts_unreachable) }
}

export interface ClubSeason {
  number?: number
  start?: number
  end?: number
  // True in a break between two seasons and after its start until the server releases (specs/season-break-pause.md).
  paused: boolean
  // End of the season before this one (a break's "Season N-1 closed on"): `prev_end`, unix seconds, while paused;
  // undefined makes the break card drop the date.
  prevEnd?: number
}

// The one place the api's `season` object is read (cluboverview, /wallet-rewards).
export function toSeason(value: unknown): ClubSeason {
  const b = value == null ? {} : obj(value)
  return {
    number: int(b.number),
    start: int(b.start),
    end: int(b.end),
    paused: bool(b.paused),
    prevEnd: int(b.prev_end),
  }
}

// `held_payment` {target, sent_at}: a claim or upgrade payment the server kept unjudged (a break, or a hold).
export interface HeldPayment {
  target: 'claim' | 'upgrade'
  sentAt: number
}

export function toHeldPayment(value: unknown): HeldPayment | undefined {
  if (value == null) {
    return undefined
  }
  const b = obj(value)
  const sentAt = int(b.sent_at)
  if ((b.target !== 'claim' && b.target !== 'upgrade') || sentAt === undefined) {
    return undefined
  }
  return { target: b.target, sentAt }
}

export interface ClubOverview extends ReplyHead {
  clubLevel: number
  boost?: number
  nextLevel?: number
  nextBoost?: number
  // GRAM, a JSON number: FeeAt(next, now). Kept as sent; the guard checks it.
  upgradeFee?: unknown

  state: string
  stateSince?: number
  stateUntil?: number
  restoredAt?: number
  resetAt?: number
  resetFromLevel?: number
  chip: string

  minimum?: string
  holdings?: string
  holdingsAt?: number
  holdingsFresh: boolean
  ratio?: number
  short?: string
  split?: WalletSplit
  estimateNow?: string
  estimateNext?: string

  unclaimed?: string
  unclaimedByStream?: Streams
  // hpo_claim_min: whole HPO, an integer from 1 to 1000 (the server's bounds); undefined when absent or invalid.
  hpoClaimMin?: number
  lastRoundHpo?: string

  claim: ClaimGate
  claimsOpenAt?: number
  claimInProgress?: ClaimInProgress
  recentClaims: ClaimRecord[]
  wrapupPending: boolean
  payInProgress?: ServerPayIntent
  heldPayment?: HeldPayment

  season: ClubSeason
  claimedThisSeason: boolean
  seasonalOk: boolean

  clubWallet?: string
  clubWalletMasked?: string
  switchPending: boolean
  frozen: boolean
  notifyFailed: boolean
  displayName?: string

  friends: { count?: number; referralTotal?: string }
  rank: ClubRank
  settings: ClubSettings
}

export function toOverview(body: unknown): ClubOverview {
  const b = obj(body)
  const gate = obj(b.claim)
  const split = b.split == null ? undefined : obj(b.split)
  const rank = obj(b.rank)
  const buy = rank.buy == null ? undefined : obj(rank.buy)
  const progress = b.claim_in_progress == null ? undefined : obj(b.claim_in_progress)
  const season = obj(b.season)
  const friends = obj(b.friends)
  return {
    ...headOf(b),
    clubLevel: int(b.club_level) ?? 0,
    boost: num(b.boost),
    nextLevel: int(b.next_level),
    nextBoost: num(b.next_boost),
    upgradeFee: b.upgrade_fee,

    state: str(b.state) ?? 'ok',
    stateSince: int(b.state_since),
    stateUntil: int(b.state_until),
    restoredAt: int(b.restored_at),
    resetAt: int(b.reset_at),
    resetFromLevel: int(b.reset_from_level),
    chip: str(b.chip) ?? 'active',

    minimum: str(b.minimum),
    holdings: str(b.holdings),
    holdingsAt: int(b.holdings_at),
    holdingsFresh: bool(b.holdings_fresh),
    ratio: int(b.ratio),
    short: str(b.short),
    split:
      split === undefined
        ? undefined
        : {
            balanceHpo: str(split.balance_hpo),
            balanceHpoDedust: str(split.balance_hpo_dedust),
            balanceHpoStonfi: str(split.balance_hpo_stonfi),
            balanceHpoTonco: str(split.balance_hpo_tonco),
            balanceHton: str(split.balance_hton),
            balanceHtonDedust: str(split.balance_hton_dedust),
            balanceHtonStonfi: str(split.balance_hton_stonfi),
            balanceHtonTonco: str(split.balance_hton_tonco),
            balancesAt: int(split.balances_at),
            lpAt: int(split.lp_at),
            htonRank: int(split.hton_rank),
            htonHolders: int(split.hton_holders),
            hpoRank: int(split.hpo_rank),
            hpoHolders: int(split.hpo_holders),
          },
    estimateNow: str(b.estimate_now),
    estimateNext: str(b.estimate_next),

    unclaimed: str(b.unclaimed),
    unclaimedByStream: toStreams(b.unclaimed_by_stream),
    hpoClaimMin: claimMinHpo(b.hpo_claim_min),
    lastRoundHpo: str(b.last_round_hpo),

    claim: { ok: bool(gate.ok), reason: str(gate.reason), opensAt: int(gate.opens_at) },
    claimsOpenAt: int(b.claims_open_at),
    claimInProgress:
      progress === undefined
        ? undefined
        : {
            amount: str(progress.amount),
            wallet: str(progress.wallet),
            claimTime: int(progress.claim_time),
            requestTime: int(progress.request_time),
          },
    recentClaims: list(b.recent_claims).map(toClaimRecord),
    wrapupPending: bool(b.wrapup_pending),
    payInProgress: toPayInProgress(b.pay_in_progress),
    heldPayment: toHeldPayment(b.held_payment),

    season: toSeason(season),
    claimedThisSeason: bool(b.claimed_this_season),
    seasonalOk: bool(b.seasonal_ok),

    clubWallet: str(b.club_wallet),
    clubWalletMasked: str(b.club_wallet_masked),
    switchPending: bool(b.switch_pending),
    frozen: bool(b.frozen),
    notifyFailed: bool(b.notify_failed),
    displayName: str(b.display_name),

    friends: { count: int(friends.count), referralTotal: str(friends.referral_total) },
    rank: {
      listed: bool(rank.listed),
      why: str(rank.why),
      clubLevel: int(rank.club_level) ?? 0,
      rank: int(rank.rank),
      of: int(rank.of),
      band: int(rank.band),
      growth: num(rank.growth),
      buy: buy === undefined ? undefined : { x: str(buy.x) ?? '', rank: int(buy.rank) ?? 0 },
    },
    settings: toSettings(b.settings),
  }
}

export interface ClubRound {
  time?: number
  hpo?: string
  stakeReward?: string
  // The hGRAM the round counted (wallet + LP), as stored; absent for rounds recorded before 2026-11-10.
  hton?: string
}

export interface ClubRewards extends ReplyHead {
  rounds: ClubRound[]
  claims: ClaimRecord[]
  totals: { staking?: string; referral?: string; community?: string }
  unclaimed?: string
  unclaimedByStream?: Streams
  referralRounds: { round?: number; time?: number; hpo?: string }[]
  referralBeforeLaunch?: string
  stakeSumRewards?: string
  stakeRewardsSince?: number
  season?: {
    number?: number
    start?: number
    earnedStaking?: string
    earnedReferral?: string
    earnedCommunity?: string
  }
}

export function toRewards(body: unknown): ClubRewards {
  const b = obj(body)
  const totals = obj(b.totals)
  const season = b.season === undefined ? undefined : obj(b.season)
  return {
    ...headOf(b),
    rounds: list(b.rounds).map((value) => {
      const r = obj(value)
      return { time: int(r.time), hpo: str(r.hpo), stakeReward: str(r.stake_reward), hton: str(r.hton) }
    }),
    claims: list(b.claims).map(toClaimRecord),
    totals: { staking: str(totals.staking), referral: str(totals.referral), community: str(totals.community) },
    unclaimed: str(b.unclaimed),
    unclaimedByStream: toStreams(b.unclaimed_by_stream),
    referralRounds: list(b.referral_rounds).map((value) => {
      const r = obj(value)
      return { round: int(r.round), time: int(r.time), hpo: str(r.hpo) }
    }),
    referralBeforeLaunch: str(b.referral_before_launch),
    stakeSumRewards: str(b.stake_sum_rewards),
    stakeRewardsSince: int(b.stake_rewards_since),
    season:
      season === undefined
        ? undefined
        : {
            number: int(season.number),
            start: int(season.start),
            earnedStaking: str(season.earned_staking),
            earnedReferral: str(season.earned_referral),
            earnedCommunity: str(season.earned_community),
          },
  }
}

export type FriendsFilter = 'all' | 'has_earned' | 'not_staking'

export interface ClubFriendRow {
  name: string
  friendHpo?: string
  yourHpo?: string
  earningLastRound?: boolean
}

export interface ClubFriends extends ReplyHead {
  inviteLink?: string
  count?: number
  referralTotal?: string
  hasEarnedCount?: number
  notStakingCount?: number
  rows: ClubFriendRow[]
}

export function toFriends(body: unknown): ClubFriends {
  const b = obj(body)
  return {
    ...headOf(b),
    inviteLink: str(b.invite_link),
    count: int(b.count),
    referralTotal: str(b.referral_total),
    hasEarnedCount: int(b.has_earned_count),
    notStakingCount: int(b.not_staking_count),
    rows: list(b.rows).map((value) => {
      const r = obj(value)
      return {
        name: str(r.name) ?? '',
        friendHpo: str(r.friend_hpo),
        yourHpo: str(r.your_hpo),
        earningLastRound: r.earning_last_round === true,
      }
    }),
  }
}

export type CommunityWhy = '' | 'new' | 'muted' | 'excluded' | 'no_club' | 'not_in_chat' | 'left' | 'void'
export type CommunityWeekState = 'review' | 'final' | 'credited' | 'frozen' | 'void'

interface CommunityParts {
  week: string
  start: string
  end: string
  p: number
  a2: number
  h: number
  d: number
  ring: boolean
  why: CommunityWhy
}

// The member's place and counts this week (club-server specs/club-community-points.md §8); each is
// absent until the server sends it, and the tab shows "—".
export interface CommunityEstimate extends CommunityParts {
  // Decimal HPO text, display only; sent with `pay` (club-server specs/club-community-pay.md §6).
  hpoEst?: string
  // Only for a team member (excluded): the preview of what a member with their activity would see.
  team?: boolean
  wouldP?: number
  wouldHpoEst?: string
  rank?: number
  of?: number
  reactors?: number
  stickers?: number
}

export interface CommunityProfile {
  level?: number
  streak?: number
  badges: string[]
}

export interface CommunityTop {
  rank: number
  name: string
  p: number
  you: boolean
}

export interface CommunityWeek extends CommunityParts {
  state: CommunityWeekState
  baseP: number
  note: string
  // With `pay` (spec club-community-pay.md §6): `hpo` and `share_pct` once credited, `hpo_est` for the week
  // in review. HPO figures are decimal strings, display only.
  hpo?: string
  sharePct?: number
  hpoEst?: string
}

// `clubcommunity` (club-server specs/club-community-points.md §5). `setting` is 'off' unless the
// server says 'points'; a failed or malformed reply reads as 'off', the "coming soon" card.
export interface ClubCommunity extends ReplyHead {
  setting: 'off' | 'points'
  // True when the server pays HPO for points (`pay`); `seasonHpo` is `season_hpo`, decimal HPO.
  pay: boolean
  seasonHpo?: string
  params: {
    weights: { appreciation: number; replies: number; days: number }
    targets: { appreciation: number; replies: number; days: number }
    perPersonCap: number
    maxPoints: number
  }
  earner: boolean
  nowWhy: CommunityWhy
  estimate?: CommunityEstimate
  daysInChat?: number
  profile?: CommunityProfile
  top: CommunityTop[]
  weeks: CommunityWeek[]
}

// Limzo's badge ids in title case: `first_words` reads "First Words".
export function badgeName(id: string): string {
  return id
    .split(/[_\s-]+/)
    .filter((word) => word !== '')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function toWhy(value: unknown): CommunityWhy {
  return value === 'new' ||
    value === 'muted' ||
    value === 'excluded' ||
    value === 'no_club' ||
    value === 'not_in_chat' ||
    value === 'left' ||
    value === 'void'
    ? value
    : ''
}

function toParts(value: unknown): CommunityParts {
  const r = obj(value)
  return {
    week: str(r.week) ?? '',
    start: str(r.start) ?? '',
    end: str(r.end) ?? '',
    p: num(r.p) ?? 0,
    a2: num(r.a2) ?? 0,
    h: num(r.h) ?? 0,
    d: num(r.d) ?? 0,
    ring: bool(r.ring),
    why: toWhy(r.why),
  }
}

function toEstimate(value: unknown): CommunityEstimate {
  const r = obj(value)
  return {
    ...toParts(value),
    rank: num(r.rank),
    of: num(r.of),
    reactors: num(r.reactors),
    stickers: num(r.stickers),
    hpoEst: str(r.hpo_est),
    team: r.team === true ? true : undefined,
    wouldP: num(r.would_p),
    wouldHpoEst: str(r.would_hpo_est),
  }
}

function toProfile(value: unknown): CommunityProfile {
  const r = obj(value)
  return {
    level: num(r.level),
    streak: num(r.streak),
    badges: list(r.badges).flatMap((id) => (typeof id === 'string' && id !== '' ? [badgeName(id)] : [])),
  }
}

export function toCommunity(body: unknown): ClubCommunity {
  const b = obj(body)
  const params = obj(b.params)
  const w = obj(params.weights)
  const g = obj(params.targets)
  const eligibility = obj(b.eligibility)
  const head = headOf(b)
  return {
    ...head,
    setting: head.ok && b.setting === 'points' ? 'points' : 'off',
    pay: head.ok && bool(b.pay),
    seasonHpo: str(b.season_hpo),
    params: {
      weights: { appreciation: num(w.appreciation) ?? 60, replies: num(w.replies) ?? 42, days: num(w.days) ?? 18 },
      targets: { appreciation: num(g.appreciation) ?? 20, replies: num(g.replies) ?? 10, days: num(g.days) ?? 7 },
      perPersonCap: num(params.per_person_cap) ?? 3,
      maxPoints: num(params.max_points) ?? 120,
    },
    earner: bool(eligibility.earner),
    nowWhy: toWhy(eligibility.why),
    estimate: b.estimate == null ? undefined : toEstimate(b.estimate),
    daysInChat: num(b.days_in_chat),
    profile: b.profile == null ? undefined : toProfile(b.profile),
    top: list(b.top).map((value) => {
      const r = obj(value)
      return { rank: num(r.rank) ?? 0, name: str(r.name) ?? '', p: num(r.p) ?? 0, you: bool(r.you) }
    }),
    weeks: list(b.weeks).map((value) => {
      const r = obj(value)
      const state =
        r.state === 'final' || r.state === 'credited' || r.state === 'frozen' || r.state === 'void' ? r.state : 'review'
      const p = num(r.p) ?? 0
      const sharePct = typeof r.share_pct === 'string' ? Number(r.share_pct) : num(r.share_pct)
      return {
        ...toParts(r),
        state,
        baseP: num(r.base_p) ?? p,
        note: str(r.note) ?? '',
        hpo: str(r.hpo),
        sharePct: sharePct !== undefined && Number.isFinite(sharePct) ? sharePct : undefined,
        hpoEst: str(r.hpo_est),
      }
    }),
  }
}

export type BoardBy = 'hpo' | 'growth'

export interface ClubBoardRow {
  rank?: number
  name: string
  band?: number
  // The member's own row: growth this season, exact (%, one decimal).
  growth?: number
  // Other members' rows: a 5-point band, `growth_band {from, to?}` (club-server clubleaderboard.go).
  growthBand?: GrowthBand
}

// A growth band: from `low` to `high` percent, or `low` and over when `high` is undefined.
export interface GrowthBand {
  low: number
  high?: number
}

/**
 * `{from: 20, to: 25}` → {20, 25}; `{from: 100}` → {100} (100 % or more). The string form "20-25" /
 * "100+" / "-10--5" is read too. Anything else is undefined (no figure shown).
 */
export function parseGrowthBand(value: unknown): GrowthBand | undefined {
  if (value != null && typeof value === 'object' && !Array.isArray(value)) {
    const b = obj(value)
    const low = int(b.from)
    const high = b.to == null ? undefined : int(b.to)
    if (low === undefined || (b.to != null && (high === undefined || high <= low))) {
      return undefined
    }
    return { low, high }
  }
  if (typeof value !== 'string') {
    return undefined
  }
  const open = /^(-?\d+(?:\.\d+)?)\+$/.exec(value.trim())
  if (open !== null) {
    return { low: Number(open[1]) }
  }
  const range = /^(-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)$/.exec(value.trim())
  if (range !== null) {
    const low = Number(range[1])
    const high = Number(range[2])
    return low <= high ? { low, high } : undefined
  }
  return undefined
}

export interface ClubLeaderboard extends ReplyHead {
  clubLevel: number
  by?: string
  of?: number
  updated?: number
  rows: ClubBoardRow[]
  me?: ClubBoardRow & { holdings?: string }
}

function toBoardRow(value: unknown): ClubBoardRow {
  const r = obj(value)
  return {
    rank: int(r.rank),
    name: str(r.name) ?? '',
    band: int(r.band),
    growth: num(r.growth),
    growthBand: parseGrowthBand(r.growth_band ?? r.growth),
  }
}

export function toLeaderboard(body: unknown): ClubLeaderboard {
  const b = obj(body)
  return {
    ...headOf(b),
    clubLevel: int(b.club_level) ?? 0,
    by: str(b.by),
    of: int(b.of),
    updated: int(b.updated),
    rows: list(b.rows).map(toBoardRow),
    me: b.me == null ? undefined : { ...toBoardRow(b.me), holdings: str(obj(b.me).holdings) },
  }
}

export function toSettingsReply(body: unknown): ReplyHead & { settings: ClubSettings } {
  const b = obj(body)
  return { ...headOf(b), settings: toSettings(b.settings) }
}

export interface ClubLevel {
  coefficient?: number
  // GRAM, a JSON number as sent; never parsed into an amount here.
  fee: unknown
}

export interface ClubLevels {
  levels: ClubLevel[]
  feesChangeAt?: number
  hasNext: boolean
}

export function toLevels(body: unknown): ClubLevels {
  const b = obj(body)
  return {
    levels: list(b.club_levels).map((value) => {
      const level = obj(value)
      return { coefficient: num(level.reward_coefficient), fee: level.upgrade_fee }
    }),
    feesChangeAt: int(b.fees_change_at),
    // A `next` table or `fees_change_at` after L means the server's clock or L is wrong (§7).
    hasNext: b.next != null || b.fees_change_at != null,
  }
}

export interface ChallengeReply extends ReplyHead {
  payload?: string
  expiresAt?: number
}

export function toChallenge(body: unknown): ChallengeReply {
  const b = obj(body)
  return { ...headOf(b), payload: str(b.payload), expiresAt: int(b.expires_at) }
}

export interface PrepareReply extends ReplyHead {
  id?: string
  kind?: string
  clubWalletMasked?: string
  previousWalletMasked?: string
  newWallet?: string
  newWalletMasked?: string
  clubLevel: number
  boost?: number
  minimum?: string
  newWalletHpo?: string
  belowMinimum: boolean
  countedHpo?: string
  expiresAt?: number
}

export function toPrepare(body: unknown): PrepareReply {
  const b = obj(body)
  return {
    ...headOf(b),
    id: str(b.id),
    kind: str(b.kind),
    clubWalletMasked: str(b.club_wallet_masked),
    previousWalletMasked: str(b.previous_wallet_masked),
    newWallet: str(b.new_wallet),
    newWalletMasked: str(b.new_wallet_masked),
    clubLevel: int(b.club_level) ?? 0,
    boost: num(b.boost),
    minimum: str(b.minimum),
    newWalletHpo: str(b.new_wallet_hpo),
    belowMinimum: bool(b.below_minimum),
    countedHpo: str(b.counted_hpo),
    expiresAt: int(b.expires_at),
  }
}

export interface ConfirmReply extends ReplyHead {
  state?: string
  token?: string
  expiresAt?: number
}

export function toConfirm(body: unknown): ConfirmReply {
  const b = obj(body)
  return { ...headOf(b), state: str(b.state), token: str(b.token), expiresAt: int(b.expires_at) }
}

// The revenue-share withdrawal reply (withdrawrewards.go HpoWithdrawalResponse): no clubReply head.
export interface WithdrawReply {
  hpoSumRewards?: string
  withdrawals: { requestTime?: number; sent?: number; fee?: number; txHash?: string }[]
}

export function toWithdraw(body: unknown): WithdrawReply {
  const b = obj(body)
  return {
    hpoSumRewards: str(b.hpo_sum_rewards),
    withdrawals: list(b.hpo_reward_withdrawals).map((value) => {
      const r = obj(value)
      return { requestTime: int(r.request_time), sent: num(r.sent), fee: num(r.fee), txHash: str(r.tx_hash) }
    }),
  }
}

// ------------------------------------------------------------------------------- /wallet-rewards

// State A (2b §2, decided 2026-10-27): whether the address is an account's Club wallet and, when it
// is, its level, boost and holding status. The server also sends a `band`; the page does not show it
// (decision: no percentile band in State A).
export interface WalletClub {
  clubWallet: boolean
  clubLevel?: number
  boost?: number
  status?: string
}

export interface EarnedRound {
  time?: number
  stakeReward?: number
  // The hGRAM the round counted; absent for rounds recorded before 2026-11-10.
  hton?: number
  hpoReward?: number
}

export interface WalletRewards {
  // True while L has passed and the launch migration is not done.
  launching: boolean
  club?: WalletClub
  // R, the revenue-share balance in GRAM (decimal string).
  hpoSumRewards?: string
  // gram_claim_min: the revenue withdrawal minimum, GRAM; undefined when absent or invalid.
  gramClaimMin?: number
  hpoWithdrawals: { requestTime?: number; sent?: number; fee?: number; txHash?: string }[]
  earnedRewards: EarnedRound[]
  stakeSumRewards?: string
  stakeRewardsSince?: number
  // The season object, when the api sends it: the break card of a visitor with no account needs it.
  season?: ClubSeason
}

export const WALLET_REWARDS_URL = 'https://api.hipogang.io/wallet-rewards?address='

export function toWalletRewards(result: unknown): WalletRewards {
  const b = obj(result)
  const club = b.club == null ? undefined : obj(b.club)
  const anyNum = (value: unknown) => {
    const n = typeof value === 'string' ? Number(value) : value
    return num(n)
  }
  return {
    launching: bool(b.club_launching),
    club:
      club === undefined
        ? undefined
        : {
            clubWallet: bool(club.club_wallet),
            clubLevel: int(club.club_level),
            boost: num(club.boost),
            status: str(club.status),
          },
    hpoSumRewards: str(b.hpo_sum_rewards),
    gramClaimMin: parseGramMin(b.gram_claim_min),
    hpoWithdrawals: list(b.hpo_reward_withdrawals).map((value) => {
      const r = obj(value)
      return { requestTime: int(r.request_time), sent: num(r.sent), fee: num(r.fee), txHash: str(r.tx_hash) }
    }),
    earnedRewards: list(b.earned_rewards).map((value) => {
      const r = obj(value)
      return {
        time: int(r.time),
        stakeReward: anyNum(r.stake_reward),
        hton: anyNum(r.hton),
        hpoReward: anyNum(r.hpo_reward),
      }
    }),
    stakeSumRewards: str(b.stake_sum_rewards),
    stakeRewardsSince: int(b.stake_rewards_since),
    season: b.season == null ? undefined : toSeason(b.season),
  }
}

export async function fetchWalletRewards(address: string): Promise<WalletRewards> {
  const response = await fetch(WALLET_REWARDS_URL + encodeURIComponent(address), {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error('wallet-rewards ' + response.status)
  }
  const json = obj(await response.json())
  if (json.ok !== true) {
    throw new Error('wallet-rewards refused')
  }
  return toWalletRewards(json.result)
}

// --------------------------------------------------------------------------------- the transport

// The Club server as the page sees it: one request, one reply body, matched by type. socket.ts is the
// real one; mock.ts stands in for it under PUBLIC_CLUB_MOCK=1.
export interface ClubTransport {
  // Sends `clubauth` on a fresh connection with this body; the reply decides the session.
  setAuth(auth: (() => Record<string, unknown> | undefined) | undefined): void
  request(type: string, body?: Record<string, unknown>): Promise<unknown>
  close(): void
  // Called with every clubauth reply (a new token, or a refusal) and the auth body it answers.
  onAuthReply?: (body: unknown, sent: Record<string, unknown>) => void
}

// The connection closed, failed or timed out during a request: "failed, try again". A payment or a
// withdrawal is never retried on this.
export class ClubSocketError extends Error {
  kind: 'closed' | 'connect' | 'timeout' | 'auth'
  reason?: string
  constructor(kind: 'closed' | 'connect' | 'timeout' | 'auth', reason?: string) {
    super(kind + (reason ? ': ' + reason : ''))
    this.kind = kind
    this.reason = reason
  }
}
