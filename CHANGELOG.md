# Changelog

Running log, newest first — brief, complete bullets per change: what changed, why,
and what was declined or left open. After 2026-10-07 an entry stands by itself and
links the spec when there is one; older entries link a detailed report under
`changelog/`, which is kept as history.

Covers Claude-assisted sessions on this repo, starting with the first one
(2026-07-22). Ordinary commits before and between those sessions are not listed
here — `git log` remains the complete record.

## 2027-01-01: Club docs match production on two rules

- `profit-sharing.md`: the revenue withdrawal minimum is 1 GRAM, not 10. The team lowered it on
  2026-11-21 (club-server `/mingram`) and the doc was never updated.
- `hipo-club.md`: upgrading while suspended is off in the last hour before a reset, as the Club
  page already does. Alireza chose to keep that cutoff and document it.
- The 1 GRAM is translated into all ten locales (Alireza asked for it). The `hipo-club.md` sentence
  is English only and shows as stale in the other locales until it is translated. Spec: club-server
  `specs/docs-rules-in-production.md`.

## 2026-12-31: Club double-pay check reads 100 archive transactions

- The archive fallback of the Club page's 24 h chain read (toncenter, used when the v4 node cannot serve older pages) now asks for the newest 100 transactions instead of 20; a member with 20 or more transactions in 24 h could not claim or upgrade, because that page never reached past the lookback. All acceptance checks are unchanged.
- `scripts/club-tx-selftest.mjs` now expects `limit=100` in the archive URL; its archive checks (lookback, unbroken links, lock paging) cover the fallback as before.
- Left open: a wallet with 100 or more transactions in 24 h is still refused while the v4 node cannot serve them. The lasting fix, reading back only to what the server has already judged, is a draft spec, `specs/club-pay-checked-through.md`, not yet committed.

## 2027-01-01: Bug bounty draft: a safe harbour clause and faster payment

- `/bug-bounty/` now promises not to take legal action against researchers who work in good faith and follow the rules, whether or not the report earns a reward. A researcher pointed out that serious ones look for this clause, and the draft had none.
- It leaves out using a bug on mainnet and moving other people's funds, even to protect them. Left open: a lawyer has not read the text.
- Shorter times: receipt within 3 days (was 7), verdict within 14 (was 30), payment within 3 days of the fix going live (was 14). The researcher learns the dollar reward with the verdict and hears from us every two weeks while a fix is pending.
- Declined: paying before the fix is live. Payments are public on chain, so an early one would show that a bug is still open.

## 2026-12-31: Bug bounty draft: a designed page

- `/bug-bounty/` was one long column of text. It now opens with the top reward and has reward cards, the scope in two parts, four reporting steps and a timeline, so a researcher finds the main facts quickly. The layout ideas are Milad's; the terms are those of 2026-12-30, because Milad's file was made from an older draft.
- Every rule is carried over. Only "Selling HPO" lost content: it is three sentences now, without the size of the pools and the $5,000 example.
- `security@hipo.finance` is an email link now. The mailbox works and forwards to Behrang and Milad.
- The text moved from `program.md` to `src/components/bug-bounty/BugBounty.astro`, with the shared amounts in `terms.ts`. The page is still a draft: noindex, out of the sitemap and unlinked.
- Declined: the prototype's colours, header, footer and old amounts. Left open: a "Bug bounty history" section, to be added when the first reward is paid, and the DAO vote.
- Spec: [`specs/bug-bounty-page-redesign.md`](specs/bug-bounty-page-redesign.md).

## 2026-12-30: Club: the Mini App no longer hangs after several opens in an hour

- A member reported the Club stuck on its grey loading boxes about once a day. Every open of the Mini App logs in with Telegram's launch data, which makes a new session, and the server allowed 5 per account per clock hour; past that it answers `rate_limited`, and the page repeated the same login every minute until the hour ended. Now the page goes on at once with the session stored on the phone, which costs no new login.
- With no stored session, or an ended one, a first load shows the existing "Couldn't load the Club" message with Retry instead of the boxes, and keeps retrying.
- The server's limit goes from 5 to 20 an hour in club-server, live only once that is deployed.

## 2026-12-30: Borrowing Auctions: the new rules for changing a bid

- The treasury upgrade of 16:56 UTC changed what a change of a bid costs and what it may do, and the page still gave the old rules. It now says that a change costs about 0.02 GRAM instead of another request fee, that the seat rate can never go down, and that in the last 15 minutes before the close every change must raise it by at least 1 GRAM per million GRAM lent.
- The rules are a list now, because one paragraph no longer held them.
- Translated into all 10 locales, with no native review.

## 2026-12-30: Bug bounty draft: smaller rewards, a yearly HPO limit, HPO holders decide

- `/bug-bounty/` now offers $3,000 to $15,000 for Critical (was $10,000 to $100,000), up to $1,500 for High (was $5,000) and up to $300 for Medium (was $500), to match the size of the project and of the HPO pools.
- Rewards stay in HPO, with a limit of 10,000,000 HPO for 2027 paid from the Treasury allocation. It replaces the planned 26,000,000 HPO bounty wallet. Rewards are priced in dollars, so without a limit a lower HPO price would cost more tokens.
- A reward above $1,500 is paid at $1,500 a month (was 12 parts above $5,000). A new section states the pool depth and what a sale does to the price.
- The notice at the top says the draft is not yet approved by HPO holders. The page stays noindex, out of the sitemap and unlinked.
- Declined: paying in USDT or hGRAM. Left open: the DAO vote, after the holidays.

## 2026-12-30: Club claim button says when to try again

- When an unsigned claim is still blocking (the server's `pay_in_progress` record, ~26 minutes), the Claim button reads "Pending claim. Try at HH:MM." in local time, from the record's `expires_at`; a user who left a claim unconfirmed saw only "Your last claim is still being paid." and no end to it.
- The time is rounded up to the minute after one 30 s overview poll, so the button is on by then; "Try at" keeps it on one line at every width down to a 320px phone ("Try again after" wrapped at 360px, "Try again at" at 340px).
- Not shown while this device holds a claim lock (the claim may have been signed), so on the device that tried, the old text stays until the lock settles (6–11 minutes in); a lock that records "wallet closed, not signed" would fix that and was left open.
- Which payments block the button is unchanged.
- Strings in all 11 languages, with no native review; each was measured to fit one line at 320px.
- Left open: the status strip still says "Your claim is on its way" for an unsigned claim's record.

## 2026-12-29: /borrowing/ shows which bids would get a loan

- When the bids ask for more than the next round can lend, each bid in "Current bids" gets an outlook badge: In line (whole loan), Partial (what is left, with the amount) or Outbid (no loan, with the row muted). A cut-off line goes under the last bid that gets a loan. Borrowers can see where they stand while they can still raise their rate.
- It walks the bids as the treasury's `decide_loan_requests` does, over the page's own estimate of available GRAM, so a note says it can change until the loans are chosen. When every bid fits, or the estimate is not in, the table looks as before.
- The line is left out when a smaller bid fits below a refunded one, since no single line would be true. If the minimum loan can't be read, the uncertain bids show a dash.
- `@hipo-finance/sdk` 8.5.0, released for this, returns the treasury's minimum loan and eight more fields.
- Not checked: that a partial loan with its collateral reaches the network's minimum stake; it holds while the minimum loan (700,000 GRAM) is above that (300,000).
- Declined: a "rate to beat" tile, a demand bar split by bid, and two separate lists. Strings in all 11 languages, with no native review.

## 2026-12-29: The borrowers' Telegram channel and group

- `/borrowing/` ends with a new box that links to the Telegram channel (@HipoBorrowers) and the group (@HipoBorrowersChat). It says that each message in the group costs 1 Telegram Star, so nobody is surprised by the price.
- `/verify/` lists both, so that a borrower can check there that the accounts are ours.
- The docs page Borrowing Auctions names both in its last section, "Taking part".
- Strings in all 11 languages, with no native review.

## 2026-12-27: Mini App HPO tab no longer slides up half a screen

- The actual cause of the HPO-tab report: the HPO page's screen-reader-only `#hpoBurnedText` (`sr-only`, so `position: absolute`) had no positioned ancestor, so the Mini App's scroller did not clip it, and the document grew to 3,451 px on an 844 px screen. On Android, switching to the HPO tab then scrolled the document (smoothly, since `<html>` has smooth scrolling), sliding the whole shell up and leaving the page background below. Behrang saw it toggle: half on HPO after a tab switch, full on every other tab and on a fresh load.
- The scroller in `TmaApp` is now `relative`, so it contains and clips any absolutely positioned content, this span and any future one. Measured in a simulated Mini App: the document is one screen tall on every tab, fresh or switched; live it was 3,451 px on HPO.
- The previous entry's change (carrying Telegram's `--tg-*` variables across swaps) was not the cause; it stays, since the swap did drop those variables.

## 2026-12-27: Mini App keeps Telegram's height across tab switches

- A Russian-speaking user's Android Mini App showed the tab row halfway up the screen on the HPO tab, with the lower half empty. Astro's ClientRouter copies the incoming page's `<html>` attributes on every in-app page change, which dropped the inline style where `telegram-web-app.js` keeps its `--tg-*` variables; `.tma-shell` then fell back to `100dvh`, first thought to explain the report; it did not (see the entry above).
- `keepRuntimeStyles` now copies every `--tg-*` variable onto the incoming `<html>` (the viewport, theme and safe-area ones), and an after-swap handler in `tma/telegram.ts` re-sets the two viewport variables from the SDK if they are still missing. On the website `.tma-shell` is not rendered, so nothing changes there. Left open: on webviews without native view transitions (Android before Chrome 111, iOS before 18), a viewport event landing during the swap's fallback animation could be overwritten by the older copy until Telegram's next viewport event; rare and brief, so not handled.

## 2026-12-27: "Connect & Stake" removed; wallet-library spec closed

- The stake button no longer turns into "Connect & Stake" when an amount is typed and no wallet is connected; it stays "Connect Wallet" and opens the wallet picker. The deposit was meant to ride inside the connect request, but no wallet in the TonConnect list advertises the `EmbeddedRequest` feature it needs, so the button only ever connected and its label misled visitors. Removed with it: `connectAndStake` and its helpers in `Model.ts`, and the string in all 11 languages. It can come back from git history once a wallet supports the feature.
- Behrang's mainnet checks for TonConnect UI 6 all passed: stake, unstake, the Mini App, the Club's ton_proof link and a Club payment, a rejected send, and the session restoring in the header after a reload. One-step connect-and-stake could not be tried, for the reason above. `specs/wallet-library-majors.md` is now implemented.

## 2026-12-27: The no-answer hint suggests restarting the wallet app

- The hint now reads "No answer from your wallet? Restart the wallet app, or reconnect.", in all 11 languages. Behrang's Keeper desktop case was not cured by Reconnect, while quitting and restarting Keeper fixed it at once; most likely Keeper's own link to the bridge had gone stale.
- Checked while there, no change needed: one-step connect-and-stake reaches no wallet today, since none in the TonConnect wallet list (Keeper, Telegram Wallet, My Wallet, Tonhub and the rest) advertises the `EmbeddedRequest` feature, so the button falls back to a plain connect. The Club still links a wallet only with a `ton_proof` signed at connect, which club-server checks (challenge, domain, signature, wallet contract) before the link.

## 2026-12-27: "No answer from your wallet?" hint with a Reconnect button

- A stake or unstake that gets no wallet answer within 45 seconds now shows "No answer from your wallet? It may have dropped this connection", with Reconnect and a close button. Before, the visitor waited the full five minutes for "Wallet connection expired". Found on Behrang's desktop Keeper: Keeper keeps one connection per site, so connecting it anywhere else silently drops the older one, and every send there goes out and gets no answer. TonConnect UI 6 was ruled out: a session shaped like his sent correctly under 6.2.2.
- Reconnect closes TonConnect's confirm window, which cancels the request, then disconnects and opens the wallet picker. The chain watch keeps running until the request's five-minute window ends. If the wallet signed after all and the same wallet is connected again, the progress screen shows; with any other wallet, or none, the amount field is emptied so the same amount is not sent twice.
- Clicks on the hint stop there: TonConnect cancels its request on any click that reaches the page body from outside its window, so closing the hint used to cancel the send (found in code review). The hint sits above TonConnect's window, at the bottom on desktop and at the top on phones, where that window is a sheet along the bottom.
- Unchanged: the transaction itself, the five-minute limit, connect-and-stake and the Club payments. Left open: a visitor who reconnects and presses Stake again in the 5 to 15 seconds before the chain watch spots the first transaction can still send twice, the same gap that closing the confirm window by hand already had.
- Strings in all 11 languages, with no native review.

## 2026-12-27: TonConnect UI 6

- `@tonconnect/ui` 5.0.4 → 6.2.2, which brings `@tonconnect/sdk` 5.0.2 → 5.1.2; step 2 of `specs/wallet-library-majors.md`. What a stake, unstake or Club payment hands to the wallet is unchanged: `sendTransaction`, the embedded request, the ton_proof request and the sdk's message handling are the same code. `eventsource` stays at 2.0.2: npm wanted 2.0.3, published 2026-12-26 after four years without a release, and nothing here needs it.
- The connect window is redesigned (TonConnect's own font, a floating card on phones, a white surface in the light scheme). The separate Gram Wallet button under "Connect Telegram" is gone (Behrang's choice), so on phones Gram Wallet moves into the row of apps and Keeper moves to "View all wallets". Behrang approved the look from before/after screenshots.
- `keepRuntimeStyles` now also carries TonConnect 6's `style[data-tc-fonts]` across in-app page changes; without it the window lost its font after the first one. The `closeTonConnectActionModal` comment names the versions tested.
- Fixes users may have hit: a second Enter could press the wrong wallet, and a reload could lose a connect request in progress. A request to a session the wallet no longer answers still ends after our five-minute limit with "Wallet connection expired".
- Checked: build; `tsc` has no errors; the lazy TonConnect chunk grows from 145 KB to 200 KB gzip, about 69 KB of it TonConnect's font, and still loads only when a wallet is needed. A page with the real 6.2.2 and a fake wallet that never replies: our close helper closed the confirm window and the send rejected with "Transaction was not sent", and the session restored after a reload. Before/after screenshots at 1280 and 390 px, dark and light and the Mini App, with no console errors; after one page change the window keeps its font.
- Code review in two runs (what reaches the wallet and how a send settles; head styles, locales, the wallet list and the lazy chunk): no confirmed failing case. One wording fix to the spec, whose first draft said a request to a lost session now fails at once. Telemetry to analytics.ton.org and the diamond model from s.ton-connect.io were checked and are not new in 6.x.
- Left for Behrang on the live site with his own wallet: a stake, an unstake, connect-and-stake in the Mini App, a Club link with ton_proof, a Club payment and a rejected send. Session restore was seen in the test page, not yet in the site's header.
- Not money-audited (no-go by Behrang).

## 2026-12-26: @ton/crypto 4

- `@ton/crypto` 3.3.0 → 4.0.2, step 1 of `specs/wallet-library-majors.md`. The app doesn't import it; `@ton/core` and `@ton/ton` use it for cell hashing and signatures. 4.x removes and renames nothing; it adds post-quantum reserve keys (`tep911`) and three optional `@noble/*` packages, which the browser build doesn't include. The release notes don't say why it is a major.
- Checked: a side-by-side script on the real tree before and after the install gave the same 155 outputs (sha256/512 at 15 lengths, hmac, pbkdf2, ed25519, cell, BOC and pruned-cell hashes, `contractAddress`, wallet V4/V5R1 addresses, the SDK's deposit and unstake messages with their hashes). Of the built JS only the chain chunk changed (+2.6 KB raw, +628 B gzip); five chunks that import it differ only in its name. On every app page at 1280 and 390 px the local build's text matches live with numbers masked, a 10 GRAM quote gives 8.19 hGRAM on both, and nothing scrolls sideways. Read-retry warnings appeared on live and local alike while two tabs loaded v4.hipo.finance at once; a solo re-run was clean after its first page.
- Code review in two runs (amounts and destinations in the staking app; what CI installs and publishes): no confirmed failing case. The `@ton/crypto` files that hold every function `@ton/core`, `@ton/ton` and the SDK call (`primitives/*`) are byte-identical to 3.3.0, and `@ton/crypto-primitives`, the browser-specific part, did not move. `npm ci` accepts the lock with and without the optional packages; it was not run on Node 22, which CI uses.
- Not money-audited (no-go by Behrang). The explicit `package.json` entry stays: without it the version would follow the peers' open `>=3.2.0`, so a later major could arrive unchosen.

## 2026-12-26: The stake form's in-progress rows get unique keys

- The rows under the GRAM balance that list stakes still in progress were keyed by their estimated time plus amount, so two pending stakes of the same amount with no estimated time shared a React key and React warned in the console. They are now keyed by position: the rows are plain text with no state, and the list comes in round order.
- The old key also changed whenever the remaining time ticked, which remounted the row each time; the position key does not.
- Code review (one run, both lenses): no confirmed failing case; the send checks in the same file are untouched. Not run in a browser with a pending stake.
- Not money-audited (no-go by Behrang).

## 2026-12-26: Brand-kit ZIP rebuilt with sharp 0.35

- `npm run brand-kit` with sharp 0.35.6 re-encoded three of the 61 files: the 32 and 64 px app icons and `favicon.ico`. Each is the same size as before, and every image, including the three inside the `.ico`, decodes to the same pixels. The other 58 files are byte-identical, so partners get the same kit.
- Why now: from here a rebuild with unchanged inputs gives the same bytes (two rebuilds in a row matched), so a later diff on the ZIP means a real change of a mark. `AGENTS.md` now says the ZIP is built with 0.35.6.

## 2026-12-26: The 7 TypeScript errors are fixed; staying on TypeScript 6

- `tsc --noEmit` now exits 0 on TypeScript 6.0.3. The fixes are type annotations only: in `Model.ts`, an element type for the empty array in `stakingInProgressDetails` and `Model['walletState']` where TypeScript rejected `typeof this.walletState`; in `content.config.ts`, parameter types on the blog schema's TODO check. The built JS is byte-identical: all 48 content-hashed `/_astro/*.js` names are unchanged.
- Declined for now: TypeScript 7. Version 7.1.2 also reports no errors, in 4.8 s, but `@astrojs/check` accepts only TypeScript 5 or 6, so moving now means giving up `astro check`. Nothing in the build or CI runs it. Revisit when `@astrojs/check` supports 7.
- Code review in two runs (amounts and transactions in the staking app; the build, the blog schema and what a push publishes): no confirmed failing case. Both stripped the old and new files with the TypeScript compiler and found the output identical; one checked with exact type-equality probes that each new annotation matches the type the code already had, and the other ran the TODO check against astro's zod, which still rejects a placeholder in each field.
- Not money-audited (no-go by Behrang).

## 2026-12-25: MobX 7 and mobx-react-lite 5

- mobx 6.16.1 → 7.1.8 and mobx-react-lite 4.1.1 → 5.1.4; the lock also drops `use-sync-external-store`, which only mobx-react-lite 4 used. The one code change MobX 7 needs: `observable.ref` is now the named export `observableRef`, in `Model.ts` (the catalog) and 14 fields of `ClubModel.ts`. The app used no other removed API (no decorators, `configure`, `trace`, `comparer.*`, `action.bound` or old React binding helpers).
- Checked: full build; `tsc` has only its 7 older errors; on every app page (/stake/, /unstake/, /rewards/, /stats/, /defi/, /hpo/, /borrowing/, /club/ and the Mini App's stake screen, at 1280 and 390 px) the local build's text matches live hipo.finance with numbers masked, with no console errors or warnings and no horizontal scroll; typing 10 GRAM quotes ~8.19 hGRAM on both, and the Stake/Unstake tab switch works through the client router. With a wallet, after the deploy: Behrang paid a Club season claim and staked GRAM on hipo.finance on 12-25, and both worked.
- Code review in two runs (money paths; rendering and what a push publishes): no confirmed failing case.
- Money-audited once (Behrang's choice; the tier-3 rule recommends twice): no confirmed failing case. The audit read the send paths (`send`, `connectAndStake`, the Club `pay` and `withdraw` guards) against MobX 7's source and a Node test with exact bigints. Notes, not blocking: mobx-react-lite 5.1 disposes the reaction of a render that never committed after 10 s, which costs one extra render, not stale data; MobX 7.1 frees the subscription to a missing key once nothing observes it, and a later read subscribes again. Not checked against MobX 6 side by side.

## 2026-12-25: TonConnect UI 5.0.4 and lucide-react 1.96

- `@tonconnect/ui` 5.0.1 → 5.0.4, which brings `@tonconnect/sdk` 5.0.0 → 5.0.2: connection and bridge fixes only. The one users may notice: a Mini App session restored after reopening was moved to Gram Wallet's bridge, so `sendTransaction` never reached Telegram's wallet (sessions already moved need a disconnect and reconnect). Others: the event stream reopens after a bridge drops it, restore no longer waits 12 s for unreachable bridges, and the Get a Wallet and About W5 links point at pages that still exist. Nothing changes in what a transaction holds, so it is not a money-audit candidate.
- `lucide-react` 1.93 → 1.96: the 17 icons the app uses are byte-identical, so nothing on screen changes.
- Checked: full build; `tsc` has only its 7 older errors; /stake/ and the TonConnect modal on the local build match live hipo.finance at 1280 and 390 px, with no console errors. The confirm-modal close that `Model.ts` relies on (`closeTonConnectActionModal`, browser-tested against 5.0.1 on 2026-11-28) was not re-run: the UI bundle differs from 5.0.1 only in the two links and its version string, and the sdk diff does not touch `sendTransaction`.
- Left open: `@tonconnect/ui` 6.x, part of the wallet-library majors, which need a spec and the money audit.

## 2026-12-25: Auctions page: the old-loans note is gone

- The last round with old-code loans (1798065928, six loans, 5.66M GRAM) settled after its stake was released at 02:04 UTC on 12-25; at 02:37 the treasury no longer lists it and its participation getter exits with code 7. So the auctions page's paragraph saying that loans of rounds started up to 12-23 settle without the fine charge is removed, in all 11 languages; the locale meta hashes follow.
- `specs/borrowers-page-third-layout.md`: the criterion that the auction box shows the live state is ticked, from the 12-24 check in round 1798131464 (7 bids, 6.46M GRAM requested, rates 50.00 to 54.00, matching an SDK read). The state while bids are still taken was not seen live.
- Declined: a history of past rounds on /borrowing/, not needed for now (Behrang, 12-24).

## 2026-12-24: The quick switch to the backup read endpoint is undone

- `Model.ts` and `specs/ton-v4-read-endpoint.md` are back to their state before 9c4ae80 (byte-identical to f26377b): the app again stays on v4.hipo.finance until three read cycles in a row have failed.
- Why: mainnet-v4.tonhubapi.com now answers only its block routes. Account reads, get-methods and config get 403 `{"error":"forbidden"}`, from the dev machine, from hf-back and from a browser. A switch to it gives the app no figures, so the quick switch turned one short failure on the primary into about a minute of no figures and then the error, and gave the users who cannot reach the primary nothing either.
- Correction to the entry below: its "fallback data at 6.9 s" and the 6.3 s figure counted any 200 from tonhub, which were only `/block/latest`. The runs ended before the error would have shown. The code review and both money audits took that measurement as given.
- Left open: the "Unable to access blockchain" reports, most likely Cloudflare's checks on v4.hipo.finance, which a fetch from the app cannot pass; a backup endpoint that actually serves data; and the change that makes `watchForSent` and `waitForCompletion` follow the current endpoint each turn. That change is written but not committed, and waits for a working backup; its "audit twice" has not run.

## 2026-12-23: The app switches to the backup read endpoint after one failed read

- Users, some on a VPN, reported "Unable to access blockchain" in the Mini App. The v4 gateway's log had no 429 in about 40 hours and Cloudflare showed about a dozen blocks a day, so the rate limit was not raised: the failing requests did not reach the gateway. What made the failure visible was the app: it showed the error after one failed read cycle (30 tries a second apart) and moved to mainnet-v4.tonhubapi.com only after three.
- `Model.ts`: on the primary, the first call of a cycle (`/block/latest`) gets 3 tries, a failed cycle fails over at once, and the error shows only when the fallback fails too or an endpoint is forced. The failure counter and its threshold are gone. Measured locally with the primary refused: fallback data at 6.9 s with no error and 3 failed requests, against the error at 35.5 s, data at 55.1 s and 171 failed requests before; with both endpoints blocked the error still shows at 35.4 s.
- A single blip on the primary now moves a visitor to the fallback until the 60 s probe brings them back. Accepted: the fallback was always the answer to a failing primary, only later.
- A read whose client was replaced while it ran (a failover, or the probe's switch back) now drops its result and its failure, so it can no longer swap a healthy endpoint away or flash the error; found by the code review. `retry()` no longer logs a warning on a first try that succeeds.
- Comments corrected: the gateway allows 90 r/m per IP (burst 60), not 120. `specs/ton-v4-read-endpoint.md` carries a note that its threshold is gone.
- Money-audited twice (one run to prove it correct, one to make it lose money): no confirmed failing case. Left open, older behaviour that failover now reaches sooner: `watchForSent` and `waitForCompletion` keep the client they started with while `readHeadSeqno` follows the current endpoint, so a swap during a send can end in a timeout for a transaction that landed; and after a swap the fallback's first block is accepted even when older, so figures can step back a few blocks (worst case a refused burn or a rolled-back instant unstake, gas only).

## 2026-12-23: Borrowing docs and /borrowing/ after the recovery release went live

- The treasury's recovery release (code `4a3e7b3b…`) went live at 08:50 UTC, and the governor set the loan limits at 09:32. The auctions page, the validators page, the glossary's "Slashing penalty" entry, the /borrowing/ copy and `public/llms.txt` described its rules as "from the recovery release" beside the old ones; they now state the live rules in the present tense, in all 11 languages (llms.txt is English only).
- Figures as of 12-23: the stake ceiling is 3,000,000 GRAM (the governor's maximum stake, below 4.5 × 700,000 = 3,150,000); the pool floor is 617.17 GRAM per million, measured by the treasury, so the collateral example is now 555.4521 + 1 + 46.8 + 101 = 704.2521 GRAM (the floor rounds up, so 704.25 would be refused).
- Rules now written as live: a round's loans settle together in a batch once every answer is in; a loan the elector cannot pay yet is put back and retried, and its round's other payouts wait; the fine charge (gap to the round's best yield per GRAM staked, over 2 GRAM + 1 per million, capped at one fine); the nine-tenths floor for an elected loan within one fine; the governor alone sets the loan limits; the halter no longer raises the minimum loan.
- Fixed older errors found in the checks: validators.md, llms.txt and the "Advantages of Hipo" docs page said stakers get "the reward share" (it is the borrower's; stakers get the rest); llms.txt and the FAQ "Why can Hipo offer competitive staking rewards?" said the governor sets the pool floor; that FAQ, the advantages page and "How are staking rewards distributed?" said stakers never get less than the floor, now "normally", since a loan within one fine of the best yield pays nine tenths of it; the auctions page said the floor is the same for every borrower in a round, though each bid keeps the floor of the time it was placed.
- The auctions page says loans of rounds that started up to 12-23 still settle without the fine charge (their old loan code sends no elector value), the last on 12-25; that sentence can go after it settles. The /borrowing/ FAQ does not carry that note. Checked against the contract at 0c0bdd6 (the deployed commit) and the live getter values, by a separate fact-check whose main points were confirmed in the code.
- No code change: /borrowing/ hard-codes none of the changed figures, and its capacity estimate is unchanged by the release. The contract changelog's note that the website's "fit calculator" must read index 30 does not apply: the site has no such calculator.

## 2026-12-23: /borrowing/ and the validator docs follow the live auction rules

- /borrowing/ copy, in all 11 languages: the seat rate is read over the loan alone and the top-up pays no seat fee (auction note, ranking and top-up answers, seat rate and top-up terms); after the close the treasury takes no bid and no change, except a first bid while the round has none (it used to say a borrower may shrink its bid); the first bid that does not fit gets what is left if that is at least the minimum loan, and the bids below it are refunded (it used to say such a bid is skipped and a loan is lent whole); a fine is kept out of the returned stake, so the reward shrinks before the split, with the pool floor covered by the collateral until the December 2026 recovery release and, from it, the gap to the round's best yield charged to the collateral, up to one network fine, when an elected loan falls short by more than a small tolerance (it used to say the fine comes out of the collateral first). The collateral term now says it covers the pool floor, the fees and any loss the reward cannot, not that losses come out of it first.
- The validators page and the glossary's "Slashing penalty" entry say the same about fines, and the validators page says the governor sets the pool floor only until the recovery release.
- Facts taken from the auctions page, which was checked against the contract on 12-19 and 12-22, and this copy was checked again against the live code (e216cc1) and the release (HEAD); that check tightened four sentences before the push. The treasury still runs bd1bec3c; the recovery release is planned for today, so the text gives both rules where they differ. Closes the items left open on 12-19.

## 2026-12-23: /borrowing/ shows the seat rate over the loan alone

- The seat rate column read seat fee / (loan + top-up), from before the December bundle, when the treasury scaled a loan's seat fee with its top-up. Since 2026-12-16 the top-up pays no seat fee, so every loan with a top-up showed less than its bid: in round 1798000392, 54.00 showed as 49.57 and 52.60 as 48.28, below the 50 minimum. `rateBase` in `borrowers.ts` is now the loan, and a new `lent` (loan + top-up) feeds the Lent column and the GRAM-lent tie-break.
- Left open: the page copy still says the seat rate counts the top-up (`borrowers.auction.rateNote`, `borrowers.faq.rank.a`, `borrowers.faq.topUp.a`, `borrowers.terms.seatRate`), and the other items listed under 2026-12-19. A separate change, English first.

## 2026-12-19 — Docs: a page on the borrowing auctions, linked from /borrowing/

- New page `/docs/introduction/how-does-hipo-work/auctions/` ("Borrowing Auctions", in the Start Here sidebar after Validators): validation rounds and why two of them overlap, the auction timeline from bidding to settlement, what a bid holds and when the treasury refuses one, the seat rate, how loans are chosen (ranking, tail fill, top-up), and what happens to a winning or losing bid. In English and the 10 other locales.
- Written from the live treasury (code `bd1bec3c`, the December bundle deployed 2026-12-16), not from the code /borrowing/ was built against: the seat rate is the seat fee over the loan alone, nothing is accepted after the close, the first bid that does not fit can get the remainder, and a fine is taken from the reward before the collateral. A fact check against the contract caught the fines claim and a few gaps in the first draft before it shipped. Figures are dated December 19, 2026 and point to /borrowing/ for current values.
- /borrowing/ gets a "How the auction works" link in the auction box footer, beside the borrower rules link.
- Left open: /borrowing/ still says the seat rate counts the top-up (`rateBase` in `borrowers.ts`), that a borrower may shrink its bid after the close, that a bid that does not fit is skipped, and that a loan is lent whole. The numbers are right today because no live loan has a top-up. The validators page, the glossary and the /borrowing/ FAQ also say a fine comes out of the collateral first; in the live code the fine shrinks the reward before the split, so the pool's share shrinks with it, and the collateral pays only below the pool floor or past the whole reward. Both fixes are a separate change.

## 2026-12-19 — prettier-plugin-astro 1.x, formatting only

- prettier-plugin-astro moved from 0.14.1 to 1.1.2, and `npx prettier --write "src/**/*.astro"` reformatted 35 files. No TON or wallet library moved in the lock file; the plugin brings its own `@astrojs/compiler-rs`.
- `.prettierrc` sets `"astroCompressHTML": "html"` for `.astro` files. The plugin's default is Astro 7's `jsx` whitespace mode, but this site keeps `compressHTML: true`; with the default the reformat changed rendered whitespace in 711 built pages (" Earn now " in the banner link, for one).
- With the option, builds before and after have the same content-hashed `/_astro/` files and the same 1,068 TON addresses in the same order, and the HTML differs only by whitespace browsers drop, a trailing `;` in style attributes and the live prices baked in at build time. 15 of 16 full-page screenshots were pixel-identical, the other off by one antialiasing pixel.
- Done last, after the hover and HPO-row commits, because it reformats `Landing.astro` and the bug bounty page.

## 2026-12-17 — Home page: the three HPO figures share one row on phones

- On the home page's HPO panel, "Holders" fell to a second row on every phone up to 412 px, because market cap, circulating supply and holders need about 305 px at 24 px with 28 px gaps. Below 640 px the figures are now 20 px with a 20 px gap, and each item starts at its narrowest (a label such as "Circulating supply" may wrap) and grows back to its natural width. In English all three fit on one row from 360 px; at 320 px "Holders" still wraps.
- Russian, Persian and German figures ("205,3 тыс. $", "205.252,5 $") can't break, so they still take two rows on a phone, now 12 px apart instead of 28 px. Desktop is unchanged. No page scrolls sideways at 320, 360, 375 or 412 px in en, de, ru and fa.
- Tried and dropped: a fixed three-column grid, which pushed the Russian, Persian and German figures out of the card; and hyphenating the labels, which split German "Marktkapitalisie-rung".

## 2026-12-17 — Chart hover on /stats/ redraws only the hover layer

- A pointer move over any chart re-rendered the whole stats page, which read the hovered time. Every series array was rebuilt, so all eight charts rebuilt their paths, gridlines and labels on each move. Now a small wrapper is the only reader of the hovered time, and each chart keeps its layout and static drawing until its data, size, fonts or formats change.
- At 4× CPU slowdown, 20 pointer moves cost 0.3–0.56 s of long tasks instead of about 2.7 s, and the slowest move fell from 177–222 ms to 66–86 ms. Screenshots of live and this build at rest and while hovering (en desktop dark, en phone light, fa phone dark) differ only by single antialiasing steps at card corners.
- Left as it was: the static drawing is still computed once while a chart is loading, against an empty series, which costs nothing measurable.

## 2026-12-17 — Docs: the pool floor is 570 GRAM per million since December 17

- The Validators docs page said the pool floor was "about 586 GRAM per million GRAM lent at the start". The governor set it to 570 on 2026-12-17 17:13:43 UTC (`set_auction_floors_v2(570000, 700000, 0)`), so the page now says "570 GRAM per million GRAM lent since December 17, 2026", in English and the 10 locales (Arabic and Persian digits; the Persian date is 26 Azar 1405). Translation hashes refreshed for that page only.
- The date stays in the sentence so a later floor change does not leave an undated figure that reads as current.

## 2026-12-17 — Bug bounty draft: costly attacks are Low, not out of scope

- On `/bug-bounty/`, an attack whose loss to others is under twice its cost to the attacker is now rated Low (no reward, credit by name) instead of out of scope. The reward table has a Low row and the severity section defines Low.
- The section title "Attacks that cost the attacker more than they cost others" is now "Costly attacks", and its first sentence states the 2× rule alone: the old title clashed with a rule that also covers attacks where others lose up to twice the attacker's cost.
- The paragraph on who sets the severity gets its own heading, "How the team decides", so it no longer reads as part of the costly-attacks section.

## 2026-12-17 — The Mini App finds Telegram's WebApp again after the Astro 7 move

- Since the Astro 7 deploy (07:22 UTC), Mini App logins to the Club stopped: Vite 8 hands over the CommonJS `@twa-dev/sdk` with its exports object as `.default`, so `(await import('@twa-dev/sdk')).default` had no `initData`, no `clubauth {init_data}` was sent, and members without a stored session could not log in. The Telegram language, theme and link handling read the same wrong object.
- New `loadWebApp()` in `src/components/app/tma/webapp.ts` takes the WebApp from `.default`, then `.default.default`, then `window.Telegram.WebApp`; the club login and the four calls in `tma/telegram.ts` go through it.
- Checked on a local build with fake launch data in the URL: the Telegram language is applied and the Club sends `init_data`; the live site did neither. A real Telegram login can only be tried by hand after the deploy.
- Surveyed afterwards in the Vite 8 build: no other CommonJS import changes value. `@twa-dev/sdk` was the only one that sets `__esModule` and is read as a default import; the TON libraries, our SDK, `buffer` and React are imported by name, and TonConnect's CommonJS parts have no `__esModule`. The dev server was not checked.

## 2026-12-17 — Bug bounty draft: longer reply times, narrower scope, no hall of fame

- `/bug-bounty/` now promises a receipt within 7 days and a verdict within 30 (were 3 working days and 14), so the team is not under pressure.
- The HPO jetton and the burner contract are out of scope.
- The hall of fame is removed; valid reports are credited in the known-findings list of HipoFinance/audits once fixed.

## 2026-12-17 — CI takes the newest Node 22

- The build steps in `deploy.yml` and `pr-build.yml` now set `check-latest: true`. Astro 7 needs Node 22.23.4 or later, and without it a runner could build on an older 22.x it had cached; the deploys so far happened to get 22.23.5. setup-node's version list has 22.24.0. If the list can't be fetched, setup-node falls back to the cached version, as before.
- Left without it: the post-deploy smoke check, which runs only `scripts/render-check.mjs` with Node built-ins.

## 2026-12-17 — Persian and Arabic chart labels read in the right order

- On `/fa/stats/` and `/ar/stats/` a staked figure such as "۱۱ میلیون GRAM" drew as "۱ میلیون۱ GRAM", in the chart headline and the table. The chart cards are `dir="ltr"` on purpose, and inside a left-to-right box Chrome splits the first digit off a right-to-left isolate that starts with a digit. An RLM after the FSI draws it correctly.
- The Persian axis labels, the hover time and the table's dates were not isolated at all, so inside those cards they read "million 10", "Aban 26" and "Azar 1405, 10:02, 26". `StatsPage.tsx` now wraps every chart label in an FSI and RLM isolate in fa and ar; English and the other left-to-right locales get the same strings as before.
- Checked in headless Chrome against the live site at the same moment: English is pixel-identical; in fa and ar only the chart cards change, and each label now reads in the right order, measured by glyph position. `/fa/stake/`, `/fa/hpo/` and `/ar/stake/` are identical.
- Declined: changing the shared `isolate()` in `src/i18n/format.ts`, which first looked like the place to fix it. It also formats the amount a multisig user retypes, and everywhere else it sits in right-to-left boxes, where it already draws correctly.

## 2026-12-17 — Bug bounty draft: rules against wasted time and abuse

- `/bug-bounty/` now requires a proof of concept that runs with `npx jest` in a clone of the contract repo and checks the loss, and closes a report without one, or whose claims do not match the code, with a short reply. Reports only by email, in English; other channels are not eligible.
- New out-of-scope items: email, DNS and web-header reports (no reply), attacks needing control of the TON network, the governor's and halter's documented powers, a user hurting only their own funds, and issues the team already knew of by dated records. Only the deployed version counts.
- Funds at risk for the 10% critical reward are what the attack can really take, not the whole pool by default. One root cause is one report; one appeal of a verdict; a demand, deadline or threat to publish ends the right to a reward; Hipo may change or end the program, and a report keeps the terms of the day it arrived.
- Declined: identity checks before large payouts, and a published rule to stop replying to repeat senders of invalid reports.

## 2026-12-17 — Chart tables on /stats/ are built only when opened

- Each chart's "Show table" box (`LineChart.tsx`) now builds its rows only while it is open. Closed, all 8 charts still built about 363 rows each, 10,136 elements on the page against 666 now, and rebuilt them on every hover because one hover moves the readout on every chart.
- Measured on the slow-phone profile (4× CPU, 1.6 Mbit/s): main-thread blocking on load fell from 1.85–2.20 s to 0.96–1.33 s, and 20 pointer moves over a chart from about 5.6 s to 2.9 s of long tasks (slowest move about 390 ms to 210 ms). Screenshots closed and open, in English, Persian and dark, match the old build pixel for pixel.
- Given up: find-in-page no longer finds a number inside a closed table.
- Left open: the remaining hover cost is the 8 charts redrawing, a separate change; and on `/fa/stats/` a compact figure such as "11M GRAM" shows its digits split around the word, which was already so before this change.

## 2026-12-17 — Bug bounty draft: attacks that cost the attacker more are out of scope

- `/bug-bounty/` now leaves out an attack whose loss to others is less than twice its cost to the attacker, with an example, and says why: several reports of paying to lower a round's rewards for everyone cost the attacker more than the stakers. Cheap griefing, such as the oversized bids of 2026-11, stays in scope at Medium.
- The page no longer promises the daily HPO prices with each payment, only the price used.

## 2026-12-17 — A draft bug bounty page for the team's review

- New page `/bug-bounty/`: Hipo's bug bounty program, up to $100,000 for a critical bug, $5,000 for a high and $500 for a medium, paid in HPO only from a public bounty wallet, reviewed each December. English-only, like the blog, so it uses `BlogLayout`; the text is `src/components/bug-bounty/program.md`.
- Kept hidden while the team reviews it: the page says it is a draft and not an offer, carries `noindex`, is left out of the sitemap in `astro.config.mjs`, and no page links to it.
- Left open for the team: the contact address (`security@hipo.finance` is a placeholder), the bounty wallet's address, the critical minimum of $10,000, the reply times, and whether the HPO jetton and the burner come into scope. Translations, the links from the footer and the docs, and `public/llms.txt` follow once it is confirmed.

## 2026-12-17 — The site moves to Astro 7 (dependency update, step 2)

- `astro` 6.4.8 to 7.5.2, `@astrojs/starlight` 0.40 to 0.43.3, `@astrojs/react` 5 to 7.1.10 and `sharp` 0.34 to 0.35.6, with Vite 8. Astro fixed its XSS, image and path advisories only in 7.x; they could not be triggered on our static pages, but 6.x gets no more fixes. Spec: `specs/dependency-update-astro-7.md`.
- `npm audit` goes from 11 findings (1 critical) to 8 (none critical). Left open: `zod` 3 under `@ton/ton` and `css-what` under Astro's `svgo`, neither with a fixed release yet.
- Four settings keep Astro 6's output where Astro 7 changed a default: `markdown.processor: unified()` (Astro 7's Sätteri does not run our six remark and rehype plugins), `compressHTML: true`, `scopedStyleStrategy: 'where'` (Starlight 0.43 stopped forcing it) and `vite.build.cssTarget` for Chrome 111, Firefox 114 and Safari 16.4, so Vite 8's CSS minifier keeps the vendor prefixes those need.
- The `overrides: { vite: '^7' }` in `package.json` is removed: it held Vite at 7, and npm could not install Astro 7 with it. Only the Astro family was re-resolved in the lock, so TonConnect, the TON libraries, axios and React stay where step 1 left them. The Node floor is now 22.23.4, which Astro 7 needs. CI's `node-version: 22` uses the runner's cached 22.23.5, one patch above it; left open: `check-latest: true` on `setup-node`, so an older cached 22.x could not fail the build.
- Checked against step 1's build: 19 pages in English and Persian, phone and desktop, light and dark, show no visible change; the differences are the market figures baked in at build time, AVIF stills re-encoded by sharp 0.35 and Starlight's redrawn heading-link icon. Docs search, the phone Contents button, the sidebar's saved groups, the code-block colours, every Markdown plugin, the sitemap and RSS files, the app island across page changes, the Mini App tabs and the analytics counts all check out. The `/stake/` JavaScript is 5% smaller (269 KB gzipped against 282 KB), and a warm build takes 27 s against 42 s.
- Astro 7's Markdown pipeline keeps the `srcset` on the docs' YouTube stills, which Astro 6 dropped, so wide screens now get the 1280 px still the facade was written to offer.
- sharp 0.35 encodes three small brand-kit files differently (the 32 and 64 px icons and `favicon.ico`), so `npm run brand-kit` would now produce a different ZIP; the ZIP is not rebuilt here, and AGENTS.md says a rebuild is byte-identical only with the same sharp version.
- The Markdown plugins are passed to `unified({...})`, the form Astro 7 asks for; the old `markdown.remarkPlugins` keys still worked but warned.
- Declined for now: `prettier-plugin-astro` 1.x, which reformats 40 `.astro` files and belongs in a formatting-only change; `@tonconnect/ui` 6, `@ton/crypto` 4, `mobx` 7 and `typescript` 7, each a change of its own.

## 2026-12-17 — Libraries move to their newest allowed versions (dependency update, step 1)

- Every library except the wallet ones (TonConnect, the TON libraries, our SDK, the Telegram SDK) moved to its newest version within the ranges in `package.json`, and `npm audit fix` replaced vulnerable sub-libraries; only `package-lock.json` changed. Spec: `specs/dependency-update-astro-7.md`.
- `npm audit` went from 25 findings (2 critical, 13 high) to 11 (1 critical, 3 high). Fixed: `vite` (critical, the dev server), `axios` 1.22.0 (high; it ships to visitors and carries the app's reads), `devalue`, `postcss`, `js-yaml`, `smol-toml`, `svgo`, `nanoid` and others.
- Left for step 2 (Astro 7): `astro` (critical), `sharp`, `esbuild`, Starlight, and `css-what` under Astro's `svgo`. Left open: `zod` 3 under `@ton/ton`, which has no fix.
- Checked against a build from before: every HTML, XML and RSS file is identical apart from asset names. Screenshots of ten pages at phone and desktop width in both colour schemes match pixel for pixel, except the help icon's "?" on `/stake/` (lucide-react 1.93 redraws it, a few pixels). lucide 1.93 also redraws `zap`, so the static app shell's copies of both icons (`ShellIcon.astro`) were updated to match, or the icons would change when the app loads. The app reads live figures, the wallet dialog opens, and in-app page changes send one page view each.

## 2026-12-16 — In-app page changes are counted by our code alone

- After the deploy above, 3 of 19 slow-phone runs on the live site lost both page views of a Stake → Stats → Stake visit: once gtag.js had run, the swaps were left to GA4's "page changes based on browser history events", and GA4 in the worker sometimes missed them, for a reason not found. Our handler now sends a page view on every swap, with the page swapped from as `page_referrer`, and Behrang turned that GA4 setting off; the "GA has run" signal is gone. Declined: reverting to GA on the main thread, which gives the 0.55 s back.

## 2026-12-16 — Google Analytics runs off the main thread

- gtag.js now runs in a Partytown web worker (`@qwik.dev/partytown`, pinned to 1.0.6, MIT, no dependencies of its own; its files are served from our own `/~partytown/`, and its service worker's scope is that folder only). On a slow phone it was about 0.7 s of blocked main thread on every page. A/B on the slow-phone profile, five runs each, long-task time: home 860 → 329 ms, `/faq/` 865 → 289 ms, `/stake/` 1215 → 632 ms; first paint moved by +8, +32 and −4 ms. Pages are also about 0.8 KB gzipped smaller, because the comments of the inline script moved to the component's frontmatter.
- `window.gtag` only queues now; the calls go to the worker through one forwarded function, `hipoGaDrain`. Forwarding `dataLayer.push` itself sent nothing, because gtag.js ignores entries that are not real `arguments` objects. Partytown's iframe and our scripts sit in `<html>`, out of reach of the ClientRouter's swaps, and carry `data-astro-exec` so the router does not run them a second time; both faults lost hits in testing or review. If Partytown's loader file fails to load, gtag.js loads on the page instead.
- Hit counts checked locally through CDP, with nothing sent to Google: one page view per load and per in-app page change, early and late and on a slow phone, `wallet_connect`, `blog_scroll_75`, the Mini App's `hipo_platform`, and the fallback to the main thread when there is no service worker or the page is in an iframe (Telegram's web clients). The GA4 setting "page changes based on browser history events" must stay on, as before.
- Declined: the `@astrojs/partytown` integration, which puts its snippet on every page and host; inlining Partytown's loader, which added about 60 ms to the home page's first paint. Left open, as a separate change: the dependency update (Astro 7 and the rest) that `npm audit` asks for. [Spec](specs/analytics-off-the-main-thread.md).

## 2026-12-16 — Persian pages preload their headline font

- `FontPreload.astro` now preloads Lalezar (51 KB) beside Vazirmatn on Persian pages. Without it the headline face landed about 0.8 s after the first paint on a slow phone and moved the home page's hero and stat cards: a layout shift of 0.105, over Google's 0.1, the only page of 16 measured above it. A/B on the slow-phone profile, five runs each: 0.101–0.122 before, 0.045 after; first paint about 70 ms later (median 1020 → 1092 ms). The budget goes from about 90 KB to 96 KB for Persian only.
- The 0.045 left is Nunito, which draws the Latin words ("GRAM", "$") in Persian headings and still arrives late. Left open: preloading it too costs another 38 KB; drawing those words in IBM Plex Sans, which Persian pages load anyway, would save the 38 KB but changes how they look.

## 2026-12-16 — The auction timeline drops the dash under steps that have passed

- Once bidding ends, the treasury stops reporting the close and choice times, so "Bidding closes" and "Loans are chosen" showed "—" in the "Loans chosen" phase, which reads as "unknown". A step that has happened with no time now shows no line; upcoming steps, and every step while the close is still unknown, keep the dash. Seen on the live page this morning; the other live phase checked, "Bidding open" with no bids, needed nothing. "Choosing loans" lasts minutes and was not seen live.

## 2026-12-16 — Borrowing's auction is one pane

- The "Current auction" and "Last auction" tabs on `/borrowing/` became one card, "Next round's auction", with a status pill (Bidding open, Bidding closed, Choosing loans, Loans chosen), a four-step timeline with each step's time, and one countdown to the next step. Behrang asked for it so a reader no longer switches tabs to find where the auction stands.
- The cycle has three waits, not the two Behrang first suggested: bidding closes four hours before the loans are chosen, and only then does the round start and the next bidding open. Each gets its own countdown.
- Repeats are gone: requested, available, the highest bid and the minimum seat rate each showed twice. The winners table is gone too, since Active loans already lists those loans; a button filters Active loans to them and scrolls there. While the next auction takes bids, one line keeps the last auction's figures (winning bids, GRAM lent, seat-rate range), the number a validator bids against.
- Until the treasury's close time is read, or when that read fails, the card shows no pill and marks no step, so it never claims bidding is open while it is closed; the review found that case. "Bidding opens" falls back to one round length before the auction's round when nobody bid on the round before.
- 22 strings that only the tabs used were removed from every locale; the new ones are translated into all ten released locales.

## 2026-12-15 — Hipo Fund snapshot: Hipo's HPO price at T, transit wallet not counted

- `scripts/hipo-fund-snapshot.mjs` values HPO by Hipo's own formula, read from the chain at T: the summed HPO/hGRAM reserves of the STON.fi and DeDust pools, times the treasury rate, times GRAM/USD. CoinGecko's HPO price stays as a comparison line. Reading at T keeps a rerun reproducible; the live gauge figure was declined for that reason. Spec: `specs/hipo-fund-snapshot-hipo-price-and-transit-wallet.md`.
- The legacy TON wallet is counted only for T before 2026-09-09 08:33:57 UTC, when it sent its last fund assets to the multisig; since then it is a transit wallet, printed in the Notes and left out of the total and the custody limit. The custody limit still does not count the retired Bitcoin addresses (old multisig).
- Rerun for 14 Dec 2026: HPO $0.0038600, total $96,253.54, custody PASS; CoinGecko-only line $96,126.71, as published. The published December report ($96,372.34, Hipo's figure read at 13:02) is unchanged. Open: the IPS wording ("median of live sources") against this formula, for v1.1.

## 2026-12-15 — The asset manifest also passes through the Actions cache

- `deploy.yml` restores the last build's `_astro-manifest.txt` from the Actions cache before `keep-previous-assets.mjs` runs and saves the new one after it; the script merges that copy with the live one (a file keeps the later of its two times). The CDN keeps the live manifest up to ten minutes and ignores the query string (a URL it had never seen came back as a hit, 67 s old), so the unique query the first version added did nothing, and a deploy minutes after another would have read the manifest from before it and dropped that build's files. Removed the query.
- A cache miss or a cached manifest from a build that never went live does no harm: the live manifest still counts, and a file that is not online fails to download and is skipped. Tested against a local stand-in: a stale live manifest with a current cache carries both builds' files, and either copy alone still works.

## 2026-12-15 — A deploy keeps the previous deploys' asset files online

- After the build, `scripts/keep-previous-assets.mjs` (a new step in `deploy.yml`) reads the `/_astro-manifest.txt` the live site published, copies into `dist/_astro/` each file it lists that the new build no longer has, and writes the new manifest with the time each file left the build. A removed file stays online for a day after the deploy that removed it, however many deploys follow. Pages publishes each build whole and so deleted the last build's hashed CSS and JavaScript, while a page's HTML can stay cached for up to ten minutes; a reader holding the old HTML got a page without styles until it expired, seen once during today's deploys. Behrang asked for the fix.
- It never fails or holds up the deploy over an old file: no manifest (retried once), a failed or stalled download (20 s per try, body included, one retry), the size limits (400 files, 80 MB) or its 3-minute deadline are reported in the log and skipped, and the build ships as before; the step also has a 6-minute limit. Tested against a local stand-in site: a manifest that fails once, a file that stalls mid-body, the one-day limit, a missing file, unsafe names, and a file of the new build never being overwritten. The review's first round found the stall and the deploy-count limit, both fixed.
- The first deploy with it finds no manifest and carries nothing; the protection starts with the deploy after it. Declined: also keeping old Pagefind search fragments, which change with the docs but are only read after a search.

## 2026-12-15 — The body font's fallback takes the same space as Plex

- `--font-body` now lists, after IBM Plex Sans, a local Arial (Windows, macOS, iOS), Roboto (Android) and DejaVu Sans (Linux), each scaled with `size-adjust` and ascent and descent overrides to Plex's widths and line box (`tokens.css`). Text drawn before Plex lands then wraps as it will in Plex. On a slow phone the variable Plex file can land just after the first paint, and Borrowing's subtitle went from three lines to two: a 0.17 layout shift. Part of the speed pass Behrang asked for.
- The numbers are measured with fontkit: the width of a sample of the site's English text in Plex 400 and 600 against Arimo (metric-compatible with Arial), Roboto and DejaVu Sans, regular and bold. The test browser here falls back to DejaVu Sans; with the faces, Borrowing's layout shift goes from 0.17 to 0.003, other pages stay at 0, and `/stake/`'s largest paint is back to 1.0 s. Arial and Roboto could not be rendered here, so their faces are checked by the arithmetic only. The faces cover only the characters Plex covers, so symbols Plex lacks (→, ≈) still come from the system font at their own size.
- Left open: the display face (Nunito) has no matched fallback; no shift from it was measured.

## 2026-12-15 — Borrowing's auction box no longer counts as a layout shift

- The auction box's loading placeholder and its live and results views are keyed (`BorrowersPage.tsx`), so React replaces the placeholder's `<div>` instead of reusing it for the view. Chrome scored the reused node as a 0.19 layout shift, from a wrong (0, 0) position, at about 3.5 s on a phone, although nothing visibly moved; it was the page's whole layout-shift score. Part of the speed pass Behrang asked for. No visible change.
- Left open: a 0.17 shift at about 1.2 s on a slow phone, when IBM Plex Sans replaces the fallback face and the hero's subtitle goes from three lines to two. It comes from the variable body font (its file now lands just after the first paint there) and is handled in a separate change.

## 2026-12-15 — The "Hipo" wordmark is an SVG

- The word "Hipo" beside the mascot (site header and footer, the app header and its static shell) is now an SVG outline of Fredoka 600 (`src/components/wordmark.ts`, drawn by `Wordmark.astro` and `app/Wordmark.tsx`) instead of text in the Fredoka font. The font was a 30 KB download on every page for four letters, and the word swapped from the fallback face when it landed. Part of the speed pass Behrang asked for.
- Same box as the text (48 by 32 px, baseline at 24 px), same colour in both schemes, and the link's accessible name is still "Hipo"; screenshots of the header and footer, desktop and phone, match the live site. The Fredoka `@font-face`, the `font-wordmark` token and the `@fontsource-variable/fredoka` package are removed. The outline was made with fontkit outside the repo; `wordmark.ts` says how to redo it.

## 2026-12-15 — One variable file for the body font

- IBM Plex Sans now comes from `@fontsource-variable/ibm-plex-sans` (one file per script for all three weights the site uses, 400 to 600) instead of three static files for 400, 500 and 600 (`tokens.css`, `i18n-fonts.css`, `FontPreload.astro`; the old `@fontsource/ibm-plex-sans` package is removed). Only the 400 file was preloaded, so the 500 and 600 text (the FAQ's chips, the banner, buttons) arrived after the first paint and re-wrapped: Chrome scored that at 0.16 on FAQ and 0.10 on home and HPO. Part of the speed pass Behrang asked for.
- Measured on a simulated slow phone, live against the new build: layout shift drops to 0 on home, HPO, the docs home, Stake, Stats, Club and Rewards; first paint is 0.2 to 0.4 s earlier on the app pages; all fonts are in 0.5 s sooner; 25 KB less font per page. The faces are declared in `tokens.css` with the weight range 400 to 600, not the package's 100 to 700, so `font-light` still draws at 400 and `font-bold` and `<strong>` at 600, as with the static files; text widths at 300 to 700 measure the same as on the live site.
- The preload budget in `.claude/rules/styling.md` goes from ~60 KB to ~90 KB: Latin pages preload Nunito 39 KB and Plex 46 KB (ru and uk 50 KB in all).
- Left open: Chrome's largest-paint time on `/stake/` measures later (1.3 s to 2.4 s, still under the 2.5 s "good" line). The shell's text is first painted while the larger file is still loading, and Chrome does not count that paint, only React's copy of it. The same effect runs the other way on Club and Rewards (3.4 s to 1.0 s) and Unstake (2.6 s to 2.3 s).

## 2026-12-15 — The blog index loads its first cover first

- The first card's cover on `/blog/` loads at once and at high priority (`priority` on `PostCard.astro`'s image, from `blog/index.astro`); the other covers and the related-post cards stay lazy. That cover is the index's largest paint on a phone, and lazy it came last: on a simulated slow phone it now paints at 1.2 s instead of 2.2 to 2.4 s. Part of the speed pass Behrang asked for. No visible change.

## 2026-12-15 — YouTube videos load when tapped

- Every YouTube embed on the site (two on `/hpo/`, the docs home's video, and the docs pages' embeds in every locale) now shows the video's still image with a play button, as a link to the video on YouTube; a tap swaps in the player, with autoplay (`src/lib/youtube-facade.mjs`, `src/lib/rehype-youtube-facade.mjs` for Markdown, `src/scripts/youtube-facade.ts`). The players cost 0.5 to 1.2 MB each on load, below the screen too. Part of the speed pass Behrang asked for.
- Measured on a simulated slow phone: `/hpo/` from 3.1 MB to 0.65 MB and fully loaded at 2.5 s instead of 19 s; `/docs/` from 1.8 MB to 0.54 MB and 1.7 s instead of 9 s. The box keeps its size, so nothing moves on the tap.
- The still is YouTube's 480 px image, or its 1280 px one on a wide or sharp screen; a video without the 1280 px still falls back to the 480 px one. Without JavaScript the link opens the video on YouTube. Declined: hosting the stills ourselves, which would add a download to every build for a 6 to 55 KB image.
- A YouTube iframe in Markdown that the step cannot convert (inline in a paragraph, unquoted, self-closing) fails the build, so the player cannot slip back in. A playlist embed is not handled. Left open from the review: an iframe without a title gets a link with no accessible name; every embed has one today.

## 2026-12-15 — Calmer loading on the Borrowing and Club pages

- Borrowing shows one loading layout from the static shell to the data: the Suspense fallback now carries the page's hero (its strings from a new `#borrowers-hero` tag in `AppLayout.astro`, since the catalog is in the lazy chunk) and the same skeleton as the shell and the page (`borrowers/BorrowersLoading.tsx`). Before, the title disappeared for a moment and the boxes changed size twice. Behrang asked for it after the speed work; he saw before-and-after screenshots first.
- The hero's "Last read" line keeps its height with a bar until the first read. The "GRAM available next round" figure shows a bar until its reads answer, success or failure, and no longer steps through "—" and "Not available" first.
- Club shows its title, a placeholder for the link-status pill, the tab row and the first card from the first paint (`ShellClubTitle.astro`, and `ClubLoading` in `club/ClubTitle.tsx` for the island's two loading stages), with heights measured on the live page. Before, the shell had only the title, so the area below stayed empty for about 2.5 s.
- The page's footer line is in the shell and the fallback too, so the bottom of the page does not jump when the data arrives.
- The Mini App keeps its own placeholders. Left open: Chrome records a layout shift (0.19) at about 3.6 s from Borrowing's auction box, below the screen; nothing visibly moves, and it predates this change.

## 2026-12-15 — Google Analytics counts each in-app page change once

- Our own page view on an in-app page change (`astro:after-swap` in `src/components/Analytics.astro`) is now sent only until `gtag.js` has loaded. After that, GA4's own tracking of browser history counts the change, so each one was counted twice. Behrang chose the code fix over turning that GA4 setting off; the setting must now stay on, or later page changes go uncounted.
- Dropping our handler entirely was tried first and lost one case: a page change in the first seconds, before `gtag.js` arrives, which GA4 never sees.
- Checked on a local build on the simulated slow phone, with the hits blocked so none reached GA: a change at 2.5, 4.5 and 15 s, and two changes plus the back button, each page counted once; before the fix a change at 15 s counted the new page twice.
- Review: tier 1, one code review, no confirmed failing case; its two open questions were checked on the same runs (GA's own page views carry the new page's title and `hipo_platform`).
- From this deploy on, GA counts half as many page views from in-app page changes made after `gtag.js` loaded; the earlier figures were doubled.

## 2026-12-15 — App pages fetch their code at once and prefetch later

- Each built app page now names the JavaScript files it needs in `<link rel="modulepreload">` tags, written by a new `hipo:modulepreload` build step (`src/integrations/modulepreload.mjs`): the island's static imports, the chain code (not on /defi/ and /hpo/), and the Borrowing or Club code on their own pages. The browser fetched them in about five rounds, each file only after the one before it. The build fails if it cannot find one of the named chunks. Spec: `specs/faster-app-page-loads.md`.
- Background fetches of linked pages (the prefetch) now start once the page has settled, as analytics does (`src/scripts/prefetch-when-settled.ts`), and no longer 0.3 s after the page opens. Astro's own strategy is now `tap`, so a link touched before then still gets a head start. Links the app draws itself (the Club's tabs, for example) are now prefetched too, because the scan runs after the app has drawn them.
- Measured with both changes on a simulated slow phone (Lighthouse's mobile settings, empty cache, median of three) against the code from before today: Borrowing 5.14 to 3.73 s, Club 5.30 to 3.93 s, Stats 4.51 to 3.72 s, Stake about 3.3 to 2.5 s; no page slower on a fast connection. The Mini App's tabs, HPO tab and borrowing link work as before.
- Left open: a tab left open across a deploy downloads the new files once on its next in-app page change without using them (the stale-page reload still works); Borrowing's three placeholder layouts and Club's empty first frames are a separate change, to be shown with screenshots first.
- Review: tier 1, one code review (static site), no confirmed failing case; its analytics finding was fixed in the analytics entry below.

## 2026-12-15 — Google Analytics loads after the page has settled

- `gtag.js` (181 KB, the largest file a page loads) now waits for the `load` event, then on app pages for the app's first chain read (`hipo:app-ready`, a new one-time signal from `Model.ts`; at once on /defi/ and /hpo/), at most 10 s from navigation, then idle time. Behrang asked for faster Borrowing and Club pages; fetched at once, analytics took bandwidth from the app's own files on a slow phone. Spec: `specs/faster-app-page-loads.md`.
- The page view is queued from the start and still sent; only a visit that ends before analytics loads goes uncounted. Applied to every page, as Behrang chose, for one consistent count. The 10 s cap is there because the HPO page's videos hold its `load` event back to about 18 s on a slow phone.
- Changed during the build: the first version waited for `load` and idle alone, which gained only 0.1 to 0.2 s, because `load` fires before the 120 KB chain chunk has arrived. The spec carries the amendment, and its 6 s bound for the page-view hit was dropped: GA itself sends the hit about 8.7 s in today.
- The first page view is now sent by hand with the address and title taken at page start (`send_page_view: false` on `config`). With gtag.js arriving seconds later, its automatic page view read the address at that moment, so a visitor who had moved on in the app was counted on the second page twice and never on the first; the review raised it and a slow-phone run confirmed it. Left open: once gtag.js has loaded, each in-app page change is counted twice (our `astro:after-swap` hit plus GA's own history tracking). The same happens on the live site today, and it is reported to Behrang, not fixed here.
- Review: tier 3, because `Model.ts` is on the money map. One code review per lens, no confirmed failing case: the signal touches no amount, fee or destination, and a listener's error cannot reach the chain read. Not money-audited (no-go by Behrang).

## 2026-12-15 — The Stats borrowing link opens the website from the Mini App

- In the Mini App, "Borrowing auction" at the end of Stats now opens the full /borrowing/ page in the browser, in the reader's language (/fa/borrowing/ for Persian), as Behrang asked: every other link in that row already leaves the Mini App, and the full page has the questions and the validator box. On the website the link is unchanged. Spec note: `specs/borrowing-in-mini-app.md`.
- Kept: the Mini App's borrowing screen, for a /borrowing/ URL opened inside the Mini App another way, such as a shared link.
- Checked in the production build: in the `?tma=1` preview the tap opens /borrowing/ and /fa/borrowing/ in a new tab while the Mini App stays on Stats, and on the website the link still navigates to /borrowing/.

## 2026-12-15 — The borrowing page in the Mini App

- The Mini App gets a borrowing screen, as Behrang chose: the live half of /borrowing/ (figures, auction, bids, active loans, what protects the pool), opened from the "Borrowing auction" link at the end of Stats, which the Mini App no longer hides. The header reads "Borrowing auction", no tab is lit, "← Stats" leads back, and "The full page on the website" opens /borrowing/ in the browser. Spec: `specs/borrowing-in-mini-app.md`.
- Left in the browser on purpose: the static half (where the pool's earnings go, the cards for stakers and validators, the questions, the validator box). The Mini App hides static content, and moving it in the way the HPO tab does is the Mini App's most fragile code.
- The screen reads the Telegram language because the borrowing texts now ride in `/i18n/<locale>.json`, the catalog the Mini App loads at start; it grows by about 20 KB, 4 to 5 KB compressed (Persian 82 to 103 KB, 18 to 22 KB gzipped). The website link opens outside through a `data-open-outside` mark that `TmaApp` honours, since /borrowing/ is an app path and would otherwise stay inside.
- The header shows "Borrowing auction" (found in the first screenshots, where it still said "Stake GRAM"). Checked in the production build as a Persian Telegram session: the screen, the unprefixed /borrowing/ and the website link (`WebApp.openLink` with /fa/borrowing/) all follow Persian. Review: one code review (tier 1), no confirmed failing case.

## 2026-12-15 — The borrowing page launches: translated, linked and indexed

- /borrowing/ now exists in all eleven locales (`src/pages/[locale]/borrowing/`, ten new `borrowers.json` catalogs), with the language switcher back in its header. The countdown shows hours, minutes and seconds only, as Behrang asked: an auction closes within about 18 hours, and a wait past a day would read as more hours ("26h 00m 05s"). Spec: `specs/borrowing-page-launch.md`.
- Five links lead to it, all approved from screenshots: the last row of /stats/ (left out in the Mini App, which has no borrowing screen and would show the stake form), the footer, "See where it comes from" under the home page's "Highest APY" card, and one sentence each in the FAQ answer on choosing validators and in the docs page on validators.
- Indexing starts with the links: the `noindex` is gone, the page sits in each locale's `app` sitemap file with a lastmod from its own catalog, hreflang covers every locale, and `public/llms.txt` lists it. `check-i18n` now covers `borrowers`; only `blog` stays English-only.
- On phones, a unit could break inside a word ("G" / "RAM"); fixed. The two buttons of the validator box now wrap their labels on narrow screens and sit beside the text only from 1024px, where they keep one line (the Persian docs button had broken onto two); the review caught an earlier fix that made ru, es and pt scroll sideways at 320px. The glossary gained seat rate, collateral, fine, top-up, bid, deficit and burn floor, so each locale's page, FAQ and docs use one word for each.
- Translations were not reviewed by native speakers, as usual for this site. Left open at launch: the Mini App had no borrowing screen, so a `/borrowing/` URL opened inside it showed the Stake screen (this line first said the English page text, which was wrong); the screen came the same day, in the entry above.
- Review: one code review (tier 1) found the 320px overflow above; fixed and re-checked, no confirmed failing case left.

## 2026-12-15 — December 2026 Hipo Fund report in the docs

- New page `/docs/hipo-fund/quarterly-report-december-14-2026/`, from the report built on the 14 Dec 12:00 UTC snapshot; links to hipo.finance pages made site-relative.
- Sidebar entry "Report: December 2026", and the overview's status table now shows the December value, return (−58.4%), GRAM benchmark (−74.3%) and link.
- The overview now says reports come every six months, not every quarter, with the next due in August 2027; the report's first heading is "At a glance", so the page contents list doesn't show "Overview" twice.
- The report's own wording says "this period", "disclosed in each report" and "the regular report" where it said "this quarter", "each quarter" and "the quarterly report"; IPS terms (quarterly Aave test, four quarters, one quarter) stay.
- `public/llms.txt` lists the December report, and its report labels no longer say "quarterly" (the URLs keep their `quarterly-report-` slugs).
- Translated into all ten released locales (page, sidebar label, overview edits), hashes updated; machine translations, not yet reviewed by native speakers. In Persian the tranches are "قسط", so they don't read like IPS sections ("بخش").

## 2026-12-15 — The borrowing page: active loans by round, then seat rate

- The active loans table on /borrowing/ lists the newest round first, and inside a round the highest seat rate first, as Behrang asked; before, it was sorted by GRAM lent. The rate is compared exactly (seat fee over loan plus top-up), so a row never sits below one with a lower displayed rate. Equal rates go by GRAM lent, then address, and a loan without a seat fee comes last in its round.
- Review: one code review (tier 1) found no confirmed failing case.

## 2026-12-14 — The borrowing page moves to /borrowing/

- The unlinked page is now at `/borrowing/` to match its title, "GRAM borrowing", at Behrang's request. `/borrowers/` is gone with no redirect, by his choice, since the page was never linked. The page id stays `borrowers` inside the code (route table, catalog, components); only the address changed, along with the sitemap filter and the JSON-LD url.
- `tier.py` rated it tier 3 because the route table lives in `Model.ts`; two reviews (app and site lens) found no effect on any transaction and one stale JSON-LD url, fixed and re-checked. Not money-audited (no-go by Behrang).

## 2026-12-14 — The borrowers page, third layout (Milad's design)

- `/borrowers/` now follows the design Milad sent, as Behrang asked: a plain hero with the time and block of the last read, cards with label, figure and caption, an auction box with a live state (countdown, bids, demand against capacity) and a results state (countdown to the next auction, winners), one loans table sorted by GRAM lent with filter chips, "What protects the pool?", the settlement order, cards for stakers and validators, questions and the validator box. Spec: `specs/borrowers-page-third-layout.md`.
- Every figure is one colour, and the page says "seat rate" only, never "seat fee": the settlement step is now "Winning bid". The largest fine is read from the chain (`get_max_punishment`), which closes the item left open in the second layout; the deficit moved into the protection section.
- Departures from the design, each because the chain says otherwise: "GRAM available next round" stays an estimate marked ≈ (not "confirmed") until the round is decided; no "Bid status" column or "Below minimum" count, since the treasury refuses a bid below the minimum; "Lowest winning seat rate" in place of a second "Winning bids", which always equals "Winning borrowers"; the round column shows the start time, since rounds have no number.
- Left out: "Where borrowing creates value" (four lifetime totals), because the treasury forgets a round once it is settled; collecting them needs a job outside the page, likely in the gauge (open question 1 of the spec). Rounds in progress and Current terms are gone; the auction box, the Round and Status columns and the questions carry what they showed.
- Corrected a fact the earlier copy had wrong: bidding closes 4 hours before the treasury chooses the loans (15 minutes before the election ends), not 4 hours before the election opens.
- Reviewed by `team:code-reviewer`: no wrong figure; five small timing faults in the auction box (a flash of the results state while bids were open, an old tab choice coming back, a stale close for up to 30 s, a dropped slow read, no estimate before the first bid) fixed and re-checked. The live state of the box was not seen in a browser yet. Not money-audited: display only, not a candidate.

## 2026-12-14 — August 2026 Hipo Fund report: claim dates and values from the chain

- The English August 2026 report now dates the Season 2 claim to July 2025 (paid on 11, 13 and 19 Jul), not August, and values each claim at the GRAM price for the hour it arrived. Season 2 is $29,264 (was ~$31,557) and Season 3 $6,198 (was ~$5,535). Total capital contributed is $222,425 (was ~$224,056) and the return since inception −57.7% (was −58.4%). A dated correction note at the top says what changed.
- The chain dates are the hipo.ton transfers to the fund. Prices come from Binance's TON/USDT hourly candles, because CoinGecko's free history stops at 365 days. Milad agreed to this method for the December report, so the two reports now agree.
- Then the Hipo Fund overview page took the new figures (capital contributed $35,462, was ~$37,092; return −57.7%), and the August page and the overview were translated into the ten locales.
- Left open: the high-water mark of ~$224,056 in the Investment Policy Statement.

## 2026-12-14 — The borrowers page, second layout

- `/borrowers/` rebuilt for its two readers, stakers and validators, in the order Behrang set, with blocks taken from a prototype a friend of his sent: four cards (total GRAM staked, GRAM currently lent, GRAM available next round, active loans), rounds in progress, active bids beside a panel with the countdown and the auction's figures, one table of active loans with a status badge (Won, Validating, Held, Returning), current terms with the deficit, then where the rewards go, cards for stakers and for validators, how collateral works, questions that open on a tap, and a box for validators. Spec: `specs/borrowers-page-redesign.md`.
- "GRAM available next round" is the treasury's own `distribute` formula run on live state (live code `fb8dda2`), with the held round's stake added back because it is normally home 6.5 hours before the decision; it is shown with "≈" and its condition, since deposits and unstakes still move it. The page reads the treasury balance at every block it reads the state at, so the two always match.
- Declined: the prototype's loan filters and "auction ended / winners" view (the winners are the loans badged Won) and its purple palette; the long list of definitions became the last question, "All the terms". Left open: the fine of 101 GRAM is still typed in the copy, and the shell skeleton still differs a little from the island's.
- Reviewed by `team:code-reviewer` (no wrong figure; four small defects fixed and re-checked). Not money-audited: display only, not a candidate.

## 2026-12-14 — Plainer copy on the borrowers page

- Nine English strings of `/borrowers/` reworded against the humanizer rules, at Behrang's request: active sentences in place of passive ones, no line that only points at the page, "currently" for "at the time of writing", and no bold labels on the "Becoming a borrower" paragraphs. No fact or figure changed. Spec: `specs/borrowers-page.md` (its status is now implemented).

## 2026-12-14 — A borrowers page at /borrowers/, unlinked

- New page `/borrowers/` that shows who borrows the pool's GRAM: totals, the rounds in progress, the ranked bids for the next round with a countdown to the close, the live loans, the treasury's terms, and static copy on how to become a borrower and what stakers ask. It reads the treasury state the island already polls, through the SDK only, and hides a figure the treasury did not return instead of showing 0. Sums are bigint nanoGRAM. The auction keeps the contract's own order (its `sorted` dict); a live loan's seat rate is its stored seat fee over loan plus top-up, since the live contract scales the stored fee with the top-up.
- `@hipo-finance/sdk` moved to `^8.4.0` for the seat fee and the two rates. The change is reader-only: the review compared 8.2.0 and 8.4.0 and found the deposit and unstake messages, fees and minimum deposit byte-identical, and the stake and unstake forms were checked in a browser up to the wallet step.
- `Model.ts` gains the page id, its route and its place in the list of pages that resume reading when the tab is shown again (without it the page froze after the tab was hidden).
- English only, `noindex`, no hreflang, out of every sitemap chunk, and linked from nowhere. Its strings are an English-only catalog (`src/i18n/en/borrowers.json`), registered in the i18n gate like the blog's. The language menu and the language banner are left out on this page, since every twin would be a 404.
- Declined for now: past rounds (the treasury keeps only the rounds in progress, so history needs gauge to record each settlement, with its own spec), names for borrowers (addresses only), a cost calculator (the borrower README explains the check), a link from Stats, and translations. The 680,000 GRAM minimum loan is unreleased and not on the page.
- Left open: when the contract's next upgrade (share-only top-up) ships, a decided loan's seat fee stops scaling with the top-up, and the live-loan seat rate must go back to seat fee over loan (`rateBase` in `borrowers.ts`). The Mini App has no borrowers screen yet; it would show the Stake form if a link to the page were tapped there.
- Spec: `specs/borrowers-page.md`.

## 2026-12-14 — Every Stats chart ends on a live point at the same moment

- Every chart now ends at one shared moment, the latest chain or gauge read, with its live value there. The shared hover line used to stop at the last grid point on the charts without a live point, which felt jumpy (Behrang).
- Live values come from the chain (TVL, rate, APY, instant liquidity) and the gauge (prices, holders). The hGRAM price is the GRAM price times the rate.
- A chart with no live value at that moment carries its last value flat. A chart in a data gap is not extended.
- The holders and rate cards' deltas use the same points as their charts, as the TVL card's does.
- Left open: the gauge TVL fallback (`current_tvl`) also counts deposits still waiting to be staked, so when the chain read fails and deposits are pending, the TVL card and its last point read slightly high. Unchanged from before.
- Not money-audited: display code only.

## 2026-12-14 — Stats charts refresh on return to the tab, and the TVL chart ends on the live figure

- User feedback: the TVL chart did not update while the summary did; switching 1M → 1W → 1M refreshed it. The main cause, each 5-minute refresh reading the 5-minute cache, was already fixed on 2026-11-14 (70d41c5).
- On returning to a hidden tab, the charts now refetch at once when their data is more than 5 minutes old, since the cards already re-read on visibility.
- The TVL chart ends on the live figure the TVL card shows (chain read, gauge fallback), like the HPO price chart. Before, the 1M line could end up to 2 h behind the card because of its 2-hour step. The card's delta uses the same points.
- Left open: the other charts (APY, rate, holders, liquidity, prices) still end at their last grid point.
- Not money-audited: display code only.

## 2026-12-14 — The deploy check fails when the site's own files do not load

- On the night of 2026-12-13 readers got pages with no styles and the "Couldn't load the page" notice: GitHub Pages served the pages but not their `/_astro/` files, for hours, until Alireza re-ran the deploy twice (02:56 and 03:07 UTC). The cause stays unconfirmed. Every build that night produced the same 43 file names, and the deploy checks at 21:38 and 03:09 loaded the app's JavaScript from GitHub's runners, so the likeliest causes are files lost on Pages after 21:38, or a fault at some CDN locations, cleared by the redeploy.
- `scripts/render-check.mjs` now fails when any request to the page's own origin fails, is still loading at the deadline, or when a stylesheet is not applied. Before this, a page whose CSS was missing passed, since the static shell alone has enough text. A failed file gets up to 3 reloads, 10 s apart, before the check fails, in case the CDN is still settling.
- New `--absent=SELECTOR` option; the deploy uses it to wait until the island has replaced the static shell and the stale-file notice is not showing. The home page is checked too, since its CSS and scripts differ from the app pages' ones.
- Tested on the live site (passes) and on local copies with every `/_astro/` file, only the CSS, or only the chain chunk answering 404, with a stylesheet that never answers, and with CSS served as `text/html` (all fail).
- Left open: the check runs only after a deploy and only from GitHub's runners, so it cannot see a break that starts later or only at some CDN locations. A probe from our monitoring is proposed in `specs/website-probe.md` of the operation repo.

## 2026-12-13 — Accessibility round 7: Windows contrast themes, Club sheet and loading, Club links and tables

- In a Windows contrast theme (forced colours) the chosen item shows in the theme's highlight colour: the current page in the header, phone menu and bottom bar, Stake/Unstake, Full/Instant, the range pills, the Club tabs, the `/vs/` amounts, the current language. Before, the theme removed the coral that marked it. Two Tailwind utilities in `tokens.css`, `fc-chosen` and `fc-button`, do it; the static shell's chosen items carry `aria-current` so they show it before the app loads.
- Buttons get an outline in a contrast theme, and the marks that carry data keep their colours: the `/hpo/` supply bar and swatches, the live dots, the three `/vs/` legend lines, the Club level bar. The FAQ section links stay plain links; the chip on the first one is decoration, not a state.
- Normal display is unchanged: computed styles on 12 pages in both schemes at 390 and 1280 px equal the baseline apart from `forced-color-adjust`.
- Something that appears outside an open Club sheet (a notice, a refreshed card) is now blocked for keyboard and screen readers too, by an observer that runs only while a sheet is open. Nodes added directly to `<body>` are left alone, so password-manager overlays keep working.
- While the Club page loads, its heading is outside the busy region, so screen readers read it.
- Club: four coral links inside text (three to `/defi/`, one to `/stats/`) are always underlined, and a table wider than its card is a keyboard stop while it scrolls (`ScrollX`).
- Left out, by Behrang's decision: the `/vs/` chart's fixed 11 px labels, and the 320 px header at a 24 px default. The Starlight docs search button's name mismatch stays. Not checked on a real Windows contrast theme, only emulated, nor with a real screen reader; that hands-on pass is left open in the spec. Not money-audited (no-go by Behrang): display code only. Spec: `specs/accessibility-round-7.md`.

## 2026-12-13 — Accessibility round 6: exact TVL, Club time limit, blog tables, fitted figures and charts, no sideways scroll at large text

- Screen readers read the home TVL caption as the exact amount ("10,212,829 GRAM staked"), not "10.21M"; the exact figure is always in the page, so `landing-data.js` keeps it current after a refresh even when the build had no gauge data.
- The Club confirm sheet shows "Confirm within m:ss" and a polite live region says "One minute left to confirm." at 60 s and "Time is up. Choose Start again." at expiry, in all 11 locales. Declined for now (Behrang chose option c): a "More time" button, which needs a club-server change to extend an intent; WCAG 2.2.1 is not fully met until then.
- The two blog comparison tables that were images (`ton-vs-bitcoin`, `ton-blockchain-features`) are Markdown tables with the same words, and the PNGs are deleted. The Medium copies keep their images.
- The four home figures stay on one line: `landing-data.js` lowers a figure in 2 px steps to 1.5rem at the least, and when one still does not fit in the two-column phone layout (ar at 390 and 430 px, uk at 390 px) the tiles go to one column. English keeps 30 px.
- `/stats/` chart labels follow the reader's text size (0.75rem), the first date is never cut at the chart's edge (it was cut by 1 px in de, ru, uk, ar and pt at the normal size), and a chart shows five, three or two dates, whichever keep a label height apart. Labels are measured with the tabular figures they are drawn with: in Persian the rates lost their last digit ("۱.۲۱۵" for "۱.۲۱۵۰").
- No page scrolls sideways at a 20 or 24 px default on phones from 360 to 430 px (at 24 px on a 390 px phone it was 47 of 99 page and locale pairs). Below 22.5rem, which is 360px at the normal size and wider at a larger one, the app header shows the globe without its chevron, the website's wallet pill shows the address's tail ("…WgYv"), Connect has less padding, and the busy button keeps "Connect" while a session is restored, since "Connecting…" did not fit. The app language list opens inside the screen. Tab-bar labels wrap. `/stats/` card rows wrap, and a figure moves under a long label. On `/hpo/` the live badge moves under the price pair, and supply figures move under their names. Long German and Turkish headings break; German hyphenates below 20rem, and Turkish has no browser dictionary, so it breaks mid-word. The French hero pill wraps.
- At the normal size the changes are small. On desktop between 1024 and 1180 px, `/hpo/` supply names are no longer cut mid-word, and their figure moves under them. Nine headings on `/` and `/hpo/` that were already wider than their box, on phones from 320 to 390 px, now break inside a word; one of them made German `/` scroll at 320 px. The first chart date moves 1 px. A label that shares a row with a figure starts from no width and grows, so a row wraps only at the label's longest word. Left for a later round: at a 24 px default on a 320 px phone, `/hpo/` and `/stats/` still scroll by 2 to 31 px in seven locales.
- All visible changes were approved by Behrang from before/after screenshots. Left for a later round: the `/vs/` value-gap chart's fixed 11 px labels. Not money-audited: the round changes display code only. Spec: `specs/accessibility-round-6.md`.

## 2026-12-13 — Multisig amounts are copied exactly

- `formatAsciiNano`, the plain-ASCII amount a multisig user retypes into their order, now keeps all nine decimals (trailing zeros cut) and works on the bigint, where it used to round to two decimals through a float: after Max, 12.345678912 GRAM was shown as "12.35", which differs from the deep link. A smaller digit count rounds half up. Unstaking was not affected: its payload already carries the exact amount.
- Seven new self-test cases in `scripts/i18n-selftest.mjs`. Money-audited, one run (go by Behrang): no finding with a loss scenario; 200,000 values round-tripped through toNano and fromNano with no mismatch.

## 2026-12-13 — Money map refreshed

- A full mapping run (three readers: the app, the Club, the rest) added eight entries: at tier 2 the Club API and socket clients, the wallets-list script and its fallback JSON, the legacy TonConnect manifest, the Club flag and the shell stake form's own copy of the hGRAM jetton address; at tier 3 `formatAsciiNano`. The descriptions of `amountInput.ts` and `ClubModel.ts` now say what they cover today.
- Declined: `src/components/app/club/mock.ts`, a local preview stand-in that is never deployed. Stamped as a full run at 5b770c6, all entries by Behrang.

## 2026-12-13 — Accessibility round 5: text follows the reader's font size

- The twelve text tokens and the 79 hand-typed `text-[Npx]` sizes are now in rem (px ÷ 16), as are the copy-link tooltip and one line-height, so a reader who sets a larger default font size in the browser or on Android gets larger text on the landing pages, `/hpo/`, the compare pages and the dApp, as the blog and docs already did. At the usual 16 px setting the 12-page pixel diff is empty apart from live prices and the spinner. `.claude/rules/styling.md` now says a new hand-typed size is written in rem.
- At a 24 px setting the median text on the landing pages went from 15 to 17 px up to 22.5 to 24 px. `/stake/` and `/stats/` stay at 21 px: that was already their median before, from Tailwind's `text-sm`, which was in rem already.
- Layout fixes so nothing scrolls sideways at 20 and 24 px (19 pages, phone and desktop): the DeFi rows and their pills wrap, the chart range pills wrap, the `/hpo/` buy and tokenomics grid has an explicit single column, and the home stat tiles drop to one column when a tile would be under 10rem. `/defi/` already scrolled sideways on phones at 24 px before this round.
- Two changes at the normal size, approved by Behrang from screenshots: phones under about 384 px wide (320, 360, 375) show the home tiles in one column, where "16.28%" used to split across lines, and the DeFi Swap/Earn pills move to a second line in Russian on phones (German and Ukrainian at 360 px), where they used to run into the card's padding.
- Left open: at 390 px the fa staked figure and the ru and de APY figure still split inside a two-column tile, as before. Chart text stays 12 px at every setting (SVG units), and the charts have tables since round 4. Not money-audited (no-go by Behrang): `StakeUnstake.tsx` and `VerifyRoute.astro` changed only text-size classes. Spec: `specs/accessibility-round-5.md`.

## 2026-12-12 — Accessibility round 4: Club results, structure, and silent updates

- The Club tells a screen-reader user how a money action ended: the sheet remounts on claim → claimDone and upgrade → upgradeDone, so focus moves into the result and its title is read, and "withdrawal sent" is announced; a busy Club button (Withdraw included) stays focusable with `aria-disabled` and no click handler, so Firefox and Safari no longer drop focus to the top of the page.
- The grace countdown leaves the strip's live region (a sr-only line names the deadline instead), so it is no longer read out every minute; "Copied" is announced for the invite link and the multisig fields, whose button keeps the name "Copy".
- Structure: `/stats/` card and chart titles are h2 (the spec said h3 inside a card, but the charts are sibling cards); the Mini App has a main region and an h1 on Stake and Club; the phone logo link is named "Hipo"; the 404 page has a main region; the docs title link sits in a "Documentation" nav.
- Silent updates: `/vs/` announces Hipo's result 800 ms after typing or a chip click and puts it in the chart's label; LineChart and the HPO sparkline say they take arrow keys and read the chosen point on keyboard moves only. The HPO price chart gets the "Show table" the `/stats/` charts have, the round's one visible change, approved from before/after screenshots.
- Smaller: the `/vs/` tables, every blog table (a new rehype plugin, `src/blog/rehype-table-scroll.mjs`) and the chart tables' scroll boxes are keyboard-focusable named regions; the balances drawer is `inert` while no wallet is connected; skeletons pulse only without reduced motion (the refresh spinner still spins); the copy-link icons have a 24 px hit area with no visual change; the two `/hpo/` videos have their own titles.
- The new screen-reader texts are in every released locale, `hpo.watch.videoTitle` is removed, and the YouTube titles still in English in the fa, ar and ru docs are translated; the docs sidebar nav is now named "Contents" so the docs title's nav keeps "Documentation" (two landmarks may not share a name).
- Left for later: text sizes that follow the browser's font setting (round 5), the blog's image tables, the Club confirm sheet's time limit, the hover-only exact TVL. Not money-audited (no-go by Behrang): in `MultisigGuidance.tsx` only the "Copied" announcement changed, and the copied text is unchanged. Spec: `specs/accessibility-round-4.md`.

## 2026-12-12 — Brand kit: the text coral on light follows the site

- The brand kit's "Coral (on light)" is now #c03930, the site's text coral since accessibility round 3 (4.5:1 on white); #e0574b stays in the palette as "Coral headline (on light)" for large headlines, and the kit's README says the same. Rebuilt with `npm run brand-kit`.
- Removed `public/images/app/question-dark.svg`, unused since round 3 replaced the fee "?" with the lucide icon.

## 2026-12-12 — Accessibility round 3: contrast on the light scheme

- A scan of 15 pages (axe, light and dark, 1280 and 390) found about 750 light-scheme texts under WCAG AA and none on dark; after the change it finds no `color-contrast` and no `link-in-text-block` violation in either scheme.
- Light tokens, each darkened in OKLCH lightness only: `text-faint` #776a62 → #74675f (the footer, 4.33 → 4.54:1 on surface-deep), `text-muted` #6f6058 → #6e5f57 (Max), `accent` #e0574b → #c03930 (links and small coral text, 4.51:1 even on surface-deep where the phone tab bar's active label sits), `accent-hover` → #a5302a, `positive` #1a8e43 → #0e883e (4.2 → 4.56:1 on white; Behrang had chosen #1a8e43 by eye on 2026-12-09 and approved the step).
- New `--color-accent-display` (light #e0574b, dark #ff7e73) keeps the brand coral on large display text, which needs only 3:1: the hero highlights, `/hpo/`'s hero, the FAQ section titles, the `/vs/` and compare highlights, the 404 figure and the docs prev/next titles. A deeper coral there looked brick-red. The 19 px `/hpo/` investor titles stay on `accent`: at the fa/ar weight of 600 they are normal text.
- Links inside running text are underlined (FAQ and HPO FAQ answers, `/hpo/`'s in-sentence links and burn footnotes, also when `hpo-data.js` rebuilds them, home's "Meet Hipo Club →", "Ask us on Telegram"). The `/vs/` "0% fee" pill takes the success-tone pair on light only, through a new `badge-positive` token pair (dark keeps its look). The fee "?" is the grey lucide icon the stats tiles use, in both schemes. The docs skip link takes the fill coral, since the deeper text coral was 3.2:1 under its dark text.
- TonConnect's light `colorsSet` in `Model.ts` follows the tokens (colour strings only), and the styling notes list the three coral tokens. Left as is: the brand kit still names #e0574b as coral for text on light, now the display-only value; `question-dark.svg` is unused. Visual changes approved by Behrang from before/after screenshots. Not money-audited (no-go by Behrang): `Model.ts` changes only colour strings. Spec: `specs/accessibility-round-3.md`.

## 2026-12-12 — Accessibility round 2: Club dialogs, menus, tooltips and the leftovers

- One inert marker for every dialog (`useInertOutside` in `ModalDialog.tsx`): while one is open, everything outside the newest dialog is inert, except TonConnect's window and portals, the error display and the wallet-picker notice (`data-keep-live`). `App.tsx` no longer sets its own `inert`. Closing the top one of two moves focus into the one left.
- Club sheets: focus moves in once and returns to the opener on close; it no longer jumps to the panel on every re-render (`onClose` read through a ref) and stays in the panel when a request disables the buttons. The backdrop still closes the sheet.
- Wallet menu is a disclosure: no `menu`/`menuitem` roles (it had no arrow keys), `aria-controls` while open, Escape focuses the pill, and "Address copied" is read out through a `role="status"` span.
- Stats tiles under the stake form read label first (DOM order with `flex-col-reverse`) and lose the hover-only `title`: a named 24 px "?" in each tile's top corner opens the explanation on hover and focus, Escape hides it. The icon is a lucide circle in the label's grey; the white "?" image of Transaction cost nearly vanishes on the light scheme and is left for round 3.
- The HPO burned figure is read as its real value (a visually hidden copy) while the count-up is `aria-hidden`. Charts on /stats/ and the HPO sparkline show a ring on keyboard focus only (the sparkline showed Chrome's ring on a mouse click). Below `lg`, `scroll-padding-bottom` keeps a focused link clear of the bottom tab bar.
- FAQ and HPO FAQ: the "Copy link" icon moves out of `<summary>` (a control inside a control, 47 axe `nested-interactive` nodes) to an `.anchor-wrap` overlay at the end of the question row, outside `<details>`, where a closed question would hide it.
- /club/ has its title in the static HTML in every locale (`#club-title` JSON, `ClubTitle.tsx`, `ShellClubTitle.astro`), shown through the shell, both loading states and the loaded page at the same position, so the page has one `<h1>` at every stage; the Mini App still shows none.
- Small fixes: the Stats ▲/▼ glyphs are `aria-hidden`; each unstake option is described by its own line; DeFi links name their partner ("Swap DeDust"); footer headings are `<h2>`; closing the banner focuses the logo link; the Club "Live" mark is `role="img"`; the amount alert renders once in the Mini App (round 1 had left two).
- No new strings. Visual changes approved by Behrang from before/after screenshots. Not money-audited (no-go by Behrang). Left open: elements that mount behind an open Club sheet are not made inert; the Club title sits inside the `aria-busy` loading region. Declined: rem text sizes, announcing the polling spinner, focus on the shell-to-island swap. Round 3 (light-scheme contrast) is next. Spec: `specs/accessibility-round-2.md`.

## 2026-12-12 — Accessibility round 1: staking with a keyboard and a screen reader

- The stake/unstake amount field is announced as "GRAM to stake" / "GRAM to receive" (it read "Max", because the Max button sat inside its label), carries `aria-invalid` and is linked to the hint lines under it; a wrong amount keeps a coral focus ring. The fee "?" is a named 24 px button with its tooltip as description and Escape to close. The static shell mirrors both.
- The transaction screen and the amount alert are modal alert dialogs (`ModalDialog.tsx`): focus moves to the button or heading at each step, the rest of the page is inert (the island's chrome and the static parts outside it, re-applied after a back/forward swap), Escape closes the result states, and focus goes back to the stake button, or to the amount field after keyboard use when the button is disabled.
- Errors are read out (`role="alert"`) and stay until closed or until the condition clears: "Session expired" has no timer; the network error clears on the next successful read and is not shown on /hpo/ and /defi/, which read nothing. A Close button replaces the 10 s timer.
- Every page: a "Skip to content" link to `<main id="main">`; on app pages the header is a banner landmark outside `<main>` and the SEO copy a named region; menus report `aria-expanded` and Escape returns focus to the toggle; desktop navs set `aria-current`; the banner is a named region; logo images get empty alt; unlabelled navs get labels; `/vs/` preset buttons' names start with their visible text; smooth scroll, the Club ping and the home card zoom respect reduced motion. Blog heading slugs can no longer take the id `main`.
- One `<h1>` on /defi/, present in the static HTML through a shell copy of its title. /club/ took the fallback: one `<h1>` after the app loads, none in the static HTML, because the English Club strings ship only in the lazy chunk; a static title there is left open.
- Five new labels translated into the ten released locales, no native review. Visual changes approved by Behrang from before/after screenshots. Not money-audited (no-go by Behrang). Round 2 (Club dialogs, wallet menu, hover-only tooltips, FAQ "Copy link" inside the question) and round 3 (light-scheme contrast) are listed in the spec. Spec: `specs/accessibility-round-1.md`.

## 2026-12-09 — /stats/: the APY chart's figure in green

- The "APY, 2-round average" chart's figure above the plot was neutral ink; it is now `text-positive`, matching its green line and the APY card. `ChartSeriesInput` gains an optional `valueClass` for the readout figure, and only the APY series sets it, so the other charts keep neutral figures (a near-zero liquidity figure must not read as an alarm). The "Last round" figure is `text-text-faint`, the same grey as its line.
- Corrected: the entry below "A darker light-mode green" said that chart's line was coral. It was already green; that bullet is removed.

## 2026-12-09 — Light-mode green set halfway, at #1a8e43

- `#1d7a3c` from the entry below read too dark, so light-mode `--color-positive` (and the TonConnect `success` copy in `Model.ts`) is now `#1a8e43`, halfway to the old `#16a34a`. It is 4.2:1 on surface and 3.9:1 on bg: fine for the large figures, a little under the 4.5:1 that small text needs. Behrang chose the look over full AA.

## 2026-12-09 — A darker light-mode green; the APY stat in green on home, /stats/ and /stake/

- Light-mode `--color-positive` is now `#1d7a3c`, the same green as `tone-success-fg`, which holds 4.7:1 or more on bg, surface and surface-raised. `#16a34a` was 3.3:1 on white, the gap the entry below left open. The TonConnect light `success` colour in `Model.ts`, a hand copy of the token, changes with it. Dark mode keeps `#4ade80`.
- The APY stat on the home page, the `/stats/` APY card and the stats strip under the stake form are now `text-positive` instead of coral, in the React island and in the static shell. The stake form already showed the APY in green, and coral means "down" on Stats.
- Every other green figure on the site (stake form APY, Stats up-deltas, the HPO price line when it rises, `/vs/` and the compare pages) darkens with the token in light mode.

## 2026-12-09 — Compare pages: Hipo's figures in green, not coral

- `/compare/telegram-staking/`, `/compare/tonstakers/` and `/vs/` showed Hipo's APY, earnings and HPO-reward figures in coral (`text-accent`). They are now `text-positive`, because a reader took the red Hipo APY beside a rival's figure for the weaker option, and the site already uses coral for "down" on Stats and green for the APY in the stake form.
- The "+X GRAM more than …" figures on `/vs/` are green only while Hipo leads that protocol; if it trails they fall back to plain text, since that figure can be negative.
- Coral stays on links, the headline highlights and "more profitable"; those are the brand accent, not figures.
- Left open: light-mode `--color-positive` (`#16a34a`) is 3.3:1 on white, under the 4.5:1 that small text needs (the coral was 3.7:1). Darkening the token would change every green figure on the site, so it is a separate decision.

## 2026-12-09 — Community setup card shows the date a new member starts earning

- The Community tab's setup card for a new member now names the Monday their chat activity starts earning ("starts earning on Mon, Dec 14") in place of "{days} of 7 days". That counter is the server's days from joining to the start of the current week, so it stays frozen all week, and a member read it as stuck.
- `days_in_chat` from 1 to 6 always means next Monday, so the date is worked out in the page (`countsFrom` in `CommunityTab.tsx`). A value of 0 cannot tell "joined just before this Monday" from "joined this week", so it reads "within two weeks".
- The setup text now gives the rule: a week (Monday to Sunday, UTC) counts once the member has been in Hipo Chat for 7 days before it starts. `setupDays` was replaced by `setupFrom`, `setupSoon` and `setupTitleSoon`, in English and the ten other released locales.
- Left open: an exact `counts_from` date from club-server for the 0 case, and showing a new member's running estimate as "not counted yet" while they wait.

## 2026-12-08 — Club tab pages point search engines at /club/

- `/club/rewards/`, `/club/friends/` and `/club/community/`, in all 11 locales (33 URLs), now name `/club/` in their locale as the canonical page. Their `og:url`, JSON-LD `url`, hreflang alternates and `x-default` follow it, and they are out of the sitemap (676 URLs to 643). Their static HTML is the same 302 words as `/club/`, and Search Console had 16 of them "Discovered, currently not indexed".
- Visitors see no change: the tab URLs, titles, descriptions and in-app navigation stay as they were. `SEO.astro` gains an optional `canonicalPath` prop; unset, a page is unchanged, which a diff of every built page's head links confirmed.
- Search Console Performance on 2026-12-08: the tab pages had impressions but no clicks; the clicks went to `/club/` (3) and `/id/club/` (1). Declined: noindex (Google advises a canonical for duplicates, and noindex drops their links) and separate static text for each tab (33 pages of copy for dashboards nobody searches for). Follow-up: `/club/` impressions per locale should not fall in the following weeks.
- Spec: `specs/club-tabs-canonical.md`.

## 2026-12-08 — Stats: an HPO holders chart

- `/stats/` has a new last chart, HPO holders, after HPO price, which Behrang asked for. On wide screens it fills the empty slot beside HPO price. It is drawn like the hGRAM holders chart, with a count, the axis in compact form and a % delta over the range. Labels are in all eleven locales.
- The data is `hipo_hpo_holders_count`, which the gauge already exported. It is appended to the end of `PROM_QUERY`, so the nginx allowlist in the nginx repo gains a matching second entry. nginx is deployed before this site, because the site sending a query nginx does not allow would 403 every chart. The old entry is removed once a browser shows hipo.finance sending the new query.
- `specs/metrics-proxy-nginx.conf`, the website's copy of the allowlist, was out of date already. It now matches the live map.
- Review (team:risk-review): website tier 1, nginx tier 2 because that repo has no money map. No confirmed failing case. The nginx change was not money-audited (no-go by Behrang).
- nginx `sha-32e7071` was deployed first, on Behrang's word. Through Cloudflare the new query answers 200, with a full year of HPO holders history (364 daily points from 2025-12-08). Left open: removing the old allowlist entry, once a browser shows hipo.finance sending the new query.

## 2026-12-08 — Search descriptions for every English docs page, two unstaking titles, a build check

- The 30 English docs pages without a `description:` now have one each (135–154 characters, facts from their own page), because all of them showed Starlight's single docs-wide sentence in search results; `fees-and-gas.md` was shortened from 170 to 144 characters. Spec: `specs/seo-descriptions-and-titles.md`.
- The two docs pages both titled "Unstaking" are now "How Unstaking Works" (`introduction/how-does-hipo-work/unstaking.md`) and "How to Unstake hGRAM" (`tutorials/unstaking.md`), the sidebar's own labels; URLs and labels are unchanged.
- `seo.faq.description` was the homepage's word for word and now describes the FAQ; `seo.verify.description` went from 189 to 154 characters.
- New `warnSeoDescriptions()` in `astro.config.mjs`: after the build it reads the sitemap's URLs and warns about pages with no description or Starlight's fallback, a description shared within one locale, and English descriptions over 160 characters. It warns and does not fail, like the blog's title check; English is clean.
- Declined: a length check on translations, because 49 translated descriptions run long only because those languages run longer, and the start of each still shows.
- Translated after the English was approved: the 31 descriptions, the two titles (each locale's `/docs/introduction/how-does-hipo-work/unstaking/` sidebar label, and a "how to unstake hGRAM" form) and the two `seo.json` keys, in all 10 released locales, hashes updated; the build's check now reports all 676 sitemap pages clean. Review (team:risk-review, tier 1): the code review found glossary breaks in every locale (Full/Instant left in English, wrong terms, register, Arabic digits, Persian dates and separators) and grammar slips from the first fixes; fixed over two re-checks, final verdict no confirmed failing case. Not read by native speakers. Making it fail the build instead of warning is a possible follow-up.

## 2026-12-08 — SEO quick fixes: logo in JSON-LD, docs share image, one h1, touch icon

- The WebSite JSON-LD in `LandingLayout` and `AppLayout` named `https://hipo.finance/hipo.svg` as Hipo's logo, which is a 404; it now names `/images/logo-512.png`, the blog's logo, and the Organization gets `url` and `sameAs` (Telegram, X, GitHub, the docs' social links) so search engines can tie the accounts to the site.
- Docs pages asked for a large share card but had no image; Starlight's `head` now adds `og:image` and `twitter:image` (`/og/default.png`, the one shared image of decision 8 in `specs/multi-language-site.md`).
- `/stake/`, `/unstake/` and `/stats/` (all locales) had two `<h1>`s, the shell form's and the explainer section's; `ShellPage.astro` takes `headingLevel`, and those three pages render the section heading as `<h2>` and its cards as `<h3>`, with the same classes so nothing looks different.
- New `public/apple-touch-icon.png` (180×180 from `logo-512.png` on `#faf6ef`), linked from the Landing, Blog and App layouts and the docs head.
- The build copies `sitemap-index.xml` to `sitemap.xml`, because GitHub Pages cannot redirect and some tools only try `/sitemap.xml`; robots.txt and Search Console keep using the index.
- Recompressed in place, same names: `images/partners/stonfi.png` 823 → 23 KB (3000 → 512 px; nothing references it now), `docs/images/introduction-hipo-rewards-1.jpg` 405 → 174 KB, `docs/images/tutorials-unstaking-1.png` 326 → 69 KB.
- Review (team:risk-review, tier 1): one code review, no confirmed failing case. Not money code.
- Left open, from the same SEO review: 330 docs pages (about 30 English pages × 11 locales) share Starlight's fallback description, two docs pages are both titled "Unstaking", and 51 descriptions run over 165 characters; these need a spec, English first. The `/defi/` island (`Defi.tsx`) renders its own `<h1>` next to the section's, so the hydrated page probably has two; not checked in a browser, not changed.

## 2026-12-08 — Hipo Fund snapshot: airdrops left out, Bitcoin repeats fixed, HPO market cap added

- The TON coverage scan leaves out seven known airdrop jettons (`IGNORED_TON_JETTONS`, matched by master address), because Milad confirmed marketing groups sent them and they are not holdings. Sources prints only their count; any other unknown jetton is still flagged.
- The Bitcoin coverage scan printed an output once per listed address its transaction spent from; outputs are now deduped by txid and index. The two September payments of an abandoned Sparrow wallet set-up (`EXPLAINED_BTC_TXS`) print under "Explained outputs" instead of being flagged.
- New section "HPO market cap (read at run time, not at T)": Hipo's figure from gauge.hipo.finance and CoinGecko's, with the fund's total as a share of each and its HPO as a share of circulating supply, because IPS §11 asks for the fund's share of HPO's market cap and the two sources differ about 15 times (CoinGecko's circulating supply is stale). A failed fetch prints UNAVAILABLE and does not change the exit code.
- Review (team:risk-review, tier 1): one finding, a Sources line that said no unknown jettons were held while ignored airdrops were; fixed and re-checked. Test run at 2026-12-08T05:53:25Z exited 0, total $95,145.93.
- Left open: toncenter no longer serves TON state about two days after a block, so the 6 Dec pinned run can't be repeated and the 14 Dec run must start soon after 12:00 UTC that day. Not in the build, so nothing on the site changes.

## 2026-12-07 — Hipo Fund snapshot script reads TON, Ethereum, Base and Bitcoin at one time

- `scripts/hipo-fund-snapshot.mjs` now values the whole fund from on-chain data at one UTC time T (`--time`, `--at`, default now − 2 h): each chain uses its last block at or before T, with pins `--seqno`, `--eth-block`, `--base-block`, `--btc-height` so a run can be repeated exactly. Before, it read TON only, and the December report would have left out the BTC and Aave holdings (about $26k). Spec v2 (approved; Milad accepted every proposal), kept outside the repo in `tmp/hipo-fund/hipo-fund-snapshot-spec-v2.md`.
- Ethereum and Base are read over JSON-RPC from `ETH_RPC_URL` / `BASE_RPC_URL` (env only, masked in all output), including the Aave position and its debt; Bitcoin from mempool.space with 6 confirmations; prices from CoinGecko's whole-hour point nearest T, stablecoins at 1.0000.
- It prints IPS §6 sleeves and §7 limits with PASS/BREACH; a breach does not change the exit code. Missing data is reported as UNAVAILABLE with exit 1, never as 0. Markdown and JSON output.
- Review (team:risk-review, tier 1): three rounds; fixed a key leak for scheme-less URLs, over-masking that broke the JSON, a dead BTC cross-check, unrepeatable prices, half-cent and float-noise rounding at limits, and impossible dates accepted.
- Left open: CoinGecko has no HPO price for 22–24 Nov 2026; Base Blockscout refuses scripted requests, so the Base coverage scan shows "not checked"; the Bitcoin coverage scan prints the same output more than once; return since inception and the benchmark are still computed outside the script. Not in the build, so nothing on the site changes.

## 2026-12-05 — /stats/ HPO price line follows the trend colour

- The HPO price chart on `/stats/` was always green; it is now coral when the range's last point is below its first and green otherwise, the rule of the `/hpo/` chart, taken from the same first-to-last delta the card shows so line and figure agree (`StatsPage.tsx`).
- The other `/stats/` charts keep their fixed colours: they are not prices.

## 2026-12-04 — Compare pages and the footer's Compare column in every locale

- Both compare pages now exist in the ten other released locales (`/<locale>/compare/tonstakers/`, `/<locale>/compare/telegram-staking/`), with hreflang to all eleven and per-locale sitemap dates; `compare` is no longer an English-only namespace. Spec: `specs/compare-pages-locales.md`.
- The footer's Compare column (fees compared and the two pages) and the `/vs/` line linking both pages show in every locale; their strings moved to `site.json` and `vs.json`.
- Translations by one agent per locale following `src/i18n/GLOSSARY.md`, marked unreviewed; Alireza to check the Persian. Blog links stay English, and `/compare/telegram/` redirects in English only.
- The lead check (`tenths()`) stays on English number format: in other locales "16,9 %" or Persian digits do not parse, which hid every bold claim during the build check.
- Fixed: the method list on both pages left the getter name blank since launch (`item.method` for `item.getter`).
- Code review fixes: catalog links to `/blog/…` are no longer given a locale prefix (`make-t.ts`; the blog is English-only, so `/<locale>/blog/` was a 404); the compare pages' language switcher and banner now point at the same page in each locale; the news-source date is locale-formatted.
- The payback line now takes plural forms by the locale's rules (`Intl.PluralRules`, keys `payback_one`/`_other`, plus `_two`/`_few`/`_many` in Arabic, the pattern the Club countdown uses), so Arabic reads ١ يوم, يومين, ٣–١٠ أيام, ١١–٩٩ يومًا, ١٠٠ يوم. Every `_one` text takes `{days}`: in Russian and Ukrainian "one" also covers 21, 31, 101, and the gate requires the placeholder (Arabic `_one` excepted, see below).
- Arabic 1 day reads "يوم واحد" (Alireza): the i18n gate now lets a `_zero`, `_one` or `_two` form leave out a placeholder only in a locale where that form means exactly one number (Arabic and German `one`; not Russian, where `one` also covers 21 and 101); it may never add one, and every other key keeps exact placeholder parity.

## 2026-12-04 — Logos in place of protocol names on the compare pages

- The figure cards (a 56 px logo at the card's start, label and APY beside it), the table headers and the "how this is measured" lists on both compare pages show each protocol's logo instead of its name (`ProtocolLogo.astro`); the name stays as alt text and tooltip.
- The logos are the liquid tokens' own images from their token metadata, copied into `public/images/protocols/`: tsTON (Tonstakers) and stGram (Telegram); Hipo uses the site's two logo files.
- Footer (English): a new "Compare" column holds "Fees compared" (`/vs/`), "Hipo vs Tonstakers" and "Hipo vs Telegram staking"; other locales keep "Fees compared" under Docs until the heading is translated.
- Left as names: headings, sentences, and Telegram's "Pool" and "stGram" source lines. `/vs/` keeps names everywhere: logos were tried there and rolled back (Alireza).

## 2026-12-04 — Compare pages: search wording and links from the rest of the site

- Tonstakers page: title, H1 ("Tonstakers Staking vs Hipo"), opening line and description now say "Tonstakers staking", which the page lacked, so it can match that search.
- Both pages: the generic H2s ("The numbers", "Why move to Hipo", "What moving costs") name the protocol, e.g. "Tonstakers APY vs Hipo APY"; the shared heading keys are removed.
- Telegram page: the description and opening line mention Telegram's wallet and stGram, and the FAQ (and its FAQPage data) gets "What is stGram?".
- Links: the English footer links both pages; the English `/vs/` gets one line under its method box; three blog posts link the Tonstakers page. Until now no page linked them. Other locales show neither link, because the compare pages are English-only; translating the footer labels is left open.
- The Telegram H1 becomes "Telegram GRAM Staking vs Hipo", to match the Tonstakers one.
- Declined for now: a page-specific social image.

## 2026-12-03 — Compare pages: the opening line becomes a block below the figure cards

- The bold opening line moved below the two figure cards and split into parts, at Alireza's request: the question as a heading ("more profitable" in coral), the answer with both APYs, three fact tiles (the reward gap, the extra GRAM a year on 10,000 GRAM, hGRAM stays liquid) and a "Stake GRAM" button, on the coral wash of the closing section.
- Same rules as before: the block shows only on a lead of at least 1% with extra GRAM; otherwise one plain line.
- Declined: one-row tiles on phones (figure beside its line); tried and dropped, as it barely reduced the height.

## 2026-12-03 — Compare pages: Telegram's pool, bold opening line, /compare/telegram-staking/

- Telegram's pool identified as `EQCPzr5y…V8r3f`: its token "Telegram Staked Gram" (stGram) has its image on telegram.org; the page names the pool and token with Tonviewer links.
- The Telegram figure is now Tonviewer's "Estimated APY" for the pool (tonapi `staking/pool`), read at each build and labelled as an estimate with its date; the announced "about 16%" stays as a second row and is the fallback when the estimate cannot be read. The fee row reads the pool's governance fee from the contract (0% today).
- Declined: the measured figure since the pool's launch (about 4 days, about 17% a year): too short, by Alireza's decision. It is also why the estimate is labelled as forward-looking, not as what the pool has paid.
- Both pages open with a line built from the figures: bold "more profitable", the two APYs, the gap and the extra GRAM a year on 10,000 GRAM at today's rates. Shown only when Hipo leads in the rounded figures; otherwise a neutral line. The gap is a whole percent rounded down below 2x and "N times" rounded down to one decimal from 2x ("104% more" was declined as easy to misread); "up to" was dropped as the gap is measured, not a maximum.
- The Telegram page moved to `/compare/telegram-staking/`; `/compare/telegram/` is a noindex redirect stub, kept out of the sitemap. `llms.txt` updated.
- The gauge records Telegram's pool daily from its next deploy (gauge repo, same date), so a measured 30-day figure can exist from early January; switching the page to it is left open.
- Copy of both pages edited with the humanizer skill: bold labels on the cost items removed, page-describing leads shortened, "actually" and a staged contrast dropped; the bold opening line kept as Alireza asked.
- Spec: `specs/compare-pages-update-telegram-pool.md`. Code review: no confirmed failing case after one re-check (six display findings fixed). Not money-audited (no-go by Alireza).

## 2026-12-03 — Compare pages: Hipo vs Tonstakers and Hipo vs Telegram GRAM Staking

- New English-only pages `/compare/tonstakers/` and `/compare/telegram/` (`CompareRoute.astro`, `compare/Steps.astro`, catalog `en/compare.json`): the two APYs, why move to Hipo, what moving costs and when Hipo's higher APY earns it back, a step-by-step guide, common questions (FAQPage JSON-LD with `dateModified`), and a link to `/stake/`. Why: Telegram announced staking in its wallet on 2026-12-02, and stakers already moving elsewhere find Hipo by searching (the outreach experiment). Spec: `specs/compare-pages-tonstakers-telegram.md`.
- Figures come from the daily on-chain rates `/vs/` already uses: `measuredApy(id, days, toDay?)` and `latestRateDay(id)` in `lst.ts`, both protocols measured to the same day, the start day stepping back up to 7 days over a missing sample instead of failing the build. `growthSeries()` and `/vs/` are unchanged (its HTML byte-identical in all 11 locales, checked offline against `main`).
- Telegram has published no documents, so its "about 16%" is shown as announced on 2026-12-02, with the press sources, and its unstake part is text only under a note that checked steps will follow. The Telegram page compares a year at today's rate on both sides, with no 365-day row: the 365-day window still holds the months before April 2026, when staking on TON paid about 3% a year (Hipo 11.7% over 365 days against 16.6% over 30). The Tonstakers page keeps both windows, with a note that shows while the window holds those months.
- English only, as the blog: no `[locale]` twin, `localized={false}`, `compare` in `ENGLISH_ONLY_NAMESPACES` and `RESERVED_SEGMENTS`; `lastmod.mjs` now reads its `ENGLISH_ONLY` map at any depth. No header or footer link until translated. `llms.txt` points both protocols' questions to the pages.
- "Quarterly benchmark" on both pages links the Q3 benchmark post.
- Reviewed: team:code-reviewer, four faults fixed (a missing gauge sample failed the build; no sitemap date for two-segment English-only pages; the two protocols measured to different days; an FAQ answer claimed a payback without a lead), re-checked, one more fixed (no lead claim when a figure is missing); no confirmed failing case. Not money-audited (no-go by Alireza).
- Left open: screenshots of the Tonstakers and Hipo steps (`public/images/compare/<tonstakers|hipo>/step-N.webp`, shown when present) from Alireza's run with a real wallet; Telegram's checked steps and measured APY once its contract is known and 30 days of data exist; re-reading the Telegram sources weekly until then; one sentence linking `/compare/tonstakers/` in the blog posts `gram-staking-benchmark-q3-2026`, `why-hipo-apy-is-higher` and `what-is-liquid-staking`, written and held for the blog owner's review (they would be the pages' only internal links while English-only); a blog news post on Telegram's staking, proposed and not yet decided; translations.

## 2026-12-02 — HPO page: where the burned HPO came from, live

- Under the supply bar, a list splits the burned HPO by source: buy-and-burn (live, from the burner contract through the gauge), team tokens (45M, done 24 November 2026), Hipo Club Seasons 1–3 and the January 2025 ad revenue burn, each finished burn linked to its transactions on Tonviewer. Why: the page's burn copy was hand-written and had fallen behind; the parts are checked to add up to the live total, and the list hides rather than show parts that disagree with it.
- The scarcity cards lead with the buy-and-burn (live amount), say the team burn is complete, and the seasonal card says only that Seasons 1–3 burned 20% of unclaimed rewards and later seasons have had none so far, replacing a sentence about Season 4 claim windows that contradicted the Club docs. Five cards in three columns; "Held, not flipped" stays.
- Needs the gauge release that adds `hpo.market.burns` (gauge `specs/hpo-burn-breakdown.md`); until it is deployed the list stays hidden. The other locales follow the English review.
- Spec: `specs/hpo-burn-breakdown.md`. Left open: the optional docs paragraph on "Burned So Far".

## 2026-11-28 — Stake form: a lost wallet reply no longer leaves the confirm dialog spinning

- `Model.ts`: `send()` now also looks for its own queryId on chain every 5s while the wallet has not answered. A user's Keeper signed and broadcast an unstake but its bridge reply never arrived, so TonConnect's "Confirm the transaction" modal spun for good, our result dialog never opened, and after 5 minutes `guardSession` would have disconnected the wallet with "session expired". When the chain shows the transaction first, that counts as the reply: the modal is closed and `waitForCompletion` runs as for any reply. The transaction (messages, amounts, destination) and the `sendTransaction` call are unchanged; nothing is sent twice.
- It relies on one TonConnect UI 5.0.1 internal, to re-verify when `@tonconnect/ui` is bumped: the close button of the confirm modal (`[data-tc-actions-modal-container] [data-tc-icon-button]`, clicked to close it). Browser-tested against 5.0.1 on 2026-11-28 with a wallet that never replies: the modal closed and `sendTransaction` rejected with "Transaction was not sent". TonConnect's toasts render only inside its own connect button, which this site does not mount, so closing shows nothing. If the selector breaks, the cost is a modal that stays open.
- Left open: the connect-and-stake embedded path has no such watch, and neither does a request the wallet rejects but signs anyway (as before). Reviewed: team:code-reviewer on both lenses, no confirmed failing case. Money-audited, one run (go by Behrang): no finding with a loss scenario.

## 2026-11-28 — Stake form: the pending take through sdk 8.2.0

- `Model.ts`, `chain.ts`: `get_pending_take` is read with `@hipo-finance/sdk` 8.2.0's `Treasury.getPendingTake` (same parse, same block) instead of the site's own small reader, which is deleted; the sdk goes from 8.0.0 to 8.2.0, which adds only new methods and an optional argument the site does not use. A comment now says the Stats rate matches the unstake form's "Exchange rate" row. Checked live: the same pending take through the sdk method. Reviewed: team:code-reviewer, no confirmed failing case. Not money-audited (no-go by Behrang).

## 2026-11-28 — Stake form: the rate row says "Deposit price"

- `StakeUnstake.tsx` and its static mirror `shell/ShellStakeForm.astro`: on the stake tab the rate row is now labelled "Deposit price" (new key `app.stake.depositPrice`, in all 11 locales), since it shows the price a deposit pays, (C + P) / T; the unstake tab keeps "Exchange rate", C / T. The two numbers differ by about P / C (0.06% on 2026-11-28), and the old shared label left that difference unexplained.
- Translations use the glossary's deposit verb and rate words: ru "Курс при внесении", uk "Курс при внесенні", de "Einzahlungskurs", es "Precio de depósito", pt "Preço de depósito", fr "Prix de dépôt", tr "Yatırma fiyatı", id "Harga setoran", fa "قیمت واریز", ar "سعر الإيداع".
- Declined: a hint while the treasury refuses deposits (`deciding`, about 0–3 s per round). A wallet can sign a deposit up to 5 minutes after the page reads the treasury, so the hint could not predict the window.
- Reviewed: team:code-reviewer, no confirmed failing case. Not money-audited (no-go by Behrang).

## 2026-11-28 — Club: Community tab says rewards are live before Telegram is linked

- `CommunityTab.tsx`: without a Club session the tab showed "Community rewards are coming soon", though they are live. It now shows "Community rewards are live" with a line that asks the user to link the Telegram account they use in Hipo Chat (new keys `club.community.liveTitle`, `club.community.liveBody`). "Coming soon" stays for when the server reports the setting off.
- `seo.club.community.description`: "are live" in place of "are coming soon".
- All 11 locales. Left open: Persian's older strings use انجمن for "community" (the tab label, the page title), while the glossary says جامعه; the new strings follow the glossary.

## 2026-11-28 — Stake form: the deposit price after the treasury release

- `Model.ts`, `chain.ts`: since the treasury release of 2026-11-28 (code `e968bebe…`) a deposit of c nano-GRAM mints floor(c · total_tokens / (total_coins + pending_take)), where pending_take is the reward the rounds still owing will book. The stake tab now reads `get_pending_take` in the same block as `get_treasury_state`, quotes "you will receive" with that exact formula in bigint, and shows the deposit price (C + P) / T as its exchange rate. The unstake tab keeps C / T, so the two rates now differ by about P / C (0.06% on 2026-11-28). Checked on mainnet: 1 GRAM quotes 828,816,143 nano-hGRAM, the same as the first real deposit minted; the old quote said 829,298,080. The transaction sent is unchanged. `@hipo-finance/sdk` 8.1 has no wrapper for the getter yet, so `chain.ts` carries a small one; move to the sdk's when it has one. `club/mock.ts` fills `pendingTake` with 0 for the mock preview.
- Left open: the stake tab's rate row is still labelled "Exchange rate"; a "Deposit price" label needs a new string in every locale. The getter's `deciding` flag (deposits are refused for about 0–3 s once per round, and bounce) is read but not shown.
- Reviewed: team:code-reviewer, and money-audited twice (prove correct, make it lose money), at Behrang's word: no confirmed failing case.

## 2026-11-24 — Club: the wrap-up pause and the Seasons docs for every season

- `payments.ts`, `ClubModel.ts`: the `WRAPUP_PAUSE_FROM` gate (L + 23 h, Season 5's pass 2) is gone; the server's `wrapup_pending` alone pauses Upgrade, for any season. No change today: that time passed on 2026-11-01. The selftest now refuses an upgrade with `wrapup_pending` at the second before the old gate as well.
- `club.error.wrapup`: "Upgrades reopen once the wrap-up of the season that just ended is finished." in place of the Season 5 text, in all 11 locales. No season number: the site cannot always tell which season's wrap-up the server means.
- Docs `hipo-club.md` "Seasons": a lasting paragraph (seasons, the wrap-up, a break between seasons) in place of the Season 6 dates, in all 11 locales.
- Reviewed: team:code-reviewer (pay guard lens), one test gap fixed. Not a money-audit candidate (no behaviour change).

## 2026-11-24 — Pages deploy split into build and deploy jobs

- `.github/workflows/deploy.yml`: the one job is now `build` (build, upload the Pages artifact) and `deploy` (`needs: build`; deploy, then the render check). With both in one job, `deploy-pages` asked for the artifact right after the upload and often found none ("No artifacts named github-pages": 4 of 6 runs on 2026-11-24, the push of `8cf21b1` never went live). It is GitHub's own Pages template layout; a failed deploy job can be re-run alone. Checked first: `club.hipo.finance` is published by the separate `club-web` → `club-web-build` repos (their own Pages site, legacy branch build), with no trigger or concurrency group shared with this workflow, so it is not affected. Left: a wait step before the deploy, declined as only usually enough.

## 2026-11-24 — Club: season break card, held payments

- While the api's `season.paused` is true (a break between seasons, and after its start until the server releases), the Club page hides every tab and the season pill and shows one break card to everyone: "Season N has ended", the closed and start dates in local time with zone, a countdown (days, hours, under an hour, then "Season N+1 is starting"), and the stake and unstake line. From the start on the page re-reads the season every minute, so the tabs return without a reload. A member with withdrawable rewards sees the amount and Withdraw (the Rewards tab's own `withdraw()`).
- `held_payment` of `cluboverview` / `clubstatus`: in a break the card says the claim or upgrade payment was received and will be handled at the start; outside a break the Claim or Upgrade button is replaced by "Payment received on {date}. It is being handled." The pay guard (`payments.ts`) refuses while paused and while a payment is held; the api errors `season_break` and `payment_in_progress` show the paused and held sentences.
- A visitor with no Club session (logged out, no wallet) gets the season from the accountless `clubseason` message, which the socket sends on a connection that never sends `clubauth`; it also carries `prev_end`. The pay guard refuses only the held payment's own target, as the server does. Mocks: `?clubBreak=3d|1d|5h|30m|starting`, `?clubHeld=claim|upgrade`. Spec: `club-server/specs/season-break-pause.md`. English and all ten released locales are in; `check-i18n` passes.

## 2026-11-22 — Club: Link Telegram dialog says Hipo never sees your phone number

- A note under step 1 of the Link Telegram dialog (keys `club.modal.tg.phoneTitle` and `phoneNote`) says Telegram's login window may ask for a phone number, that the number goes to Telegram only, and that Hipo gets only the Telegram name and username. Why: some users thought Hipo was asking for their number and gave up on linking.
- Translated into all ten released locales after the English was approved.

## 2026-11-22 — Unstake: the "receive GRAM in" time skips an open round

- `unstakeBestRemain` now reads `stakeHeldUntil` from the lowest participation past `Open`, because under the treasury's soft close an open round's slot holds the auction close, which the page would have shown as a payout time. Display only; no amount or transaction changes. Spec: `contract/docs/specs/2026-11-17-soft-close-four-hours.md` (upgrade checklist item in `contract/scripts/upgrade_treasury.md`).

## 2026-11-21 — Club: withdrawal minimums read from the server (English only)

- The revenue withdrawal minimum (`gram_claim_min` of `/wallet-rewards`) and the claim minimum (`hpo_claim_min` of `/cluboverview`, replacing the unused `claim_min`) replace the hard-coded `REVENUE_MIN` and `CLAIM_MIN_NANO`; the withdraw button, the claim gate, the progress bar, "HPO left" and the English sentences follow them, because admins now set them.
- An absent or invalid value falls back to 10 GRAM / 100 HPO and the buttons stay on, so the page survives a server rollback; the server gates both actions anyway.
- Fees unchanged: `REVENUE_FEE`, `CLAIM_FEE_NANO` and the 1 GRAM claim transaction. English docs say "currently" and that the Club shows the minimum in force. Other locales wait for approval of the English. Spec: `club-server/specs/configurable-withdrawal-minimums.md`.

## 2026-11-18 — Club: Community rows on Rewards, team preview (English only)

- Rewards history lists each credited Community week (payment Thursday, HPO) with a new "Community" filter; the pill shows while Community pay is on or a row exists. The tab loads the Community data itself.
- Community tab: a team member (`estimate.team`) sees the colourful Points card and the HPO "so far" line with the would-be figures in grey, plus a preview note; muted, new and voided members look as before. Spec: club-server `specs/club-community-team-preview.md`. Mock: `?clubCommunity=team` and `muted`.
- Other locales not translated yet (waiting for approval of the English).

## 2026-11-17 — Docs menu scrolls with the page

- On wide screens the docs menu is no longer pinned in its own scrolling box: it scrolls with the article, so the page has one scroll bar. The phone "Contents" menu is unchanged, and the right-hand "On this page" column stays pinned (not asked to change).

## 2026-11-17 — Docs menu: section titles stand apart from their items

- In the docs menu, section titles are 13px (was 12px) in the main text colour (was the faint grey), and their items sit twice as far in from the left, so each group reads as one block; nothing else in the menu changed.

## 2026-11-17 — Club: Community pay shown (spec B), in all locales

- The Community tab shows each final week's share of the pool, the HPO it paid and a _Credited_ state; the Rewards tab adds community HPO to the totals and to "Earned this season". Follows club-server `specs/club-community-pay.md` (spec B).
- The Hipo Club docs page gains "How points become HPO": the weekly pool split by points, at most 10% to one member, a cap per point, credited on Thursday and claimed with boosted HPO.
- Pushed while the server setting `club:setting:community` stays `points`, so no community HPO is paid yet; the new fields stay empty until the team switches it to `pay`.

## 2026-11-17 — A landing layout for the docs home

- `/docs/` in all 11 locales is now a landing page: a hero (title, the existing intro paragraph, "How Hipo Works" and "Open app" buttons, the video beside them from 1024 px) and the five link lists as cards with each link's summary on its own line, 3 / 2 / 1 across; "Still have a question?" closes the page as a strip. Spec: [`specs/docs-home-landing.md`](specs/docs-home-landing.md).
- Built from the existing Markdown: Starlight's splash page (no menu column on the docs home), our `Hero.astro` override with buttons from existing strings, and `src/i18n/rehype-docs-home-cards.mjs`, which wraps each section into a card and fails the build on a docs home of another shape. No new words to translate; the intro and video moved into each page's `hero` frontmatter.
- Removed from the docs home: the marketing banner image, the "Just here to act?" box (its /unstake/ and /stats/ links; the header and the Open app button cover the rest), and the "Next" link at its foot.
- The Ukrainian "Documentation" string is "Документація" now (was "Уся документація", "All documentation"), in the docs bar and the footer link.

## 2026-11-17 — The docs wear the site's header and footer

- Docs pages now render the site's banner, header and footer (phone tab bar included) through a `PageFrame.astro` override, so the docs no longer look like another site. Spec: [`specs/docs-site-chrome.md`](specs/docs-site-chrome.md).
- Starlight's own bar became a docs bar: a Documentation link, the search field, and on phones a "Contents" button. The menu sits inside the content column, FAQ-style, and the GitBook emoji are gone from the sidebar labels in all locales.
- "On this page" is a sticky column from 1152 px (Starlight's breakpoint) and a sticky dropdown below it.
- The page title uses the display face (closes the 2026-11 "Left open: the docs page title stays in the body face"), hairlines are gone, links look like the blog's, and asides use the site's status tones.
- `tokens.css` was split out of `global.css`; `docs.css` imports it with Tailwind's theme and utilities (no preflight) and maps Starlight's variables to the site tokens, so it has no hand-copied palette. The status tone tokens moved from `app.css` to `tokens.css` because docs asides use them.
- `localeOf()` falls back to Starlight's route locale on docs routes.
- Removed: the docs' own header links and language select (the site's switcher replaces them), the "Verify · Fees compared" line (the site footer has both), and the `hipo.header.*` strings.
- New string `hipo.docs.contents` (the phone "Contents" button), translated into the ten other locales after the English review.
- Left open: Starlight's site title and logo options, now unused visually and kept in the config. (The landing layout for `/docs/` followed the same day.)

## 2026-11-16 — Less chrome: no footer links on app pages, Mini App header scrolls, no title above the amount

- The row of links under the app pages (Stake, Unstake, Club, Stats, DeFi, Docs) is removed: the same pages are in the header menu and the bottom tabs. Each still has a plain link a crawler can follow without the app (the shell's bottom tabs, the Stake/Unstake toggle, the site footer's DeFi and Documentation), so search loses nothing. Its eight strings are removed from all 11 locales, with `site.app.loading`, unused since the static shell replaced the spinner.
- In the Mini App the header (title, rates, wallet pill) is now the first row of the scroller, so it scrolls away with the page and leaves the room to the content; the tab row stays fixed at the bottom. Telegram's own bar stays above it.
- The "Stake" / "Unstake" title above the amount field is removed, on the website and in the Mini App, and in the static first-paint copy: the toggle and the button below already say it, and on the website the page title too (the Mini App has no page title; its header title scrolls away with the header). The field's name for screen readers was its placeholder before and still is.
- Checked headless at 390 and 1280px, en and fa: no shift between the shell and the loaded form on `/stake/` and `/unstake/`, no horizontal scroll, the Mini App header leaves the screen on Stats and HPO with the tabs still at the bottom, and the wallet menu still opens on top. Not money-audited (no-go by Behrang): the one change in `StakeUnstake.tsx` is that title.

## 2026-11-15 — No second header when moving to HPO; home and HPO start higher

- Moving between app pages showed a second header under the real one for about half a second, most visibly into `/hpo/`. The incoming page's static shell header was removed only on `astro:page-load`, which waits for that page's scripts, so the view transition's cross-fade had already captured it. `App.tsx` now removes the shell on `astro:after-swap` too, before the capture. Checked with a frame-by-frame headless recording of `/stake/` → `/hpo/` before (two headers at 875ms) and after (one header in every frame), website and Mini App.
- The home and HPO heroes had 48–64px of top padding (126px from header to title on a phone at home, 135px on desktop at HPO), where `/stake/` starts 20px under the header. Both heroes now start 20px under the header on phones, 32px from 640px (HPO) or 768px (home, its own padding breakpoint), and HPO 40px on desktop; the bottom spacing is unchanged. In the Mini App's HPO tab the hero now starts 20px under the compact header.
- Copy address on the wallet menu was confirmed on Telegram Desktop and Android by Behrang.

## 2026-11-15 — App header: one row on phones; the wallet pill opens a menu

- Below 640px the app header is one row, logo · language · wallet pill (or a short "Connect") · menu, 68px tall instead of about 144px, so each app page starts about 76px higher; the Mini App's compact header prompted it. To fit, the "Hipo" word beside the logo is hidden there, the side padding is 16px (as in the Mini App) and the gaps are tighter, and below 360px the language shows its globe without the two-letter code. From 640px the header is as before; the landing header keeps its wordmark, since that is where new visitors arrive.
- Moving the language switcher into the hamburger menu was built first and dropped: it reversed the approved Amendment 1 of `specs/language-switcher-rollout.md` (foreign-language visitors don't find a switcher inside a menu), and phones would have had no switcher at all until the app loaded. Behrang chose to keep the globe in the bar.
- The connected pill shows only the short address and opens a small menu, Copy address (the full UQ… form) and Disconnect, on the website and in the Mini App. A tap on your own address used to disconnect at once; now it takes two taps, and the pill is narrower. Behrang chose the menu over an address-plus-logout-icon pill.
- "Connect wallet" is the short "Connect" on phones, the Mini App's existing label, because "Connecter le portefeuille" did not fit one row at 360px. The static first-paint shell (`ShellHeader.astro`) mirrors all of this; three new strings in all 11 locales, two unused ones removed.
- Checked in a headless browser, all 11 locales at 320, 359, 360 and 390px plus en at 640 and 1024px, website and Mini App, with a faked connected wallet: every control inside the row, the same header geometry in the shell and the loaded app, no horizontal scroll with the menu open, the full address on the clipboard, and a menu reopened right after a copy stays open (a review finding, fixed). Not money-audited (no-go by Behrang): the one `Model.ts` change is a display getter for that address.

## 2026-11-15 — Club Friends: the table fits a phone

- The Friends table was wider than the card on phones (a fixed 380px minimum and four columns), so it scrolled sideways. Below 640px it now has three columns: the green "Earning" goes under the friend's name, the member's 1% goes in muted text under the friend's amount (the header stacks "Their boosted HPO" over "Your 1%"), the name truncates, and the side padding is tighter. From 640px the four columns are as before.
- Checked in mock mode with a worst-case row (1,234,567.89 and 12,345.67) at 320, 360, 390 and 640px, in en, de, fr, ru, uk, ar and fa, dark and light: no scroll inside the table and none on the page. No string changed.

## 2026-11-15 — Unstake: a check badge on the chosen option; the options are buttons

- The chosen Full / Instant card gets a small coral badge with a dark check on its top corner (the other corner in Arabic and Persian), over the border so it takes no room from the title. Since the in-row check mark left this morning the choice was shown by the border's colour alone, which a review flagged against WCAG 1.4.1; Behrang chose the badge over a filled card or one segmented control.
- The two cards are now buttons with `aria-pressed`, like the Stake / Unstake toggle: a keyboard reaches them (Tab, then Enter or Space) and a screen reader says which is chosen; before they were plain clickable boxes. The static first-paint copy draws the same badge with plain boxes, not buttons, since nothing in it works before the app loads, like its Max and submit (`ShellStakeForm.astro`; `ShellIcon` gains the check and a stroke-width).
- Checked in a headless browser: all 11 locales at 360 and 390px, website and Mini App, the badge visible and not covered, icons full size, titles inside their cards, no horizontal scroll; Enter and Space switch the option and the button does not move; no shift when the app loads. The check is 7.0:1 on the badge; the badge's coral is 6–7:1 against the cards in the dark scheme but 2.1–2.5:1 in the light one, so in light it is the dark check that carries the mark.

## 2026-11-15 — Club Overview: wallet ranks in the Balances card

- Each balance group (hGRAM, HPO) ends with a rank row, "#139 of 23,194 holders", and the subtitle adds "ranks among all holders", as in the wireframe. The row is left out when the wallet isn't ranked; with no holder count it shows "#139".
- Needs the club-server side (`hton_rank`, `hton_holders`, `hpo_rank`, `hpo_holders` on `split` of `cluboverview`); until then the rows don't appear.
- In all eleven locales. Spec: `specs/club-balances-wallet-ranks.md`.

## 2026-11-15 — Club Friends: a Status column and the "Has earned" filter

- The Friends table gets a Status column (green "Earning" for a friend who earned the member HPO in the last round); the "Earning" filter is now labelled "Has earned", and the filters show counts ("Has earned · N", "Not staking yet · N"). The filter is sent as `has_earned` (it was `earning`), so club-server must deploy first: the live server only knows `earning`.
- Needs the club-server side (`earning_last_round`, `has_earned_count`, `not_staking_count` on `clubfriends`); against an older server the Status cells are empty and the labels show no count.
- In all eleven locales; the translations were approved by Alireza (Persian filter label «کسب کرده» by his choice). Spec: `specs/club-friends-status-has-earned.md`.

## 2026-11-15 — Unstake: the option text under the two options

- The Full and Instant cards on the unstake form show only their icon and title; the chosen option's two lines follow under the pair as one line ("Wait until round ends · Maximum rewards"). Asked by Behrang: on a phone each card wrapped its two lines into three or four, so the page was taller than it needed to be. The cards drop from about 125px to 56px. Both texts share one grid cell and the other is only invisible, so the line is as tall as the longer of the two and switching options never moves the button (a point from the code review: in ru, uk, id and pt one text wraps and the other does not; checked, the button stays put in en, ru, pt, uk, id and the Mini App). Website and Mini App, since the form is one; the static first-paint copy (`ShellStakeForm.astro`) matches, so nothing moves when the app loads. No new text.
- The check mark in the chosen card is gone: the coral border marks the choice, as on the Stake / Unstake toggle, and the room it took squeezed the icon out of six titles at phone widths (de "Vollständig", fr "Instantané", es "Instantáneo", pt "Completo" and "Instantâneo", ru "Мгновенный", uk "Миттєвий"), as it had before this change too. The icon no longer shrinks, and the card's content is centred; a title that still does not fit beside the icon wraps under it, so those cards are 75px tall instead of 55px. Checked in all 11 locales at 360 and 390px, website and Mini App: every icon at full size, every title inside its card, no horizontal scroll.

## 2026-11-15 — Mini App: the tab row stays on screen after the chat link

- Reported by Behrang on Android: after the Hipo chat link minimized the Mini App, reopening it showed the page, then about a second later the bottom tab row was gone; minimizing and reopening by hand put it back, every time. The shell is the larger of Telegram's stable and current viewport heights (since the blank-screen fix earlier today), so a reported height taller than the window pushed the tab row, the shell's last row, off the bottom.
- Fix: the shell is capped at the real window, `min(…, 100dvh)` on `.tma-shell` in `app.css`, behind `@supports (height: 100dvh)` over a base rule without `dvh`, because a webview without `dvh` (Android WebView before Chrome 108, iOS before 15.4) would otherwise lose the whole height rule (a point from the code review). On Android the window shrinks with the keyboard, so the shell still fits above it. The half-second viewport request after a reopen stays: without it, a reopen that brings no new height would leave the screen blank again.
- Checked in a headless browser posing as Android Telegram 8.0: a stable 812px report in a 760px window keeps the shell at 760 with the tab row visible; minimize and reopen still restore the full height and the request is still sent. Which report the phone actually gets after the chat link is unconfirmed (no device event log); the cap holds whatever it is. Website pages are unchanged.

## 2026-11-15 — Mini App: the stake button back in the form

- The Mini App's Stake tab drops the button bar pinned above the tab row; the button is back in the form card under the field, as on the website. From Behrang's phone check: the bar hid the focused field behind it when the browser scrolled the field into view, its top and bottom margins differed, the loading indicator and the error bar sat over it, and the links at the end of the page were crowded against it. The Mini App form gets the website's bottom padding back.
- On first load the button is in view at 390×760 on both tabs, with and without a wallet, and at 360×640 except Unstake with a wallet connected, where the balances panel pushes it about 80px below the fold. Checked in the `?tma=1` preview with an injected wallet state; the website's form is unchanged (screenshots differ only in the loading spinner).
- Not done: scrolling the field to the middle on focus, which the bar made necessary; with the button under the field, the browser's own scroll-into-view is left as it is. [Spec](specs/mini-app-stake-form-unified.md), amended.

## 2026-11-15 — Mini App: blank screen after a minimize; the questions line back under the form

- Reported by Behrang on Android: after the Mini App was minimized, by hand or by tapping the Hipo chat link (Telegram minimizes it to open a chat), reopening it showed the header and a blank screen, while the loading spinner kept appearing. The shell's height was Telegram's "stable" viewport height alone; Telegram reports the minimized bar's height as stable and sends no new stable height on restore, so the shell stayed bar-sized. The spinner is drawn outside the shell, hence still visible.
- Fix: the shell is now the larger of the stable and the current viewport height (`.tma-shell` in `app.css`), so it follows the restore; while the keyboard is open the current height is the smaller one, so typing behaves as before. On Bot API 8.0+ the app also asks Telegram for the viewport again 500ms after it is reopened (`activated`, `web_app_request_viewport` in `tma/telegram.ts`), for a client that sends nothing on restore; the delay is so the reply, which Telegram's script takes as stable, is not measured mid-animation (a point from the code review, unconfirmed on a device).
- Checked in a headless browser posing as Android Telegram 8.0 with simulated events (minimize to 56px, restore with only an unstable height: back to full height; keyboard: unchanged); not yet on a real phone.
- The Stake tab's "Questions? Ask on Telegram" line leaves the pinned bar and is back under the form card, at Behrang's request; the bar holds the button alone. The website's form is unchanged.

## 2026-11-15 — Mini App: the Stake tab is the website's stake form

- The Telegram Mini App's Stake tab now shows the website's stake form instead of its own two-card form, so it gains what only the website had: the balances panel with "Staking starts in …" and "Unstaking in …" (asked for by users; the Mini App had no screen showing a pending unstake), the transaction cost, "Swap on exchange", and the Docs, FAQ, Audits and explorer links. [Spec](specs/mini-app-stake-form-unified.md).
- Mini App adjustments, under `model.isTelegram`: no title (the Mini App header carries it), the button and the questions line in a bar pinned above the tab row (kept at Behrang's request), `px-4` sides. The website's form is unchanged (before/after screenshots at 390 and 1280px differ only in the loading spinner).
- `tma/TmaStakeUnstake.tsx` is deleted, so the send checks exist once; its five texts (`app.tma.youStake`, `youReceive`, `youUnstake`, `balance`, `questions`) left all 11 catalogs. No new text.
- The Mini App's DeFi link on the Stake screen is removed, at Behrang's request; the Mini App now has no way to the DeFi page (it left the tab row for HPO on 2026-11-14). The website form never had one.
- Declined: the three statistics tiles under the website's form stay out of the Mini App (the header shows the APY and Stats is a tab). Lost on purpose: the swap-screen look and the balance inside the amount card. Left open: a check on a real phone in Telegram, including the keyboard.

## 2026-11-15 — Mini App: the Main App's dead links come from its address; /app/ keeps Telegram mode

- Found with Behrang: the Mini App opened from Telegram's search results or the bot's profile ("Open", the Main App) had dead links and a white header on Android and Desktop, while the one opened from the bot's menu button worked. The page sent the same `web_app_open_link` request in both (checked in Telegram Desktop's inspector). The cause is the Main App URL in BotFather, `https://club.hipo.finance/`: that old Club address forwards to `https://hipo.finance/club/`, and Telegram drops every message from a page whose origin differs from the one it launched (Telegram Desktop logs "bad webapp origin"), so the links, the header colour and the other calls are ignored. The menu button opens hipo.finance directly. The fix is in BotFather, outside this repo: the Main App URL becomes `https://hipo.finance/club/`, and the `join` Mini App behind invite links needs the same check.
- Also shipped while looking: the legacy `/app/` page, which redirects to `/stake/` (or `/stats/`, `/club/`, `/unstake/` for old `#/page=…` links), now carries Telegram's launch parameters (`#tgWebApp…`) along instead of dropping them, so a Mini App launched at `/app/` stays in Mini App mode. It was not the cause above. Checked in a headless browser posing as Telegram; old links without Telegram land on the right page as before.

## 2026-11-15 — Mini App: links to other sites open; the homepage stays static

- In the Telegram Mini App every link to another site or to the docs now opens in Telegram's browser, and every t.me link in Telegram itself, on all screens: the stake form, DeFi's services, Stats' sources, the Club and the HPO tab. Before, only the HPO tab did this; elsewhere the links were plain new-tab links, which Telegram's webview ignores for any address but t.me, so only the Hipo chat link worked (reported by Behrang). Links to app pages still change page in place, and TonConnect's wallet window keeps its own links.
- The call to Telegram now happens within the tap itself; it used to wait for the SDK module first, after the tap had ended. Checked in a headless browser posing as Telegram (27 links on four screens, each one request with the right address and no page change) and in the `?tma=1` preview (a new tab each); a check in real Telegram is still to come.
- Phase 4 of [one header across the site](specs/one-header-across-site.md) is declined by Behrang: the homepage stays a static page. In 15 interleaved Lighthouse runs on mobile, the homepage as an app page was slower either way: with the app started after the fonts, median LCP 927 → 1183 ms; with the app started at once, the median held (924 → 930 ms) but slow runs went from 1 to 3 in 15, worst score 92 → 74. The cost is the app's scripts in the page (about 5 KB gzipped). The deferred app start was dropped too (entry below).

## 2026-11-15 — App pages: one stylesheet

- The app pages (Stake, Unstake, Rewards, Club, Stats, DeFi, HPO) load one stylesheet instead of two: `app.css` now imports `global.css` and adds only the app's own tokens and rules, so Tailwind compiles once and nothing is repeated. 14.7 KB gzipped in one file instead of 25.8 KB in two. Computed styles of every element were the same before and after on eight app pages at 390 and 1440 px, light and dark, with and without JavaScript; the homepage, FAQ and blog keep the same `global.css` file.
- Dropped: starting the app on /hpo/ only after the hero's fonts have painted. Over 22 interleaved Lighthouse runs it made /hpo/ slower, not faster (15-run median LCP 1190 → 2000 ms, runs with LCP above 2 s 2 → 6 in 15) and opened Connect about 60 ms later; see the entry above.

## 2026-11-15 — Stake form: less space above it on phones, equal tabs

- On phones the stake form's heading block is tighter: 20px top padding instead of 40, a 26px heading instead of 30, a 14px subtitle instead of 16, and 20px instead of 28 under the heading and under the tabs. The amount field moves up 48px on Stake and 72px on Unstake at 390px width, so more of the form shows without scrolling. Asked by Behrang. Desktop (640px and wider) is unchanged.
- The Stake and Unstake tab pills are now the same width, set by the longer label, in every locale (they were 71 and 88px on phones in English).
- The static shell that paints before the app loads carries the same classes, so the page does not jump. The Mini App's stake screen is separate and unchanged.
- Behrang kept the plain language selector of the entry below for the app header.

## 2026-11-15 — App header: language selector without the pill

- The language selector in the app header (Stake, Club, Stats, DeFi, HPO and the static shell) loses its bordered pill background and is plain text with the globe and the arrow, like the site header's on the homepage, FAQ and blog. Asked by Behrang, to see how it looks before deciding which style both headers use. Text colour, size and the 44px tap height are unchanged; the Mini App has no language selector.

## 2026-11-14 — Mini App: HPO tab in place of DeFi

- The Telegram Mini App's tab row is now Stake, Club, Stats, HPO, the same four items as the website's menu. The HPO tab shows the website's own /hpo/ page inside the app's scroller: the page's content is moved in when the tab opens and dropped before each page switch, so nothing is copied or translated twice and the live price keeps updating. [Spec](specs/mini-app-hpo-tab.md), phase 3 of [one header across the site](specs/one-header-across-site.md).
- Adjusted for Telegram: the two YouTube videos are removed, not just hidden (a hidden iframe still downloads; the website keeps them), links to other sites and to pages without the app (the docs) open outside the Mini App, since those have no tabs and no way back, the footer stays hidden, and an English HPO page shown under a Telegram language is swapped for that language's page once no page switch is under way, so text and numbers agree and a tap made during the launch is not lost.
- DeFi is a small link under the rates on the Stake screen, with the existing label; no tab is lit on the DeFi page.
- Left open: Behrang's phone check.
- Declined: a compact HPO screen written for the Mini App (the chart rewritten in React and new text in 11 languages), and letting the document scroll on HPO only, which brings back Telegram's pull-to-close.

## 2026-11-14 — Homepage as an app page: measured, not shipped

- Phase 4 of [one header across the site](specs/one-header-across-site.md) was built and measured with Lighthouse (mobile, 7 alternated runs each, gzip): the score stays 100, but the hero's LCP rises from 928 to 1077 ms (median) and reached ~2.6 s in 2 of 7 runs, mostly from the app's second render-blocking stylesheet. That fails the agreed rule, so it is kept in `git stash`, not in `main`, for Behrang to decide; the numbers are in the spec.
- Kept from that work: a direct load of /hpo/ no longer draws one frame of the stake form before its content (the Model now reads the page from the URL when it is created), and Ctrl/Cmd-click or middle-click on an app header link opens a new tab again instead of navigating in place.

## 2026-11-14 — Footer as wide as the header and content

- The site footer (every page that has it, app pages included) is now 1280px wide with 48px side padding, the same as the header and the content column, instead of 1120px with 40px; its content starts under the logo. Asked by Behrang.

## 2026-11-14 — Fewer chain reads on DeFi, Rewards and Club

- The app's block poller no longer reads the chain on /defi/ (a page of links; like /hpo/) and reads every 5 minutes instead of every 10 s on /rewards/ and /club/, which show the hGRAM balance and the rate but nothing that moves by the second. Each still reads once on arrival and on a wallet connect. The stake form stays at 10 s, Stats at 5 minutes. Asked by Behrang.
- Fixed with it (found in the review, older than this change): Rewards and Club stopped reading for good once the browser tab had been hidden and shown again, and a page opened in a background tab stopped following page changes; both now resume.
- Declined: dropping Connect wallet from the DeFi page's header. The header stays the same on every page, which is the point of [one header across the site](specs/one-header-across-site.md), and a connected wallet keeps its address there.

## 2026-11-14 — Stats HPO chart ends at the live price, as on /hpo/

- The Stats page's HPO price chart now ends at the gauge's live HPO price, the same point the /hpo/ chart and both price cards end at. It used to end at the last Prometheus grid point, up to one step old (2 h on the 1M range), so the two charts disagreed on the latest price. GRAM/hGRAM and the other Stats charts still end at the grid; they have no live figure from the same source.
- Fixed with it: the Stats charts' 5-minute refresh got the 5-minute client cache back and never moved while the page stayed open; it now bypasses the cache.

## 2026-11-14 — HPO is an app page: no reload between the four main items

- /hpo/ now shows the app header with Connect/Disconnect and the connected address, and Stake, Club, Stats and HPO switch in place without a reload. The HPO content, URL, title and search tags are unchanged, and the footer keeps its call to action.
- The island renders only the header on /hpo/; the HPO scripts start and stop on page swaps; no blockchain code loads on /hpo/ without a wallet session; Model reads the route on after-swap so the previous page's body never shows above HPO.
- Found in the code review and fixed: the block poller kept reading the chain every 10 s on /hpo/ once the chain code was loaded (it now stops there; DeFi, Rewards and Club still poll as before, left alone), the link-copy icon on /hpo/ moved the page and added a history entry under the router (`data-astro-reload` on it), and going Back to a `/hpo/#question` entry jumped to the question instead of the reader's place (the reveal now skips back/forward, and runs one frame late so the app's static header shell is gone).
- Not money-audited (no-go by Behrang): the review script ranked it tier 3 because `Model.ts` is on the money map; the diff touches routing, the chain-load condition and the block poller, not amounts, fees or destinations.
- Cost: HPO now loads the app's eager script (~52 KB compressed). On phones the content starts about 60px lower because Connect wallet has its own row, as on Stake. HpoLayout is removed.
- Left open: phase 3 (Mini App HPO tab; until then /hpo/ opened by hand inside Telegram shows the stake page) and phase 4 (homepage, after a page-speed measurement). [Spec](specs/one-header-across-site.md), phase 2.

## 2026-11-14 — App header as wide as the site header

- The app header (Stake, Club, Stats, DeFi and the static shell) is now 1280px wide with 48px side padding, the same as the site header on the homepage, HPO, FAQ and blog, so the logo no longer jumps left when switching to an app page; its inner width (1184px) now matches the content column of every page. [Spec](specs/one-header-across-site.md), phase 1.
- Undoes the 1440px / 40px header from the Club wireframe work (2026-11-08); the content width from that work is unchanged.
- Left open: phase 2 (HPO as an app page, no reload between the four main items), phase 3 (Mini App HPO tab) and phase 4 (homepage, after a page-speed measurement) are in the spec, not yet approved. The footer stays narrower (1120px) and was not touched.

## 2026-11-14 — Gas prepayment 0.1 → 0.03 GRAM: parked

- Proposed lowering the GRAM attached to each stake and unstake from 0.1 to 0.03 (users pay the same; the excess is refunded). Parked by Behrang after the spec's money audit: a Full unstake bill the treasury cannot pay is moved to the next round at the user's expense, so 0.03 would let a bill survive ~8 such moves instead of ~34 before its hGRAM is destroyed. The safe remainder (0.03 for stakes and Instant unstakes only) was judged not worth an SDK release, 11 locales and two audits. Findings and measurements kept in the [spec](specs/gas-prepayment-003.md).
- Left open, for the contract: the same loss exists at 0.1 for a bill postponed ~35 rounds in a row, and `MinGas.spec.ts` misses it because it funds the burn with `retry_burn_all` instead of `burn_all_fee`.

## 2026-11-14 — Stake and unstake: "Transaction cost" from measured costs

- The line under the stake and unstake forms said 0.015 GRAM to stake and 0.042 GRAM to unstake, 6–12× what people pay. It now says 0.004 and 0.008, measured on mainnet over 2026-11-09…14 (the 0.1 GRAM prepayment minus what comes back, plus the wallet's own fees): stake median 0.0025 GRAM (n=120), Instant unstake 0.0035 (n=30), Full unstake 0.0073 including its later payout (n=24); rounded up past the 90th percentile (stake p90 0.0032, Full p90 0.0077) so the page rarely shows less than people pay.
- One unstake figure for both options, the larger (Full), as Behrang chose; a per-option figure was declined to keep the line simple.
- Display only: the prepayment actually attached (the SDK's 0.1 GRAM `feeStake`/`feeUnstake`) is unchanged. Left open: the "Fees & Gas" docs page still says about a hundredth of a GRAM is spent; the real figure is a few thousandths.

## 2026-11-14 — Unstake: the amount is typed in GRAM

- The unstake field (desktop, Mini App and the static shell) now asks for the GRAM to get back, like the stake field; people found guessing an hGRAM figure until "You will receive" showed the GRAM they wanted too fiddly. The app converts it to hGRAM at the treasury rate, rounded down like the treasury's own payout, and shows the exact hGRAM sent under the field ("You will unstake"; the Mini App's two cards swap to "You receive" / "You unstake"). [Spec](specs/unstake-amount-in-gram.md).
- Max remembers the exact hGRAM balance and sends that, because converting the GRAM it shows back to hGRAM leaves 1 nano-hGRAM behind, and after a rate move can ask for more than the wallet holds, which refuses the whole unstake. Changing the number, the tab or the wallet forgets it.
- "Max Instant" and the Mini App's balance line are now in GRAM, rounded down to the two decimals shown so typing them back never trips an alert; the swap link still gets the hGRAM amount; the multisig order still carries hGRAM. Key `app.model.maxInstant` became `app.model.maxInstantGram`, `app.stake.youWillUnstake` is new, and the unstake help card, the "How do I unstake my GRAM?" FAQ answer (also in the FAQPage JSON-LD) and the Unstaking docs page say to enter GRAM, in all 11 locales.
- The spec and the diff were money-audited (2026-11-14), the spec audit's five notes folded in before the build; checked in a browser against live mainnet reads with a real holder's address loaded read-only.
- Left as is: the `unstake_confirmed` analytics event keeps reporting the hGRAM amount as `amount_gram`, so the funnel series does not change unit mid-way. The Unstaking tutorial's screenshot (`tutorials-unstaking-1.png`, already the old design) still shows hGRAM in the field. Not touched: `formatAsciiNano` rounds the multisig stake transfer amount to 2 decimals (spec audit, outside this change).

## 2026-11-14 — Homepage hero pill: two lines on phones

- The "Yearly rewards · Staking fee" pill above the homepage title was a flex row, so each piece of the sentence became its own column and phones broke it into four ragged columns ("Yearly / rewards | 16.43% | · Staking / fee | 0%"), worse in Russian and German.
- Now the catalog sentence is split at its " · " into two no-wrap items in `Landing.astro`: below `sm` they stack as two lines and the pill hugs the longer one; from `sm` up they sit on one row with the "·" drawn between them. No catalog changed; all 11 already use " · ".
- Declined: letting the row wrap only when it runs out of room, because a wrapped flex row keeps its full width and leaves a blank strip in the pill.

## 2026-11-14 — Site menu: Stake, Club, Stats, HPO; DeFi to the ☰ menu

- The main menu (desktop top bar and the phone tab bar, on every page) is now Stake, Club, Stats and HPO. DeFi, a page of links to other services, moves to the ☰ menu above Docs, FAQ and Blog, and to the footer's Docs column; asked by Behrang, leaving room for a fifth item (Jackpot) later.
- The footer's Docs column drops "About HPO" and "Stats", which are main menu items on every site page, and links DeFi in their place; their two catalog keys are removed in all locales.
- The footer's language dropdown is gone: the header has one on every page. Its script, which the app pages relied on to remember a language picked before the island loads and to close the island's panel on an outside click, moved to `LanguageSwitcherScript.astro`, which `AppLayout` renders directly.
- "Join Hipo Club" on the home page, and the "replaced by Hipo Club" link in the two Hipo Gang docs pages (all locales), open the Club page `/club/` instead of the Telegram bot. Links that are about the bot or the Mini App themselves, and the 2nd-anniversary blog post, still point at the bot.
- Declined: an HPO link in the docs header. The docs never had one in their footer either, and in ru and uk it pushes the header's language selector further off the edge at 800–900px.
- HPO is back in the phone tab bar: the 2026-11-08 change had taken it out to mirror the Mini App, against the approved five-tab design ([spec](specs/site-nav-five-items.md)).
- The Telegram Mini App keeps its own tabs (Stake, Club, Stats, DeFi) for now; how it gets an HPO screen is left open. No new catalog keys.

## 2026-11-10 — Club Rewards: "Earned on" and the next round in the GRAM table; "Expected per year" card

- The "GRAM earned per round" table has three columns: Round, Earned on (the hGRAM each round counted, from the server's new `hton` field; "—" for rounds recorded before it was kept, so about eight days of dashes) and GRAM. Item 1c of the wireframe.
- A first row shows the round now running: a clock, "Next round · ends in ~6h 12m (Nov 10, 18:40 UTC)" counting down to the treasury's next stake release (`Model.nextRewardAt`), the hGRAM the next reward counts (the HPO card's figure, wallet + LP with fresh LP only, as Alireza chose; a wallet outside the Club, its own hGRAM) and "≈ +x" GRAM in grey: that hGRAM times the last round's rate rise. Hidden with no wallet, an unknown time, or once the time is over a minute past.
- The table's first header reads "Round" (new key `colRoundGram`); the HPO table keeps "Round ended". On phones the next-round label takes its own full-width line above its figures.
- The mock preview has a counting-down next round and per-round hGRAM, three rounds without it.
- The third Base staking card is now "Expected per year": "≈ x GRAM", the "Your hGRAM" card's GRAM value (wallet + LP) × today's APY (last 2 rounds), plain, not compounded, so it matches the APY its line names: "At the current 17.49% APY · changes every round · Stats". The "Staking APY" title and "Last 2 rounds" line are removed. Asked by Alireza on 2026-11-10 with the table.
- Translated into the 10 other locales (Persian included) after Alireza approved the English.
- Spec: [specs/club-gram-rounds-earned-on.md](specs/club-gram-rounds-earned-on.md); server part in club-server.

## 2026-11-09 — Persian numbers: "." for decimals, "," for thousands

- Persian pages write `۱,۲۳۴.۵` and `۱۷.۴۹٪` instead of Intl's `۱٬۲۳۴٫۵`, whose momayyez «٫» reads as a comma in most fonts; Persian digits stay. One table in `src/i18n/format.ts` (`DISPLAY_SEPARATORS`); Arabic keeps Intl's marks.
- The 469 numbers typed into the Persian catalogs, prose and docs swapped the same way; the glossary rule and §E of `specs/multi-language-site.md` record the exception.
- The amount reader now takes "." as the Persian decimal and "," as its thousands mark (as on the English page), and still reads «٫» and «٬» from Persian keyboards: `۱۲.۳۴۵` is 12.345, `۱,۲۳۴` is 1234 (was refused as unclear), `۱٫۵۰۰` stays 1.5. Needed because the field now shows "." and Max wrote amounts the old reader refused.
- Declined: leaving the reader untouched (broke Max for amounts like 12.345) and keeping «٫» in the field only (unlike the page).
- Money-audited once: no string reads as a different amount than before. Accepted, not fixed: with the cursor in the amount field, a language switch re-reads the typed text by the new locale's rules (`Model.relocalizeAmount`), so "10.000" switches between 10 (fa) and 10000 (de) — the risk en already has against de/ru.
- Spec: [`specs/persian-number-separators.md`](specs/persian-number-separators.md).

## 2026-11-09 — Club Rewards: Base staking cards as the wireframe, with "Staking APY"

- The Base staking row now has the wireframe's three cards: "Your hGRAM" (wallet + LP hGRAM, "≈ X GRAM · wallet + LP" below; the GRAM, pool, total and per-year rows are gone), "GRAM earned since {date}" with "Already in your hGRAM's value" below, and a new "Staking APY" ("Last 2 rounds · Stats", linking /stats/).
- The APY is the one the site already computes from the treasury contract (growth over its window of two settlement releases, about two rounds), so "Last 2 rounds" is accurate; the server sends none.
- The "Next reward" card is removed, as the wireframe has none.
- The "since" date stays the wallet's own (when its GRAM rewards began to be tracked), not the season start: the server keeps no per-season GRAM figure. That date and the "Earned this season" card's date now carry the year when it is not the current year, counted in the locale's own calendar (fa: Jalali) in UTC.
- "Your hGRAM" keeps the figure the card already had: the wallet's on-chain hGRAM plus the pool balances the Club server last read. It does not drop pool balances older than 6 hours as "Earning per round" does, so the two can differ after a member leaves a pool; left as it was.
- The mock preview fills made-up chain state (treasury rates, and the made-up wallet's balance while it is the connected one), as localhost cannot read the chain; without it these two cards never show there.
- Translated into the 10 other locales.

## 2026-11-09 — Club Rewards: "Earned this season" and "Claimed in total" cards

- The Boosted rewards row now has the wireframe's three cards, each with its third line: "Earning per round" (~HPO only; "Level N · boost× on X hGRAM (wallet + LP)" below), a new "Earned this season" (staking + referral boosted HPO since the season start, claimed or not, from the server's new `season` figures), and "Claimed in total" (the level minimum) in place of "Earned in total".
- The hGRAM on the per-round card counts pool balances only while under 6 h old, as the server's estimate does, so it can differ from the Overview's Balances total when pool data is stale.
- The all-time staking HPO total is no longer shown anywhere (the all-time referral total still is, on Friends and the Overview). Translated into the 10 released locales; the "One claim before … qualifies you" hint under Claim was left out on purpose.
- Needs club-server `dcdb56e` deployed and the Season-6 backfill run first; an older server shows "— HPO" on the season card. Spec: club-server `specs/rewards-season-cards.md`.

## 2026-11-09 — Connecting a wallet registers it on the reward member list

- On connect and on a restored session the app now POSTs the address to `/register-wallet` once per page load, because `/wallet-rewards` becomes a pure read. Retries after 5 s, 30 s and 2 min on a network error, 5xx or 404; a refusal is final; retries stop if the wallet changes.
- `/wallet-rewards` and the Club code are unchanged. Spec: `club-server specs/register-wallet-endpoint.md`.
- Declined: keeping registration in `/wallet-rewards` (a read with a hidden write let lookups such as the MCP tool register wallets) and registering at TonConnect proof time (most connects never reach the server).

## 2026-11-09 — Club Rewards: next reward time and a per-year estimate (11 locales)

- The "Base staking rewards" section gets a "Next reward" card: a live countdown to the stake-release time of the oldest round still holding stakes (`Model.nextRewardAt`, read from the treasury's participations), the expected local time, and a note that rewards come once per validation round. A member asked for when the round ends and what it pays.
- The staked-balance card gets "Per year at {APY} APY ≈ X GRAM": the total position (wallet plus DEX pools) times today's APY, marked as an estimate.
- Declined: a GRAM forecast for the coming round, since the amount is known only when the round ends (Behrang). Both parts show only with a connected wallet holding hGRAM.
- Not money-audited (no-go by Behrang): tier 3 only because `Model.ts` is on the map; the change adds one read-only getter. Left as is from the review: a round stuck in recovery shows "Any minute now" until it settles, and the time in ar/fa text is not RTL-isolated, as in the Club strip.

## 2026-11-08 — DeFi page: DeDust Earn opens the pool list for hGRAM

- The DeDust Earn button now opens DeDust's pool list filtered to the two assets, sorted by TVL, instead of the one fixed pool address, at Behrang's request.
- The old pool link in the 1st-anniversary blog post is left as it was: it is a dated report.

## 2026-11-08 — Club: "Show my name", the grace panel title, the revenue teaser (11 locales)

- The leaderboard link names its action: "Hide my name", or "Show my name" while the name is hidden (new `club.board.showName`; the tick and `aria-pressed` are gone).
- The grace panel's title is its own text again, "Buy {amount} HPO" (new `club.status.buyTitle`), while the strip button stays "Get {amount} HPO".
- The revenue teaser drops "Withdrawals from 10 GRAM", as the wireframe; the minimum is still on Rewards under Revenue sharing.
- Declined: the dated strip title ("before Oct 30") and "Level 2 the season after next"; both keep the current wording. "Next season runs …" still waits for server dates.

## 2026-11-08 — Club: the 15 wireframe texts in all 11 locales

- The 15 Club texts whose English changed in the design-tokens round (765a723) are translated into the 10 other locales, so no locale shows the old wording; the i18n check now has no stale keys.
- Portuguese names the pool without a gendered article ("Pool {dex}"). Left for a native speaker's look: whether "HPO in a pool moves with the pool price" should say the HPO amount changes (only Arabic says so), the short Persian "Nothing yet", and the long German column title.
- Translations are no longer batched: from now on each change is translated and confirmed before it deploys.
- Still open as a separate change: five new texts (strip "before {date}", "Level N the season after next", revenue teaser without "Withdrawals from", "Show my name", the grace panel's "Buy X HPO") and "Next season runs …", which needs server dates.

## 2026-11-08 — The wireframe's design values as the site's base (team review approved)

- The "Hipo Club Wireframe v1" values become the site's tokens ([spec](specs/wireframe-design-tokens.md)), written as a token list in `.claude/rules/styling.md` (wireframe value → token → dark → light), with the rule that a new design value is a token first.
- Colours: the dark scheme takes the wireframe's exact values (bg, surface, borders, text, muted, faint, on-accent; faint is brighter); light keeps the site's own, with light faint darkened to pass contrast. Coral stays the brand `#ff7e73`; the 18 raw coral washes and the TonConnect, Mini App and theme-color copies follow the tokens.
- Fonts: display Nunito at weight 800 (`font-display`, `font-heading`), body IBM Plex Sans, on every page and the docs; the "Hipo" wordmark stays Fredoka (`font-wordmark`); ru/uk drop Roboto, ar/fa keep their own faces and weights. Heebo and Roboto are removed. Body text loads IBM Plex Sans at 400, 500 and 600 only, so the few `font-light` spots now draw at 400 and `font-bold`/`<strong>` at 600. Preloads stay at two faces; the Latin pair is 61.7 KB, just over the ~60 KB budget.
- Named text sizes (`text-label`, `text-body`, `text-display`…) and corner radii (`rounded-card`, `rounded-control`…) replace 353 hand-typed values with no visual change; values off the wireframe's scale are listed in styling.md.
- The Club tabs are the wireframe's underline tabs on the web from 768px up; phones and the Mini App keep the segmented switch.
- The token list is published as the "Hipo Design System" and installed on the wireframe canvas, so new boards use the same names; the brand kit follows the site: README, palette and the rebuilt ZIP (only the three colour files and the README change; the colour sheet wraps at 32 characters so it fits without Helvetica).
- Club wireframe match, second round: the boards' own icons (`club/icons.tsx`) replace lucide on the Club cards; card and section headings are IBM Plex Sans 600 at the boards' sizes (figures and the page title stay Nunito 800); chips are 28px with the border in the text colour; empty bars and ladder segments use `border`; footnotes are faint; the Overview blocks and the header are 24px apart; denser levels and leaderboard tables; "Change wallet" is an outlined button; "Hide my name" a link; dialogs hang 120px from the top on desktop with `text-secondary` body text; Rewards and Friends take the boards' sizes and paddings.
- New tokens: `tone-info-fg` is the info blue (`#8fb8f0` dark, `#2563b8` light, 5.5:1), no longer an alias of muted; `club-boosted` `#6d3fc4` and `club-base` `#3d8fe0` for the 28px Rewards section dots.
- Fifteen English Club strings now read as the wireframe ("Get X HPO", "Nothing yet", "Claim opens at 100 HPO", "Change this season", "{DEX} pool", the Community teaser, the not-linked strip, "{fee} GRAM to hipo.ton" on the upgrade card…); the 10 other locales show their older wording (stale, not missing) until the translation batch.
- Kept from the site, not the wireframe, after review: the chip stays "Restored" (the server shows it for 7 days, not one), and a pool row names the DEX only ("DeDust pool"), because each balance sums every pool of that DEX.
- Numbers: "Your HPO" shows 2 decimals rounded down, so a holding just under the minimum never reads as reaching it; the per-round estimate shows 2 decimals on the Level up card and in the upgrade dialog alike. The levels table's Fee column is start-aligned and shows plain "{fee} GRAM"; "to hipo.ton" is on the upgrade card only. Dialogs sit 120px from the top from 640px wide up.
- "Hide my name" is the wireframe's coral link; while the name is hidden it shows a tick and no underline, until a "Show my name" text is translated.
- Left for later, because each needs a new key or a new placeholder and so all 11 locales: "before Oct 30" in the claim strip title, "Level N the season after next" in state G, dropping "Withdrawals from 10 GRAM" from the revenue teaser, a "Show my name" label, and "Buy X HPO" in the grace panel (it shares its key with the strip's "Get X HPO"). Also left: "@" before the Telegram name (the server sends the first name, not the username), the connected wallet's HPO in the choose dialog (needs a new fetch), and the wallet-only Overview's claim, Your HPO, Level up, leaderboard, Balances and season pill (all need the Telegram-linked overview); the wallet-only level card gained its ladder labels.
- Left open: the docs page title stays in the body face; the wordmark's Fredoka is no longer preloaded and can swap in late; light-scheme coral text and `positive` are under 4.5:1, as before.

## 2026-11-08 — Club: four wireframe texts, in all 11 locales

- The Your HPO card shows the rank in two lines, as on the wireframe: "Level N leaderboard" over "#R · top X%" (new value-only keys `club.hpo.rankValue` / `rankBandValue`); the Rewards GRAM table has the title "GRAM earned per round"; Revenue sharing's third fact is "Paid as: HPO bought with the remaining X GRAM", the wireframe's wording, which replaces a sentence that repeated the fee shown beside it.
- Translated into the 10 other locales from each one's existing wording (French keeps its "n°" for the rank); `club.hpo.rank`, `club.hpo.rankBand` and `club.revenue.receive` are no longer used and are removed everywhere.
- Left out: "Next season runs …" beside Level up, because the server sends only the current season's dates.

## 2026-11-08 — Club pages: the wireframe's look; phone nav without HPO

- The Club pages follow the "Hipo Club Wireframe v1" design ([spec](specs/club-wireframe-match.md)): flat buttons with no offset shadow, card headings as small uppercase labels with icons, roomier tables, filled filter pills, a tinted own row and bigger numbers, from four new colour tokens in both schemes (raised tiles, control borders, secondary text, the own row).
- Per page: the season pill sits beside the Telegram chip, at the right when they wrap; status strips have tone icons; Level up has tick marks; the leaderboard header is one row; Rewards is section headings plus separate cards; Friends has Invite and Earnings side by side; the wallet dialogs are wider with the choice cards side by side, and after a switch one strip shows instead of two.
- The Club and Stats content is 1184px wide (Stats was 1084px), and the app header is up to 1440px with 40px sides on every app page, so the header is wider than the content as in the wireframe.
- On phones the bottom tab bar holds Stake, Club, Stats and DeFi only, like the Mini App; HPO moves to the top of the ☰ menu (app and landing headers and the static shell). Both ☰ menus now close on a click outside them or on Escape.
- Kept the site's own fonts (Fredoka, Heebo) and the segmented Club tabs (spec club-website.md §10).
- Left out, because the server does not send the data: the "Earning on" row, the per-level estimate column, balance ranks, per-round Level/Wallet columns, friend status and counts, the APY card, and HPO for "Connected now".
- Left out because each needs new text, waiting for a translation batch: "Next season runs …", the GRAM table title, the two-line rank, the "Paid as" label.
- A per-claim Fee column was declined: claim records carry no fee, so a fixed "1 GRAM" could be wrong.
- The "How community rewards work" card waits for mili's sign-off on its rules.
- English layout only; no strings changed, so no locale work.

## 2026-11-07 — Docs: Hipo Club for Season 6

- The Hipo Club page is rewritten for Season 6: boost 1×–10×, one Club wallet per Telegram account, claims from 100 HPO for 1 GRAM, the Level minimum (24 h grace at full boost, up to 7 days suspended at 1×, then Level 1), the seasonal and instant upgrades with their GRAM fees, 1% for invited friends, Season 6's dates; the old XP-era video is removed.
- Using Multiple Wallets is rewritten around the Club wallet (other registered wallets earn 1×, HPO elsewhere does not count toward the minimum, changing wallets); Profit Sharing now says revenue sharing is paused while the protocol fee is 0%, with withdrawals of earlier revenue from 10 GRAM.
- Rewards & APY, the HPO token page, Incentive Programs, TVL Milestones, the Glossary (XP entry removed), the Staking tutorial, four `hpo`/`vs` strings, four HPO FAQ answers and the Rewards page's third card drop the old rules (reset to Level 1 on selling, pooled connected wallets, season-end profit payouts, bot links) for the new ones.
- Full boost during grace matches club-server's `specs/club-grace-full-boost.md` (club-server 15c2bcf), which must be deployed before this text is true in production.
- English only so far: the 10 other locales wait for one translation batch. Left as history: the Season 1–3, Hipo Gang and Hipo Fund pages, and `club.json`'s "Upgrades reopen after the Season 5 wrap-up".

## 2026-11-06 — Verify page: the official Telegram bot, @HipoApp

- `/verify/` lists @HipoApp first under Telegram as the official bot (the Hipo app and Hipo Club), notes that @HipoFinanceBot is the same bot under its older username, and its closing note now names the bot as the one Hipo app besides hipo.finance — the old "no Hipo app anywhere but hipo.finance" contradicted the bot. All 11 locales.
- The phishing docs page (11 locales) and `llms.txt` name the bot by both usernames too; it is the account fake bots copy, so a reader who finds either name must be able to confirm it.
- The bot's card puts its description under the handle without the dash, like the wallet cards: on a phone the "— label" wrapped and started a line with the dash.
- Left as they are: the many `t.me/HipoFinanceBot/…` links across the app, docs and prose. They still work, and moving the mini-app deep links (`/join`, `/app`) to the new username is untested.

## 2026-11-04 — Staking app: a wallet switch no longer keeps the old wallet's hGRAM wallet

- A chain read or rewards load that was in flight when the wallet changed now drops its result instead of writing it under the new address, and a read reuses the stored hGRAM wallet address only while the wallet is still the one it started with. Before, the old wallet's hGRAM wallet stuck until the next switch or a reload: the old balance and unstake maximum showed, and an unstake went to the old owner's hGRAM wallet, where the contract refuses it and it bounces (gas lost, no hGRAM moved). Reproduced and checked headless by holding one read across a switch.
- Money-audited twice (prove correct / try to lose money): both found the switch-away-and-back case, fixed by the reuse check; both re-checks closed it.
- Left open (unconfirmed): a wallet switch while the tab is hidden on /rewards/ can leave the rewards empty until the next navigation; a read whose result is dropped no longer counts toward endpoint failover; a read in flight across an endpoint switch still writes its block and treasury data (older behaviour).

## 2026-11-04 — Club: a second Telegram login press joins the open popup

- A press on "Continue with Telegram" while the last Telegram login is unanswered (its popup still open after Not now, or just closed while the widget asks Telegram for the result) now joins that login, brings an open popup forward, and only the newest press acts on the answer. Telegram's widget answers only one callback per bot, so the second press waited forever and the first press's next step (for example Claim instead of Friends) ran. A closed popup whose answer doesn't come is given up after 15 s, so the next press opens a fresh one.
- A Cancel while the Club disconnects the old wallet before the proof no longer leaves the 10 s wallet timer running, which showed a false "Couldn't reach the wallet service".
- Checked and closed without a change: the old `reauth` paths (removed in 7a08d2d; club-server no longer sends `reauth`) and a double disconnect (TonConnect clears the wallet before its first await, so the second call is skipped).
- Left open (unconfirmed): the Cancel fix's `endConnect` can clear the wallet timer of a header Connect or reconnect started during that same disconnect (one shared timer); `tgSeq` is checked only after the popup's answer, not after `clubstatus`, so a press during that request can run the login twice (older behaviour).

## 2026-11-04 — Type check: `astro check` installed

- `@astrojs/check` and `typescript` added as dev dependencies, so `npx astro check` runs instead of waiting on an install prompt. Not part of `npm run build`.
- Left open: the first run reports 13 errors already in the code (untyped `result` and `this` in type positions in `Model.ts`, untyped callback in `content.config.ts`, the draft-locale comparisons TypeScript sees as impossible while no locale is draft, Starlight's virtual modules without types); not fixed.

## 2026-11-03 — Mini app: the close question removed again

- Reverts the close question of 6a12504 (Telegram asking before the mini app closes while a stake waits or a Club window is open): tested on Telegram Desktop 9.6 and on a phone, the question was on (`isClosingConfirmationEnabled` true) but neither Esc, ✕ nor a swipe asked, so the change did nothing anywhere.
- Left as is: a mini app cannot stop Telegram closing it; a Club window or a waiting stake is lost on close, as before.

## 2026-11-03 — Club: a rate limit or busy answer waits and retries instead of an error

- A `rate_limited` or `busy` refusal of a Club read no longer sets the "Couldn't load the Club" phase: what is shown stays (a first load stays loading), and the read is tried again after 60 s (`rate_limited`, a fixed one-minute window per account) or 5 s (`busy`). Seen 2026-11-03: the error on two devices, gone by itself; the cause is not confirmed, `rate_limited` is the likely one.
- Every other refusal and failure still shows the error as before. Not covered by a self-test (none reaches `loadFailed`); to be tried by hand.

## 2026-11-03 — Wallet: our own wallet list, and a message when the wallet service can't be reached

- TonConnect now reads its wallet list from our own origin (`/tonconnect/wallets-v2.json`, written by `scripts/wallets-list.mjs` at each build and dev start, from config.ton.org, with the committed `src/data/wallets-v2.fallback.json` when that fails). config.ton.org hangs on filtered networks and the SDK has no timeout, so Connect did nothing; seen in the mini app on 2026-11-03 over a SOCKS tunnel only Telegram used.
- A Connect press that gets no TonConnect window within 10 seconds shows a notice ("Couldn't reach the wallet service…") with a dismiss button, on every app page and in the mini app; the Club's picker paths use the same timer. While a press is pending the Connect buttons show "Connecting…" and are disabled, so a second press cannot queue behind it.
- Left open: a blocked TonConnect bridge still prevents connecting without a VPN; the new `app.wallet.pickerStuck` text is translated into all 11 locales.

## 2026-11-03 — Mini app: Telegram asks before closing while something is open

- In the Telegram mini app (Bot API 6.2+), Telegram's own "close anyway?" question is on while a stake or unstake waits for its result, or a Club window or wallet step is open on a Club page (`setCloseGuard` in `tma/telegram.ts`), because Esc in Telegram Desktop, a swipe or ✕ closed the app and lost the step; a mini app cannot block the close itself.
- The state is sent once at start too, in case a reload keeps the old flag; no new strings (Telegram shows its own dialog); nothing changes outside Telegram.
- Unverified until tested on real clients: whether Telegram Desktop's Esc honours the question, and that the wallet hand-off of a Club claim or upgrade is not taken for a close. Left as is: no question while the wallet is still asking for the signature, or after closing a result window.

## 2026-11-03 — Club: Telegram linking opens on the first press, and says when it can't

- "Link → Continue with Telegram" often did nothing on a first press and worked on the second (Hipo Chat A4, #13): the press first downloaded our login chunk and telegram.org's widget, by which time the browser no longer counted the click and blocked the popup, and Telegram's widget never calls back for a blocked popup, so the press hung with no error. Both now load when the Link Telegram window opens, the button waits (busy) until they have, and the press opens the popup before anything is awaited (`telegramLogin` is synchronous up to `window.open`), which Safari needs.
- A blocked popup (null or undefined from `window.open`, watched during the widget's `auth` call) shows "Your browser blocked the Telegram window. Allow pop-ups for hipo.finance, then press Continue with Telegram again." A load that fails or takes over 10 s shows "Couldn't load Telegram login. Check your connection or VPN, then press Continue with Telegram to try again."; the press retries with a fresh request (`&retry=N`, since the browser would join a same-URL script to the hung request).
- All 11 locales, translated at once on Alireza's word (not in a batch). Code review: no confirmed failing case after one fix round (the hung-load retry). Not money-audited (no-go by Alireza). Left open: #13's other follow-ups (refuse `reauth` at `clubproofchallenge`, `reauthThen` after Cancel, a possible double disconnect) and an older one found in review: press, "Not now", reopen and press while the first popup is open, and the first call wins while the second never settles.

## 2026-11-02 — Wallet: "Connecting…" ends after 8 seconds

- With a saved wallet, the Connect buttons said "Connecting…" until TonConnect finished restoring it, with no upper limit; in Safari the restore can hang on TonConnect's wallet list (`config.ton.org/wallets-v2.json`), so the button stayed on "Connecting…" for good (reported by Alireza, Safari 20.6.2). The wait is now capped at 8 s: the buttons then show Connect, the restore goes on in the background, and the wallet appears connected when it finishes. Checked in Chromium with the list hung (live: stuck over 30 s; fixed: Connect at 8 s), delayed 20 s (wallet appears at 24 s; a Connect press meanwhile keeps the saved session) and for a new visitor.
- A press after the 8 s while the restore still runs waits for it (Connect, Connect & Stake, the Club's Link and Reconnect), then checks again: the review found that acting in that window signed out a browser-extension wallet, and that Connect & Stake disconnected a restored wallet 5 minutes later; both checked fixed with the reviewer's own test.
- Left open: if the wallet list never loads, the Connect dialog cannot open either, since TonConnect needs it; shipping our own copy of the list would be a separate change. Not money-audited (no-go by Alireza).

## 2026-11-02 — Site menu: five items, bottom tabs on every page

- The menu is now five items on every page: Stake, Club (Rewards while the flag is off), Stats, DeFi, HPO. Docs, FAQ and Blog crowded it, so they moved into the hamburger menu, which now exists only below `lg` and holds just them; Home is the logo. One menu on every page, with Stake first as the core of the business.
- The same five items are a fixed bottom tab bar below `lg` on the static pages too (home, HPO, FAQ, blog, compare, verify), not only in the app; the footer clears it on every page. In the app the HPO tab is a plain link, the other four keep in-app navigation.
- HPO has a one-colour coin icon (`currentColor`, the face cut out by a mask). The full-colour coin was declined: it would out-shout Stake.
- Declined: six tabs including Home, because the pt/tr/ru labels do not fit at 360px, and the logo already goes home.
- The inline nav now shows from `lg` (1024px) instead of `xl`: measured in all eleven locales, the widest (Russian with Open app, and the app header with a connected wallet) still leaves about 80px spare.
- All 11 locales: the two new strings (`app.nav.blog`, `site.header.mainNav`) translated, the unused `*.nav.home` removed, and the static menu's labels made to match the app's where they differed (de "Staking" → "Staken", ar "الإحصائيات" → "الإحصاءات"), so a tab reads the same on every page.
- Spec: [specs/site-nav-five-items.md](specs/site-nav-five-items.md).

## 2026-11-02 — Club Overview: clearer "still needed" line and no five-digit percentages

- The claim card's line under the progress bar read "90.65 HPO to the 100 HPO claim minimum", which a member took for a second balance (Hipo Chat C4); it now reads "90.65 more HPO needed to claim (minimum 100 HPO)" (`club.claim.toMin`, `toMinRounds`).
- A member holding far more than their level minimum saw "61,713% of your claimed HPO held"; above 10× (`ratio > 1000`, so exactly 10× still shows 1,000%) the Your HPO card and the level-up check now say "More than 10× your claimed HPO held" / "yes, more than 10×" (`club.hpo.ratioOver`, `club.levelUp.yesRatioOver`). The ar and fa strings end on a word, not on "×", which would flip in RTL.
- All 11 locales; native review still owed (ru/uk "claim" wording, tr writes "10 katı").

## 2026-11-02 — Club Rewards tab: the GRAM value of your stake

- The "Base staking rewards" card showed the GRAM earned but no longer the stake's own value (the most requested change in Hipo Chat, B1). It now shows "Your staked balance" (the connected wallet's live hGRAM) and "Value in GRAM" (≈, at the live exchange rate), reusing the old Rewards page's two labels; when the connected wallet is the Club wallet and it has hGRAM in pools, also "In liquidity pools" (the Club wallet's pool hGRAM from the Club overview, × the same rate) and a bold "Total value in GRAM" (`club.rewards.inPoolsGram`, `club.rewards.totalGram`, all 11 locales).
- The pools and total rows wait until the connected wallet has been read, so the total never counts the pools alone while the wallet loads (review finding). Kept: a Club wallet with no hGRAM of its own but some in pools shows the pools and the total only. Left open (#20): a wallet switch during a chain read may briefly show the previous wallet's balance (Model.ts, older than this change).

## 2026-11-02 — Club: a claim that wasn't applied says so on load, instead of "on its way" for good

- A claim whose 1 GRAM fee landed on chain over 24 h ago but was never applied kept its local lock, so the page showed "Your claim is on its way" with Claim turned off, and the "wasn't applied; contact support" window it needed opened only on a Claim press. The load-time lock check (`settleDueClaimLocks`) now returns that verdict and the page opens the existing window; "I've read this" releases the lock (no Claim window opens), Cancel keeps it until a later load. How a lock is judged and released is unchanged; no new strings.
- Reviewed (staking lens; a race that could reopen the window after it was read is fixed) and money-audited once: no double payout or wrong release. Accepted by Alireza: if the server held the first fee for the account (frozen, switch pending, move refused) over 24 h and a member who acknowledged pays again as the hold lifts, the second 1 GRAM is lost and refunded by support. Not done: a server-side claim gate on held fees.

## 2026-11-02 — Stats charts: Y-axis labels no longer repeat

- On a narrow range the compact axis labels all read the same (a user reported "23.2K" on every gridline of Active stakers while the line moved); the chart now adds up to 3 fraction digits until the labels differ. Labels that already differed keep their form. Left open: a range of under about 4 stakers still repeats (its gridlines fall on half-stakers, so no format separates them; a fallback to the exact count was tried and dropped after review), and the rate and price charts, which have no compact axis, are not covered; none of these occurs today.
- The Active stakers hover readout and data table now show the exact count instead of "23.2K"; its axis stays compact.
- The axis gutter, a fixed 60px before, now grows to fit the widest label, because the longer labels ("23,24 тыс.") were cut off at the card's edge on a phone.
- Declined: changing the Y scale itself, which already fits the data's range.

## 2026-11-02 — The app reloads itself once when a deploy removed its files

- A deploy replaces the hashed `/_astro/` files, so a cached or long-open app page could not start or continue the app (the static outline, then nothing; seen after bed2a73). An inline script in `AppLayout.astro` now catches Astro's `astro:hydration-error` and Vite's `vite:preloadError`, fetches a fresh copy of the page and reloads once, only when that copy arrived; offline it does nothing (after review: an offline reload would land on the browser's error page).
- At most one automatic reload a minute per tab (`sessionStorage` `hipo.staleReload`); when that blocks a second one, a static "Couldn't load the page." notice with a Reload button shows, on the web and in Telegram (`site.app.loadFailed`, `site.app.reload`, all 11 locales).
- Declined: clearing the cached failed imports in `loadChain`, `loadTonConnect` and `clubModelFor`; Chromium remembers a failed import for the life of the page, so it changed nothing. Left open: a retry under a new URL for a brief network drop.
- Spec: [specs/stale-page-reload.md](specs/stale-page-reload.md).

## 2026-11-02 — HPO chart ends at the live price

- The /hpo/ hero chart now ends its line at the gauge's live price (`hpo-data.js` publishes it, `hpo-sparkline.ts` appends it), because the query_range grid is snapped down to the step and the line ended up to one step in the past, away from the price card and CoinGecko. The range change, colour and hover include that point.
- A page left open refetches the shown range silently (no dimming) when the live point is more than one step past the grid, so the live point keeps within the 2.5-step gap rule and stays drawn; it skips the 5-minute client cache, keeps a hovered point (re-found by time), and a failed refresh keeps the line already drawn. A live point more than 2.5 steps past the grid (an outage) is not appended, so it never sets the change without a line to it.
- Declined: hourly points for the 1M range. It needs a new nginx-allowed step and changes the /stats/ charts too, for little gain once the end is live.

## 2026-11-02 — Club: no limit on wallet changes

- The Club page no longer knows the "one wallet change per day" limit: the `switch_limit` refusal branch, the `club.error.switchLimit` sentence (all 11 locales, with its `meta.json` hash entries) and the `next_switch_at` / `nextSwitchAt` status field are removed; the server dropped the limit.
- The mock no longer sets or reports a last-switch time, so two wallet changes in a row succeed there.
- A `switch_limit` reason from a server still on the old build gets the generic retry sentence (`setError` falls back for a missing key), which is why club-server deploys first.
- Spec: `club-server/specs/club-switch-drop-change-limit.md`.

## 2026-11-02 — @ravaliz on the /verify/ team list

- Added Alireza's Telegram handle `@ravaliz` after `@behrang` in the official team accounts on `/verify/` (`VerifyRoute.astro`); handles are not translated, so no locale changed.

## 2026-11-01 — Club wallet switch without the takeover protection

- The Club page no longer asks for a fresh Telegram login before a wallet change, and drops the switch-back and "claim fee won't be paid" warnings and the "Claims open on {date}" line, because club-server dropped the takeover protection (Alireza's decision; the stolen-session risk is accepted).
- After a change the Claim button shows "Claim opens in m:ss" for about two minutes, counted by server time and re-rendered each second, and turns on by itself; the margin covers the gap between the server and chain clocks.
- A reason this page has no sentence for, as an older server would send, shows the generic gate or error sentence instead of a raw key.
- `club.claim.opensIn` added and seven keys removed in all eleven locales (fr: "Réclamation possible dans {time}").
- Reviewed by a code review (2 rounds) and the money audit twice, with no confirmed failing case.
- Spec: club-server `specs/club-switch-drop-takeover-protection.md`.

## 2026-11-01 — Claim works for a wallet used in the last 24 hours

- Members whose wallet had any transaction in the last day could not claim: the claim dialog said "Couldn't check your wallet's recent payments" (two members confirmed in Hipo Chat, 149559 and 149555). Before a send the page reads the wallet's last 24 h from `v4.hipo.finance`, which keeps about 16 h, so the page older than that failed; the archive fallback was allowed only for a wallet idle more than 24 h.
- `createChainReader` (`club/payments.ts`) now takes the archive's first page whenever the node cannot serve a page, at any depth, but only when that page is the whole read on its own: its newest transaction is the account's last one, it reaches past the lookback, and it reaches the lock asked for (`downToLt`, `downToTime`); a read from a cursor never takes it, so an archive page is never merged with pages read elsewhere. Otherwise the read still fails as `readFailed`.
- The archive page is checked rather than trusted: each transaction is decoded from its own data (its lt, time and previous transaction must agree with the listed fields), the page must link with no gap (each transaction's previous lt and hash name the next one), its newest transaction must be the account's last one by hash, and every transaction the v4 node already gave must appear in it unchanged; the archive request gives up after 8 s (an AbortController timer that also covers the body, which older iOS webviews support), so a hung request cannot hold the payment buttons (money audit and review notes).
- This replaces the narrower rule of the entry below (archive for a lock read only when nothing happened since the lock); that case is covered by the general one.
- Left open: a wallet whose whole history is shorter than 24 h and longer than the node keeps still fails, because the archive page cannot show it reached the wallet's first transaction. Checked live (read only) on the two members' wallets and on the earlier stuck-claim wallet: each now reads complete with the 24 h check clear. New self-test checks (decoding from real transaction cells, gap, head, order, overlap); 61 pass. Matches are still read from toncenter's message list, checked against the v4 node only where the two overlap.

## 2026-11-01 — A claim the wallet never sent no longer leaves the Club page "on its way" for good

- A member pressed Claim, the wallet never sent the fee, and the page kept "Your claim is on its way" with Claim off: the page's local claim lock was released by the chain only in the payment guard, which runs on the Claim press that the lock itself turns off.
- Each Club load now judges every claim lock past its validUntil + 60 s (server time) on a chain read of the wallet that paid it, with the guard's own `judgeLock` and paging, and drops it when nothing landed; a lock whose fee landed, a younger lock, or a failed or stale read is kept as before (`settleDueClaimLocks` in `club/payments.ts`, called from `ClubModel.load`).
- It runs at most once every 5 minutes per tab, under the guard's Web Lock, and skips while another tab is in the guard; a Claim or Upgrade press in the same tab waits for it rather than being refused as "on its way". It sends nothing. Upgrade locks are left out, because the Upgrade press is not turned off by them and its guard releases them.
- The chain reader now takes the archive's first page also for a read that must reach a lock when the wallet has no transaction since the lock (its last lt is at or below the lock's startLt): the v4 node keeps about 16 h, so an idle wallet with a lock always failed as `readFailed`, on load and on the press alike; the archive is still taken only when its newest transaction is the account's last one and older than 24 h.
- Release (3) at validUntil + 60 relies on the server's payment-in-progress record (open to validUntil + 1260) more than on the wallet: Tonkeeper Web signs its own 300 s expiry from chain time, not the request's validUntil (money audit note, accepted).
- Eight new checks in `scripts/club-tx-selftest.mjs`; checked live on the member's wallet (read only): the old reader failed, the new one releases the lock. Left open: a claim fee that landed more than 24 h ago and was never applied still keeps the page "on its way" and never reaches its "wasn't applied; contact support" step, for the same reason.

## 2026-11-01 — Connect buttons say "Connecting…" while a stored wallet restores

- With a stored TonConnect session the app restores the wallet on open (TonConnect and chain chunks, the wallet list, the bridge), which can take long on a slow network; meanwhile the Mini App header pill, the Club "Connect wallet" and the Rewards Connect stayed pressable, and a press only joined the restore and then did nothing (seen in the Mini App as "Connect does not work").
- Every Connect button (desktop and Mini App header, Club status box and notices, Rewards, the stake/unstake submit) is now disabled and says "Connecting…" while `isWalletLoading`; `Model.isButtonEnabled` is false and `buttonLabel` is "Connecting…" in that state only, so the send path is unchanged.
- New strings `app.common.connecting` and `club.common.connecting`, translated into the ten released locales.
- Reviewed at tier 3 (Model.ts is on the money map): two money audits and a staking-lens review found no loss; left open: a page kept open across a deploy still caches a failed TonConnect chunk import (`loadTonConnect`), not seen in practice.

## 2026-10-31 — Club wallet switch: the fresh Telegram login opens from a click

- A switch, first link or release whose Telegram login is over an hour old is refused with `reauth`. The page then opened Telegram's login popup by itself, a minute or more after the member's click, so the browser blocked it, the login never answered and the dialog stayed stuck (seen on the live switch test, 13:31 UTC).
- Now the dialog shows "For a wallet change, log in with Telegram again." and remembers the step; the member's next click on that step's button (Retry, or the confirm or release button) opens the login and repeats the step. A click on another step's button drops it, a Cancel during the login stops it, and a refused confirm starts over with a fresh prepare (the server has used up its record). The login script is preloaded at the refusal, so the popup opens right after the click. No new strings.
- Left open: the server could refuse `reauth` already at the challenge, so the login comes before the wallet step instead of after it; that is a club-server change, after launch day.

## 2026-10-31 — Club wallet switch: wait for the wallet's real proof

- The wallet-link proof wait (`ClubModel.ts` `requestProof`) ended on the first TON Connect event without a ton_proof. TON Connect re-sends a connected account without its proof (a restored session, a bridge reconnect), so with Tonkeeper Desktop the real proof was missed, the server's challenge went unused and the "Choose the wallet…" dialog stayed open with only Cancel.
- It now takes only the proof of this challenge and ignores events without one. A ton_proof error shows "signature couldn't be checked". When TON Connect's window closes, it waits 5 s (cancelled) or 120 s (wallet picked) before giving up. A connect error ends it only where no window is open (a wallet's own browser: "You declined").
- Each link attempt is numbered: Cancel or a newer attempt ends the older one, so its late steps leave the screen and TON Connect's proof request alone. The connect dialog gains Retry after a give-up. No new strings.
- `console.debug` lines (`[club] proof wait: …`) record each wallet event, so the next real switch confirms the cause, which is inferred from the code and the console, not yet proven.
- Left open: a Telegram re-login started before Cancel still repeats the link afterwards (older than this change); two overlapping disconnects are possible in theory, unconfirmed.

## 2026-10-31 — Hipo Club goes live at L

- `CLUB_LIVE = true` in `src/data/club-flag.mjs`: the 44 Club URLs (4 tabs × 11 locales), their sitemap group, the Club nav item in place of Rewards, the `/rewards/` redirect pages and the `/app/` `page=reward` mapping all follow the flag, with no other code change.
- `deploy.yml` gains a second post-deploy render check, for `https://hipo.finance/club/` (`--expect='Hipo Club'`), after the stats/stake one.
- Internal `/rewards/` links now point at `/club/` (registration and tracking) or `/club/rewards/` (reward history) in the docs of all 11 locales, `public/llms.txt` and the 2nd-anniversary blog post, since `/rewards/` is now a redirect page. Link text unchanged.
- `FALLBACK_COEFFICIENTS` in `src/data/club.ts` are 1–10 (the level number), the Season 6 rules' values.
- Left open: the English docs rewrite of the Club rules (spec 12 item 4), deferred until Milad agrees, and the rules text in `llms.txt` (item 5).
- Spec: [specs/club-website.md](specs/club-website.md) §12.

## 2026-10-31 — Hipo Club pages, hidden until the launch

- The new Club (`/club/` in every locale, its React island under `src/components/app/club/`, the nav item, the `/rewards/` → `/club/` redirects and the `club` sitemap group) ships behind `CLUB_LIVE = false` in `src/data/club-flag.mjs`; the launch commit at L (2026-10-31 09:00 UTC) turns it on, and until then the live site shows today's Rewards page.
- Claim guard (`payments.ts`): a plain first-page read falls back to toncenter's archive when v4.hipo.finance has lost the history, accepted only when its newest transaction matches v4's `lastLt`; a claim made before L counts as applied only once it is older than the look-back plus an hour. Checked by `scripts/club-tx-selftest.mjs` (52 checks) and a money audit, re-checked closed.
- Translated into the ten released locales (`club.json`, the three shell cards, the seo, site and app keys); native review is still owed for plurals in ar and ru, "claim" in uk and decimal commas in pt, tr and uk.
- Docs `introduction/hipo-rewards.md`, all eleven locales: from Season 6 the reward coefficient is the level number, 1×–10× (club-server `specs/club-coefficients-1-to-10.md`); the ar page's review mark was reset by the hash update.
- Left for the launch commit: the flag, the deploy render check, internal links to `/club/` and `FALLBACK_COEFFICIENTS` → 1–10. Spec: [`specs/club-website.md`](specs/club-website.md).

## 2026-10-28 — The HPO price change shows 1M from the first paint

- The change beside the price on `/hpo/` was baked from the gauge's 24h figure and flipped to the 1M change once the chart's history loaded. The build now bakes the 1M change instead, from the Prometheus seed the Stats page already fetches at build time (`deltas.hpo` in `src/data/stats.ts`, same first-to-last rule), so the page opens on the range the chart shows. Asked for by Behrang.
- The gauge's 24h change is no longer used on the site: `hpo-data.js` stops writing it, and `hpoChange24h` and `hpoChangeDirection` are gone from `src/data/gauge.ts`. The element id is now `hpoChange`.
- When the build cannot fetch the seed, the figure is hidden until the chart loads. The baked figure dates from the last deploy, so it can differ from the live one for a moment before the chart replaces it; if the browser's history fetch fails, the figure is hidden rather than left showing that old value.
- Left open: the `hpo.hero.change24h` key is now unused in all eleven catalogs.

## 2026-10-28 — The HPO price change follows the chart's range

- On `/hpo/`, the change beside the price used to stay at the gauge's 24h figure whatever range the chart showed. Once a range's history loads, `hpo-sparkline.ts` now shows the change from that range's first point to its last, labelled with the range pill's own text and coloured by the same up/down rule as the line, so the number and the line agree. Asked for by Behrang.
- No new strings: the label reuses the pills' catalog text, so all eleven locales change at once.
- The page now opens on the 1M change, because the chart opens on 1M. The baked gauge 24h figure shows only until the history arrives, and stays if that first fetch fails; after that, a range with no data hides the figure rather than show another range's. `hpo-data.js` stops writing the figure once the chart has set it.
- Checked in a headless browser on a local build, in English at 1280px and Persian at 390px; the chart's 24H change (+2.95%) matched the gauge's own 24h figure (+2.946%).

## 2026-10-26 — The top-level docs folder is ignored by git

- `.gitignore` gets `/docs/`, anchored to the repo root so `src/content/docs/` and `public/docs/` stay tracked, because the repo is public and `docs/` holds internal planning bundles (the Hipo Club redesign spec, wireframes, build plan and production read totals).
- Left open: `docs/hipo-club-redesign/PLAN.md` was pushed on 2026-10-21 and stays tracked; ignoring does not untrack it, and `git rm --cached` was not run.

## 2026-10-26 — The Rewards season card handles a season with no end yet

- `parseSeason` keeps the season block when `end` is absent (open season); a present but invalid `end` still drops it. The countdown getters return nothing and the last-claim lookup has no upper bound when the end is missing.
- The season card shows one line, "End date to be announced" (`app.reward.season.endToBeAnnounced`), instead of the end date and the days/hours left.
- Translated into the ten other released locales after Alireza approved the English; their meta hashes are updated and the translations are not yet individually reviewed.
- Spec: `club-server/specs/season5-open-end.md`.

## 2026-10-23 — The multisig order link opens Keeper by its own scheme

- A multisig's Stake or Unstake now hands the order to Keeper as a `tonkeeper://transfer` link instead of `ton://transfer`, because `ton://` is a generic scheme that Telegram Desktop and other TON apps also register: on one tester's machine Telegram took the link and showed "Invalid address", on a user's machine nothing owned it and the browser asked which app to open. Keeper Pro desktop registers `tonkeeper://` and parses the same link under it, so the order reaches the one app that can turn it into a multisig request.
- The scheme follows the connected wallet's TonConnect name (`tonkeeper` or `tonkeeper-pro`); any other wallet keeps `ton://` and the copy-fields fallback behind it. Nothing else in the flow changed — the payload, amount and destination are built exactly as before.
- Found while checking a user report; TonConnect 5.0.0, the SDK bumps and the connect-and-stake change were ruled out one by one, and the multisig code hash the app detects was confirmed against Keeper's deployer and the Hipo Fund multisig on chain.
- Left open: the hand-off was only ever verified with Keeper holding the `ton://` registration; the new scheme still needs one press in Keeper Pro desktop with Telegram open.

## 2026-10-21 — The supply bar shows what each project wallet holds

- The grey "held by Hipo" block (about 90% of the bar) splits into six hatched segments, community, liquidity, team, marketing, treasury and advisers, each the real balance the gauge now publishes as `hpo.market.locked_supply`, with a list under the three figures (amount and share per wallet). The held total stays visible, so the 90% is legible rather than hidden. A label the site does not know, or a gap between the sections and the held total, shows as "Other project wallets". Shares print to one decimal and sum to 100.0, the largest section taking the remainder.
- The six allocation colours become tokens, `--color-alloc-*`, one value per scheme, read by the donut, its legend, the bar and the list. The old ones were about 2:1 on white, team blue and marketing purple were 3 CIELAB units apart for red-green colour-blind readers, and marketing sat 7 units from the circulating purple; the new ones were chosen with `palette-check.py` (every pair at least 15 units apart under the three colour-vision types, every fill 3:1 on its surface).
- The ember (burned figure and segment) is deepened to `#cf7f00` in the light scheme only, because the brand amber is 1.8:1 on white (Behrang, 2026-10-21).
- Without the gauge field, or with sections summing to more than the held total, the bar is today's three-segment bar and the list is hidden; the five-minute refresh switches between the two without a reload, unused segments leave the layout (a zero-width one still takes its gap) and the bar's label refreshes with the figures. `heldNote` now reads "six project wallets, released on a schedule".
- English only for now; the ten other locales follow after review, so the i18n gate fails until then. Spec: `specs/hpo-supply-bar-sections.md`.

## 2026-10-20 — Season 5 card on the Rewards page

- `/rewards/` gets a "Season 5" card above the HPO card: end date and time in the reader's zone, days left (hours under one day), one of three statuses (penalty, claimed, not claimed) and the past claims with a tonviewer link when `tx_hash` is set. The yes/no comes from the backend; the site computes nothing. The card hides itself until `/wallet-rewards` sends `season`.
- The claim caption is now two labelled lines, boosted HPO and revenue-share GRAM, each only above 0.01.
- Counts are written as "Days left: {count}" because the catalogs have no plural mechanism.
- After review: the hours line branches on the time left (the rounded day count made it unreachable), a claim whose request time did not parse shows "—" and never counts as the season's claim, a malformed season or record cannot crash the page, a response with `season` but no verdict hides the card, and the claim hint says a claim needs 100 HPO and costs 1 GRAM. Left open: the countdown refreshes with the data poll, not every minute.
- The 14 new keys are translated into the ten other locales (2026-10-21, after the English review), hashes updated, the full build passes. A claim is dated by its on-chain time (`claim_time`) when the backend recorded one, else by `request_time`, the same order as the backend's season rule, so a claim in the last minutes before the end counts (Behrang, 2026-10-21). A claim time or season bound beyond the Date range is treated as unknown instead of crashing the page (re-check finding). In Persian, "view" is دیدن. Spec: `specs/season-5-card.md`.

## 2026-10-18 — Fully diluted value under the supply bar; the Stats page drops its volume rows

- The tokenomics card says, under the supply bar, what all 977M HPO are worth at today's price (the fully diluted value, $4.1M on this date) and that the market cap counts only the 45.6M in circulation, because a reader coming from CoinGecko sees its $4M there and $193K here and needs the gap explained where it is drawn (`hpo.tokenomics.fdv`, refreshed with the other figures).
- The Stats page's hGRAM and HPO cards lose their "Total volume" row, which has shown a dash since both prices became derived from the chain: the gauge has no trade volume for either, and a pool's daily volume of a few thousand dollars says little (`app.statsPage.totalVolume` removed), and the HPO card gains the circulating supply row the hGRAM card has, from the gauge's pool-derived figure. Declined: taking volume from the STON.fi and DeDust APIs, an indexer's figure; pool liquidity in its place is left open.

## 2026-10-17 — The HPO price chart gets the Stats page's ranges and a hover readout

- The hero chart on `/hpo/` has the five range pills of the Stats page (24H, 1W, 1M, 3M, 1Y; the month at first) and shows, on hover, touch or keyboard, the price and the time of the picked point in the card's own price row, because a fixed 30-day line with no labels answered neither "what was it last week" nor "what was it on that day".
- The line breaks at a data gap and is coloured by the chosen window, as before; the SVG is sized to the card so the hover dot is round; a failed fetch shows the Stats page's "Couldn't load history" in the chart's place.
- The chart is no longer a link: the CoinGecko link moved to the sentence under the card (`hpo.hero.compare`, `hpo.hero.compareLink`; `hpo.hero.chartLink` removed). The pills and the chart messages reuse the `app` catalog, so only the two new keys were translated.
- Declined: axes and gridlines on the hero chart, a data table under it, remembering the chosen range. Known: 3M and 1Y show the step of 2026-10-17 when the price moved from CoinGecko's figure to the pools'.

Spec: [specs/hpo-chart-ranges-and-hover.md](specs/hpo-chart-ranges-and-hover.md)

## 2026-10-17 — The HPO sparkline is green or coral by its direction

- The hero chart's line and fill are green when the last point of its 30-day series is at or above the first, coral when below, the up/down rule of the 24h change figure applied to the chart's own window. The fixed purple of a few hours earlier made the colour say nothing; now it says what the chart shows (Behrang). `--color-hpo` stays for the supply bar's circulating segment.

## 2026-10-17 — The tokenomics card shows where the 1B HPO are today

- The card on `/hpo/` keeps the allocation donut and gains a supply bar under it: burned, in circulation and held by Hipo, as shares of the 1B minted, with the three figures and percentages beneath. A 2% burn was a dot on the ring and the circulating supply was not on the card at all; a labelled bar is what unlock trackers and burn sites use for shares this small. The donut's hole now reads "1,000,000,000 HPO minted once"; the burned count-up moved to the burned figure.
- The burned figure comes from the gauge's total supply (1B minus it) instead of a TON v4 `get_jetton_data` run in the browser, so it is baked at build time and refreshed with the other figures, and cannot disagree with the circulating supply beside it. The v4 reader and the inner burn arc are gone.
- New tokens `--color-ember` and `--color-ember-glow` for the burned segment and swatch, the arc's old raw hex.
- All eleven locales. Declined for now: a released-per-allocation bar on each legend row, which needs per-wallet balances from the gauge and a footnote on the team row. Spec: `specs/hpo-tokenomics-supply-bar.md`.

## 2026-10-17 — The HPO sparkline in the coin's purple, and the price arithmetic under it

- The HPO page's price sparkline is drawn in a new `--color-hpo` token, the coin's purple, lifted
  for the dark scheme: in the coral accent the line read as a loss at a glance (Behrang), and green
  would read as a gain whichever way it points.
- The "Source" line under the hero card becomes one sentence on how the price and market cap are
  computed from the STON.fi and DeDust pool reserves, with the docs link, since the explanation
  belongs on the page and not only in the docs. All eleven locales.

## 2026-10-17 — The HPO page says where its price and supply come from

- The gauge derives HPO's price from the STON.fi and DeDust HPO/hGRAM pools on chain since
  today (gauge's `specs/hpo-price-from-pools.md`), after CoinGecko published it 12% low from a
  mis-read pool, so the HPO page's "Source: CoinGecko" line now names the pools and links the
  docs section that spells out the arithmetic; the CoinGecko chart link stays as a comparison.
- The hero card and the home page's HPO panel show the circulating supply in place of the 24h
  volume, which the gauge no longer has for HPO and which would have read "—" for good; the
  supply is what explains the market cap next to it. The 24h change stays hidden while absent,
  as the markup already allowed.
- `hpo-tokens-distribution.md` gains a "Circulating supply, and the price on hipo.finance"
  section: price, total and circulating supply, market cap, and why the change and volume are
  not shown; `public/llms.txt` carries the same in one paragraph.
- Left alone: the dApp's Stats page, whose HPO row already shows the circulating supply and a
  dash for an unknown volume; a fully diluted value beside the market cap, not asked for.

## 2026-10-17 — Drop the "XP feeds your seasonal level-up" line from the docs

- Removed the last sentence of "How to Earn XP" on the Hipo Club docs page, "XP feeds your seasonal level-up (see How Leveling Works)", because Behrang asked for it to go; the "How Leveling Works" section right below still explains the seasonal upgrade.
- Shortened the glossary's XP entry the same way: it no longer says XP drives the seasonal level-up, and keeps the link to the Hipo Club page.
- Both edits made in English and in all ten released locales; translation hashes refreshed and the full build passes.

## 2026-10-16 — HPO reward rate 0.0015295

- Hipo Rewards docs, all 11 locales: HPOrewardRate 0.0021902 → 0.0015295, read from the `wallet-rewards` API; the HPO-per-year line and the annual table are recomputed with 365-day years, as `/vs/` computes them, so the two pages show the same figures.
- The boost's worth is revalued at the 16 October prices (HPO $0.00414, GRAM $1.39): ~0.22 pp at Level 1 and ~2.2 pp at Level 10, was 0.18 and 1.8 at the 29 August price. Scaling only for the new rate and keeping the August date was declined, because HPO's price has nearly doubled since then.
- `/vs/` already reads the rate live at build time; only its fallback in `src/data/club.ts` moves to the new rate.

## 2026-10-13 — Specs through the shared skill

- Removed the repo's own `/spec` command (`.claude/commands/spec.md`): the shared `/team:spec` of
  the `claude-team` plugin writes to the same `specs/` folder and adds what the command lacked, the
  three levels, definitions, acceptance criteria, the check of each criterion and the money-audit
  line. Two commands of the same name with different behaviour were the drift the join guide warns
  about.
- The command's website-specific interview topics (where a feature lives, its states, mobile and
  dark mode, the data source) are now four lines in `AGENTS.md`, under "Before you change the site".
- Unchanged: the 26 specs already in `specs/` keep their old structure.

## 2026-10-12 — Firefox mobile turned menu taps into a page refresh

- Reported from Firefox mobile: opening the hamburger menu on the home page and tapping **Stats** refreshed the page instead of navigating. Firefox for Android arms its pull-to-refresh gesture whenever the document is at scroll top, and the site header is not sticky — so the menu can only ever be opened from scroll top, which means the gesture is armed for every tap inside it. The menu is a column of in-flow links with no scroller of its own to absorb the touch, so a tap that drifts a few pixels downward becomes the gesture, Gecko cancels the touch sequence, and the link never fires.
- `html.menu-open { overscroll-behavior-y: none }` in `global.css`, with the class put on `<html>` while the menu is open by `landing-menu.js` (static pages) and by a `useEffect` in `app/Header.tsx` (app pages, which load the same stylesheet). It is one rule because the two headers deliberately mirror each other.
- Measured at a 360×640 phone viewport: with the menu open the document is at `scrollY` 0 and **Stats sits at y=420, DeFi at y=467** — the bottom third of the screen, which is exactly where a thumb reaching down drags furthest. That is why the lower items are the ones that misfire and Home never does.
- Scoped to the open menu rather than set site-wide, deliberately: pull-to-refresh is a browser affordance, and it stays available everywhere else on the site. Say so if it should go everywhere — it is a one-line change.
- `none` rather than `contain`: only `none` is unambiguously specified to suppress the overscroll affordance itself, and all it costs here is the bottom-edge glow while the menu is open. On `<html>`, not `body`, because the root element's value is what propagates to the viewport.
- Could not be reproduced here — pull-to-refresh is Firefox for Android only, and desktop Firefox has no such gesture. What was verified in a browser at phone size: the class and the computed `overscroll-behavior-y: none` appear on open and are gone on close, on both the static and the app header, and the Stats link still navigates. The property is honored by Firefox for Android, which is the one step taken on documentation rather than measurement.
- Left open: the hamburger still has no `aria-expanded`, in either header. Unrelated to this bug, so not touched.

## 2026-10-12 — TON Connect 5.0.1

- `@tonconnect/ui` 5.0.0 → 5.0.1, a patch published the night before. Lockfile only: the `^5.0.0` range already allowed it, and `@tonconnect/sdk` stays at 5.0.0.
- Its published type surface is **byte-identical** to 5.0.0, so this is a behaviour fix with no API change; there are no release notes and no changelog in the tarball, which is why the types were diffed directly.
- The two internals this repo pins to were re-checked and are unchanged: the restored-session key `ton-connect-storage_bridge-connection`, and the `_goober` / `data-tc-dropdown-container` / `data-tc-list-notifications` / `tc-using-mouse` markers that `keepRuntimeStyles` and `trackInputModality` hang off.
- **It costs 28 KB gzipped.** The lazy TonConnect chunk goes 119.7 → 147.9 KB gz, from an 18% jump in the package's own bundle, which is a lot for a patch. Only a visitor who opens the wallet modal pays it, and the eager island is unchanged at 52.1 KB gz, so the code splitting still holds the line — but worth watching if they keep growing.
- Verified in a browser in both colour schemes: the modal opens, lists Gram Wallet, Walt, Keeper and My Wallet, and themes correctly (white surface on cream in light, `rgb(43, 36, 35)` on `rgb(32, 27, 26)` in dark).

## 2026-10-11 — Hipo Club: rewards can be withdrawn from 100 HPO

- The withdrawal threshold of Hipo Club HPO rewards reads 100 HPO, was 1,000 HPO, in the docs (Hipo Club, Hipo Rewards, incentive programs, wallets and rewards) and the two FAQ answers, in English and all ten locales: 8 mentions per language, each in the locale's own digits. It follows the live minimum (club-server `9fa4197`, club-web `8b3922e`). Only the number changed; no sentence was retranslated; the translation hashes of those 6 entries per locale were refreshed.
- Left open: some pages say the balance "passes" 100 HPO, while exactly 100 is withdrawable; and no page mentions the 1 GRAM withdrawal fee, which at this minimum can be worth more than the withdrawal.

## 2026-10-11 — [detailed report](changelog/2026-10-11-tonconnect-5.md)

- Took `@tonconnect/ui` 5.0.0, for the improved Gram Wallet support in the connect modal.
- Re-verified the two TonConnect internals this repo pins to: the restored-session storage key and the goober/portal DOM hooks.

## 2026-10-10 — The session notes split by area

- The session notes are now `AGENTS.md`, and `CLAUDE.md` is one line, `@AGENTS.md`, that loads it, so that other tools read the same notes.
- The notes on blog, docs, the app, styling and translations moved to `.claude/rules/`, one file each, and load only when a file of that area is opened; the text is unchanged.
- Why: the old file was 29 KB and was loaded in every session; `AGENTS.md` is now 8 KB.
- Left in `AGENTS.md`: the notes on `llms.txt`, the brand kit and the two sitemap notes, because they are not about one area.

## 2026-10-08 — New post: Why Is Hipo's APY Higher, and Is It Safe?

- Added `/blog/why-hipo-apy-is-higher/` from the blog owner's draft, with its cover and one section image; the rates and the APY in it were read from the chain on 8 October.
- Linked it from the Q2 benchmark, TON Validator Penalties and What Is Liquid Staking, so the new post has internal links; the same three edits are owed on the Medium copies.
- A `seoTitle` or `description` over the Editorial Hub's limit now warns in the build output and no longer fails the build, because this post's SEO title is 60 characters and the owner's wording is kept.
- Declined: `FAQPage` structured data for the "Common questions" section (as in `specs/blog-migration.md`), and a risk table in place of the bulleted list.

## 2026-10-08 — English first, written in the repo

- `CLAUDE.md` now states the rule for every session here: English first, other locales only after the person's approval, and a push to `main` deploys at once.
- The procedure is a skill of this repo, `.claude/skills/locales/`; it was in one person's own setup until now.
- Spec: `specs/repo-skills.md` in the team's `claude-team` repo.

## 2026-10-07 — The team's rules in one place

- `CLAUDE.md` no longer repeats how sessions plan and delegate; it names the team's `rules/team.md`, so that there is one text of those rules.
- Spec: `specs/repo-notes-cleanup.md` in the team's `claude-team` repo.

## 2026-10-07 — One changelog, no detailed report per change

- A change now gets one entry here and no file in `changelog/`, so that there is one place to read and it stays short.
- The reasoning moves to the entry (why, in a clause) and to the spec in `specs/` when the change has one.
- The reports already in `changelog/` stay, and older entries keep their links to them.
- Spec: `specs/team-rules.md` in the team's `claude-team` repo.

## 2026-10-07 — Shared `deep-reasoner` and `fast-worker`

- The repo's own two agent copies in `.claude/agents/` were removed; sessions use the ones of the team plugin, so there is one text of each.

## 2026-10-07 — [detailed report](changelog/2026-10-07-drop-telegram-analytics.md)

- Dropped the Telegram Analytics script from the dApp pages: 408 KB of third-party JS, registered to a domain that no longer serves the app.
- Google Analytics, which already separates Mini App from web traffic, is now the site's only analytics.

## 2026-10-06 — [detailed report](changelog/2026-10-06-pull-request-build.md)

- Added a workflow that builds every pull request to `main`, so a broken build is seen before merge.

## 2026-10-04 — [detailed report](changelog/2026-10-04-stats-table-newest-first.md)

- Sorted the `/stats/` chart data tables newest first, so they open on the latest sample instead of the range's start.

## 2026-10-03 — [detailed report](changelog/2026-09-29-blog-migration.md)

- Added an English-only blog at `/blog/` with all 22 posts imported from Medium.
- Added post pages, an RSS feed, per-post OG images and a blog sitemap.
- Pointed the footer's Blog link at `/blog/` instead of Medium.
- Added `scripts/import-medium-posts.mjs`, the one-time Medium importer.
- Added forwarding pages for two renamed GitBook-era docs URLs.

## 2026-10-01 — [detailed report](changelog/2026-10-01-chart-readout-follows-hover.md)

- Made every `/stats/` chart readout follow the hover, and deleted the tooltip.
- Swapped each card's range label for the hovered timestamp, and tinted the readout row while hovering.
- Hid the range delta during hover, and read a gap at the hovered time as `—`.
- Swept Keeper through the changelog and spec files too, and put Walt back above My Wallet.

## 2026-10-01 — [detailed report](changelog/2026-10-01-keeper-and-staking-screenshot.md)

- Retook the wallet-connect screenshot in the staking tutorial; it now shows Gram Wallet, Keeper and My Wallet.
- Updated that figure's alt text in all eleven locales, which the earlier rename had deliberately left stale.
- Renamed Tonkeeper to Keeper across the tutorials, two code comments and the glossary.
- Listed My Wallet above Walt on `/defi/`.

## 2026-10-01 — [detailed report](changelog/2026-10-01-wallet-rebrands.md)

- Renamed the `/defi/` partner wallets: TON Space is now Walt, MyTonWallet is now My Wallet.
- Repointed both links to `t.me/walt` and `mywallet.io`, and replaced both logos.
- Swept the two names through the hGRAM docs, the DeFi FAQ and the glossary in all eleven locales.
- Left the old name in one screenshot's alt text, which still shows the old branding.

## 2026-10-01 — [detailed report](changelog/2026-10-01-stats-chart-current-value.md)

- Gave every `/stats/` chart a readout row stating its current value, with the series' delta beside it.
- Removed the in-plot copy of that value, which sat at tick size in the tick band and was clipped on three charts.
- Dropped the tick-collision hack with it, so every y-axis label renders again.
- Superseded the spec's "no latest number in the header" rule, and fixed CLAUDE.md on which app pages have a body mirror.

## 2026-10-01 — [detailed report](changelog/2026-10-01-landing-stat-cards-link-stats.md)

- Linked the landing page's TVL, APY, holders and staking-fee cards to `/stats/`.
- Gave them the audit cards' hover lift, so both card grids on the page behave alike.

## 2026-09-30 — [detailed report](changelog/2026-09-30-vs-chart-early-years.md)

- Gave the `/vs/` comparison chart an eight-interval axis, so its early years read against a gridline.
- Put each protocol's final value under its name at the end of its line.
- Fixed the wash filling across a gap, tick labels collapsing at small stakes, and colliding end labels.
- Stopped an undrawn protocol's gauge sample from pushing `NaN` into the headline figures.
- Deleted the dead `growthSeries()` copy in `lst-geometry.ts`.

## 2026-09-30 — [detailed report](changelog/2026-09-30-hpo-card-price-compact.md)

- Made the HPO card's price row more compact: smaller type and tighter gaps, about 33 px shorter.

## 2026-09-30 — [detailed report](changelog/2026-09-30-hpo-card-latest-price.md)

- Added HPO's latest price and 24h change above the price graph on `/hpo/`, in every locale.

## 2026-09-30 — [detailed report](changelog/2026-09-30-hpo-card-figures-wrap.md)

- Stacked the HPO card's market cap, volume and holders as a list on phones, so they no longer break mid-word.

## 2026-09-30 — [detailed report](changelog/2026-09-30-hpo-price-chart-source.md)

- Added a "Source: CoinGecko" note below the HPO price chart card on `/hpo/`.
- Clicking the HPO price chart opens CoinGecko's HPO page in a new tab.
- Translated both new strings into all ten other released locales.

## 2026-09-27 — [detailed report](changelog/2026-09-27-ips-ratified.md)

- Marked the Hipo Fund Investment Policy Statement as ratified (v1.0, in force since 18 September 2026).
- Rewrote the Hipo Fund Wallets section as three 2-of-3 multisigs on TON, Ethereum and Bitcoin.
- Described the old single-signature wallet and the replaced Bitcoin wallet as they stand on-chain.
- Translated both pages into all ten other released locales.

## 2026-09-20 — [detailed report](changelog/2026-09-20-three-locales-and-pt-rename.md)

- Added the Spanish, Ukrainian and French locales, taking the site to eleven.
- Moved Brazilian Portuguese from `/pt-br/` to `/pt/`, with stubs for its three most-visible URLs.
- Dropped Chinese from the batch: no CJK font option fits the per-locale byte budget.
- Pinned the French narrow-no-break-space group separator in the amount-input selftest.

## 2026-09-20 — [detailed report](changelog/2026-09-20-language-preference-and-locale-lineup.md)

- Closed the language dropdown on an outside click, on Escape and on tabbing away.
- Remembered a picked language and honoured it once per session, before the first paint.
- Removed the Hindi and Italian locales permanently, with meta-refresh stubs for three `/it/` URLs.
- Reordered the dropdown to en, ru, id, pt-br, fa, ar, tr, de.

## 2026-09-21 — [detailed report](changelog/2026-09-21-stats-apy-line-weight.md)

- Muted the per-round APY line on `/stats/` to the faint text token.
- Made `LineChart` paint series back to front, so the primary line is never covered.

## 2026-09-20 — [detailed report](changelog/2026-09-20-vs-chart-inverted.md)

- Inverted the `/vs/` chart so Hipo is the top line and the other protocols fall away below it.
- Negated the chart's tick values, and direct-labelled Hipo's own line.
- Retranslated the chart's lead sentence into the nine other locales.

## 2026-09-20 — [detailed report](changelog/2026-09-20-vs-chart-axis-top.md)

- Fixed the `/vs/` chart's y-axis, whose top tick could land below the data.
- Brought the Tonstakers line and its end label back inside the chart frame.

## 2026-09-19 — [detailed report](changelog/2026-09-19-mobile-fit-fixes.md)

- Stopped the FAQ "Link copied" tooltip from widening the page on phones.
- Stopped the `/hpo/` hero from widening the page on phones in eight locales.
- Kept the Stake/Unstake toggle on one line in every locale.

## 2026-09-19 — [detailed report](changelog/2026-09-19-language-switcher-rollout.md)

- Made fa, ru, ar, de, hi, tr, it, id and pt-br `public`: language dropdowns and the suggestion bar are live.
- Put the language switcher in every header bar at every width, with a two-letter code on phones.
- Moved the inline nav to 1280 px and gave the dApp header a second row for Connect/Disconnect on phones.
- Fixed the docs language select, which did nothing on phones, and moved it out of the menu.

## 2026-09-16 — [detailed report](changelog/2026-09-16-vs-live-apy.md)

- Refreshed `/vs/`'s APY, fee and staked total in the browser, as the landing page already does.
- Re-derived the "You earn / year" column and the APY quoted in two sentences from that refresh.
- Added `vsValues()` and `VS_EXAMPLES` to `src/data/gauge.ts`, shared by the page and the script.

## 2026-09-16 — [detailed report](changelog/2026-09-16-vs-stake-label.md)

- Fixed the `/vs/` comparison card caption, which kept naming the default 100,000 GRAM stake.

## 2026-09-15 — [detailed report](changelog/2026-09-15-search-console-coverage-sitemaps.md)

- Split the sitemap into one file per locale × site/app/docs (30 files) for Search Console.
- Failed the build when the chunked sitemap is not written.
- Linked `/vs/` as "Fees compared" from the site and docs footers, and in context.
- Linked `/stats/` and `/unstake/` from the Hipo Stats and Unstaking docs pages.
- Translated the changes into all nine released locales.

## 2026-09-14 — [detailed report](changelog/2026-09-14-llms-links.md)

- Linked `/vs/` from `public/llms.txt`, with a paragraph pointing comparison questions at it.
- Listed the app pages, FAQ and missing docs pages in `llms.txt`, leaving out past programs.
- Fixed the `/hpo/` link's missing trailing slash in `llms.txt`.
- Left `robots.txt` unchanged: `Allow: /` and the sitemap already cover `/vs/`.

## 2026-09-14 — [detailed report](changelog/2026-09-14-vs-chart-follow-ups.md)

- Shortened the `/vs/` stake presets to compact labels and regrouped the row so
  the last chip no longer wraps.
- Added a daily exchange-rate collector and `/lst-rates` to `gauge`, plus its
  nginx route, so `/vs/` stays current without re-running the backfill.
- Merged that live tail onto the committed baseline at build time; an
  unreachable gauge leaves the page on the baseline.
- Linked `/stats/` to `/vs/` instead of adding a sixth chart there.

## 2026-09-14 — [detailed report](changelog/2026-09-14-realized-apy-comparison-on-vs.md)

- Backfilled two years of daily exchange rates for Hipo, Tonstakers, Stakee, KTON
  and bemo from historical blocks into `src/data/lst-rates.json`.
- Added a measured comparison to `/vs/` showing extra GRAM earned at Hipo, with a
  stake control and a build-time chart.
- Translated `/vs/` into all nine released locales; `ENGLISH_ONLY` in
  `lastmod.mjs` is now empty.
- Wrote `specs/realized-apy-comparison.md`, including two corrections the
  implementation forced on it.

## 2026-09-12 — [detailed report](changelog/2026-09-12-hipo-fund-investment-policy-statement.md)

- Published Hipo Fund's Investment Policy Statement (draft v1.5) at
  `/docs/hipo-fund/investment-policy-statement/`, with a `:::caution` marking it
  not yet in force.
- Added the sidebar entry between `Overview` and the quarterly reports, plus its
  label in all ten locales.
- Translated the page into the nine released locales; `check-i18n` stays at 100%
  coverage.
- Reworded the Hipo Fund overview paragraph that announced the policy as a future
  September 2026 publication — it now links the draft and names no date.

## 2026-09-10 — [detailed report](changelog/2026-09-10-connect-and-stake-in-one-tap.md)

- Upgraded `@tonconnect/ui` 2.4.4 → 3.0.2 for its `EmbeddedRequest` support.
- `/stake/` now folds the deposit into the connect URL, so a first-time staker
  opens the wallet once instead of twice.
- The submit button reads Connect & Stake once an amount is typed, in all ten
  locales; `/unstake/` is unchanged and cannot use the feature.
- An unanswered embedded request is settled by the existing on-chain queryId
  watch rather than resent, and a multisig account is diverted to its guidance.
- Fixed a race the feature opened: the button offered to connect while a stored
  session was still restoring, which signed the visitor out and dropped the
  deposit.
- Cut the post-signature wait: the gateway was serving a head block ~12 s stale,
  which every read in the wait loop inherited.
- Stopped announcing "Successfully unstaked" for a Full unstake that has only
  been queued, or for an instant one that rolled back: the wait now reads the op,
  not just the queryId, and has `queued` and `rejected` screens.
- A bounced transaction is read as a bounce instead of sitting out the full
  five-minute window and reporting the transaction as missing.
- The wait dialog's progress bar is indeterminate: its per-hop steps described a
  chain where the hops were observable, and they no longer are.
- Corrected the eager-island size in `CLAUDE.md`, which had drifted.

## 2026-09-10 — [detailed report](changelog/2026-09-10-hgram-priced-from-the-rate.md)

- `/stats/` drew hGRAM below GRAM, which the redemption rate makes impossible:
  `hipo_hton_current_price` is CoinGecko's weighted average of hGRAM's DEX
  tickers and most of that weight sits on an inverted STON.fi v1 ticker.
- Chart 4's hGRAM line is now `hipo_ton_current_price` × `hipo_treasury_hton_rate`,
  joined on timestamp, which is right across the whole history rather than only
  from a fix forward.
- The hGRAM stat card derives the same way from treasury state, and a zero volume
  from the gauge now renders `—` instead of `$0`.
- Added a caption naming the source of the hGRAM line, in all nine released
  locales.

## 2026-09-08 — [detailed report](changelog/2026-09-08-eager-sdk-import-broke-the-island.md)

- Adopted SDK 6.1.0's `computeApy()` in place of the inline formula, then reverted
  it: the value import pulled `@ton/core` into the eager island chunk, where the
  Buffer polyfill has not run, and every app page stopped hydrating.
- `AppIsland` went 186 KB → 472 KB and back; `/stats/`, `/stake/`, `/unstake/`,
  `/rewards/` and `/defi/` served 200 and rendered nothing in between.
- Renamed `roundDuration` → `windowDuration` with the treasury, and stopped
  `roundsPerYear` reading it — that one counts HPO payouts and needs a round
  length, so the rename would have halved every HPO figure on the page.
- Wrote the rule above the `apy` getter: no value imports from the chain packages
  in `Model.ts`, whatever the value does.

## 2026-09-06 — [detailed report](changelog/2026-09-06-no-horizontal-overflow.md)

- Fixed the horizontal scrollbar on `/hpo/`: the jetton address in the first FAQ
  answer had no wrapping rule behind it.
- Added the site-wide defence to `global.css` — `overflow-wrap: break-word` on
  `body`, `anywhere` on inline `code`.
- Gave the app header's wallet group, the HPO hero stat row and the banner text
  `min-w-0` so they can shrink instead of widening the page.
- Bounded the two bottom-left toasts to the viewport instead of `max-w-screen-sm`.
- Wrote the rule into `CLAUDE.md` after auditing all 523 built pages.

## 2026-09-05 — [detailed report](changelog/2026-09-05-treasury-abi-realignment.md)

- Bumped `@hipo-finance/sdk` to 4.5.0, which realigns the treasury parsers with
  today's borrower-fee contract upgrade and unbreaks the stake and unstake forms.
- The upgrade added `borrower_fee` to the `get_treasury_state` tuple, so the old
  SDK threw while parsing `collection_codes` and `treasuryState` was never set.

## 2026-09-03 — [detailed report](changelog/2026-09-03-multisig-wallet-app-flow.md)

- Keeper builds a real multisig request from the order link, so pressing Stake
  or Unstake now opens the wallet app directly, with no dialog.
- The copy fields and the `d`/`w` comment protocol became the fallback for when
  no wallet app opens, detected by the page still being in front.
- A dismissible note names the connected multisig after hand-off, because
  Keeper does not preselect it and the position lands in whichever wallet pays.
- The amount field clears once a wallet app has taken the link, and keeps its
  value when nothing did.
- Twelve catalog keys retired, two added, and the docs and FAQ now lead with the
  wallet-app flow in English and all nine released locales.
- The block poller now runs every 10s instead of 30s, sized against the
  gateway's 120 r/m per-IP limit rather than lowered to 5s.
- `/stats/` polls at 5min instead of the form's 10s, matching the gauge, since
  only the rate card and the protocol fee there come off the block poller.

## 2026-09-03 — [detailed report](changelog/2026-09-03-multisig-partial-unstake.md)

- A multisig can now unstake part of its hGRAM: the app builds the order and
  shows the three values to copy into its own UI.
- The guidance dialog freezes its amount, rate option and query id when it
  opens, so a copied payload cannot drift.
- The destination is named as the holder's own hGRAM wallet contract, with a
  Tonviewer link to verify it.
- The docs and FAQ no longer say a partial unstake is impossible, in English and
  all nine released locales.
- A rejected clipboard write in the dialog's copy fields is handled.

## 2026-09-03 — [detailed report](changelog/2026-09-03-brand-kit-rebuild.md)

- The brand kit ZIP is now generated by `npm run brand-kit` from the live marks
  in `public/` plus the two lockups in the new `brand/`.
- hGRAM added (flat and 3D), HPO gained a derived flat coin, hTON moved to a
  `hTON (legacy)` folder.
- Every logo now ships in a light-background colorway, and the logotype ships on
  its own in coral, cream and ink.
- App icons, a palette sheet with CSS and text, and a README of brand rules added.
- `/docs/brand-kit/` copy rewritten in English and all nine released locales.
- The first deploy shipped a 404 — the ZIP was staged as a deletion; restored,
  and the build now reads the archive back before reporting success.

## 2026-09-01 — [detailed report](changelog/2026-09-01-comma-keypad-decimal.md)

- A group symbol that cannot possibly group now reads as the decimal, so `22,22`
  and `0,3` are valid on the English page for every visitor, not just ones whose
  device region matched.
- `keypadDecimalOf` and its `Model` memo deleted; `navigator.language` is the
  system region, not the keyboard, and could not answer the question.
- `1,000`, `1,234,567` and Hindi `12,34,567` are unchanged, as are `fa`, `ar` and
  `ru`, whose group marks never reach the branch.
- The amount field normalises on blur, so the number the parser read is visible
  before Stake is pressed.
- A keystroke that types the amount into a dead end is refused, so the field can
  no longer accumulate `0,,,546164,`; the new `isViablePrefix` is brute-forced in
  both directions by the selftest.

## 2026-09-01 — [detailed report](changelog/2026-09-01-verify-page-translations.md)

- `/verify/` moved into `src/components/routes/VerifyRoute.astro` with a `[locale]`
  twin, so it is built and `hreflang`-linked in all ten locales.
- New `verify` catalog namespace, plus `seo.verify.*`, translated into all nine
  released locales.
- `site.footer.verify` translated in every locale; the site and docs footers now
  link `/<locale>/verify/` through `localizedPath`.
- Latin addresses, handles and hostnames on the page carry `dir='ltr'` so they hold
  their order in Persian and Arabic.
- `/verify/` moved from `ENGLISH_ONLY` to `ROUTES` in `src/data/lastmod.mjs`.
- `@HipoGuru` added to the team accounts on `/verify/`, in all ten locales.

## 2026-08-31 — [detailed report](changelog/2026-08-31-verify-addresses-and-footer-link.md)

- `/verify/` prints each wallet's raw address, in both the `UQ…` and `EQ…` forms,
  derived at build time from one string with `@ton/core`.
- The addresses are selectable monospace with a copy button, reusing the clipboard
  core in `src/scripts/anchor-copy.ts` via a new `data-copy-text` hook.
- `SiteFooter.astro` links `/verify/` on every page in every locale; a new Starlight
  `Footer` override adds the same link under `/docs/`.
- `site.footer.verify` added to all ten catalogs, English string everywhere, since
  `/verify/` itself is English-only.

## 2026-08-30 — [detailed report](changelog/2026-08-30-sitemap-lastmod.md)

- Dated every sitemap URL with a `<lastmod>` taken from the git history of that
  page's content inputs, not the build time.
- Excluded layouts, components and the shared `site.json`/`seo.json`/`app.json`
  from a page's date, so a refactor no longer claims pages changed.
- Guarded against shallow clones and uniform histories by emitting no dates at all.
- Set `fetch-depth: 0` on the deploy workflow's checkout.

## 2026-08-30 — [detailed report](changelog/2026-08-30-hipo-fund-docs-rewrite.md)

- Rewrote the Hipo Fund overview and expanded the August 2026 report; no snapshot
  figure changed.
- Corrected three published tables that did not reconcile, and the GRAM benchmark.
- Added an editor's note to the August 2025 report, whose +21.64% "Growth" counted
  the Season 2 claim as return; the real figure is about 4.8%.
- Retitled all four fund pages and their sidebar entries, with unique meta
  descriptions.
- Synced all nine released locales through both rounds; figures verified identical
  across every digit set.

## 2026-08-29 — [detailed report](changelog/2026-08-29-cwv-fonts-and-inp.md)

- Search Console's mobile LCP and CLS issues name only `/`, so the fix is the landing page's font
  chain, not this morning's dApp work: new `FontPreload.astro` preloads the first screen's faces
  per locale, ahead of the stylesheet.
- The 107 KB hero art is now a `<picture>` with a `media` source, so phones — where it is
  `hidden` — stop fetching it, and it carries its intrinsic dimensions.
- First pass at INP: Astro's prefetch was on `hover`, which never fires on a touchscreen, so every
  tap was a cold fetch; `defaultStrategy` is now `viewport`.
- The static shell's Connect and menu buttons are `disabled` — inert mirrors that registered taps
  while the island hydrated.
- `App.tsx` drops the shell in a `useLayoutEffect`, closing a frame where it and the island were
  both laid out.

## 2026-08-29 — [detailed report](changelog/2026-08-29-hipo-rewards-page.md)

- Rewrote Hipo Rewards with the HPO boost formula, the level-coefficient table, a
  worked annual-reward table and the boost's value in percentage points.
- Corrected the reward base to the current GRAM value of the stake, verified
  against reward history and the backend.
- Fixed the level coefficients: Level 5 is 3×, not 5×.
- Dropped the staking-XP claim from the Club page and the glossary — Season 5
  grants no XP for staking.
- Same changes in all nine locales, hashes regenerated.

## 2026-08-29 — [detailed report](changelog/2026-08-29-verify-and-vs-pages.md)

- New `/verify/`, the canonical list of Hipo's official wallets, contracts,
  Telegram channels and social accounts, linked from outreach messages.
- New `/vs/`, the campaign landing page for the 0% protocol fee, with every
  figure baked into the HTML at build time.
- New `src/data/club.ts` reads the Hipo Club reward rate and level coefficients
  at build time; the draft's linear `× level` formula was wrong.
- `SEO.astro` and `LandingLayout` take a `localized` prop, so English-only pages
  stop emitting `hreflang` for locale URLs that do not exist.
- `public/llms.txt` points at `/verify/` for the anti-impersonation list.
- Amount inputs read the decimal key the visitor's own keypad offers, so a
  comma-decimal phone can type `0,3` on the English site.

## 2026-08-29 — [detailed report](changelog/2026-08-29-sdk-ton-core.md)

- `@hipo-finance/sdk` 4.4.0 depends on `@ton/core` instead of the untree-shakable
  `@ton/ton` barrel; `chain.ts` now takes `TonClient4` off it too.
- The chain chunk drops from 144 KB to 122 KB gzipped; the wallet contracts,
  multisig helpers and mnemonic tooling are gone from it.
- Both importers had to change before anything shrank — fixing only the website
  had previously measured a 28-byte saving.

## 2026-08-29 — [detailed report](changelog/2026-08-29-stats-cards-seed.md)

- The Stats page's hGRAM/GRAM rate, staking fee and three "over 1M" deltas are
  now in the HTML instead of filling in after load.
- New `src/data/stats.ts` seeds them from a build-time Prometheus fetch, keeping
  only the endpoints each delta needs rather than ~70 KB of history.
- `protocolFee` falls back to the gauge, which already carried it.
- The static shell now covers `/stats/`: title, range pills and all four cards.

## 2026-08-29 — [detailed report](changelog/2026-08-29-static-app-shell.md)

- The dApp pages now paint the app chrome at build time instead of a spinner —
  new Astro mirrors of the island's markup in `src/components/app/shell/`.
- The stats tiles carry real figures: `AppLayout` inlines the gauge payload as
  `#gauge-data` and the island seeds itself from it, so nothing blinks.
- Crawlers now get the app UI and its live numbers where they used to get
  "Loading the Hipo app…".
- Settled the `@ton/crypto` follow-up: it cannot be trimmed from this repo, the
  `@ton/ton` barrel arrives through `@hipo-finance/sdk`'s own require.

## 2026-08-29 — [detailed report](changelog/2026-08-29-app-island-code-splitting.md)

- The app island dropped from 312 KB to 48 KB gzipped: the TonConnect and TON
  chain stacks are now behind dynamic imports.
- The wallet layer loads on a Connect press, or up front only when a stored
  session is found; the chain layer loads on every page except `/defi/`.
- New `src/components/app/chain.ts` owns every runtime value from `@ton/*` and
  the sdk; `Model.ts` keeps only type imports. `pollyfills.ts` moved there too.
- Corrected the previous entry: `/stats/` does read the chain, so it was not a
  candidate for a wallet-free island.

## 2026-08-29 — [detailed report](changelog/2026-08-29-bake-live-numbers.md)

- Live APY, TVL and holder counts are now baked into the landing and HPO pages
  at build time, so crawlers see real numbers instead of an em dash.
- Both client scripts now format through the same `gaugeValues()` as the build,
  so the browser refresh writes back exactly what was baked.
- The deploy workflow rebuilds every 6 hours to keep those numbers fresh.
- Declined a proposed SSR rewrite: measurements put ~77% of the app island in
  the TON/wallet stack, which SSR would ship unchanged.

## 2026-08-29 — [detailed report](changelog/2026-08-29-locale-font-popularity.md)

- Re-picked the per-script fonts for popularity: `ar` → Cairo, `fa` display →
  Lalezar, `ru` → Roboto + Nunito, `hi` body → Poppins.
- Arabic no longer borrows Persian's Vazirmatn; it has its own `html[lang='ar']`
  block and runs Cairo in both roles.
- Dropped Tajawal after finding it lacks the Arabic decimal and thousands
  separators that `Intl` emits in every `ar` number.
- Replaced Comfortaa with Nunito after browser checks showed Russian headings
  rendering their Cyrillic and Latin halves at visibly different weights.
- Dropped the duplicate `--font-heebo` token; `HpoLayout` now uses `font-body`
  like the other two layouts.

## 2026-08-26 — [detailed report](changelog/2026-08-26-club-page-cross-link.md)

- The Hipo Club page no longer says selling is the only way to lose a level; it
  names both ways and links to Using Multiple Wallets.
- The retention rule is now stated on the Club page too: the amount is summed
  across all connected Club wallets, so moving HPO between your own is free.
- Same edit in all ten locales, hashes regenerated.
- Closed four follow-ups settled by the maintainer: backend deployed, translations
  ship without native review, `borrower.yaml` on v2, reporter thanked.

## 2026-08-25 — [detailed report](changelog/2026-08-25-settle-v1.md)

- Counted protocol v1 on mainnet before deciding it: 211 holders left, ~291 GRAM
  (~$422) in total, largest position ~$12.
- Removed the v1→v2 upgrade path from the dApp — `OldWalletUpgrade.tsx`,
  `OldTreasury.ts` and their whole `Model.ts` surface.
- Dropped the five `app.oldWallet.*` keys from all ten locales and regenerated
  the nine `meta.json` sidecars.
- `readLastBlock` no longer awaits a legacy-contract read, so a dead v1 endpoint
  can no longer trip the healthy v2 error path.

## 2026-08-25 — [detailed report](changelog/2026-08-25-retention-counts-all-wallets.md)

- Retention now sums HPO across all of a user's club wallets, so the page no
  longer asks them to connect the HPO-holding wallet last.
- Five steps became three; recovery gained "connect the wallet that already
  holds it" as an option.
- New caveat the page has to carry: only wallets connected in the Club app
  count toward retention, not ones registered on the website.

## 2026-08-25 — [detailed report](changelog/2026-08-25-unreachable-message.md)

- Added an `unreachable` wait state so a failed read no longer claims the
  transaction did not happen.
- The poll loop now rides out read failures for the whole `validUntil` window.
- New `app.wait.unreachable*` strings in all ten locales.

## 2026-08-25 — [detailed report](changelog/2026-08-25-retry-backoff.md)

- `retry` rescheduled failed attempts with no delay, spending all ten in a
  couple of seconds.
- Reads now retry 30 times, 1 second apart, so a hiccup no longer surfaces as
  "Cannot find your transaction" after a stake that landed.
- `console.warn('retry', …)` now fires from the first failed attempt.

## 2026-08-25 — [detailed report](changelog/2026-08-25-dapp-analytics-events.md)

- Added `wallet_connect`, `stake_initiated`, `stake_confirmed` and
  `unstake_confirmed` GA4 events to the dApp.
- Gated `wallet_connect` on `connectionRestored` so restored sessions are not
  counted as new connects.
- Added `src/components/app/analytics.ts`, a no-op when `gtag` is absent.

## 2026-08-25 — [detailed report](changelog/2026-08-25-multiple-wallets-docs.md)

- New `/docs/wallets-and-rewards/` page: how rewards follow wallets, and the
  airdrop rule that resets a club level when a different wallet is connected.
- Written in all ten locales, with the sidebar entry under Tokens & Governance.
- Prompted by a large holder's support question; the underlying check reads
  only the most recently connected wallet.

## 2026-08-25 — [detailed report](changelog/2026-08-25-yearly-hpo-reward-round-count.md)

- "Rewards after a year" annualized the per-round HPO with a hardcoded
  `20 * 12` = 240 rounds, a stale ~36-hour round, halving the figure.
- The count now comes from the live round boundaries, as the `apy` getter
  already did.
- The legacy `webapp` carries the same bug but is archived and read-only;
  confirmed retired, so the fix was not needed there.
- Reported by a user, who diagnosed the old reward cycle correctly from the
  ratio alone.

## 2026-08-25 — [detailed report](changelog/2026-08-25-banner-cls.md)

- Decided the promo banner's visibility before the first paint instead of
  revealing it after load, removing the home page's main layout shift.
- Moved the banner's storage key and codes into `src/scripts/banner-constants.js`.
- Re-applied the banner state on `astro:after-swap`, which ClientRouter would
  otherwise strip from `<html>`.

## 2026-08-25 — [detailed report](changelog/2026-08-25-google-analytics.md)

- Added Google Analytics 4 to every page, including `/docs/`, which Starlight
  builds outside `SEO.astro`.
- Sent a `page_view` on `astro:after-swap` so the dApp's client-side navigation
  is counted.
- Tagged every hit with `hipo_platform` (`telegram_mini_app` or `web`), and
  moved the TMA probe above `<SEO>` so it is set in time.

## 2026-08-24 — [detailed report](changelog/2026-08-24-nine-locale-translation.md)

- Translated the site into six new locales (`ar`, `de`, `it`, `tr`, `id`, `pt-br`) and resynchronised `fa`, `ru`, `hi`.
- Grew `GLOSSARY.md` to a binding terminology sheet and style block for all nine locales.
- Expanded the four docs-merge redirects per locale in `astro.config.mjs`.
- Flipped all nine locales from `draft` to `indexed`, and documented the locale URLs in `public/llms.txt`.
- Merged the light-theme work from `main` and translated its new copy into all nine locales.

## 2026-08-24 — [detailed report](changelog/2026-08-24-anchor-copy-links.md)

- Added a hover-revealed copy-link icon to every `/faq/` section and question (49 icons).
- Added the same to the `/hpo/` section headings and FAQ answers (13 icons).
- New `AnchorLink.astro` + `anchor-copy.ts`: a plain click copies the absolute URL, modified clicks still navigate.
- Added `site.anchor.copy` / `site.anchor.copied` to the English site catalog.

## 2026-08-24 — [detailed report](changelog/2026-08-24-docs-formatting-sweep.md)

- Wrote alt text for all 22 docs images and removed the 21 empty figcaptions.
- Normalised heading levels across 30 docs pages and stripped bold from headings.
- Replaced the `\ <sub>` wallet run-ons with tables and removed stray `<br>`.
- Repacked both brand kits from `.rar` to `.zip` and corrected the brand-kit copy.
- Added deep-link anchors to the `/hpo/` sections and FAQ answers, with per-question JSON-LD URLs.

## 2026-08-24 — [detailed report](changelog/2026-08-24-fund-report-docs-restructure.md)

- Generated the Hipo Fund quarterly report (Aug 24, 2026) from on-chain data
  via the new `scripts/hipo-fund-snapshot.mjs`.
- Restructured the docs sidebar into 9 groups with dated archive labels and
  four redirected merges.
- Added the Fees & Gas, Risks, Contracts & Audits, Glossary and Staking
  Without the App pages.
- Rewrote `/docs/` as a hub.

## 2026-08-23 — [detailed report](changelog/2026-08-23-footer-cta.md)

- Replaced the footer's "Join Hipo on Telegram" strip with a "Start Staking
  GRAM" CTA linking to `/stake/`.
- Hid that footer CTA on the app pages, where it duplicates the page you are
  already on.
- Rewrote the 404 page around the hippo artwork, keeping its two links.
- Added the missing `<meta name="viewport">` to the 404 page.

## 2026-08-23 — [detailed report](changelog/2026-08-23-faq-restructure.md)

- Restructured the site FAQ from 67 questions in 10 sections to 40 in 9, with
  old anchors aliased client-side.
- Rebuilt the HPO page FAQ as 7 items, adding the HPO contract address,
  profit-share payout details and how to vote.
- Added FAQPage JSON-LD to `/faq/` and `/hpo/`.
- Kept draft-locale docs out of the build; recorded the seasonal-burns change
  (history since Season 4).

## 2026-08-23 — [detailed report](changelog/2026-08-23-content-accuracy-fixes.md)

- Reviewed the FAQ, HPO page and docs for structure, ambiguities and cuts,
  and audited every link (0 dead of 119).
- Fixed the accuracy findings per `specs/content-accuracy-fixes.md`: minimum
  stake, audit list, Hipo Gang → Hipo Club, reward cadence, hardcoded APY,
  Hipo Club Season-4 model, TVL milestones, Why-TON, testnet claim, typos.
- Re-pointed the DEX swap links in `Model.ts` and the unstaking tutorial off
  the pre-rename `hTON` symbol.
- Mirrored every change in the fa, ru and hi twins and refreshed their hashes.

## 2026-08-22 — [detailed report](changelog/2026-08-22-light-theme.md)

- Added a site-wide light palette (landing, dApp, docs, 404, Mini App),
  selected by `prefers-color-scheme` only — no toggle.
- Split coral into `--color-accent` (foreground, darkens on cream) and
  `--color-accent-fill` (solid brand coral); swept `bg-accent` accordingly.
- Added `hipo-light.svg`, and started the docs on `data-theme` from the media
  query instead of pinning it to dark.
- Turned the home page's "How Hipo works" steps into a snapping horizontal
  carousel below `sm`.
- Moved the security-audits section to the end of the home page and dropped
  `/join` from the Hipo Club button.
- Closed the "How Hipo works" row with a "Start Staking GRAM" CTA card linking
  to `/stake/`.

## 2026-08-22 — [detailed report](changelog/2026-08-22-multi-language-site.md)

- Added site-wide i18n: locale registry, `/<locale>/` routes, catalogs,
  `prose` collection, Starlight locales, island catalog delivery, Intl
  formatting, per-script fonts, RTL-safe CSS.
- Translated Persian, Russian and Hindi to 100 % (catalogs, prose, docs,
  sidebar) and set them to `indexed` for the crawler-only launch.
- Added `scripts/check-i18n.mjs` (prebuild gate, hashes, review flags) and
  `scripts/i18n-selftest.mjs`.
- Fixed the amount input's thousands-separator parsing and the Telegram
  locale override's `lang`/`dir`.
- Added dormant language switchers and a language-suggestion banner, off
  until a second locale is `public`.

## 2026-08-19 — [detailed report](changelog/2026-08-19-dune-dashboard-docs.md)

- Added a "Hipo on Dune" docs page describing the Dune dashboard and how it
  complements Hipo Stats.
- Added its sidebar entry after Hipo Stats and a cross-link from the Hipo
  Stats docs page.
- Listed the new docs page in `public/llms.txt`.

## 2026-08-18 — [detailed report](changelog/2026-08-18-ready-to-burn-sdk-bump.md)

- Updated `@hipo-finance/sdk` to 4.3.0 for the treasury's new
  `ready_to_burn` participation state (inserted at 6, `burning` moved to 7).
- Fixes `stakeRemain` skipping a round that had settled but was still
  holding its bills; no source change was needed, only the corrected enum.
- Declined a suggested edit to `Model.ts:824` that would have pinned that
  off-by-one in place under a correct-looking constant.

## 2026-08-16 — [detailed report](changelog/2026-08-16-total-earned-rewards.md)

- "Total earned" row (with "Since <date>" caption) on the rewards page,
  fed by new `stake_sum_rewards` / `stake_rewards_since` API fields.
- Backend accumulator added in HipoGang/app (`jobs.go` + `/wallet-rewards`),
  O(1) per wallet, seeded from the stored 10-round history.
- Fixed `Model.ts` reading the typo'd `hpo_sum_rewars` wire key, which made
  `hpoSumRewards` NaN and suppressed the HPO claim-label variants.
- Follow-on: "Total HPO earned" row backed by a lifetime per-wallet
  `hton_total_rewards` counter in HipoGang/app.
- Rewards-page polish: always-rendered total rows under an "Earned since"
  caption, static Claim button with amounts above it, "Rewards" tab label.
- Fixed the page reverting to its unhydrated state when TonConnect
  re-emits status for the same account; rewards fetch errors now retry.

## 2026-08-15 — [detailed report](changelog/2026-08-15-community-and-aggregators.md)

- Added an Aggregators section (GroypFi, swap.coffee) to the dApp's DeFi
  page and the `/defi/` SEO prose.
- "How to buy HPO" step 03 now names STON.fi, DeDust, TONCO, GroypFi, and
  swap.coffee instead of STON.fi alone.
- New "Hipo Community" section on the landing page above Hipo Club, linking
  to `t.me/hipo_chat`; hero badge row removed.
- Tokenomics docs gained a "Burned So Far" section linking to the live
  counter at `/hpo/#tokenomics`; swept the last `hpo.hipo.finance` docs
  links over to `/hpo/`.
- Replaced the home-page mascot with the new 3D piggy-bank render.

## 2026-08-13 — [detailed report](changelog/2026-08-13-v4-followups.md)

- `hpo-data.js`'s burned-HPO lookup now reads `v4.hipo.finance` first, with
  the public endpoint as a per-call fallback (also what keeps localhost dev
  working).
- nginx and operation follow-ups landed in their own repos: `make test`
  fixed, TON v4 staleness alerting added.
- Declined giving `gauge.hipo.finance/data` the same `expires off` cache
  treatment as the v4 vhost — the gauge service sets no `Cache-Control` of
  its own yet.

## 2026-08-13 — [detailed report](changelog/2026-08-13-ton-v4-endpoint-implementation.md)

- Client now reads from `v4.hipo.finance` first, failing over to the public
  TON v4 endpoint after 3 failed read cycles or a stale last block.
- Added a 60s recovery probe on a throwaway client to swap back to the
  primary without disturbing in-flight reads.
- Deployed the nginx vhost (HipoGang `nginx`/`operation` repos) restricted
  to Hipo's own liteserver, with CORS locked to hipo.finance.
- Fixed the default vhost proxying unmatched hostnames to Grafana's login;
  added `specs/ton-v4-nginx.conf`.

## 2026-08-13 — [detailed report](changelog/2026-08-13-tokenomics-donut-chart.md)

- Replaced the HPO page's static tokenomics image with an inline SVG donut
  and legend in Warm Dark colors.
- Added a live burned layer: an ember arc plus an exact count-up in the
  donut hole, animated when the chart scrolls into view.
- Removed the unused `public/images/tokenomics.svg`.

## 2026-08-12 — [detailed report](changelog/2026-08-12-allowlist-403-hotfix.md)

- Matched the Prometheus allowlist's new 8-metric query (with
  `hipo_treasury_protocol_fee`), fixing the 403s that blanked all charts.
- Synced `specs/metrics-proxy-nginx.conf` with the deployed single-entry map.
- Moved the burned-HPO lookup off rate-limited tonapi onto the TON v4 API.

## 2026-08-12 — [detailed report](changelog/2026-08-12-team-feedback-round.md)

- De-jargoned the copy: Staking fee, Yearly rewards, decision-making token,
  no more `$HPO`; landing stats go fiat-first with exact counts.
- Added an app loading indicator, tab-bar icons, a compact DeFi page, and
  Telegram help lines; TMA rewards button moved above the fold.
- Added a live "Burned so far" figure and a copyable exact staked amount;
  Stats page now prefers on-chain values over the gauge.

## 2026-08-12 — [detailed report](changelog/2026-08-12-site-chrome-unification.md)

- Wired the now-live gauge protocol fee into the landing page; swapped the
  hero mascot for the new 3D render, hidden on mobile.
- Unified one flat header menu, one footer, and one global announcement
  banner across all non-docs pages; logo everywhere without the filled disk.
- Refreshed the HPO page: burn-focused "built to get scarcer" section,
  rewritten FAQ, unbacked stats removed.
- Fixed the landing Hipo Club card's icon and docs link.
- Wrote `specs/ton-v4-read-endpoint.md` (self-hosted TON v4 read endpoint);
  implementation pending review.

## 2026-08-11 — [detailed report](changelog/2026-08-11-hton-rate-chart.md)

- Added an hGRAM/GRAM rate history chart to the Stats page from the newly
  allowlisted `hipo_treasury_hton_rate` metric.
- The rate stat card now shows a range delta computed from that history.
- Synced `specs/metrics-proxy-nginx.conf` with the deployed two-query allowlist.

## 2026-08-11 — [detailed report](changelog/2026-08-11-live-data-loading.md)

- All landing and HPO page numbers now show an em dash until live gauge
  data loads; no baked-in placeholder values remain.
- Replaced the HPO page's fake sparkline with real 30-day HPO price
  history from the allowlisted Prometheus query.
- Fixed a bug where a failed gauge response wrote `$-1`-style values.
- Pointed the Telegram bot's Hipo App button at `/stake/` (HipoGang/app repo).

## 2026-08-11 — [detailed report](changelog/2026-08-11-telegram-mini-app.md)

- Added the Telegram Mini App compact chrome per the redesign mockup,
  active only inside the Telegram webview (`?tma=1` to preview).
- Fixed the Stats hGRAM/GRAM rate card to show only the protocol rate,
  never the USD-quote ratio; block polling now also runs on `/stats/`.
- Re-added `@twa-dev/sdk`, lazy-loaded only when Telegram is detected.

## 2026-08-11 — [detailed report](changelog/2026-08-11-warm-dark-redesign.md)

- Implemented the "Warm Dark" visual redesign across landing, FAQ, HPO,
  docs, and the staking app.
- Site is now single-theme dark; the light mode and theme toggles are gone.
- Replaced TonConnect's button widget with a custom header wallet button.
- Restyled the Stats page into the design's card/chart language, keeping all data.
- Added Fredoka, dropped Poppins/Eczar, and swept all legacy palette tokens,
  `hipo-*` utilities, and `GeckoChart.astro`.

## 2026-08-10 — [detailed report](changelog/2026-08-10-site-structure-implementation.md)

- Replaced `/app/` with prerendered `/stake/`, `/unstake/`, `/rewards/`,
  `/stats/`, `/defi/` pages, each with crawlable SEO copy.
- Rewrote app navigation from hash fragments to pathnames, with Astro
  `ClientRouter` and a persisted island.
- Removed testnet support entirely.
- Moved the TonConnect manifest to the site root; `/app/` is now a redirect stub.
- Dropped `react-router-dom`, `@orbs-network/ton-access`, and `@twa-dev/sdk`.

## 2026-08-10 — [detailed report](changelog/2026-08-10-site-structure-spec.md)

- Wrote `specs/site-structure-redesign.md`: dissolve `/app/` into prerendered
  `/stake/`, `/unstake/`, `/rewards/`, `/stats/`, `/defi/` pages.

## 2026-08-04 — [detailed report](changelog/2026-08-04-stats-feedback-round.md)

- Removed the Stats page Refresh button; data now refreshes on page open.
- Removed the Stats page TON Explorer link.
- Moved the More Stats link below the last chart, centered.
- Pointed the Stake page's More Stats at the Stats tab instead of the
  external stats site.
- Restyled section headings as a centered line instead of a highlighted bar.

## 2026-08-04 — [detailed report](changelog/2026-08-04-stats-links-placement.md)

- Moved the More Stats and TON Explorer links below the Refresh button.
- Added extra space above the Refresh button on thin screens.

## 2026-08-03 — [detailed report](changelog/2026-08-03-stats-page-layout.md)

- Rearranged the Stats page: last-value cards first, history charts after,
  protocol figures as a row of tiles in one full-width card.
- Restyled section headers as highlighted centered bars, with the range
  selector moved down beside the charts it controls.
- Moved the More Stats and TON Explorer links to the page's top-right corner.
- Renamed the mislabeled "24h volume" market row to "Total volume".
- Fixed the Community-Driven card width workaround on the landing page.

## 2026-08-02 — [detailed report](changelog/2026-08-02-stats-charts.md)

- Restored the stashed Stats tab page (nav entry, routing, gauge-fed figures).
- Added five hand-rolled SVG history charts fed by Prometheus `query_range`
  with a 24h–1y range selector persisted in the URL hash.
- Charts are mainnet-only, degrade to in-card errors while
  `metrics.hipo.finance` is not yet exposed, and re-theme via CSS variables.
- Wrote `specs/app-stats-charts.md` plus `specs/metrics-proxy-nginx.conf`, and
  added a `PUBLIC_PROM_BASE` override with a swarm tunnel recipe for
  pre-launch testing.

## 2026-07-29 — [detailed report](changelog/2026-07-29-unstake-options-docs.md)

- Documented the Full and Instant unstake options across `FAQ.astro`, both
  unstaking docs pages, and `public/llms.txt`.
- Added a FAQ question comparing the two and rewrote the four existing
  unstaking answers around them.
- Stopped presenting a DEX swap as the way to get GRAM immediately; it is now
  the fallback when Instant cannot cover the amount.

## 2026-07-28 — [detailed report](changelog/2026-07-28-faq-accuracy-pass.md)

- Dropped the hand-added `src/content/docs/faq/faq.md`; `/faq/` stays the only
  FAQ.
- Corrected `FAQ.astro` on reward accrual, deferred minting, unstaking timing,
  fees, audits, minimum stake and support links.
- Added a question on how long minting takes; fixed eight live typos.
- Fixed the validation round length in `public/llms.txt` and
  `introduction/hipo-rewards.md` — a round is ~18 hours, not 36.

## 2026-07-27 — [detailed report](changelog/2026-07-27-mcp-client-setup-docs.md)

- Rewrote the Claude Code connection instructions on `/docs/hipo-mcp-server/`
  to lead with `claude mcp add` and warn that an `mcpServers` block in
  `settings.json` is ignored.
- Added a `-s user` example, noting `user` is a scope keyword, not a username.
- Reframed both `mcpServers` JSON blocks as being for Claude Desktop, Cursor,
  and other file-configured clients.

## 2026-07-27 — [detailed report](changelog/2026-07-27-mcp-server-docs.md)

- Documented the Hipo MCP Server as a new docs page,
  `/docs/hipo-mcp-server/`, from a read of the `HipoFinance/mcp` source.
- Added its top-level `🤖 Hipo MCP Server` sidebar entry to `astro.config.mjs`.
- Added the MCP server to `public/llms.txt` in three places and bumped
  `Last reviewed`.

## 2026-07-26 — [detailed report](changelog/2026-07-26-docs-link-audit.md)

- Audited all 131 link references in `src/content/docs/**.md`; no dead links.
- Switched six `http://` links to `https://`, plus three more in
  `Landing.astro`, `Banner.astro` and `app/Header.tsx`.
- Normalized `app.hipo.finance/#/…` to `hipo.finance/app/#/…` in six places.

## 2026-07-26 — [detailed report](changelog/2026-07-26-changelog-brevity.md)

- Tightened the `CHANGELOG.md` half of the changelog convention in `CLAUDE.md`
  to 3–5 one-line bullets, no rationale.
- Offered to retrofit the five existing entries to match; not done.

## 2026-07-26 — [detailed report](changelog/2026-07-26-faq-anchors-and-cutover-runbook.md)

- Added a stable anchor id and a `#` permalink to all **64 questions and 10
  sections** on `/faq/`, so individual answers can be linked to from anywhere.
- Used the new anchors for the two links the docs migration had to leave
  pointing at the FAQ page root (`tutorials/staking`, `tutorials/unstaking`).
- Added the "up to 36 hours" figure to the FAQ unstaking answer, which its new
  link text promised but the answer did not state.
- Aligned `public/llms.txt` with that answer; dropped an "average around 30
  hours" claim inherited from the retired GitBook FAQ and no longer supported.
- Recorded a **cutover runbook** in `specs/gitbook-docs-migration.md` for the
  pending `docs.hipo.finance` redirect, correcting a wrong premise in the
  original section: the hostname is DNS-only, not proxied, so no Cloudflare
  rule can fire until that record is switched.
- Merged and pushed the docs migration to `main`; both `/docs/` and the FAQ
  changes are live.
- Started this changelog, reconstructing the four earlier Claude-assisted
  sessions from the commit record, and documented the convention in
  `CLAUDE.md`.

## 2026-07-25 — [detailed report](changelog/2026-07-25-gitbook-docs-migration.md)

- Moved all **38 documentation pages** off GitBook into this repo, served at
  `/docs/` by Starlight (pinned `~0.40.0`; `0.41+` requires Astro 7).
- Mounted the docs by prefixing every collection entry id in
  `src/content.config.ts`, keeping a clean file tree under `src/content/docs/`.
- Declared the sidebar explicitly in `astro.config.mjs` to preserve GitBook's
  order and emoji labels; `disable404Route` keeps `src/pages/404.astro`.
- Committed `scripts/import-gitbook-docs.mjs`, the one-time importer that
  recovered 23 images and 2 attachments and converted GitBook syntax.
- Repointed every in-repo link off `docs.hipo.finance`.
- **Not done:** the Cloudflare redirect — see the 2026-07-26 entry.

## 2026-07-25 — [detailed report](changelog/2026-07-25-claude-code-onboarding.md)

- Added `CLAUDE.md`, the repo orientation guide (commands, the three site
  sections, dApp architecture, Tailwind 4 conventions).
- Added the `/spec` slash command (`.claude/commands/spec.md`): interview,
  then write a spec for review, with implementation explicitly deferred.

## 2026-07-24 — [detailed report](changelog/2026-07-24-llms-txt-gas-costs.md)

- Added a **Gas costs and refunds** section to `public/llms.txt`: the attached
  amounts are gas prepayments rather than protocol fees, how deposit and
  unstake refunds differ, and how to net flows to measure a real return.

## 2026-07-22 — [detailed report](changelog/2026-07-22-llms-txt-rewrite.md)

- Rewrote `public/llms.txt`: dropped the internal website-authoring guidance,
  kept the naming rules, FAQ, risk guardrails and links.
- Added a **Technical resources** section linking the contract repo docs and
  the current mainnet treasury/parent addresses.
- Fixed the ton.vote DAO link, which pointed at an unregistered `/hipo` alias.
