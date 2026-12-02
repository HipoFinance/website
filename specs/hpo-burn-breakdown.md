# HPO page: a live burn breakdown, and burn copy that cannot go stale

**Status:** implemented (the live checks follow the gauge deploy)

## Goal

The `/hpo/` page shows how much HPO was burned in total, but its "HPO is built to get scarcer"
section is hand-written and has fallen behind: it leaves out the buy-and-burn, the only burn that
runs today, and it describes the team burn as a promise when it is finished. The page should show
how much each kind of burn removed, with the live parts read from the chain, so it stays true
without anyone editing it each Club season.

## In plain terms

Today the page has one live burn number, the total (about 49.8M HPO), which is right. The cards
under it are fixed text written months ago. Since then the team finished burning its 45M, and the
validators' fees have been buying and burning HPO every round since September, which the page
does not mention at all. Someone reading it today gets an older, smaller picture.

After this change the page lists the burns by source:

- **Buy-and-burn** (from validators' fees, since 7 September 2026): live, read from the burner
  contract on every visit, so it grows by itself.
- **Team tokens**: 45,000,000 HPO, 90% of the first year's unlocks, burned in 12 monthly tranches,
  finished on 24 November 2026.
- **Club seasonal burns**: Seasons 1 to 3, 3,148,443.6 HPO.
- **Ad revenue burn**: 313,020.9 HPO, January 2025.

These four add up to the live total, to the HPO. The finished burns are fixed records, each tied to
its transaction. Anything burned later that is not yet in that list shows as "Other burns", so the
parts always add up to the total read from the chain and the page never claims more than the chain
shows. The cards get the same numbers and lose the sentences that are no longer true.

The data service behind the page (the gauge) does the reading, as it already does for the price and
the supply. If the gauge is down or older, the page shows the total alone and no breakdown, never a
stale number. The risk is low: it is a display change, and a mistake shows as a wrong label or an
"Other burns" row, never as a wrong total. Two decisions are needed (Open questions).

## Definitions

**Concepts**

- **Total burned**: 1,000,000,000 − the HPO jetton's live `total_supply`. HPO is a Notcoin-fork
  jetton, so a burn lowers `total_supply`; this is what the page already shows.
- **Buy-and-burn**: validators' borrower fees, forwarded by the Hipo treasury on each loan recovery,
  that buy HPO on the market and burn it. Since 9 September 2026 the burner contract
  (`0:dc8d90d6…5030`, repo `burner`) does it and keeps `total_burned`, read with
  `get_burner_data`. From 5 to 9 September 2026 a hand-operated address (`0:063c9331…8597`) burned
  28,844.961 HPO the same way, before the contract existed.
- **Recorded burn**: a finished burn the gauge knows by configuration: label, amount and
  transaction. Used for every burn that is not the burner contract's.
- **Other burns**: total burned − buy-and-burn − every recorded burn. Zero today; non-zero only when
  a burn happened that is not yet recorded.
- **Manual burn wallet**: `0:92967851…a5b7`, the wallet the team burned from by hand: the ad revenue
  burn, Seasons 2 and 3, and all 12 team tranches. Season 1 was burned from `0:0a70cad5…d7fa`.

**What the chain shows** (all 283 HPO burns since launch, 2026-12-02; they sum to the live total,
49,799,146.109 HPO, exactly)

| Source | Burns | HPO | When |
|---|---|---|---|
| Team, 90% of first-year unlocks | 5 transactions, 12 tranches of 3.75M | 44,999,999.984 | 2025-12-28 to 2026-11-24 |
| Club Season 1 (20% of unclaimed) | 1 | 1,585,157.200 | 2025-04-14 |
| Club Season 2 (20% of unclaimed) | 1 | 1,183,106.160 | 2025-07-18 |
| Club Season 3 (20% of unclaimed) | 1 | 380,180.248 | 2025-12-03 |
| Ad revenue | 4 | 313,020.895 | 2025-01-10 to 01-13 |
| Buy-and-burn, hand-operated | 4 | 28,844.961 | 2026-09-05 to 09-09 |
| Buy-and-burn, burner contract | 267 | 1,308,836.661 (live) | since 2026-09-09 |

The Season 1 and 2 amounts and transactions match the 2nd anniversary report, Season 3 matches
`docs/giveaways-and-prizes/hipo-club/hipo-club-season-3.md`, the ad revenue burn matches the
"313,020+ HPO" in the same report, and the team tranches match the 3rd anniversary report (11
tranches, 41.25M, by 30 October 2026; the 12th followed on 24 November). This table was built from
toncenter's burn index; the build re-reads each recorded transaction from a liteserver (acceptance
criteria).

## Context

- `src/components/Hpo.astro` renders the tokenomics card and the scarcity section;
  `src/i18n/en/hpo.json` holds its copy (`hpo.scarcity.*`, `hpo.tokenomics.*`).
- `src/scripts/hpo-data.js` fetches `https://gauge.hipo.finance/data` client-side; `src/data/gauge.ts`
  builds the supply bar from `hpo.market.total_supply`, `circulating_supply` and `locked_supply`, and
  hides what is absent (`specs/hpo-supply-bar-sections.md`).
- Stale copy today (`hpo.json`):
  - `hpo.scarcity.team.body` does not say the burn is finished or how much it was.
  - `hpo.scarcity.seasonal.body` says that since Season 4 "there is no seasonal claim window", while
    the Club docs (`docs/giveaways-and-prizes/hipo-club.md`, "Seasons") describe seasons of a few
    months with claims and a wrap-up at each end.
  - The buy-and-burn is not mentioned anywhere on the page.
- Gauge: `actor/token.go` `readHpoSupply` already reads the HPO master and the locked wallets over
  liteservers every `HPO_INTERVAL` (5 min); `model/coingecko.go` `MarketData` is the HPO market
  block; locked wallets are labelled in `operation/stack/gauge.yaml`
  (`gauge/specs/hpo-locked-wallet-balances.md`).
- Burner: `get_burner_data()` returns `(hgram_wallet, hpo_wallet, total_received, total_deposited,
  total_swapped, total_burned)`; its comment says it is "everything the tokenomics chart needs from
  one call" (`burner/contracts/burner.fc:674`).

## Approach

**Gauge (companion spec `gauge/specs/hpo-burn-breakdown.md`, written at build time).**

- Each HPO cycle also calls the burner's `get_burner_data` over the same liteserver client and takes
  `total_burned`. A failed read fails the burn block only: the market block is published as today
  and `burns` is left out.
- Recorded burns come from a new variable, `HPO_RECORDED_BURNS`, next to `HPO_LOCKED_WALLETS` in
  `operation/stack/gauge.yaml`: comma-separated `label=amount_nano@tx_hash`. Labels in use: `team`,
  `club`, `ad_revenue`, `buy_and_burn_manual`. The amount is in the config, so the gauge never
  replays history. The transaction is kept for the record and published, so a reader can check it.
- The payload gains `hpo.market.burns` (built inside the market block, next to `locked_supply`, so it
  rides the same Redis hash; the approved draft said `hpo.burns`):
  `{ "total", "buy_and_burn", "recorded": { "<label>": amount, … }, "other", "transactions": { "<label>": ["<hash>", …] } }`,
  whole HPO as `nanoToWhole` does. `buy_and_burn` = burner `total_burned` + the `buy_and_burn_manual`
  entries. `other` = total − buy_and_burn − the other recorded entries, published as is (it can go
  slightly negative only if a configured amount is wrong, which the website treats as "do not show
  the breakdown").
- Burner address: `HPO_BURNER` in the same stack file.

**Website.**

- The tokenomics card: under the Burned figure, a short list: Buy-and-burn (live), Team tokens,
  Club Seasons 1–3, Ad revenue, and Other burns only when it is above 1 HPO. It is shown only when
  `hpo.market.burns` is present, its parts sum to the total within 1 HPO, and `other` ≥ −1. Otherwise the
  card shows the total alone, as today.
- The scarcity cards are rewritten around the four sources:
  - **Buy-and-burn** (new, first): what it is, the live amount, "since 7 September 2026".
  - **Team tokens burned**: 45,000,000 HPO, 90% of the first year's unlocks, burned in 12 monthly
    tranches and completed on 24 November 2026; the rest releases over 48 months.
  - **Club seasonal burns**: Seasons 1–3 burned 20% of their unclaimed rewards, 3,148,443.6 HPO
    in total. The sentence about Season 4 and claim windows is replaced (Open question 1).
  - **Fixed supply** stays.
  - The live amounts in the cards come from the same payload. Fixed records are written as copy,
    since they never change. A card whose live number is missing shows its text without the number.
- English first, then the other locales by the `locales` skill after approval.

**Rejected:** computing buy-and-burn on the website as total minus the fixed records. A new manual
burn would silently be counted as buy-and-burn. Scanning every burn in the gauge from the minter's
history and classifying by wallet: the manual wallet burned team, season and ad revenue burns alike,
so it still needs per-transaction labels, at far more liteserver work.

## Changes

- `gauge`: `config/config.go` (`HPO_BURNER`, `HPO_RECORDED_BURNS`, parsing and validation),
  `actor/token.go` (the burner read and the burn block), `model/` (the `burns` field), tests,
  `CHANGELOG.md`, `specs/hpo-burn-breakdown.md`.
- `operation`: `stack/gauge.yaml`, the two variables with the seven recorded entries (its own commit,
  same deploy as the gauge image).
- `website`: `src/data/gauge.ts` (types and the breakdown helper with its sum check),
  `src/components/Hpo.astro`, `src/scripts/hpo-data.js` (live amounts), `src/i18n/en/hpo.json`, then
  the other 10 locales, `CHANGELOG.md`.
- `website` docs, optional: `docs/hipo-tokens/hipo-governance-token-hpo.md` "Burned So Far" gets the
  same four sources in one paragraph, linking to the page for live figures.

## Acceptance criteria

Checked 2026-12-02 (English stage; the deploy and the other locales follow).

- [x] Each recorded transaction is re-read and its burned amount equals the configured amount to the
      nanoHPO. DEVIATION: the public liteservers have pruned most of these blocks ("lt not in db"),
      so 3 of the 16 were read from a liteserver and all 16 from their raw transaction BOCs (tonapi
      `raw`), each checked by hashing the cell to the transaction hash: burn op 0x595f07bc, amount
      exact, `burn_notification` to the master sent, not aborted. There are 16 transactions, not
      seven: team 5, Club 3, ad revenue 4, hand-operated buy-and-burn 4 (listed in
      `operation/stack/gauge.yaml`).
- [x] `go vet ./...` and `go test ./...` pass in `gauge`; `TestHpoBurnsFrom` checks the live figures to
      the nano, an unrecorded burn as other, and no block on a missing read; the bad entries (`team=abc@…`,
      no `@`, no label, upper-case label, zero, negative, short hash, a hash twice) fail config loading.
      The mainnet test with the stack's settings read the burner (1,308,836.661) and gave other = 0.
- [ ] Live after the gauge deploy: `/data` carries `hpo.market.burns`; `buy_and_burn` equals the
      burner's `total_burned` (read separately with `get_burner_data`) plus 28,844.961; the parts plus
      `other` equal `1e9 − total_supply` within 1 HPO; `other` is between −1 and 1 HPO.
- [ ] A burner read failure leaves `hpo.market` published and `hpo.market.burns` absent. PARTLY: the
      code path logs and leaves `Burns` nil before the publish, and `TestBurnsRoundTrip` shows the Redis
      field is deleted on a cycle without it; the wrong-address local run of the whole loop was not done.
- [ ] On the English page against the live gauge: the breakdown shows the four sources, their sum equals
      the Burned figure, "Other burns" is not shown. PARTLY, pending the deploy: checked on the dev
      server with the live payload plus the breakdown injected in the browser (1,337,682 + 45,000,000 +
      3,148,444 + 313,021 = 49,799,147 against 49,799,146, rounding of each part), no "Other burns" row.
- [x] With `burns` removed, and with the team part altered by 50 HPO, the list and the card's amount
      sentence are hidden and the Burned total stays (same injected run).
- [x] The scarcity section names the buy-and-burn with a live amount, says the team burn is complete
      (45,000,000 HPO, 24 November 2026) and no longer has the sentence about Season 4 claim windows.
      The cards are five in three columns: the three burns, then Fixed supply and "Held, not flipped",
      which stays; the buy-and-burn card uses the HPO icon (the site has no flame icon).
- [x] 1280 px light and 360 px dark show the breakdown with no horizontal scroll.
- [x] `node scripts/check-i18n.mjs` ("i18n: ok, 0 warning(s)") and `npm run build` (667 pages) pass,
      after the 10 other locales got the 21 new or changed strings (17 new keys, 4 changed).

## Risks & rollback

- A buy-and-burn in flight: the burner counts a burn when it sends it, and the supply drops a few
  seconds later, and the gauge reads the two separately. A cycle that lands in that window publishes
  `other` negative by one batch (about 1k-10k HPO), and the page hides the breakdown for that cycle,
  showing the total alone. About 3 burns a day, each a few seconds, against reads every 5 minutes: rare,
  and it never shows a wrong number. Not fixed (gauge review, 2026-12-02); reading both at one block
  would not close it, since the burn crosses blocks.
- `HPO_RECORDED_BURNS` set with `HPO_BURNER` empty turns the block off without a warning; the stack
  file sets both together.
- A wrong configured amount shows as a non-zero "Other burns" or hides the breakdown; the total is
  unaffected, since it is read from the jetton master as today.
- If the burner is ever replaced, its successor's address goes in `HPO_BURNER` and the old
  contract's final `total_burned` becomes a recorded `buy_and_burn_manual` entry.
- Rollback: repin the previous gauge image (the website hides the breakdown when `burns` is absent),
  or revert the website commit.

## Open questions

None. Decided by Behrang, 2026-12-02:

1. **The seasonal card** says only what is certain: Seasons 1–3 burned 20% of their unclaimed
   rewards, and later seasons have had no seasonal burn so far. The sentence about Season 4 and
   claim windows goes.
2. **Transaction links:** yes, each fixed record links to its burn transaction on Tonviewer.
