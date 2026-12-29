import { observer } from 'mobx-react-lite'
import { Activity, Clock, HandCoins, Layers } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AuctionClose, Participation, TreasuryConfig } from '@hipo-finance/sdk'
import type { Model } from '../Model'
import { makeT, type Catalog } from '../../../i18n/make-t.ts'
import { SourceMetaPlaceholder } from './BorrowersLoading.tsx'
import enApp from '../../../i18n/en/app.json'
import enBorrowers from '../../../i18n/en/borrowers.json'
import {
  auctionViewOf,
  countdownParts,
  cutoffIndex,
  highestSeatRateHundredths,
  loanStatusOf,
  lowestSeatRateHundredths,
  nextRoundCapacity,
  outlooksOf,
  returningOf,
  type ParticipationLike,
  friendlyAddress,
  compareRank,
  rowsInContractOrder,
  rowsOf,
  seatRateHundredths,
  shortAddress,
  sortLoans,
  totalsOf,
  ratePerMillion,
  type AuctionView,
  type LoanRow,
  type LoanStatus,
} from './borrowers.ts'

// The live part of /borrowing/ (specs/borrowers-page-third-layout.md): what the treasury stores about loans, read from
// the state the island already polls. Display only; nothing here sends a transaction. The strings are the
// English catalog under the locale's own #i18n-borrowers (inlined by AppLayout), like the Club's.
let inlineText: string | null | undefined
let inlineCatalog: Catalog = {}
function readInlineBorrowersCatalog(): Catalog {
  const text = document.getElementById('i18n-borrowers')?.textContent
  if (text === inlineText) {
    return inlineCatalog
  }
  inlineText = text
  try {
    inlineCatalog = text ? JSON.parse(text) : {}
  } catch {
    inlineCatalog = {}
  }
  return inlineCatalog
}

// The translator of the page's current locale. BorrowersPage sets it on every render, before its children
// render, so the module-level `t` the helper components share always follows model.locale.
let T = makeT('en', enBorrowers, enApp)
const t = (key: string, params?: Record<string, string | number>): string => T.t(key, params)

// "17h 07m 23s" in the locale's digits and unit letters, each part at least two digits. No days: a round is at most
// about 18 hours, and a longer wait shows as more hours.
function countdownText(model: Model, seconds: number): string {
  const p = countdownParts(seconds)
  const two = (n: number) =>
    model.formatNumber(n, { minimumIntegerDigits: 2, maximumFractionDigits: 0, useGrouping: false })
  return t('borrowers.countdown', {
    h: two(p.h),
    m: two(p.m),
    s: two(p.s),
  })
}

function translatorOf(model: Model) {
  const locale = model.locale
  const catalog: Catalog = { ...model.catalog, ...(locale === 'en' ? {} : readInlineBorrowersCatalog()) }
  return makeT(locale, catalog, { ...enApp, ...enBorrowers })
}

interface Props {
  model: Model
}

interface Round {
  since: bigint
  state: number
  bids: LoanRow[]
  loans: LoanRow[]
  bidCount: bigint
  totalStaked: bigint
  participation: ParticipationLike
}

function roundsOf(state: TreasuryConfig): Round[] {
  const rounds: Round[] = []
  for (const since of state.participations.keys()) {
    const p: Participation | undefined = state.participations.get(since)
    if (p == null) {
      continue
    }
    const stage = Number(p.state ?? 0)
    rounds.push({
      since,
      state: stage,
      bids: stage === 0 ? rowsInContractOrder(p.requests, p.sorted) : [],
      loans:
        stage === 0 ? [] : [...rowsOf(p.staked, 'staked'), ...rowsOf(p.recovering, 'recovering')].sort(compareRank),
      bidCount: BigInt(p.requests?.keys().length ?? 0),
      totalStaked: p.totalStaked ?? 0n,
      participation: { state: stage, totalStaked: p.totalStaked, staked: p.staked, recovering: p.recovering },
    })
  }
  return rounds.sort((a, b) => (a.since < b.since ? -1 : a.since > b.since ? 1 : 0))
}

// The status badge of a loan: classes by its status key.
const STATUS_CLASS: Record<string, string> = {
  deciding: 'border-border-strong text-text-muted',
  won: 'border-border-strong text-accent',
  validating: 'border-tone-success-border bg-tone-success-bg text-tone-success-fg',
  held: 'border-border-strong bg-tone-neutral-bg text-text-muted',
  returning: 'border-tone-warn-border bg-tone-warn-bg text-tone-warn-fg',
}

// The outlook badge of a bid.
const OUTLOOK_CLASS = {
  full: 'border-tone-success-border bg-tone-success-bg text-tone-success-fg',
  partial: 'border-tone-warn-border bg-tone-warn-bg text-tone-warn-fg',
  none: 'border-border-strong bg-tone-neutral-bg text-text-muted',
}

// The chips of the loans table, in this order; one is shown when a loan has that status.
const STATUS_ORDER: LoanStatus[] = ['won', 'validating', 'held', 'returning', 'deciding']

// A value the treasury did not return.
const NONE = '—'

// ------------------------------------------------------------------------------------------ pieces

const cardClass = 'border-border bg-surface rounded-card min-w-0 border'
const eyebrowClass = 'text-caption text-accent font-semibold tracking-wide uppercase'
const pillClass =
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap'

const SectionHead = ({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) => (
  <div className='flex min-w-0 flex-col gap-1'>
    <div className={eyebrowClass}>{eyebrow}</div>
    <h2 className='font-display text-text font-heading text-title'>{title}</h2>
    {text != null && <p className='text-text-muted max-w-3xl'>{text}</p>}
  </div>
)

const StatCard = ({
  value,
  unit,
  label,
  caption,
  icon,
  title,
}: {
  value: ReactNode
  unit?: string
  label: string
  caption: ReactNode
  icon: ReactNode
  title?: string
}) => (
  <div className={cardClass + ' flex flex-col gap-3 p-4 sm:p-5'}>
    <div className='flex flex-row items-center justify-between gap-2'>
      <span className='text-text-muted text-small min-w-0 font-medium'>{label}</span>
      <span className='bg-surface-raised text-accent rounded-input flex size-8 shrink-0 items-center justify-center'>
        {icon}
      </span>
    </div>
    <div
      className='font-display num font-heading text-text sm:text-stat flex flex-row flex-wrap items-baseline gap-x-1.5 text-[1.375rem]'
      title={title}
      aria-label={title}
    >
      {value}
      {unit != null && <span className='text-text-muted text-label font-medium whitespace-nowrap'>{unit}</span>}
    </div>
    <div className='text-text-faint text-label'>{caption}</div>
  </div>
)

const Skeleton = () => (
  <div className='flex flex-col gap-6' aria-busy='true' role='status' aria-label={t('borrowers.loading')}>
    <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className='bg-surface rounded-card h-36 motion-safe:animate-pulse'></div>
      ))}
    </div>
    <div className='bg-surface rounded-card h-72 motion-safe:animate-pulse'></div>
  </div>
)

const AddressLink = ({ hash }: { hash: bigint }) => {
  const address = friendlyAddress(hash)
  return (
    <a
      href={'https://tonviewer.com/' + address}
      target='_blank'
      rel='noopener'
      title={address}
      aria-label={t('borrowers.addressLabel', { address })}
      className='text-accent num font-mono text-sm whitespace-nowrap underline-offset-2 hover:underline'
    >
      {shortAddress(address)}
    </a>
  )
}

interface Column<R> {
  label: string
  render: (row: R, index: number) => ReactNode
  /** On a phone card, shown at the top beside the first column instead of as a row. */
  cardTop?: boolean
}

// A table from md up, a stack of cards below it, so no column ever pushes the page sideways. The first
// column is the card's title. `dim` mutes a row's text; `divider` draws a labelled line under one row.
function DataTable<R>({
  columns,
  rows,
  rowKey,
  dim,
  divider,
}: {
  columns: Column<R>[]
  rows: R[]
  rowKey: (row: R) => string
  dim?: (index: number) => boolean
  divider?: { after: number; label: string }
}) {
  const [first, ...others] = columns
  const top = others.filter((c) => c.cardTop === true)
  const rest = others.filter((c) => c.cardTop !== true)
  const line = divider != null && (
    <div className='flex flex-row items-center gap-3'>
      <span className='border-tone-warn-border flex-1 border-t border-dashed' aria-hidden='true'></span>
      <span className='text-tone-warn-fg text-label num text-center font-semibold'>{divider.label}</span>
      <span className='border-tone-warn-border flex-1 border-t border-dashed' aria-hidden='true'></span>
    </div>
  )
  return (
    <>
      <table className='hidden w-full text-sm md:table'>
        <thead>
          <tr className='text-text-muted border-border border-b text-start'>
            {columns.map((c, i) => (
              <th
                key={c.label}
                scope='col'
                className={'px-2 py-2 font-medium ' + (i === 0 ? 'text-start' : 'text-end')}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <Fragment key={rowKey(row)}>
              <tr
                className={
                  (divider?.after === index ? '' : 'border-border border-b last:border-b-0 ') +
                  (dim?.(index) ? 'text-text-muted' : '')
                }
              >
                {columns.map((c, i) => (
                  <td key={c.label} className={'px-2 py-2.5 ' + (i === 0 ? 'text-start' : 'num text-end')}>
                    {c.render(row, index)}
                  </td>
                ))}
              </tr>
              {divider?.after === index && (
                <tr>
                  <td colSpan={columns.length} className='px-2 py-1'>
                    {line}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      <ul className='flex flex-col gap-3 md:hidden'>
        {rows.map((row, index) => (
          <Fragment key={rowKey(row)}>
            <li className='bg-surface-raised rounded-tile flex min-w-0 flex-col gap-1.5 p-4 text-sm'>
              <div className='flex flex-row flex-wrap items-center justify-between gap-2 pb-1'>
                <div className='min-w-0'>{first.render(row, index)}</div>
                {top.map((c) => (
                  <div key={c.label}>{c.render(row, index)}</div>
                ))}
              </div>
              {rest.map((c) => (
                <div key={c.label} className='flex flex-row flex-wrap justify-between gap-x-3'>
                  <span className='text-text-muted'>{c.label}</span>
                  <span className={'num ' + (dim?.(index) ? 'text-text-muted' : 'text-text')}>
                    {c.render(row, index)}
                  </span>
                </div>
              ))}
            </li>
            {divider?.after === index && <li className='py-1'>{line}</li>}
          </Fragment>
        ))}
      </ul>
    </>
  )
}

// ------------------------------------------------------------------------------------------ the page

const BorrowersPage = observer(({ model }: Props) => {
  T = translatorOf(model)
  const state = model.treasuryState

  const gram = (nano: bigint) => t('borrowers.unit.gram', { amount: model.formatNano(nano, 2) })
  const compact = (nano: bigint) => model.formatCompact(Number(nano) / 1e9, 2)
  const compactGram = (nano: bigint) => t('borrowers.unit.gram', { amount: compact(nano) })
  // A table amount: compact, the exact figure on hover.
  const short = (nano: bigint) => <span title={gram(nano)}>{compactGram(nano)}</span>
  const hundredths = (value: bigint) =>
    model.formatNumber(Number(value) / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const rateOf = (seatFee: bigint | undefined, loan: bigint) => {
    const value = seatRateHundredths(seatFee, loan)
    return value == null ? NONE : hundredths(value)
  }
  const dateTime = (seconds: bigint) =>
    model.formatDate(Number(seconds) * 1000, { dateStyle: 'medium', timeStyle: 'short' })
  // A seat rate with its unit under it, as in the tables of the design.
  const rateCell = (text: string) => (
    <span className='flex flex-col items-end'>
      <span>{text}</span>
      <span className='text-text-faint text-caption font-normal'>{t('borrowers.unit.rate')}</span>
    </span>
  )

  // The auction close of the open round (or, with none open, of the round after the newest decided one: its
  // status 0 means the next round takes bids and nobody has bid), and a clock for its countdown. The treasury
  // state carries the stored close only, which is zero until a late bid moves it, so the page asks for it.
  const [auctionRead, setAuctionRead] = useState<{ since: bigint; value: AuctionClose } | undefined>()
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  // When the treasury state last changed (each read assigns a new object), reset when the tab is shown again.
  const [lastRead, setLastRead] = useState(() => Math.floor(Date.now() / 1000))
  // The since each read behind the figure last answered for, win or lose, so a failed read ends the wait.
  const [triedAuction, setTriedAuction] = useState<bigint | undefined>()
  const [balanceTried, setBalanceTried] = useState<bigint | undefined>()
  const [feeTried, setFeeTried] = useState<bigint | undefined>()
  const [loanFilter, setLoanFilter] = useState<LoanStatus | 'all'>('all')
  const [fine, setFine] = useState<bigint | undefined>()
  useEffect(() => {
    setLastRead(Math.floor(Date.now() / 1000))
  }, [state])
  useEffect(() => {
    const shown = () => {
      if (!document.hidden) {
        setLastRead(Math.floor(Date.now() / 1000))
      }
    }
    document.addEventListener('visibilitychange', shown)
    return () => document.removeEventListener('visibilitychange', shown)
  }, [])
  const failed =
    (model.errorMessage !== '' && model.errorMessage === model.t('app.model.errorTonAccess')) ||
    (state != null && !document.hidden && now - lastRead > 60)
  const rounds = state == null || failed ? [] : roundsOf(state)
  const open = rounds.find((r) => r.state === 0)
  const openSince = open?.since
  // The newest round that is past taking bids, and the round after it, which the status 0 probe asks about.
  const newest = rounds.filter((r) => r.state !== 0).pop()
  const askSince = openSince ?? (newest == null ? undefined : newest.since + 65536n)
  const lastBlock = model.lastBlock
  const treasury = model.treasury
  // The since the probe is asked about now; a late answer for an older since is ignored. The stored answer is
  // kept when a read fails (the next block asks again) and is not cleared when the effect re-runs.
  const askNow = useRef<bigint | undefined>(undefined)
  askNow.current = askSince
  useEffect(() => {
    if (askSince == null || treasury == null) {
      return
    }
    treasury
      .getAuctionClose(askSince)
      .then((value) => {
        if (askNow.current === askSince) {
          setAuctionRead({ since: askSince, value })
          setTriedAuction(askSince)
        }
      })
      .catch(() => {
        if (askNow.current === askSince) {
          setTriedAuction(askSince)
        }
      })
  }, [askSince, lastBlock])
  useEffect(() => {
    return () => {
      askNow.current = undefined
    }
  }, [])
  const auction = auctionRead != null && auctionRead.since === askSince ? auctionRead.value : undefined
  // The round that takes bids: the open one, or the next one when nobody has bid yet (status 0). Its capacity
  // estimate is read the same way, with no bids.
  const bidSince = openSince ?? (auction?.status === 0n ? askSince : undefined)
  // Which auction the box shows: the one taking bids, or the newest decided one until the next takes bids;
  // loading until the probe answers when no round is open.
  const view: AuctionView =
    open == null && askSince == null
      ? 'results'
      : auctionViewOf(open != null, open == null ? auction?.status : undefined)
  // The reads behind "GRAM available next round": the treasury's balance and its request fee, only while a
  // round takes bids. The balance is read at every block the state is read at, and V is computed only from a
  // balance of the same block as the state, so a settling round's stake is never counted twice or not at all.
  const [balance, setBalance] = useState<{ since: bigint; block: number; value: bigint } | undefined>()
  const [requestLoanFee, setRequestLoanFee] = useState<{ since: bigint; fee: bigint } | undefined>()
  // The last V computed from a matching balance, shown while the next block's balance is on its way.
  const lastCapacity = useRef<{ since: bigint; value: bigint } | undefined>(undefined)
  const tonClient = model.tonClient
  useEffect(() => {
    if (bidSince == null || treasury == null || tonClient == null || lastBlock <= 0) {
      setBalance(undefined)
      return
    }
    let cancelled = false
    tonClient
      .getAccountLite(lastBlock, treasury.address)
      .then((res) => {
        if (!cancelled) {
          setBalance({ since: bidSince, block: lastBlock, value: BigInt(res.account.balance.coins) })
          setBalanceTried(bidSince)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBalance(undefined)
          setBalanceTried(bidSince)
        }
      })
    return () => {
      cancelled = true
    }
  }, [bidSince, lastBlock])
  // The fee changes only with the governor's settings, so it is read once per open round, not on each poll
  // (model.treasury is a new object at every read).
  const hasTreasury = treasury != null
  // Until the fee for this round is in (a read can fail), it is asked again at each new block.
  const feeRetry = requestLoanFee?.since === bidSince ? 0 : lastBlock
  useEffect(() => {
    if (bidSince == null || treasury == null) {
      setRequestLoanFee(undefined)
      return
    }
    let cancelled = false
    treasury
      .getTreasuryFees(0n)
      .then((fees) => {
        if (!cancelled) {
          setRequestLoanFee({ since: bidSince, fee: fees.requestLoanFee })
          setFeeTried(bidSince)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRequestLoanFee(undefined)
          setFeeTried(bidSince)
        }
      })
    return () => {
      cancelled = true
    }
  }, [bidSince, hasTreasury, feeRetry])
  // The largest network fine for the largest stake among the active loans (1M GRAM when there is none). It
  // is read once per page view and again when the set of rounds or that stake changes; the number stays
  // hidden until it is read, and the last one stays if a read fails.
  const roundSet = rounds.map((r) => String(r.since)).join(',')
  let fineStake = 1_000_000_000_000_000n
  let hasLoanStake = false
  for (const round of rounds) {
    for (const row of round.loans) {
      if (!hasLoanStake || row.totalStake > fineStake) {
        fineStake = row.totalStake
        hasLoanStake = true
      }
    }
  }
  useEffect(() => {
    if (treasury == null) {
      return
    }
    let cancelled = false
    treasury
      .getMaxPunishment(fineStake)
      .then((value) => {
        if (!cancelled) {
          setFine(value)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [hasTreasury, roundSet, String(fineStake)])
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(id)
  }, [])

  let body: ReactNode
  if (failed) {
    body = (
      <div role='alert' className={cardClass + ' flex flex-col gap-4 p-6'}>
        <p className='text-text'>{t('borrowers.error.message')}</p>
        <div>
          <button
            type='button'
            className='bg-accent-fill text-on-accent rounded-full px-5 py-2 text-sm font-semibold'
            onClick={() => void model.readLastBlock()}
          >
            {t('borrowers.error.retry')}
          </button>
        </div>
      </div>
    )
  } else if (state == null) {
    body = <Skeleton />
  } else {
    const allLoans = rounds.flatMap((r) => r.loans)
    const totals = totalsOf(allLoans)
    const minSeat = ratePerMillion(state.minSeatRate)
    const minSeatText =
      minSeat == null ? NONE : model.formatNumber(minSeat, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const loanItems = sortLoans(
      rounds.filter((r) => r.state !== 0).flatMap((r) => r.loans.map((row) => ({ round: r, row }))),
    )
    const activeLoans = allLoans.length

    // V: what the next round can lend, from the open round's reads. Undefined until they are in.
    let capacity: bigint | undefined
    if (
      bidSince != null &&
      balance?.since === bidSince &&
      balance.block === lastBlock &&
      requestLoanFee?.since === bidSince
    ) {
      const previous = rounds.filter((r) => r.since < bidSince).pop()
      capacity = nextRoundCapacity({
        balance: balance.value,
        totalBorrowersStake: state.totalBorrowersStake,
        bidCount: open?.bidCount ?? 0n,
        requestLoanFee: requestLoanFee.fee,
        totalUnstaking: state.totalUnstaking,
        totalCoins: state.totalCoins,
        totalTokens: state.totalTokens,
        previousTotalStaked: previous?.totalStaked ?? 0n,
        roundsImbalance: state.roundsImbalance,
        returning: returningOf(rounds.map((r) => r.participation)),
      })
      lastCapacity.current = { since: bidSince, value: capacity }
    } else if (bidSince != null && balance != null && lastCapacity.current?.since === bidSince) {
      capacity = lastCapacity.current.value
    }
    // The probe or the reads behind the figure have not answered yet; a failed read ends the wait, so the card
    // never pulses forever.
    const capacityPending =
      (open == null && askSince != null && auction == null && triedAuction !== askSince) ||
      (bidSince != null && capacity == null && (balanceTried !== bidSince || feeTried !== bidSince))
    const pendingBar = (width: string) => (
      <span
        className={
          'bg-surface-raised inline-block max-w-full rounded-sm align-middle motion-safe:animate-pulse ' + width
        }
        aria-hidden='true'
      >
        {'\u00a0'}
      </span>
    )
    const requested = open == null ? 0n : open.bids.reduce((sum, row) => sum + row.loan, 0n)
    const highest = open == null ? undefined : highestSeatRateHundredths(open.bids)
    // What each bid would get at that estimate, shown only when some bid would not get its whole loan.
    const bidOutlooks =
      open == null || capacity == null || capacityPending ? [] : outlooksOf(open.bids, capacity, state.minLoan)
    const outlooks = bidOutlooks.some((o) => o.kind !== 'full') ? bidOutlooks : undefined
    const cutoff = outlooks == null ? undefined : cutoffIndex(outlooks)
    const outlookBadge = (index: number) => {
      const outlook = outlooks?.[index]
      if (outlook == null || outlook.kind === 'unknown') {
        return NONE
      }
      const amount = outlook.kind === 'partial' ? '≈\u00a0' + compact(outlook.lent) : ''
      return (
        <span
          className={pillClass + ' ' + OUTLOOK_CLASS[outlook.kind]}
          title={t('borrowers.outlook.' + outlook.kind + '.tip', { amount })}
        >
          {t('borrowers.outlook.' + outlook.kind, { amount })}
        </span>
      )
    }
    const demand =
      capacity != null && capacity > 0n && bidSince != null ? Number(requested) / Number(capacity) : undefined

    // The close the countdown runs to: the stored close or the base close, never past the time the
    // round's participation opens (the SDK says to compare against the earlier of the two).
    let closeAt: number | undefined
    if (auction != null && auction.status !== 2n) {
      const stored = auction.status === 0n ? auction.baseClose : auction.close
      closeAt = Number(stored < auction.participateSince ? stored : auction.participateSince)
      if (closeAt <= 0) {
        closeAt = undefined
      }
    }

    const countdownBox = (label: string, big: ReactNode, note: string, scheduled?: string) => (
      <div className='bg-surface-deep rounded-card flex min-w-0 flex-col gap-2 p-5 sm:p-6'>
        <span className='text-caption text-text-muted font-semibold tracking-wide uppercase'>{label}</span>
        <div
          className='font-display font-heading num text-text text-2xl break-words sm:text-[2rem]'
          role='timer'
          aria-live='off'
        >
          {big}
        </div>
        <p className='text-text-muted text-small'>{note}</p>
        {scheduled != null && <p className='text-text-faint text-label'>{scheduled}</p>}
      </div>
    )
    // A figure with its label; a long unit (the seat rate's) goes on a line of its own, so it never wraps
    // inside the figure in a narrow tile.
    const tile = (label: string, value: ReactNode, unit?: string, unitBelow = false) => (
      <div key={label} className='bg-surface-raised rounded-tile flex min-w-0 flex-col gap-1 p-4'>
        <div className='text-label text-text-muted'>{label}</div>
        <div className='text-text num text-title-sm font-semibold'>
          {value}
          {unit != null && !unitBelow && ' '}
          {unit != null && !unitBelow && <span className='text-text-muted text-label font-medium'>{unit}</span>}
        </div>
        {unit != null && unitBelow && <div className='text-text-faint text-caption leading-snug'>{unit}</div>}
      </div>
    )
    const panelTitle = (title: string, meta: string) => (
      <div className='flex flex-row flex-wrap items-baseline justify-between gap-x-3'>
        <h4 className='text-text font-semibold'>{title}</h4>
        <span className='text-text-faint text-label'>{meta}</span>
      </div>
    )

    // One auction at a time, and where it is in its cycle. Each round has one auction, held during the round
    // before it:
    //   bidding  - from the previous round's start, new bids until the close; the countdown runs to the close
    //   frozen   - from the close until the loans are chosen, the treasury takes no bid and no change
    //   choosing - the treasury is choosing the loans (the round is distributing)
    //   decided  - the loans are chosen and the round has not started; when it starts, the next auction opens
    //   started  - a decided round that has started with no next auction yet (not expected; shown plainly)
    type Phase = 'bidding' | 'frozen' | 'choosing' | 'decided' | 'started'
    let phase: Phase | undefined
    let auctionSince: bigint | undefined
    if (view === 'live') {
      auctionSince = bidSince ?? askSince
      phase = closeAt != null && now >= closeAt ? 'frozen' : 'bidding'
    } else if (view === 'results' && newest != null) {
      auctionSince = newest.since
      phase = newest.state === 1 ? 'choosing' : Number(newest.since) > now ? 'decided' : 'started'
    }
    // Without the close, whether bidding is open or closed is not known: no pill and no current step, rather
    // than "Bidding open" flipping to "Bidding closed" when the read lands, or staying wrong when it fails. The
    // countdown pulses while the read is on its way and shows a dash once it has failed.
    const closeUnknown = view === 'live' && closeAt == null
    const closePending = closeUnknown && auction == null && triedAuction !== askSince
    // The decided round the results describe: the auction's own in the decided phases, the one before it while
    // the next auction takes bids.
    const decided = newest != null && newest.state !== 1 ? newest : undefined
    const previous = auctionSince == null ? undefined : rounds.filter((r) => r.since < auctionSince).pop()
    const choosesAt = view === 'live' && auction != null && auction.status !== 2n ? auction.participateSince : undefined

    // The steps of the cycle, each with the time it starts where the treasury tells it: bidding opens when the
    // round before starts (one round length before, if nobody bid on that round and it is not in the list), the
    // close and the choice come from get_auction_close (zero once the auction is past bidding), and the round's own
    // start ends the cycle.
    const stepIndex = { bidding: 0, frozen: 1, choosing: 2, decided: 2, started: 3 }[phase ?? 'bidding']
    const steps: [string, bigint | undefined][] = [
      [
        t('borrowers.auction.stepBidding'),
        auctionSince == null
          ? undefined
          : previous != null && auctionSince - previous.since <= 65536n
            ? previous.since
            : auctionSince - 65536n,
      ],
      [t('borrowers.auction.stepFrozen'), closeAt != null && view === 'live' ? BigInt(closeAt) : undefined],
      [t('borrowers.auction.stepChosen'), choosesAt],
      [t('borrowers.auction.stepStarts'), auctionSince],
    ]
    const timeline = (
      <ol className='grid grid-cols-1 gap-3 sm:grid-cols-4 sm:gap-4' aria-label={t('borrowers.auction.stepsLabel')}>
        {steps.map(([label, at], index) => {
          const done = !closeUnknown && index < stepIndex
          const current = !closeUnknown && index === stepIndex
          return (
            <li
              key={label}
              aria-current={current ? 'step' : undefined}
              className='flex min-w-0 flex-row items-start gap-3 sm:flex-col sm:gap-2'
            >
              <span className='flex flex-row items-center gap-2 sm:w-full'>
                <span
                  className={
                    'grid size-5 shrink-0 place-items-center rounded-full border text-[0.6875rem] font-bold ' +
                    (current
                      ? 'bg-accent-fill text-on-accent border-transparent'
                      : done
                        ? 'border-border-strong bg-surface-raised text-text-muted'
                        : 'border-border-control text-text-faint')
                  }
                  aria-hidden='true'
                >
                  {done ? '✓' : model.formatNumber(index + 1, { maximumFractionDigits: 0 })}
                </span>
                <span
                  className={'hidden h-px flex-1 sm:block ' + (index === steps.length - 1 ? 'opacity-0' : 'bg-border')}
                  aria-hidden='true'
                ></span>
              </span>
              <span className='flex min-w-0 flex-col'>
                <span
                  className={
                    'text-small ' + (current ? 'text-text font-semibold' : done ? 'text-text-muted' : 'text-text-faint')
                  }
                >
                  {label}
                </span>
                {/* The treasury stops reporting the close and the choice once they have passed: a step that has
                    happened (done or current) with no time shows none, rather than a dash that reads as
                    "unknown". */}
                {(at != null && at > 0n) || closeUnknown || index > stepIndex ? (
                  <span className='text-text-faint text-label num'>{at != null && at > 0n ? dateTime(at) : NONE}</span>
                ) : null}
              </span>
            </li>
          )
        })}
      </ol>
    )

    // The countdown to the next step.
    let countdown: ReactNode = null
    if (phase === 'bidding') {
      countdown =
        closeAt != null
          ? countdownBox(
              t('borrowers.auction.closesIn'),
              countdownText(model, closeAt - now),
              t('borrowers.auction.softClose'),
            )
          : countdownBox(
              t('borrowers.auction.closesIn'),
              closePending ? pendingBar('w-40') : NONE,
              t('borrowers.auction.softClose'),
            )
    } else if (phase === 'frozen' && choosesAt != null) {
      countdown = countdownBox(
        t('borrowers.auction.choosesIn'),
        countdownText(model, Number(choosesAt) - now),
        t('borrowers.auction.closed'),
      )
    } else if ((phase === 'choosing' || phase === 'decided') && auctionSince != null) {
      countdown = countdownBox(
        t('borrowers.auction.nextOpensIn'),
        countdownText(model, Number(auctionSince) - now),
        phase === 'choosing' ? t('borrowers.auction.choosingNote') : t('borrowers.auction.decidedNote'),
      )
    } else if (phase === 'started' && auctionSince != null) {
      countdown = countdownBox(
        t('borrowers.auction.roundStarted'),
        dateTime(auctionSince),
        t('borrowers.auction.resultsNote'),
      )
    }

    // A jump to the active loans, filtered to one status: the winners of a decided round are listed there.
    const showLoans = (status: LoanStatus) => (
      <button
        type='button'
        className='text-accent text-small font-semibold underline-offset-2 hover:underline'
        onClick={() => {
          setLoanFilter(status)
          document.getElementById('active-loans')?.scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start',
          })
        }}
      >
        {t('borrowers.auction.seeLoans')}
      </button>
    )
    const decidedFigures = (round: Round) => {
      const wins = totalsOf(round.loans)
      const low = lowestSeatRateHundredths(round.loans)
      const high = highestSeatRateHundredths(round.loans)
      return {
        count: model.formatNumber(round.loans.length, { maximumFractionDigits: 0 }),
        lent: compact(wins.lent),
        rates:
          low == null || high == null
            ? NONE
            : low === high
              ? hundredths(low)
              : hundredths(low) + '–' + hundredths(high),
      }
    }

    let auctionMain: ReactNode = null
    if (phase === 'bidding' || phase === 'frozen') {
      auctionMain = (
        <>
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]'>
            {countdown}
            <div className='grid grid-cols-3 gap-3'>
              <div className='bg-surface-raised rounded-tile col-span-3 flex min-w-0 flex-col gap-3 p-4'>
                <div className='flex flex-row flex-wrap items-end justify-between gap-2'>
                  <div className='flex min-w-0 flex-col gap-1'>
                    <div className='text-label text-text-muted'>{t('borrowers.auction.demand')}</div>
                    <div className='text-text num text-title-sm font-semibold'>
                      {capacityPending ? pendingBar('w-16') : demand != null ? model.formatPercent(demand, 0) : NONE}
                    </div>
                  </div>
                  <div className='text-text-muted num text-small'>
                    {t('borrowers.auction.requestedOf', { amount: compactGram(requested) })}
                    {' · '}
                    {capacityPending
                      ? pendingBar('w-20')
                      : capacity != null
                        ? t('borrowers.auction.availableOf', { amount: '≈\u00a0' + compactGram(capacity) })
                        : t('borrowers.auction.availableOf', { amount: NONE })}
                  </div>
                </div>
                <div
                  className='bg-border rounded-bar h-2 overflow-hidden'
                  role={demand != null ? 'img' : undefined}
                  aria-label={
                    demand != null
                      ? t('borrowers.auction.barLabel', { percent: model.formatPercent(demand, 0) })
                      : undefined
                  }
                >
                  {demand != null && (
                    <div className='bg-accent-fill h-full' style={{ width: Math.min(100, demand * 100) + '%' }}></div>
                  )}
                </div>
              </div>
              {tile(t('borrowers.auction.bids'), model.formatNumber(open?.bids.length ?? 0))}
              {tile(
                t('borrowers.auction.highestRate'),
                highest != null ? hundredths(highest) : NONE,
                highest != null ? t('borrowers.unit.rate') : undefined,
                true,
              )}
              {tile(
                t('borrowers.auction.minRate'),
                minSeatText,
                minSeat != null ? t('borrowers.unit.rate') : undefined,
                true,
              )}
            </div>
          </div>
          <div className='flex min-w-0 flex-col gap-3'>
            {panelTitle(t('borrowers.auction.bidsTitle'), t('borrowers.auction.bidsMeta'))}
            {open == null || open.bids.length === 0 ? (
              <p className='text-text-muted text-sm'>
                {open == null
                  ? t('borrowers.auction.emptyNone')
                  : t('borrowers.auction.empty', { date: dateTime(open.since) })}
              </p>
            ) : (
              <DataTable
                rows={open.bids}
                rowKey={(row) => String(row.key)}
                dim={(index) => outlooks?.[index]?.kind === 'none'}
                divider={
                  cutoff != null && capacity != null
                    ? {
                        after: cutoff,
                        label: t('borrowers.outlook.cutoff', { amount: '≈\u00a0' + compactGram(capacity) }),
                      }
                    : undefined
                }
                columns={[
                  {
                    label: t('borrowers.col.rank'),
                    render: (_row, index) => (
                      <span className='text-text-muted num'>
                        {'#' + model.formatNumber(index + 1, { maximumFractionDigits: 0 })}
                      </span>
                    ),
                  },
                  {
                    label: t('borrowers.col.borrower'),
                    // With an outlook, the badge takes the card's top corner and the address its own row.
                    cardTop: outlooks == null,
                    render: (row) => <AddressLink hash={row.key} />,
                  },
                  { label: t('borrowers.col.requested'), render: (row) => short(row.loan) },
                  {
                    label: t('borrowers.col.seatRate'),
                    render: (row) => rateCell(rateOf(row.seatFee, row.rateBase)),
                  },
                  ...(outlooks == null
                    ? []
                    : [
                        {
                          label: t('borrowers.col.outlook'),
                          cardTop: true,
                          render: (_row: LoanRow, index: number) => outlookBadge(index),
                        },
                      ]),
                ]}
              />
            )}
            {outlooks != null && <p className='text-text-muted text-label'>{t('borrowers.outlook.note')}</p>}
            <p className='text-text-faint text-label'>{t('borrowers.auction.rateNote')}</p>
          </div>
          {decided != null && (
            <div className='bg-surface-raised rounded-tile flex min-w-0 flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4'>
              <div className='flex min-w-0 flex-col gap-1'>
                <span className='text-label text-text-muted'>
                  {t('borrowers.auction.lastTitle', { date: dateTime(decided.since) })}
                </span>
                <span className='text-small text-text num'>
                  {(() => {
                    const f = decidedFigures(decided)
                    return t('borrowers.auction.lastLine', { count: f.count, lent: f.lent, rates: f.rates })
                  })()}
                </span>
              </div>
              {decided.loans.length > 0 &&
                loanStatusOf(decided.state) != null &&
                showLoans(loanStatusOf(decided.state)!)}
            </div>
          )}
        </>
      )
    } else if (phase === 'choosing') {
      auctionMain = (
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]'>
          {countdown}
          <p className='text-text-muted bg-surface-raised rounded-tile p-4 text-sm'>
            {t('borrowers.auction.choosing')}
          </p>
        </div>
      )
    } else if ((phase === 'decided' || phase === 'started') && decided != null) {
      const f = decidedFigures(decided)
      const status = loanStatusOf(decided.state)
      auctionMain = (
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]'>
          {countdown}
          <div className='flex min-w-0 flex-col gap-3'>
            <div className='grid grid-cols-3 gap-3'>
              {tile(t('borrowers.auction.winning'), f.count)}
              {tile(t('borrowers.auction.totalLent'), f.lent, t('borrowers.unit.name'), true)}
              {tile(
                t('borrowers.auction.winningRates'),
                f.rates,
                f.rates !== NONE ? t('borrowers.unit.rate') : undefined,
                true,
              )}
            </div>
            {decided.loans.length === 0 ? (
              <p className='text-text-muted text-sm'>{t('borrowers.auction.noWinners')}</p>
            ) : (
              <div className='flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-1'>
                <span className='text-text-muted text-small'>{t('borrowers.auction.winnersThere')}</span>
                {status != null && showLoans(status)}
              </div>
            )}
          </div>
        </div>
      )
    } else if (view === 'results') {
      auctionMain = <p className='text-text-muted text-sm'>{t('borrowers.auction.noRound')}</p>
    }

    const badge: Record<Phase, [string, string]> = {
      bidding: ['borrowers.auction.badgeBidding', 'border-tone-success-border bg-tone-success-bg text-tone-success-fg'],
      frozen: ['borrowers.auction.badgeFrozen', 'border-tone-warn-border bg-tone-warn-bg text-tone-warn-fg'],
      choosing: ['borrowers.auction.badgeChoosing', 'border-border-strong text-text-muted'],
      decided: ['borrowers.auction.badgeDecided', 'border-border-strong text-text-muted'],
      started: ['borrowers.auction.badgeDecided', 'border-border-strong text-text-muted'],
    }

    const counts = new Map<LoanStatus, number>()
    for (const item of loanItems) {
      const status = loanStatusOf(item.round.state)
      if (status != null) {
        counts.set(status, (counts.get(status) ?? 0) + 1)
      }
    }
    const filter = loanFilter !== 'all' && (counts.get(loanFilter) ?? 0) > 0 ? loanFilter : 'all'
    const shownLoans = filter === 'all' ? loanItems : loanItems.filter((i) => loanStatusOf(i.round.state) === filter)
    const chips: [LoanStatus | 'all', string, number][] = [
      ['all', t('borrowers.loans.all'), loanItems.length],
      ...STATUS_ORDER.filter((status) => (counts.get(status) ?? 0) > 0).map((status): [LoanStatus, string, number] => [
        status,
        t('borrowers.status.' + status),
        counts.get(status) ?? 0,
      ]),
    ]

    body = (
      <>
        {state.stopped && (
          <div
            role='status'
            className='border-border-strong bg-surface-raised text-text rounded-control border p-4 text-sm'
          >
            {t('borrowers.halted')}
          </div>
        )}

        <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
          <StatCard
            icon={<Layers size={16} aria-hidden='true' />}
            value={compact(state.totalCoins)}
            unit={t('borrowers.unit.name')}
            title={gram(state.totalCoins)}
            label={t('borrowers.cards.staked')}
            caption={t('borrowers.cards.stakedCaption')}
          />
          <StatCard
            icon={<HandCoins size={16} aria-hidden='true' />}
            value={compact(totals.lent)}
            unit={t('borrowers.unit.name')}
            title={gram(totals.lent)}
            label={t('borrowers.cards.lent')}
            caption={t('borrowers.cards.lentCaption')}
          />
          <StatCard
            icon={<Clock size={16} aria-hidden='true' />}
            value={capacityPending ? pendingBar('w-24') : capacity != null ? '≈ ' + compact(capacity) : NONE}
            unit={!capacityPending && capacity != null ? t('borrowers.unit.name') : undefined}
            title={!capacityPending && capacity != null ? gram(capacity) : undefined}
            label={t('borrowers.cards.available')}
            caption={
              capacityPending
                ? pendingBar('w-32')
                : bidSince == null
                  ? t('borrowers.cards.availableNone')
                  : capacity == null || auction == null
                    ? t('borrowers.unavailable')
                    : t('borrowers.cards.availableCaption', { date: dateTime(auction.participateSince) })
            }
          />
          <StatCard
            icon={<Activity size={16} aria-hidden='true' />}
            value={model.formatNumber(activeLoans, { maximumFractionDigits: 0 })}
            label={t('borrowers.cards.active')}
            caption={t('borrowers.cards.activeCaption')}
          />
        </div>

        <section className='flex min-w-0 flex-col gap-4' aria-label={t('borrowers.auction.title')}>
          <SectionHead
            eyebrow={t('borrowers.auction.eyebrow')}
            title={t('borrowers.auction.title')}
            text={t('borrowers.auction.text')}
          />
          <article className={cardClass}>
            <div className='border-border flex flex-col gap-4 border-b px-4 py-4 sm:px-6'>
              <div className='flex min-w-0 flex-row flex-wrap items-center gap-3'>
                <h3 className='font-display text-text font-heading text-title-sm'>
                  {phase === 'started' ? t('borrowers.auction.headResults') : t('borrowers.auction.headNext')}
                </h3>
                {phase != null && !closeUnknown && (
                  <span className={pillClass + ' ' + badge[phase][1]}>
                    {phase === 'bidding' && (
                      <span className='bg-tone-success-fg size-1.5 rounded-full' aria-hidden='true'></span>
                    )}
                    {t(badge[phase][0])}
                  </span>
                )}
              </div>
              {phase != null && timeline}
            </div>
            <div className='p-4 sm:p-6'>
              {/* Keyed, so React replaces the placeholder instead of reusing its <div> for the view:
                  Chrome scored the reused node as a 0.19 layout shift from a wrong (0, 0) position. */}
              {view === 'loading' ? (
                <div
                  key='loading'
                  className='bg-surface-raised rounded-tile h-48 motion-safe:animate-pulse'
                  role='status'
                  aria-busy='true'
                  aria-label={t('borrowers.loading')}
                ></div>
              ) : (
                <div key={view} className='flex flex-col gap-5'>
                  {auctionMain}
                </div>
              )}
            </div>
            <div className='border-border text-text-muted text-label flex flex-row flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t px-4 py-3 sm:px-6'>
              <span>{t('borrowers.auction.footer')}</span>
              <span className='flex flex-row flex-wrap gap-x-4 gap-y-1'>
                <a
                  href={model.localizedPath('/docs/introduction/how-does-hipo-work/auctions/')}
                  className='text-accent underline-offset-2 hover:underline'
                >
                  {t('borrowers.auction.howItWorks')}
                </a>
                <a
                  href='https://github.com/HipoFinance/borrower'
                  target='_blank'
                  rel='noopener'
                  className='text-accent underline-offset-2 hover:underline'
                >
                  {t('borrowers.auction.rules')}
                </a>
              </span>
            </div>
          </article>
        </section>

        <section
          id='active-loans'
          className='flex min-w-0 scroll-mt-24 flex-col gap-4'
          aria-label={t('borrowers.loans.title')}
        >
          <SectionHead
            eyebrow={t('borrowers.loans.eyebrow')}
            title={t('borrowers.loans.title')}
            text={t('borrowers.loans.text')}
          />
          <article className={cardClass}>
            <div className='border-border flex flex-row flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-6'>
              <div role='group' aria-label={t('borrowers.loans.filters')} className='flex flex-row flex-wrap gap-2'>
                {chips.map(([key, label, count]) => (
                  <button
                    key={key}
                    type='button'
                    aria-pressed={filter === key}
                    onClick={() => setLoanFilter(key)}
                    className={
                      'rounded-full border px-3 py-1 text-sm font-semibold ' +
                      (filter === key
                        ? 'bg-accent-fill text-on-accent border-transparent'
                        : 'border-border-strong text-text-muted')
                    }
                  >
                    {label} <span className='num'>{model.formatNumber(count, { maximumFractionDigits: 0 })}</span>
                  </button>
                ))}
              </div>
              <span className='text-text-faint text-label'>{t('borrowers.loans.sorted')}</span>
            </div>
            <div className='p-4 sm:p-6'>
              {shownLoans.length === 0 ? (
                <p className='text-text-muted text-sm'>{t('borrowers.loans.empty')}</p>
              ) : (
                <DataTable
                  rows={shownLoans}
                  rowKey={(r) => String(r.round.since) + ':' + String(r.row.key) + ':' + (r.row.phase ?? '')}
                  columns={[
                    { label: t('borrowers.col.borrower'), render: (r) => <AddressLink hash={r.row.key} /> },
                    {
                      label: t('borrowers.col.lent'),
                      render: (r) => <strong className='font-semibold'>{short(r.row.lent)}</strong>,
                    },
                    { label: t('borrowers.col.collateral'), render: (r) => gram(r.row.collateral) },
                    {
                      label: t('borrowers.col.seatRate'),
                      render: (r) => rateCell(rateOf(r.row.seatFee, r.row.rateBase)),
                    },
                    { label: t('borrowers.col.round'), render: (r) => dateTime(r.round.since) },
                    {
                      label: t('borrowers.col.status'),
                      cardTop: true,
                      render: (r) => {
                        const status = loanStatusOf(r.round.state)
                        return status == null ? null : (
                          <span
                            className={pillClass + ' ' + STATUS_CLASS[status]}
                            title={t('borrowers.status.' + status + '.tip')}
                          >
                            {t('borrowers.status.' + status)}
                          </span>
                        )
                      },
                    },
                  ]}
                />
              )}
            </div>
            <div className='border-border text-text-muted text-label border-t px-4 py-3 sm:px-6'>
              {t('borrowers.loans.footer')}
            </div>
          </article>
        </section>

        <section className='flex min-w-0 flex-col gap-4' aria-label={t('borrowers.protect.title')}>
          <SectionHead eyebrow={t('borrowers.protect.eyebrow')} title={t('borrowers.protect.title')} />
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <div className={cardClass + ' flex flex-col gap-2 p-6'}>
              <h3 className='font-display text-text font-heading text-title-sm'>
                {t('borrowers.protect.elector.title')}
              </h3>
              <p className='text-text-muted'>{t('borrowers.protect.elector.text')}</p>
            </div>
            <div className={cardClass + ' flex flex-col gap-2 p-6'}>
              <h3 className='font-display text-text font-heading text-title-sm'>
                {t('borrowers.protect.collateral.title')}
              </h3>
              <p className='text-text-muted'>
                {fine != null
                  ? t('borrowers.protect.collateral.textFine', { fine: gram(fine) })
                  : t('borrowers.protect.collateral.text')}
              </p>
              <p className='text-text num pt-1 font-semibold'>
                {t('borrowers.protect.deficit', { amount: gram(state.deficit) })}
              </p>
            </div>
          </div>
        </section>
      </>
    )
  }

  const sourceMeta =
    state != null && !failed && lastBlock > 0
      ? t('borrowers.hero.sourceMeta', {
          time: model.formatDate(lastRead * 1000, { timeStyle: 'medium' }),
          block: model.formatNumber(lastBlock, { maximumFractionDigits: 0, useGrouping: false }),
        })
      : undefined

  return (
    <div className='font-body text-text mx-auto flex w-full max-w-[1232px] min-w-0 flex-col gap-6 px-4 pt-6 pb-8 sm:px-6'>
      {model.isTelegram && (
        <a
          className='text-accent hover:text-accent-hover text-small self-start font-semibold'
          href={model.localizedPath('/stats/')}
        >
          <span className='inline-block rtl:-scale-x-100' aria-hidden='true'>
            ←
          </span>{' '}
          {t('app.nav.stats')}
        </a>
      )}
      <div className='flex flex-col gap-4 pb-3 md:flex-row md:items-end md:justify-between'>
        <div className='min-w-0'>
          <div className={eyebrowClass + ' pb-2'}>{t('borrowers.hero.eyebrow')}</div>
          <h1 className='font-display sm:text-display font-heading mb-1.5 text-3xl'>{t('borrowers.title')}</h1>
          <p className='text-text-muted max-w-2xl text-base'>{t('borrowers.subtitle')}</p>
        </div>
        <aside className='border-border bg-surface rounded-control flex min-w-0 flex-col gap-1 border px-4 py-3 md:shrink-0'>
          <div className='text-text text-small flex flex-row items-center gap-2 font-semibold'>
            <span className='bg-tone-success-fg size-2 rounded-full' aria-hidden='true'></span>
            {t('borrowers.hero.source')}
          </div>
          {sourceMeta != null ? (
            <p className='text-text-muted text-label num'>{sourceMeta}</p>
          ) : (
            !failed && <SourceMetaPlaceholder />
          )}
        </aside>
      </div>
      {body}
      <p className='text-text-faint text-label'>{t('borrowers.footer')}</p>
      {model.isTelegram && (
        <a
          data-open-outside=''
          className='text-accent hover:text-accent-hover text-small self-start font-semibold'
          href={window.location.origin + model.localizedPath('/borrowing/')}
        >
          {t('borrowers.tma.website')}{' '}
          <span className='inline-block rtl:-scale-x-100' aria-hidden='true'>
            ↗
          </span>
        </a>
      )}
    </div>
  )
})

export default BorrowersPage
