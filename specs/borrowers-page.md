# The borrowers page

**Status:** implemented

The page moved to `/borrowing/`, and is translated, linked and indexed since its launch: see
`specs/borrowing-page-launch.md`. The notes below on English-only, `noindex` and the sitemap describe the
first, unlinked release.

## Goal

A new page, `/borrowers/`, that shows who borrows Hipo's GRAM right now, on what terms, what they pay,
how the seat fee auction stands for the next round, and how a validator becomes a borrower. Stakers
see where their GRAM is and what protects it; operators see what a loan costs and how to bid. It ships
unlinked first, so Behrang can check it online, and gets links from Stats (and later the home page)
only after screenshots and his approval.

## In plain terms

Hipo lends the pooled GRAM to validators for one round at a time (about 18 hours). Each validator
that wants a loan places a bid: how much it wants and what seat fee it offers Hipo per GRAM lent. The
highest offers per GRAM win. The winners put up a small deposit of their own (collateral), stake the
loan with the network, and at the end of the round pay the pool its share of the reward, a burn that
buys HPO, and their seat fee.

All of this is on the chain, but nobody can see it today without reading contract state by hand. The
page reads it in the visitor's browser, the same way the Stake and Stats pages already read the
treasury, and shows:

- **Right now:** GRAM lent, how many borrowers, seat fees committed, and losses not covered by
  collateral (0 today).
- **The rounds in progress:** the treasury tracks up to three rounds at once (one taking bids, one
  validating, one waiting for its stakes to be released). One card per round, with its times.
- **The auction:** the bids for the next round, ranked the way the contract ranks them, and a
  countdown to the close.
- **Live loans:** for each borrower in the running rounds, the loan, the top-up, its own collateral,
  its seat fee and the minimum the pool is owed.
- **The terms:** the reward share, the borrower fee, the minimum seat rate, the pool floor, the
  largest fine, and the order in which a returning stake is split.
- **Becoming a borrower:** what you need, the steps, and links to the borrower program and the docs.
- **Questions stakers ask:** can a borrower run off with the loan (no, the loan contract can only
  send to the network's elector), what happens on a fine, why the collateral is so small.

Today's live numbers, for scale: four loans in each running round, from 850,000 to 2.1 million GRAM;
seat fees from 43 to 105 GRAM a loan; collateral from 643 to 2,000 GRAM; one bid so far for tonight's
round.

**What the page cannot show yet: history.** The treasury keeps only the rounds in progress. Who
borrowed what in past rounds, and what each borrower actually paid at settlement, is in old
transactions, and nothing we run collects it (the Dune dashboard stopped on 2026-11-23). This spec
covers the live page. History is a second step: gauge would record each round's outcome as it settles
and serve it, and the page adds a "recent rounds" table from that. That needs its own spec in the gauge
repo and a gauge deploy, so it is an open question below, not part of this build.

The page is English-only, marked `noindex`, and out of the sitemap while unlinked. Translation, the
sitemap and the links come after your approval.

The risk is low: the page only reads and shows. It sends nothing and adds no backend. The two things
that could go wrong are a wrong figure (a unit slip) and the page breaking when the contract's next
upgrade changes the treasury's reply. Both are covered below. Decisions needed: see Open questions.

## Definitions

**Concepts**

- **Borrower**: a validator operator that borrows GRAM from the treasury for one round. Identified on
  the page by its wallet address.
- **Round**: one TON validation round. The treasury's record of its part in one round is a
  *participation*, keyed by `round_since` (the unix time the round starts). Up to three exist at once.
- **Participation state**: open (0, taking bids), distributing (1), staked (2), validating (3), held
  (4, round over, stakes frozen), recovering (5), ready to burn (6), burning (7). See
  `contract/docs/architecture.md`, "Validation rounds and the participation state machine".
- **Bid / request**: a borrower's loan request in an open round. After the round is decided, a winning
  request moves to the participation's `staked` dict with its final terms, then to `recovering`.
- **Loan** (`L`): the GRAM the borrower asked for and was lent whole.
- **Top-up** (`A`, `accrueAmount`): the round's leftover, spread over the winners in proportion to their
  loans. In the live contract (7cc86109) a decided loan's seat fee and pool floor are scaled by
  `(L + A) / L`; the unreleased next upgrade stops that. The page's copy is written to hold under both.
- **Collateral** (`S`, `stakeAmount`): the borrower's own GRAM, staked with the loan. Losses come out of
  it first.
- **Seat fee** (`F`): what the borrower bid to pay Hipo for the loan, paid at settlement. For a decided
  loan, the stored value (scaled with the top-up in the live contract).
- **Seat rate**: the seat fee per GRAM lent (top-up included), shown as GRAM per million GRAM lent, the unit the contract's
  scripts and the borrower program use. Bids rank by it, highest first.
- **Minimum seat rate**: a bid below it is refused (governor-set; 50 GRAM per million today).
- **Pool floor** (`m`, `minPayment`): the least the pool takes from a loan, whatever the reward. Set
  from the pool floor rate (585.9 GRAM per million today).
- **Reward share**: the borrower's contractual share of the reward (1799 / 65535, 2.75 % today). The
  pool takes the rest, or the pool floor if that is more.
- **Borrower fee**: a share of the borrower's contractual reward (32767 / 65535, 50 % today), paid from
  its own funds to the burner, which buys HPO and burns it. It never reduces the pool's take.
- **Deficit**: loan losses that collateral did not cover, counted by the treasury. 0 today.
- **Auction close**: the time new bids stop: 4 hours before the election opens. A bid placed in the last
  15 minutes moves it to 15 minutes after that bid, never past the start of the election (the soft
  close).

**Formula parameters**

| Symbol | Meaning | Unit | Rounding / range |
| --- | --- | --- | --- |
| `L` | loan amount of a request | nanoGRAM (bigint) | exact |
| `A` | top-up | nanoGRAM | exact |
| `S` | collateral | nanoGRAM | exact |
| `F` | seat fee of a request | nanoGRAM | exact |
| `m` | pool floor of a request | nanoGRAM | exact |
| `r_seat` | seat rate, `F × 10^6 / (L + A)` in GRAM per million (`A` = 0 for a bid) | GRAM per 10^6 GRAM | display only, 2 decimals, rounded half up |
| `minSeatRate`, `poolFloorRate` | treasury rates | nanoGRAM per GRAM | shown as `rate / 1000` GRAM per million, exact to 3 decimals |
| `b` | borrower reward share | out of 65535 | shown as `b / 65535` in %, 2 decimals |
| `fee` | borrower fee | out of 65535 | shown as `fee / 65535` in %, 1 decimal |
| total stake | `L + A + S` | nanoGRAM | exact |

All sums are done in bigint nanoGRAM and converted to GRAM only for display. Nothing on the page is
estimated: every figure is a value the treasury stores, or a sum of them.

## Context

- The treasury state already reaches the browser: `Model.ts` reads `getTreasuryState()` with retry and
  keeps it in `treasuryState` (`src/components/app/Model.ts:3023`, `:3100`), over `v4.hipo.finance` with
  a fallback to the public endpoint (`Model.ts:275-276`). Its `participations` dict holds each round's
  `requests`, `staked` and `recovering` dicts.
- The site pins `@hipo-finance/sdk` `^8.2.0` (installed 8.2.0). 8.2.0 does not parse a request's
  `seatFee` or the treasury's `minSeatRate` and `poolFloorRate`. 8.3.0 and 8.4.0 add them, reader-side
  only (`sdk/CHANGELOG.md`); neither changes a message builder the Stake page uses. `getAuctionClose`
  exists since 8.1.0.
- A read on 2026-12-14 with SDK 8.4.0 returned the figures quoted above (three participations: held,
  validating, open).
- App pages share one island: `ActivePage` and the route table are in `Model.ts:32` and `:343-355`, the
  page switch in `App.tsx:70-78`, the static copy in `src/components/pages/*Page.astro` mounted by
  `src/components/routes/ShellRoute.astro`.
- An English-only page with no `[locale]` twin is supported by the i18n gate (the blog's catalogs,
  `scripts/check-i18n.mjs`); a draft page gets `noindex` from `SEO.astro:75`. The sitemap groups by
  `APP_SECTIONS` in `astro.config.mjs:22`.
- The docs already explain the auction in prose: `src/content/docs/introduction/how-does-hipo-work/validators.md`.
  The public borrower program and its README (requirements, `borrow.max_seat_rate`) are at
  `github.com/HipoFinance/borrower`.
- The contract has an unreleased upgrade (`contract/CHANGELOG.md`, "Unreleased: loan size limits"):
  a minimum loan of 680,000 GRAM, a stake ceiling of 4.5 times that, and a treasury reply of 39 values
  instead of 35. No SDK release reads the minimum loan yet.

## Approach

**One app page, live data from the treasury the island already reads.** `/borrowers/` is a dApp page
like Stats: static explanatory copy in an Astro component (works without JavaScript and is what a
crawler reads), and the live sections in a lazy-loaded React component inside the island. The live
sections read `model.treasuryState` and call `getAuctionClose` for the open round. No second client, no
new endpoint.

**Bump the SDK to 8.4.0** so the requests carry `seatFee` and the treasury carries the two rates. This
touches the same package the Stake page builds transactions with; the 8.3 and 8.4 changes are readers
only, and the stake and unstake flows are checked after the bump.

**Read through the SDK only, never by stack index**, so the coming 39-value reply does not break the
page. The minimum loan and ceiling appear on the page once an SDK release reads them; until then the
"Become a borrower" section states them from the contract rules in prose, with a link.

**Sections, top to bottom:** headline figures; rounds in progress (one card per participation, state in
words, its times, a countdown where one applies); the auction (bids ranked by seat rate, highest
first, ties to the smaller loan, as the contract does); live loans (validating, held and recovering
rounds); terms; becoming a borrower; questions. Addresses are shortened and link to Tonviewer.

**States.** Loading: a skeleton with the section titles. Error: one message with a retry; figures are
hidden, never shown as 0. Empty auction: "No bids yet for the round starting at …". Halted treasury: a
banner saying new bids are stopped. A round with no loans says so.

**Look.** Same cards, tables and tokens as Stats; Hipo figures in `text-positive`; amounts in GRAM, not
percentages, where a staker compares amounts. Tables become stacked cards on a phone; no horizontal page
scroll from addresses. Both colour schemes.

**Rejected:**
- A separate client and endpoint for this page: two polls of the same state, and a second failover to
  keep in step.
- A "who would win" projection on the auction: it needs the treasury's available balance, the rounds
  imbalance and the tail fill, which the page would have to re-implement. A wrong projection is worse
  than none. The ranking alone is exact.
- Reading history from transactions in the browser: every page view would walk hundreds of treasury
  transactions through our v4 node.

## Changes

- `package.json`, `package-lock.json`: `@hipo-finance/sdk` to `^8.4.0`.
- `src/pages/borrowers/index.astro`: the route (English only, no `[locale]` twin yet).
- `src/components/pages/BorrowersPage.astro`: static copy: terms explained, becoming a borrower,
  questions; `noindex` while unlinked.
- `src/components/routes/ShellRoute.astro`, `src/components/pages/shellJsonLd.ts`,
  `src/components/app/shell/`: the page id and its static shell (title and skeleton).
- `src/components/app/Model.ts`: `'borrowers'` in `ActivePage`, one route entry, and `'borrowers'` in the
  `polls` list of `controlBackgroundJobs` (amended after review: without it the page stopped reading for
  good once the tab had been hidden). Nothing else in the file.
- `src/components/app/App.tsx`: the page switch, lazy import.
- `src/components/app/borrowers/BorrowersPage.tsx` and `borrowers.ts`: the live sections, and the pure
  functions that turn `treasuryState` into rows and totals (bigint), with a self-test like
  `scripts/i18n-selftest.mjs`.
- `src/i18n/en/borrowers.json`: strings, declared English-only for the gate.
- Title and description in `borrowers.json` too, not `seo.json`, since `seo.json` is shared by every released locale and the gate would ask for translations.
- `astro.config.mjs`: keep `/borrowers/` out of the sitemap while unlinked.
- `src/layouts/AppLayout.astro`, `SEO.astro`, the language switchers and the banner: on this page (no locale
  twins) no language links and no language suggestion, since each would lead to a 404 (amended after review).
- `.claude/money-map.txt`: a `declined` line for `borrowers.ts` (display only), so review does not
  treat it as money code.
- `CHANGELOG.md`: one entry.

Not in this build: the `[locale]` twin and translations, `APP_SECTIONS` and `lastmod.mjs` entries,
links from Stats or the home page, `public/llms.txt`. Those come with the approval step.

## Acceptance criteria

- [x] `npm run build` passes, with the i18n gate, and the self-test of `borrowers.ts` passes.
- [x] `/borrowers/` on the live site shows, for each participation in `getTreasuryState()`, a card with
      its state and times, and the loan rows match a separate SDK read of the same block to the nanoGRAM
      (loan, top-up, collateral, seat fee, pool floor).
- [x] The auction table orders the open round's bids by `F / L`, highest first, and its countdown matches
      `getAuctionClose`.
- [x] Minimum seat rate and pool floor rate read 50 and 585.938 GRAM per million against today's
      treasury (or whatever `getTreasuryState()` returns at the check).
- [ ] With the endpoint blocked, the page shows the error state and no zero figures; with no bids, the
      empty auction text. Partly checked: blocked for 15 s, it showed placeholders and no zeros; the error
      message itself (after the Model's 30 retries) and the empty-auction text were not seen.
- [x] The page has `noindex`, is absent from every `sitemap-*.xml`, and no other page links to it.
- [x] Screenshots at 390 px and 1280 px, light and dark, with no horizontal scroll.
- [x] The Stake page still builds a deposit and an unstake after the SDK bump (checked in the browser up
      to the wallet prompt, not sent). Checked up to the form (10 GRAM showed ~8.23 hGRAM at 1.2145);
      no wallet in headless Chrome, so the wallet prompt itself was not reached.

## Risks & rollback

- **A unit slip** (nanoGRAM shown as GRAM, a rate off by 1000): caught by the criterion that compares
  rows and rates with a separate read.
- **The contract upgrade changes the reply:** the page reads through the SDK; if a field goes missing it
  is hidden, not shown as 0. The SDK bump for the minimum loan is a later, small change.
- **The SDK bump affects the Stake page:** reader-only changes per its changelog; the last criterion
  checks the flows. Rollback is reverting the bump.
- **Unlinked does not mean private:** anyone can open the URL. Everything on it is public chain data.
- Rollback of the whole page: revert the commit and push; nothing else depends on it.

## Open questions

1. **History of past rounds.** Who borrowed what in earlier rounds, and what each actually paid. Options:
   (a) gauge records each round as it settles (terms from the treasury state, outcomes from the settling
   transactions) and serves the last N rounds, with a one-off backfill from the chain; the page adds a
   "recent rounds" table. One gauge spec and a gauge deploy. (b) Ship without history. I recommend (a)
   as the next step after this page, because "how much they paid" is the question stakers care about
   most and it is only answerable from settled rounds.
2. **Naming borrowers.** Addresses only, or names for borrowers we know (for example Hipo-run nodes)?
   Naming third parties without their consent is a problem; naming our own is useful and honest. I
   recommend addresses for everyone, plus a label only for the ones we run or that ask to be named, from
   a short list in the repo.
3. **A cost calculator for operators.** "For a loan of X at a seat rate of Y, your collateral must be Z
   and you pay at least W." Useful for "how to become a borrower", but it re-implements the contract's
   collateral check. I recommend leaving it to a later step and linking the borrower README, which
   explains the check exactly.
4. **Where the Stats link goes.** A card in Stats ("4 validators borrow 4.17M GRAM now →") or a line
   in its footer. I recommend the card; screenshots before it ships, as agreed.
