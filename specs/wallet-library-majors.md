# Wallet libraries: @ton/crypto 4 and TonConnect UI 6

**Status:** implemented

## Goal

Move the two wallet libraries that are a major version behind, `@ton/crypto` 3.3.0 → 4.0.2 and
`@tonconnect/ui` 5.0.4 → 6.2.2, in two deploys, without changing any transaction the app sends.
The second step brings TonConnect's connection fixes and its redesigned wallet window.

## In plain terms

The staking app uses two kinds of wallet library. One does the cryptography behind every
transaction: hashing, which is how TON computes addresses and identifies messages. The other,
TonConnect, is the window where a visitor picks a wallet and the channel that hands a transaction
to it for signing. Both published a new major version this month. Neither is urgent; staying on a
version the makers no longer fix is the cost of waiting.

**Step 1, the cryptography library.** The new version only adds functions for a future kind of key
(post-quantum keys) and one optional helper library. Everything the site uses gives the same
result: a side-by-side test of 155 outputs, including the hashes of the stake and unstake
messages and wallet addresses, matched byte for byte. Visitors see nothing. The app gets about
0.6 KB bigger.

**Step 2, TonConnect.** What it sends to the wallet does not change: the code that builds and
sends a transaction is the same in both versions. What changes:

- The wallet window is redesigned: new layout, its own font, a see-through surface, and our coral
  on every main button instead of one. Visitors will notice.
- The separate Gram Wallet button under "Connect Telegram" and the "What is a wallet" screen are
  gone. One setting would keep the button; we don't use it (Behrang, 2026-12-26).
- Fixes users may have hit: a second Enter could press the wrong wallet, and a reload could lose a
  connect request in progress. A request to a session the wallet no longer answers still ends
  after our own five-minute limit with "Wallet connection expired", as before; only a request with
  no session at all now fails at once instead of never settling (code review, 2026-12-27).
- The wallet window's code gets about 55 KB bigger (compressed), mostly the font. It loads only
  when a wallet is needed, as now.

One small fix is needed in our code: the site keeps TonConnect's styles when it switches pages
without a reload, and the new font arrives in a stylesheet the site does not know yet, so after
the first page switch the window would lose its font.

The risk in step 1 is close to none, since every output was compared. In step 2 it is a broken
connection or a send that fails on some wallet, which tests with real wallets catch before the
work is called done. A person makes those tests; an agent never signs. Each step is undone by one
revert and a deploy.

Decisions needed: see Open questions.

## Definitions

**Concepts**

- **Wallet libraries**: as in `specs/dependency-update-astro-7.md`: `@tonconnect/ui`, `@ton/core`,
  `@ton/crypto`, `@ton/ton`, `@hipo-finance/sdk`, `@twa-dev/sdk`.
- **Cell hash**: the SHA-256 based hash TON gives every cell. A contract address is the hash of
  its initial state, and a message is identified by its hash. `@ton/core` computes it with
  `sha256_sync` from `@ton/crypto`.
- **Connect window / modal**: TonConnect's own window for picking a wallet, and its "Confirm the
  transaction" window shown while a send waits for the wallet.
- **Embedded request**: the Mini App path where the transaction travels inside the connect link
  (`sendTransaction(tx, { enableEmbeddedRequest: true })`), so connect and stake are one step.
- **ClientRouter swap**: Astro's in-app page change. It replaces `<head>`, so styles a library
  injects at runtime are lost unless the app hands them to the new page.
- **ton_proof**: the signed proof of wallet ownership that the Club server checks when a wallet
  is linked.

## Context

- `package.json:32` `"@ton/crypto": "^3.3.0"`, `:34` `"@tonconnect/ui": "^5.0.4"`. The app never
  imports `@ton/crypto`; `@ton/core` 0.63.1 and `@ton/ton` 16.3.0 need it as a peer (`>=3.2.0`).
  `@ton/core` uses `sha256_sync`, `sign` and `signVerify`
  (`node_modules/@ton/core/dist/boc/cell/wonderCalculator.js:118`, `crypto/safeSign.js`,
  `crypto/domainSignature.js`). `@hipo-finance/sdk` 8.4.0 builds the stake and unstake messages on
  `@ton/core`. All three are their latest versions and none asks for crypto 4.
- `@ton/crypto` 4.0.2 against 3.3.0: no export removed or renamed; added `tep911` (post-quantum
  reserve keys), an optional `@noble/post-quantum` dependency, and zeroing of a buffer in
  `mnemonicToSeed`. Same pinned dependencies (`tweetnacl`, `jssha`, `@ton/crypto-primitives`),
  same single `main` entry. The release notes don't say why it is a major.
- `@tonconnect/ui` 6.2.2 pins `@tonconnect/sdk` 5.1.2 (now 5.0.2); `@tonconnect/protocol` stays
  3.0.0. In `class TonConnectUI` only the `uiOptions` merge (two new `uiPreferences` keys,
  `withSecondaryButton` and `isCompact`) and an analytics argument differ; `sendTransaction`,
  `openModal`, `disconnect`, `getWallets`, `connectionRestored`, `onStatusChange`,
  `onModalStateChange` and `setConnectRequestParameters` are unchanged. The sdk diff touches no
  message building, `validUntil`, `network`, `from`, address or bounce code.
- `src/components/app/Model.ts:501-512` `closeTonConnectActionModal()` clicks
  `[data-tc-actions-modal-container] [data-tc-icon-button]`, TonConnect internals, browser-tested
  against 5.0.1 on 2026-11-28. In 6.2.2 both attributes are still emitted and the close button
  still comes first (read from the package, not tested).
- `Model.ts:519-530` `keepRuntimeStyles` hands only `style#_goober` to the incoming page.
  TonConnect 6 also appends `<style data-tc-fonts>` (base64 "TC Google Sans") to `<head>` once.
- `Model.ts:3837-3995` the `TonConnectUI` construction: our own connector with the wallet list
  from `scripts/wallets-list.mjs`, `widgetRootId`, `actionsConfiguration`, `language`, and both
  colour sets. In 6.x `connectButton.background` (our coral `#ff7e73`) colours all 9 primary
  buttons, not 1; the light surface becomes `background.primary` (`#ffffff`) at 86% with blur
  instead of `tint` (`#f1e9de`); the unset `telegramButton` default moves from `#0E9AF5` to
  `#1EAEFB` in dark.
- `src/components/app/club/ClubModel.ts:1908` sets a ton_proof payload with
  `setConnectRequestParameters`; since ui 6.2.0 a declined connect on the desktop QR screen
  retries with the same payload, and ClubModel's error listener already returns early while the
  window is open (around `:1971`).

## Approach

Two commits, two deploys, crypto first: it is the smaller change and has no visible effect, so a
fault after either deploy has one cause.

- **Step 1.** `"@ton/crypto": "^4.0.2"` and `npm install`. Keep the explicit entry: dropping it
  would leave the version to the peers' open `>=3.2.0`, so a future major would arrive on any lock
  refresh without anyone choosing it.
- **Step 2.** `"@tonconnect/ui": "^6.2.2"` and `npm install`, re-resolving only the TonConnect
  packages. Add `style[data-tc-fonts]` to what `keepRuntimeStyles` carries over. Leave
  `uiPreferences.withSecondaryButton` unset, so the separate Gram Wallet button goes. Re-test
  `closeTonConnectActionModal` in a browser and update its comment to name 6.2.2.

Rejected: one deploy for both (two causes for one fault); keeping TonConnect 5 until it breaks
(it gets no more fixes, and the sdk 5.1.x fixes are for failures our users can hit); overriding the
new modal font with ours (TonConnect has no option for it; a CSS override of its internals would
break on its next release).

## Changes

- `package.json`, `package-lock.json`: step 1 `@ton/crypto` only (plus the three optional
  `@noble/*` entries); step 2 `@tonconnect/ui` and `@tonconnect/sdk` only. No other package moves.
- `src/components/app/Model.ts`: step 2 only. `keepRuntimeStyles` also moves
  `style[data-tc-fonts]`; the `closeTonConnectActionModal` comment names the version tested.
- `CHANGELOG.md`: one entry per step, with the bundle sizes and what was tested.

## Acceptance criteria

Step 1:

- [x] `npm ls @ton/crypto` shows one copy, 4.0.2; `git diff package-lock.json` moves no package
      other than `@ton/crypto` and adds only the optional `@noble/*` entries.
- [x] The side-by-side script (sha256/512, hmac, pbkdf2, ed25519, cell and BOC hashes,
      `contractAddress`, wallet V4/V5R1 addresses, sdk deposit and unstake message hashes) gives
      the same output on the installed tree as on 3.3.0.
- [x] `npm run build` passes; `tsc --noEmit` has no errors; the built chain chunk contains no
      `@noble` code.
- [x] On the local build, /stake/, /unstake/ and /club/ load with no console errors at 1280 and
      390 px, and a 10 GRAM quote matches live hipo.finance.

Step 2:

- [x] `npm ls @tonconnect/ui @tonconnect/sdk` shows 6.2.2 and 5.1.2; no other package moves in
      the lock.
- [x] `npm run build` passes; `tsc --noEmit` has no errors; the lazy TonConnect chunk size before
      and after is in the changelog.
- [x] Before/after screenshots of the connect window (dark and light, 1280 and 390 px, the Mini
      App's stake screen), approved by Behrang before the commit.
- [x] After one ClientRouter page change, the connect window still has its font
      (`style[data-tc-fonts]` is present in `<head>`) and its styles.
- [x] With a wallet that never replies, `closeTonConnectActionModal` closes the confirm window and
      `sendTransaction` rejects with "Transaction was not sent" (browser, test wallet, no send).
- [x] A stored session restores on reload, with the address shown in the header (Behrang,
      2026-12-27).
- [x] A person, with their own wallet on mainnet: one stake and one unstake (the wallet shows the
      same destination, amount and payload as on 5.x); connect-and-stake in the Mini App with
      Telegram Wallet; linking a Club wallet with ton_proof; one Club payment; one rejected send.
      Behrang, 2026-12-27: all passed except connect-and-stake, which no wallet can take: none in
      the TonConnect list advertises `EmbeddedRequest`, so the button only ever connected. The
      feature was then removed from the site.

## Risks & rollback

- Step 1: a hash or address that differs would send to a wrong address or break the Club payment
  history (`payments.ts:481` rejects a transaction whose `cell.hash()` disagrees). The
  side-by-side test is the check; the history page would show it within a minute.
- Step 2: a wallet that fails to connect or sign, a confirm window that no longer closes, or the
  window losing styles after a page change. Detected by the tests above and by the support
  channel. A send is either signed in the wallet or not sent, so a failure here costs a retry,
  not funds.
- Rollback for each: `git revert` of the step's commit and a push.

## Open questions

None. Decided by Behrang on 2026-12-26: the separate Gram Wallet button goes (no
`withSecondaryButton`); the new look is judged from the step 2 screenshots; not money-audited
(no-go by Behrang).
