# Hipo Fund snapshot: Hipo's HPO price, and the transit wallet left out

Status: approved by Alireza 2026-12-15 (option 1). Script: `scripts/hipo-fund-snapshot.mjs`.

## Why

The published December 2026 report ($96,372.34) differs from the script's output for the same snapshot
($96,127.87) in two ways. Milad fixed both by hand. The script should give the published figure itself next time.

1. **HPO price.** The script values HPO at CoinGecko's price ($0.003846 at T). The fund values HPO at Hipo's
   price (hipo.finance/hpo), which was $0.003873 when read at 13:02.
2. **Transit wallet.** The script still counts `UQBwGlrp…DdLfG` as a fund wallet, so its 1.50 GRAM ($1.16)
   is in the total, and the "assets outside multisig custody" limit reads BREACH. That GRAM is Alireza's own gas
   money, not the fund's.

## Change 1: HPO priced by Hipo's formula, at T

Hipo's price is computed from the chain (gauge, `actor/hpomarket.go`):

    HPO/USD = (hGRAM reserves of both pools / HPO reserves of both pools) × treasury rate × GRAM/USD

The pools are the HPO/hGRAM pools on STON.fi v2 (`EQAqzDWP…BEmz`, `get_pool_data`) and DeDust
(`EQCXJu7z…AqfqU`, `get_reserves`). Reserves are summed, so the deeper pool counts for more. The script already
reads the treasury rate at the TON block and GRAM/USD from CoinGecko at T, so it only needs the two pool
reads, at the same seqno.

- `priceOf.HPO` becomes this price. A pool that cannot be read makes the price UNAVAILABLE (exit non-zero),
  as for any other input. It is not left out the way the gauge leaves it out.
- The pool's token order is checked from the chain (STON.fi token wallets against the router's HPO and hGRAM
  wallets; DeDust `get_assets` against the two masters), never assumed.
- CoinGecko's HPO price stays as a second line: "Value on CoinGecko's HPO price only", with its change, as in
  the December report. The live gauge figure stays in the market-cap section as it is now.
- The Notes list both pool reads (reserves, seqno), the merged hGRAM/HPO ratio and the resulting price.

Checked by hand on 14 Dec, seqno 111767538: STON.fi 1,494,558.62 HPO / 6,189.04 hGRAM, DeDust 511,048.81 HPO /
2,101.20 hGRAM, rate 1.214254, GRAM $0.769054. HPO = **$0.0038600**, total **$96,253.54** (the script's run; a hand estimate first gave $96,253.37).

### Why at T and not the gauge's live figure

The gauge figure is read when the script runs, not at T, so a rerun gets a different price and nobody can
reproduce the report. Reading the pools at T keeps the script's rule that every figure comes from one time T.
It is also what the team rule says: a chain fact is read from the chain, not from an API that sums it up.

The cost: the figure is not the one on hipo.finance at the moment of the run. The gauge also smooths its price as
the median of three 5-minute readings. For December, $0.003860 at T against $0.003873 at 13:02 is $117 on the
total. The December report stays as published.

The other way, taking the gauge's `current_price` at run time, is about 10 lines and gives the hipo.finance
figure exactly, but cannot be reproduced. Not recommended.

## Change 2: the transit wallet is not a fund wallet from 9 Sep 2026

The wallet held fund assets until 2026-09-09 08:33:57 UTC, when it sent its last 23,524.44 HPO and
17,852.86 USDT to the multisig (TON event `ce56cdf1…97f5`). Since then it is a transit wallet only.

- `WALLETS` gets a `fundUntil` time for it: 1788942837 (08:33:57 UTC).
- The time compared is that of the TON block the balances are read at, which can be a few seconds before T.
- For a block before that time, nothing changes: the wallet is counted, so the August 2025, December 2025 and
  August 2026 reruns give their published amounts.
- For a block at or after it, the wallet is not counted in holdings, the total or the custody limit. Its balances are
  still read and printed in the Notes as "Transit wallet (not fund assets)", so a stray deposit can be seen.
- The custody limit then reads $0. It never counted the retired Bitcoin addresses, which belong to the previous
  2-of-3 multisig, and still does not. Its note says the transit wallet is not counted.
- The header comment (fact 1) and the `WALLETS` comment say the same.

Not covered: fund assets that are in transit at T, partway through a conversion. The script would not count them,
and a non-zero transit balance would show in the Notes for a person to judge. Snapshots are timed when no
conversion is running.

## Out of scope

The report text, the IPS wording ("median of live sources" against "Hipo's price") and the published
December figures. If the fund's rule should name this formula, that is a question for Milad and the IPS v1.1 draft.

## Acceptance checks

1. `--at 2026-12-14 --seqno 111767538 --eth-block 26628373 --base-block 70296126 --btc-height 980127`, run while
   toncenter still has the block: HPO $0.0038600 (to 7 digits), total $96,253.54, no transit-wallet GRAM in the
   holdings, the custody limit PASS at $0.00, the transit wallet's 1.50 GRAM in the Notes. If toncenter no longer
   has the block, the check is said to be not run.
2. The same run's CoinGecko-only line reads $96,126.71, the figure in the published report ($96,127.87 less the
   transit wallet's $1.16).
3. A T before 9 Sep 2026 still counts the wallet: the code path is checked by reading, because toncenter keeps
   old state for only about two days.
4. A failed pool read gives UNAVAILABLE and a non-zero exit (tested by pointing one pool at a wrong address).
5. `npx prettier --check scripts/hipo-fund-snapshot.mjs` passes; review through `team:risk-review`.
