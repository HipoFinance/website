import { observer } from 'mobx-react-lite'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { AuctionClose, Participation, TreasuryConfig } from '@hipo-finance/sdk'
import type { Model } from '../Model'
import { makeT } from '../../../i18n/make-t.ts'
import enApp from '../../../i18n/en/app.json'
import enBorrowers from '../../../i18n/en/borrowers.json'
import {
  commonValue,
  friendlyAddress,
  compareRank,
  rowsInContractOrder,
  rowsOf,
  seatRateHundredths,
  shortAddress,
  totalsOf,
  ratePerMillion,
  type LoanRow,
} from './borrowers.ts'

// The live part of /borrowers/ (specs/borrowers-page.md): what the treasury stores about loans, read from
// the state the island already polls. Display only; nothing here sends a transaction. The page is
// English-only, so its strings come from the English catalog directly, like the Club chunk's.
const T = makeT('en', enBorrowers, enApp)
const t = T.t

interface Props {
  model: Model
}

// Participation states by their number (the SDK's ParticipationState), as catalog keys.
const STATE_KEYS = ['open', 'distributing', 'staked', 'validating', 'held', 'recovering', 'readyToBurn', 'burning']

interface Round {
  since: bigint
  state: number
  stakeHeldUntil: bigint | undefined
  bids: LoanRow[]
  loans: LoanRow[]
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
      stakeHeldUntil: stage === 0 ? undefined : p.stakeHeldUntil,
      bids: stage === 0 ? rowsInContractOrder(p.requests, p.sorted) : [],
      loans:
        stage === 0 ? [] : [...rowsOf(p.staked, 'staked'), ...rowsOf(p.recovering, 'recovering')].sort(compareRank),
    })
  }
  return rounds.sort((a, b) => (a.since < b.since ? -1 : a.since > b.since ? 1 : 0))
}

// ------------------------------------------------------------------------------------------ pieces

const sectionClass = 'border-border bg-surface rounded-card flex min-w-0 flex-col gap-4 border p-6'

const Section = ({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) => (
  <section className={sectionClass} aria-label={title}>
    <div>
      <h2 className='font-display text-text font-heading text-[1.125rem]'>{title}</h2>
      {subtitle != null && <p className='text-text-muted pt-1 text-sm'>{subtitle}</p>}
    </div>
    {children}
  </section>
)

const StatCard = ({
  value,
  label,
  caption,
  accent,
  title,
}: {
  value: string
  label: string
  caption?: string
  accent?: boolean
  title?: string
}) => (
  <div className='border-border bg-surface rounded-card min-w-0 border px-4 py-4 sm:px-6 sm:py-5'>
    <div
      className={
        'font-display num font-heading sm:text-display-sm text-[1.125rem] ' +
        (accent === true ? 'text-positive' : 'text-text')
      }
      title={title}
      aria-label={title}
    >
      {value}
    </div>
    <div className='text-text-muted text-sm'>{label}</div>
    {caption != null && <div className='text-text-faint text-label pt-1 font-medium'>{caption}</div>}
  </div>
)

const Skeleton = () => (
  <div className='flex flex-col gap-4' aria-busy='true' role='status' aria-label={t('borrowers.loading')}>
    <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className='bg-surface rounded-card h-28 motion-safe:animate-pulse'></div>
      ))}
    </div>
    {['borrowers.rounds.title', 'borrowers.auction.title', 'borrowers.loans.title', 'borrowers.terms.title'].map(
      (key) => (
        <div key={key} className={sectionClass}>
          <h2 className='font-display text-text font-heading text-[1.125rem]'>{t(key)}</h2>
          <div className='bg-surface-raised rounded-tile h-16 motion-safe:animate-pulse'></div>
        </div>
      ),
    )}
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
}

// A table from md up, a stack of cards below it, so no column ever pushes the page sideways. The first
// column is the card's title.
function DataTable<R>({ columns, rows, rowKey }: { columns: Column<R>[]; rows: R[]; rowKey: (row: R) => string }) {
  const [first, ...rest] = columns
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
            <tr key={rowKey(row)} className='border-border border-b last:border-b-0'>
              {columns.map((c, i) => (
                <td key={c.label} className={'px-2 py-2.5 ' + (i === 0 ? 'text-start' : 'num text-end')}>
                  {c.render(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className='flex flex-col gap-3 md:hidden'>
        {rows.map((row, index) => (
          <li key={rowKey(row)} className='bg-surface-raised rounded-tile flex min-w-0 flex-col gap-1.5 p-4 text-sm'>
            <div className='pb-1'>{first.render(row, index)}</div>
            {rest.map((c) => (
              <div key={c.label} className='flex flex-row flex-wrap justify-between gap-x-3'>
                <span className='text-text-muted'>{c.label}</span>
                <span className='num text-text'>{c.render(row, index)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  )
}

// ------------------------------------------------------------------------------------------ the page

const BorrowersPage = observer(({ model }: Props) => {
  const state = model.treasuryState

  const gram = (nano: bigint) => t('borrowers.unit.gram', { amount: model.formatNano(nano, 2) })
  const perMillion = (value: number, digits?: { min: number; max: number }) =>
    t('borrowers.unit.gramPerMillion', {
      amount: model.formatNumber(value, {
        minimumFractionDigits: digits?.min ?? 0,
        maximumFractionDigits: digits?.max ?? 3,
      }),
    })
  const countdown = (seconds: number) =>
    seconds < 60
      ? model.formatNumber(Math.max(0, seconds), { maximumFractionDigits: 0 }) + 's'
      : model.formatDuration(seconds)
  const gram3 = (value: number) =>
    t('borrowers.unit.gram', { amount: model.formatNumber(value, { maximumFractionDigits: 3 }) })
  const rate = (seatFee: bigint | undefined, loan: bigint) => {
    const hundredths = seatRateHundredths(seatFee, loan)
    return hundredths == null ? '—' : perMillion(Number(hundredths) / 100, { min: 2, max: 2 })
  }
  const dateTime = (seconds: bigint) =>
    model.formatDate(Number(seconds) * 1000, { dateStyle: 'medium', timeStyle: 'short' })

  // The auction close of the open round, and a clock for its countdown. The treasury state carries the
  // stored close only, which is zero until a late bid moves it, so the page asks for the real one.
  const [auction, setAuction] = useState<AuctionClose | undefined>()
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  // When the treasury state last changed (each read assigns a new object), reset when the tab is shown again.
  const lastRead = useRef(Math.floor(Date.now() / 1000))
  useEffect(() => {
    lastRead.current = Math.floor(Date.now() / 1000)
  }, [state])
  useEffect(() => {
    const shown = () => {
      if (!document.hidden) {
        lastRead.current = Math.floor(Date.now() / 1000)
      }
    }
    document.addEventListener('visibilitychange', shown)
    return () => document.removeEventListener('visibilitychange', shown)
  }, [])
  const failed =
    (model.errorMessage !== '' && model.errorMessage === model.t('app.model.errorTonAccess')) ||
    (state != null && !document.hidden && now - lastRead.current > 60)
  const rounds = state == null || failed ? [] : roundsOf(state)
  const open = rounds.find((r) => r.state === 0)
  const openSince = open?.since
  const lastAsk = useRef<{ since: bigint | undefined; at: number }>({ since: undefined, at: 0 })
  const lastBlock = model.lastBlock
  const treasury = model.treasury
  useEffect(() => {
    if (openSince == null || treasury == null) {
      setAuction(undefined)
      lastAsk.current = { since: undefined, at: 0 }
      return
    }
    const sameRound = lastAsk.current.since === openSince
    if (sameRound && Date.now() - lastAsk.current.at < 30_000) {
      return
    }
    lastAsk.current = { since: openSince, at: Date.now() }
    let cancelled = false
    treasury
      .getAuctionClose(openSince)
      .then((value) => {
        if (!cancelled) {
          setAuction(value)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuction(undefined)
        }
      })
    return () => {
      cancelled = true
    }
  }, [openSince, lastBlock])
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000)
    return () => clearInterval(id)
  }, [])

  let body: ReactNode
  if (failed) {
    body = (
      <div role='alert' className={sectionClass}>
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
    const allRows = [...allLoans, ...rounds.flatMap((r) => r.bids)]
    const totals = totalsOf(allLoans)
    const borrowerCount = new Set(allLoans.map((r) => r.key)).size
    const rewardShare = commonValue(allRows, (r) => r.rewardShare)
    const minSeat = ratePerMillion(state.minSeatRate)
    const poolFloor = ratePerMillion(state.poolFloorRate)
    const loanRounds = rounds.filter((r) => r.state !== 0)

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
            value={t('borrowers.unit.gram', { amount: model.formatCompact(Number(totals.lent) / 1e9, 2) })}
            title={gram(totals.lent)}
            label={t('borrowers.cards.lent')}
            caption={t('borrowers.cards.lentCaption')}
            accent
          />
          <StatCard
            value={model.formatNumber(borrowerCount, { maximumFractionDigits: 0 })}
            label={t('borrowers.cards.borrowers')}
            caption={t('borrowers.cards.borrowersCaption')}
          />
          {totals.seatFees != null && (
            <StatCard
              value={gram(totals.seatFees)}
              label={t('borrowers.cards.seatFees')}
              caption={t('borrowers.cards.seatFeesCaption')}
              accent
            />
          )}
          <StatCard
            value={gram(state.deficit)}
            label={t('borrowers.cards.deficit')}
            caption={t('borrowers.cards.deficitCaption')}
          />
        </div>

        <Section title={t('borrowers.rounds.title')} subtitle={t('borrowers.rounds.subtitle')}>
          {rounds.length === 0 ? (
            <p className='text-text-muted text-sm'>{t('borrowers.rounds.empty')}</p>
          ) : (
            <div className='grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3'>
              {rounds.map((round) => {
                const lent = totalsOf(round.loans).lent
                const rows: [string, string][] = [[t('borrowers.rounds.starts'), dateTime(round.since)]]
                if (round.stakeHeldUntil != null && round.stakeHeldUntil > 0n) {
                  rows.push([t('borrowers.rounds.released'), dateTime(round.stakeHeldUntil)])
                }
                if (round.state === 0) {
                  rows.push([t('borrowers.rounds.bids'), model.formatNumber(round.bids.length)])
                } else {
                  rows.push([t('borrowers.rounds.borrowers'), model.formatNumber(round.loans.length)])
                  rows.push([t('borrowers.rounds.lent'), gram(lent)])
                }
                return (
                  <div
                    key={String(round.since)}
                    className='bg-surface-raised rounded-tile flex min-w-0 flex-col gap-2 p-4'
                  >
                    <div>
                      <span
                        className={
                          'border-border-strong inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ' +
                          (round.state === 0 ? 'text-accent' : 'text-text-muted')
                        }
                      >
                        {t('borrowers.state.' + (STATE_KEYS[round.state] ?? 'open'))}
                      </span>
                    </div>
                    <dl className='flex flex-col gap-1 text-sm'>
                      {rows.map(([label, value]) => (
                        <div key={label} className='flex flex-row flex-wrap justify-between gap-x-3'>
                          <dt className='text-text-muted'>{label}</dt>
                          <dd className='num text-text'>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )
              })}
            </div>
          )}
        </Section>

        <Section title={t('borrowers.auction.title')} subtitle={t('borrowers.auction.subtitle')}>
          {closeAt != null && (
            <div className='text-sm'>
              <p className='text-text font-medium'>
                {now < closeAt
                  ? t('borrowers.auction.closesIn', { time: countdown(closeAt - now) })
                  : t('borrowers.auction.closed')}
              </p>
              <p className='text-text-faint text-label pt-1'>
                {t('borrowers.auction.closesAt', { date: dateTime(BigInt(closeAt)) })}
              </p>
              <p className='text-text-faint text-label'>{t('borrowers.auction.softClose')}</p>
            </div>
          )}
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
              columns={[
                {
                  label: t('borrowers.col.borrower'),
                  render: (row, index) => (
                    <span className='flex flex-row items-baseline gap-2'>
                      <span className='text-text-faint num text-sm' aria-label={t('borrowers.col.rank')}>
                        {index + 1}
                      </span>
                      <AddressLink hash={row.key} />
                    </span>
                  ),
                },
                { label: t('borrowers.col.loan'), render: (row) => gram(row.loan) },
                { label: t('borrowers.col.seatFee'), render: (row) => (row.seatFee == null ? '—' : gram(row.seatFee)) },
                {
                  label: t('borrowers.col.seatRate'),
                  render: (row) => <span className='text-positive'>{rate(row.seatFee, row.rateBase)}</span>,
                },
                { label: t('borrowers.col.collateral'), render: (row) => gram(row.collateral) },
              ]}
            />
          )}
        </Section>

        <Section title={t('borrowers.loans.title')} subtitle={t('borrowers.loans.subtitle')}>
          {loanRounds.every((r) => r.loans.length === 0) ? (
            <p className='text-text-muted text-sm'>{t('borrowers.rounds.noLoans')}</p>
          ) : (
            loanRounds
              .filter((r) => r.loans.length > 0)
              .map((round) => (
                <div key={String(round.since)} className='flex min-w-0 flex-col gap-2'>
                  <h3 className='text-text text-sm font-semibold'>
                    {t('borrowers.loans.round', { date: dateTime(round.since) })}
                    <span className='text-text-muted font-normal'>
                      {' '}
                      · {t('borrowers.state.' + (STATE_KEYS[round.state] ?? 'open'))}
                    </span>
                  </h3>
                  <DataTable
                    rows={round.loans}
                    rowKey={(row) => String(row.key)}
                    columns={[
                      {
                        label: t('borrowers.col.borrower'),
                        render: (row) => (
                          <span className='flex flex-row flex-wrap items-baseline gap-2'>
                            <AddressLink hash={row.key} />
                            {row.phase === 'recovering' && (
                              <span className='text-text-faint text-xs'>{t('borrowers.loans.recovering')}</span>
                            )}
                          </span>
                        ),
                      },
                      { label: t('borrowers.col.loan'), render: (row) => gram(row.loan) },
                      { label: t('borrowers.col.topUp'), render: (row) => gram(row.topUp) },
                      { label: t('borrowers.col.collateral'), render: (row) => gram(row.collateral) },
                      {
                        label: t('borrowers.col.seatFee'),
                        render: (row) => (row.seatFee == null ? '—' : gram(row.seatFee)),
                      },
                      {
                        label: t('borrowers.col.seatRate'),
                        render: (row) => <span className='text-positive'>{rate(row.seatFee, row.rateBase)}</span>,
                      },
                      { label: t('borrowers.col.poolFloor'), render: (row) => gram(row.poolFloor) },
                    ]}
                  />
                </div>
              ))
          )}
        </Section>

        <Section title={t('borrowers.terms.title')} subtitle={t('borrowers.terms.subtitle')}>
          <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
            {rewardShare != null && (
              <StatCard
                value={model.formatPercent(Number(rewardShare) / 65535, 2)}
                label={t('borrowers.terms.rewardShare')}
                caption={t('borrowers.terms.rewardShareCaption')}
              />
            )}
            <StatCard
              value={model.formatPercent(Number(state.borrowerFee) / 65535, 1)}
              label={t('borrowers.terms.borrowerFee')}
              caption={t('borrowers.terms.borrowerFeeCaption')}
            />
            {minSeat != null && (
              <StatCard
                value={gram3(minSeat)}
                label={t('borrowers.terms.minSeatRate')}
                caption={t('borrowers.terms.minSeatRateCaption')}
              />
            )}
            {poolFloor != null && (
              <StatCard
                value={gram3(poolFloor)}
                label={t('borrowers.terms.poolFloorRate')}
                caption={t('borrowers.terms.poolFloorRateCaption')}
              />
            )}
          </div>
        </Section>
      </>
    )
  }

  return (
    <div className='font-body text-text mx-auto flex w-full max-w-[1232px] min-w-0 flex-col gap-4 px-4 pt-6 pb-8 sm:px-6'>
      <div className='pb-3'>
        <h1 className='font-display sm:text-display font-heading mb-1.5 text-3xl'>{t('borrowers.title')}</h1>
        <p className='text-text-muted text-base'>{t('borrowers.subtitle')}</p>
      </div>
      {body}
      <p className='text-text-faint text-label'>{t('borrowers.footer')}</p>
    </div>
  )
})

export default BorrowersPage
