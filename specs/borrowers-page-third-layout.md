# The borrowers page, third layout (Milad's design)

**Status:** implemented

## Goal

Rebuild `/borrowers/` to follow the design Milad sent on 2026-12-14 (`borrowers-dashboard.html`, the
"GRAM Borrowing Marketplace" preview), with Behrang's notes: the hero line, cards with label, figure and
caption, the auction box with a live and a results state, one loans table, then the settlement order,
stakers and validators, protection, questions and the validator box. Every figure is one colour, and the
word "seat fee" is not used; "seat rate" is. The page stays unlinked, English-only and `noindex`. It
replaces the layout of `specs/borrowers-page-redesign.md`, which stays as the record of the second
build.

## In plain terms

Behrang and Milad found the second layout better but still busy. Milad's design keeps the same data but
puts each block in a fixed shape: a title, the figure, a short line under it. The page now reads top to
bottom like this:

1. **Hero.** "GRAM borrowing", one plain sentence, and a small box saying the data is on-chain, with the
   time and block of the last read.
2. **Four cards**: GRAM staked, GRAM lent, GRAM available next round (an estimate, marked ≈, until the
   round is decided), active loans. All figures in the same colour.
3. **The auction box.** While a round takes bids: a dark countdown box, four figures (GRAM requested,
   GRAM available, highest and minimum seat rate), the bids ranked as the contract ranks them, and a
   panel showing demand against what is available. After the round is decided and until the next one
   opens: a countdown to the next auction, four figures about the winners, and the winners' table. Two
   tabs let a reader switch between the two; the page picks the right one by itself.
4. **Active loans**: one table, biggest loan first, with filter chips by status.
5. **What protects the pool?**: the two protections, with the largest fine and the deficit read live.
6. **How each loan is settled**: the five steps in order.
7. **For stakers / For validators**, **Questions**, and **Run a TON validator?**

What is left out on purpose: Milad's "Where borrowing creates value" (four lifetime totals), because
the treasury does not keep past rounds; collecting them needs a job elsewhere (open question 1). Also
gone: Rounds in progress and Current terms; the auction box, the loans table's Round and Status
columns and the questions now carry what they showed.

Nothing here sends a transaction. The risk is a wrong or misleading figure, which the review and a
check against an independent read of the chain guard against.

## Definitions

**Concepts**

- **Seat rate**: what a borrower pays Hipo for its loan, in GRAM per million GRAM lent, top-up
  included. The page shows only the rate, never the amount ("seat fee").
- **Open round**: the participation in state 0, the one taking bids. It exists from the first bid.
- **Decided round**: the newest participation in state 2 or later (its loans are chosen).
- **Live state / results state** of the auction box: live while bids can be placed or the open round
  waits to be decided; results from the decision until the next auction opens.
- **Next auction opens**: when the decided round starts. The treasury takes bids only for the round
  after the current validator set (`round_since == next_round_since` from config 34,
  `fb8dda2:contracts/treasury.fc:1031`), so bidding for the following round opens when the decided
  round's validators take over, at its `since`.

## Context

- `src/components/app/borrowers/BorrowersPage.tsx`: the island part today (cards, rounds, bids,
  loans, terms).
- `src/components/app/borrowers/borrowers.ts`: rows, ranking, seat rate, capacity (`nextRoundCapacity`).
- `src/components/pages/BorrowersPage.astro`: the static sections.
- `src/components/app/shell/ShellBorrowers.astro`: the static first paint.
- `get_auction_close(round_since)` (`treasury.fc:3466`): status 0 for the next round with no bids yet,
  1 for an open round, 2 otherwise. `get_max_punishment(stake)` (`treasury.fc:3562`, SDK
  `getMaxPunishment`) returns the largest fine for a stake: 101 GRAM on 2026-12-14 for 0.3M and 3M.

## Approach

**Which state the auction box shows.** Live when there is an open round, or when
`getAuctionClose(newest.since + 65536)` returns status 0 (the next round takes bids and nobody has bid).
Results otherwise. The tabs default to that state on each change; a reader's choice holds until the
state changes.

**Live state.** Dark countdown box: "Bidding closes in" until the close, then "Loans are chosen in"
until `participateSince` (15 minutes before the election ends; the close is 4 hours before it, which
the old copy wrongly placed before the election opens), with the close time under it. Tiles: GRAM requested, GRAM available (≈, from
`nextRoundCapacity`), highest seat rate, minimum seat rate. Bids table: rank, borrower, requested, seat
rate (no status column: every stored bid is at or above the minimum, since the treasury refuses the
rest at `treasury.fc:1006`). Competition panel: demand as a percent with a bar and a "×" figure,
"requested / available" under the bar, then the bid count and the two rates.

**Results state.** Countdown: "Next auction opens in" to the decided round's `since`; once passed (live
state not yet detected) the box shows the round's start time instead. Tiles: winning bids, total GRAM
lent (loan + top-up), highest and lowest winning seat rate. Table: winner, seat rate, requested, top-up,
total lent; seat rate = seat fee / (loan + top-up) as today (`rateBase`). A round in state 1 shows
"Choosing loans" with no table.

**Loans table.** All loans of rounds in states 2 to 5, sorted by GRAM lent (loan + top-up), highest
first. Columns: borrower, GRAM lent, collateral, seat rate, round (start date and time), status badge
(Won, Validating, Held, Returning). Chips: All plus one per status present, with counts.

**Protection.** Two blocks from Milad's text. The largest fine is read with `getMaxPunishment` for the
largest total stake among the active loans (or 1M GRAM when there is none), once per page view and
again when the treasury state's round set changes. The deficit is `state.deficit`, plain colour.

**Colours.** Site tokens only. The countdown box is `bg-surface-deep`; icons sit in `bg-surface-raised`
squares in `text-accent`; every figure is `text-text`. Badges keep their tones.

Rejected: a "would fit / would not fit" status per bid from the estimate. It is a guess that can flip
with one deposit, and Behrang asked for nothing that misleads.

## Changes

- `src/i18n/en/borrowers.json`: new and reworded strings; keys no longer used removed; no "seat fee".
- `src/components/app/borrowers/borrowers.ts`: `lowestSeatRateHundredths`, a sort by GRAM lent, and
  the state choice as pure helpers, with self-tests.
- `src/components/app/borrowers/BorrowersPage.tsx`: the hero, cards, auction box, loans table and
  protection section.
- `src/components/pages/BorrowersPage.astro`: settlement order, stakers and validators, questions, CTA.
- `src/components/app/shell/ShellBorrowers.astro`: the new hero and skeleton.
- `scripts/borrowers-selftest.mjs`: tests for the new helpers.
- `CHANGELOG.md`: an entry.

## Acceptance criteria

- [x] No "seat fee" in any string the page shows (`grep -i "seat fee"` over the rendered page).
- [x] Every figure is `text-text`: no `text-positive`, `text-accent` or warn colour on a figure.
- [x] Cards: label, figure, caption, in that order, with an icon; the available card shows ≈ and its
      condition.
- [x] The auction box shows the live state while a round takes bids or waits to be decided, and the
      results state between the decision and the next auction; both tabs can be opened. Results state
      seen in a browser on 2026-12-14. The waiting state was seen live on 2026-12-24 (round 1798131464,
      bidding closed, loans chosen at 14:26 UTC): 7 bids, 6.46M GRAM requested, rates 50.00 to 54.00,
      matching a separate SDK read. The state while bids are still taken was not seen; the self-tests of
      `auctionViewOf` cover it.
- [x] The figures match an independent SDK read at the same time (staked, lent, active loans, bids,
      requested, highest rate, winners): 4 winners, 6,062,583.77 GRAM, rates 50.00 to 52.00, 8 loans.
- [x] The loans table is sorted by GRAM lent and its chips filter it (sort seen; filter by review and
      self-test).
- [x] The largest fine is read from the chain; the number 101 appears nowhere in the copy.
- [x] No sideways scroll at 360 and 390 px; dark and light both read.
- [x] Self-tests, build and tsc (known errors only) pass.

## Risks & rollback

A wrong state choice would show the wrong half of the auction box; the page stays readable and nothing
is sent. Rollback is a revert of the commit; the page is unlinked.

## Open questions

1. **Lifetime totals** (pool rewards received, paid to Hipo, sent to the burner, HPO burned). The
   treasury forgets a round once it is settled, so a job must record each round, likely in the gauge,
   which has its own repo and deploy. Recommendation: a separate spec in the gauge repo when Behrang
   asks for it; until then the section is not on the page.
