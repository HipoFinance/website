# The borrowers page, second layout

**Status:** implemented

## Goal

Rebuild `/borrowers/` around its two kinds of reader: stakers who want to see what happens to their
staked GRAM, and validators who borrow or think about borrowing. The live figures come first, in the
order Behrang set on 2026-12-14. The long explanation becomes short, scannable blocks, taken from a
prototype a friend of his sent (`borrowers-dashboard.html` with a handoff note). The page stays
unlinked, English-only and `noindex`. It replaces the layout of `specs/borrowers-page.md`, which stays
as the record of the first build.

## In plain terms

The first version of the page showed the right data but read like a manual: four cards that mixed
staker and borrower facts, the bids and the loans in separate tables per round, and a long list of
definitions. This version keeps every figure honest (all read from the treasury in the browser, as
before) and puts it in the order a reader asks:

1. **Four headline cards.** How much GRAM is staked in Hipo, how much of it is lent right now, how
   much the next round can lend, and how many loans are active.
2. **Rounds in progress**, as today: up to three rounds, each with its state and times.
3. **Active bids**: the bids for the round that is taking bids, ranked as the contract ranks them.
   Beside them, in a panel with its own colour, a countdown to the close and an overview of the
   auction: the highest and the minimum seat rate, GRAM requested, GRAM available, the number of bids,
   and a bar for demand against what is available. Once the round is decided the bids become loans,
   so this table is empty until the next round opens.
4. **Active loans**: every loan in one table, a status badge in the last column (Won, Validating,
   Held, Returning), each round's loans together with a gap between rounds.
5. **Current terms**, as today, plus the deficit (losses collateral did not cover), shown plainly at
   zero and in the warning colour when above zero.
6. **Where the rewards go**: the five steps of a settlement as five small cards in order, with a line
   for stakers that the borrower fee and the seat fee never reduce the pool's share.
7. **For stakers / For validators**: two cards of three short points each.
8. **How collateral works**: what the collateral covers, why it is small next to the loan, and what
   happens to a loss it does not cover.
9. **Questions**, each one opening on a tap, with the full list of terms as the last one.
10. **A box for validators** with two buttons: the borrower docs and the borrower program on GitHub.

What stays the same: the page only reads and shows, it sends nothing, and it has no backend. The risk
is a wrong figure, and the one figure that needs care is "GRAM available next round" (see Approach).

## Definitions

**Concepts**

- **Open round**: the participation in state 0, taking bids. Its `requests` are the active bids.
- **Active loan**: an entry of a participation's `staked` or `recovering` dictionary, in a
  participation past state 0. One entry is one loan (a borrower has at most one per round).
- **GRAM currently lent**: loan + top-up over every active loan. Collateral is the borrower's own GRAM
  and is not counted.
- **Total GRAM staked**: the treasury's `totalCoins`, the figure the Stake and Stats pages call total
  staked. It includes the GRAM currently lent.
- **Demand against available**: GRAM requested by the active bids divided by GRAM available next
  round. Shown only when both are known and the second is above zero.
- **Status badges**: Won (state 2, the stake is with the elector and the round has not started),
  Validating (state 3), Held (state 4, the round is over and the elector holds the stake), Returning
  (state 5, the treasury is collecting the stake). State 1 lasts one block or two and shows
  "Being decided". States 6 and 7 hold no loans.
- Seat fee, seat rate, top-up, pool floor and the other loan terms keep the definitions of
  `specs/borrowers-page.md`.

**Formula parameters**

| Symbol | Meaning | Unit | Rounding / range |
| --- | --- | --- | --- |
| C | treasury `totalCoins` | nanoGRAM | exact bigint |
| L, A | a loan's `loanAmount`, `accrueAmount` (top-up) | nanoGRAM | exact bigint |
| R | sum of L over the open round's `requests` | nanoGRAM | exact bigint |
| V | GRAM available next round (see Approach) | nanoGRAM | floor division at each step; shown compact with ≈; unknown shows "—" |
| B, S, U, T | treasury balance, `totalBorrowersStake`, `totalUnstaking`, `totalTokens` | nanoGRAM | exact bigint |
| n, f | bid count of the open round, `requestLoanFee` | count, nanoGRAM | exact |
| P, ri | `totalStaked` of the round below the open one, `roundsImbalance` | nanoGRAM, 0–255 | exact |
| d | R / V | ratio | shown with one decimal; bar capped at 100 % width |

## Context

- The live part is `src/components/app/borrowers/BorrowersPage.tsx`; the bigint helpers are
  `borrowers.ts` (rows, the contract's bid order, totals, rates, the address encoder), tested by
  `scripts/borrowers-selftest.mjs`.
- The static part is `src/components/pages/BorrowersPage.astro` (terms, the split, becoming a borrower,
  the questions), and `src/components/app/shell/ShellBorrowers.astro` mirrors the title block.
- Strings are in `src/i18n/en/borrowers.json`, an English-only namespace.
- The seat rate of a decided loan is F / (L + A) on the live contract, and goes back to F / L when the
  share-only top-up upgrade ships (`CHANGELOG.md`, 2026-12-14).

## Approach

The live sections stay in the React island; the static sections stay in Astro, so they are in the
HTML without JavaScript. The layout follows the site's tokens (`.claude/rules/styling.md`), not the
prototype's purple palette or system fonts.

**Headline cards.** `C`; the sum of L + A over active loans; V; the count of active loans. A small
"Read at 14:05:12" line under the cards, from the time the state last changed. Seat fees committed and
the borrower count leave the cards: the count is in each round card, and the seat fees are in the
loans table.

**GRAM available next round.** The treasury sizes a round only at the moment it decides it, in
`distribute` (live code `fb8dda2:contracts/treasury.fc` 1155–1189, checked by `team:deep-reasoner` on
2026-12-14). The page runs the same formula on the live state:

    available_now = max(0, B − 10 GRAM − S − n·f − U·C/T)
    V = min(available_now, (available_now + P)·(ri + 257) / 512)

B is the treasury's balance, S `totalBorrowersStake`, n the open round's bid count, f
`requestLoanFee`, U `totalUnstaking`, T `totalTokens`, P the `totalStaked` of the round just below
the open one, ri `roundsImbalance` (84 today, so the cap binds once available_now passes about twice
P). The contract subtracts the larger of n·f and its own counter of prepaid request fees, which SDK
8.4 drops; n·f is within a few GRAM of it (2.90 against 5.80 today), well under the card's rounding.

The held round's stake is normally back about 6.5 hours before the decision, so while a round is in
state 4 the page adds what stays in the treasury when it settles: its `totalStaked` plus each loan's
pool floor (a round in state 5 adds loan + top-up + pool floor for each loan still listed). What can
still move the figure before the decision is deposits (up), unstakes (down), a fine on the held round
(down) and a pool take above the floor (up). So the card says "about": `≈ 6.06M GRAM`, captioned
"If no GRAM is staked or unstaked before the round is decided on <date>". With no open round (right
after a decision, until the first bid of the next round) the card shows "—" and "Shown when the next
round takes bids". The balance and the fees are read alongside the state, at most every 30 seconds.

Today this gives 6,059,068.29 GRAM against 6,056,121.42 GRAM of bids.

**Active bids.** The open round's `requests` in the contract's order (`rowsInContractOrder`, as now),
columns: rank, borrower, loan requested, seat fee, seat rate, collateral. On wide screens the table
takes about two thirds and the panel one third; on a phone the panel comes first, then the bids as
cards. The panel uses `bg-surface-raised` with a `border-strong` edge, so it stands apart without a
new colour. With no open round, or an open round with no bids, the table is replaced by one line, and
the panel still shows the minimum seat rate and V.

**Active loans.** One table over the rounds past state 0, newest round first, each round's rows in
`compareRank` order, a blank spacer row between rounds. Columns: borrower, loan, top-up, collateral,
seat fee, seat rate, pool floor, status. On a phone each loan is a card with the badge at the top, and
the rounds are separated by a gap.

**Rejected:** the prototype's loan filters (Behrang asked for one table with badges), its "auction
ended / winners" state (the winners are the loans with the Won badge), and a "last updated" timestamp
from a server (the page reads the chain itself).

## Changes

- `src/components/app/borrowers/BorrowersPage.tsx`: the new cards, the bids section with its panel,
  the single loans table with badges, the deficit in the terms.
- `src/components/app/borrowers/borrowers.ts`: a status for each loan row, the count of active loans,
  V and the demand ratio; tests for each in `scripts/borrowers-selftest.mjs`.
- `src/components/pages/BorrowersPage.astro`: the rewards steps, the two audience cards, the
  collateral block, the questions as `<details>`, the validator box.
- `src/components/app/shell/ShellBorrowers.astro`: the new subtitle and skeleton shape.
- `src/i18n/en/borrowers.json`: new and reworded strings, checked against `team:humanizer`.
- `CHANGELOG.md`: one entry.

## Acceptance criteria

- [x] The four cards read, in order, Total GRAM staked, GRAM currently lent, GRAM available next
      round, Active loans; the first equals the Stake page's total staked; the second and fourth match
      an independent SDK read of `staked` + `recovering` to the nanoGRAM.
- [x] Rounds in progress shows the same cards as before.
- [x] Active bids lists exactly the open round's `requests`, in the order of `sorted`; with no open
      round or no bids it shows its one-line empty text, and the panel stays.
- [x] The panel's countdown matches `getAuctionClose`; highest seat rate, minimum seat rate, GRAM
      requested, number of bids and the ratio match a hand computation from the same read.
- [x] Active loans is one table; each row's badge matches its participation's state and dict; rounds
      are separated by a gap.
- [x] The deficit shows 0 GRAM in the neutral colour (the warning colour checked by a forced value in
      a local run only).
- [x] The static sections render without JavaScript, the questions open and close with the keyboard,
      and the two buttons go to the borrower docs page and `github.com/HipoFinance/borrower`.
- [x] Screenshots at 1280, 390 and 360 px, light and dark: no sideways scroll.
- [x] `npm run build`, `scripts/borrowers-selftest.mjs` and `tsc --noEmit` pass (only the known
      errors).
- [x] The page stays `noindex`, out of the sitemap and unlinked.

Checked 2026-12-14 on a local preview against an independent SDK read: 10.23M staked, 4,169,202.4
GRAM lent over 4 loans, 6,056,121.42 GRAM of bids, highest seat rate 52, V ≈ 6.06M (independent
computation 6,059,068.29), close 13:46 UTC as `getAuctionClose`. Not seen live, because of the moment
of the check: the countdown itself (bidding had closed, so the panel showed the closed text), the
empty-bids text, badges other than Validating, and the gap between rounds (one loan round only). The
deficit's warning colour was not forced. `ShellBorrowers.astro` needed no change: it reads the new
subtitle; its skeleton still differs slightly from the island's (left open).

## Risks & rollback

A wrong figure is the main risk; each one is checked against an independent read before the push.
The page is unlinked, so a revert of the commit is the rollback, with no other page affected.

## Open questions

1. **"GRAM available next round" is an estimate.** Options: (a) the estimate above, with "≈" and its
   condition in the caption; (b) what the round just decided lent, which is always exact but looks
   back, not forward. Recommendation: (a), because it is the contract's own arithmetic on live state
   and it is what a bidder needs to know; it is off only by what is staked or unstaked before the
   decision.
2. **Badge names.** Recommendation: Won, Validating, Held, Returning (and "Being decided" for the
   block or two of state 1). "Held" says the network still has the stake; "Returning" is the
   treasury collecting it.
3. **The long list of definitions.** Recommendation: it becomes the last question, "All the terms",
   closed by default, so the definitions stay on the page without making it long. The alternative is
   to drop it and rely on the questions and the docs.
