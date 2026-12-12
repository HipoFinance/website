# Accessibility, round 4: Club results, structure, and what changes without a word

**Status:** implemented

## Goal

Make the Club's money actions (claim, upgrade, withdraw) tell a screen-reader user whether they worked, and
keep keyboard focus in place while they run. Give the stats page and the Telegram Mini App headings and a main
region, and fix the smaller problems the round 4 scan found. Rounds 1 to 3 are in
`specs/accessibility-round-1.md`, `-2.md` and `-3.md`.

## In plain terms

Two checks were run on 2026-12-12. An automated scan of the live site covered 19 pages at desktop and phone
width: every WCAG 2.2 AA rule plus axe's best-practice rules, reflow at 320 px, text spacing, target size and
a large browser font. A code read looked for what a scan can't see. Most of what is left is on the Club page.

**On the Club, a blind user can't tell whether a claim or an upgrade worked.** After they confirm, the panel
switches to "Claimed" or "Level N", but nothing is read out and focus stays where it was. A withdrawal's
success line is silent too. Only failures are announced. While a Club button is busy it is disabled, and in
Firefox and Safari a disabled button drops keyboard focus to the top of the page. The grace-period strip
("3h 20m left") is a live region, so the screen reader repeats it every minute as the countdown changes.
Copying the invite link changes the button's text to "Copied", but nothing is announced.

This round fixes all of that:

- When the Club panel switches to its result, focus moves to the result's title, so it gets read.
- A busy button stays focusable but does nothing until the action ends.
- "Withdrawal sent" is announced.
- The countdown leaves the live region. The strip is still announced when its state changes, for
  example when the grace period starts or ends.
- Copying the invite link or the multisig address announces "Copied".

**Structure.** On `/stats/` the card and chart titles look like headings, but screen readers see plain text, so
jumping by heading skips every chart. They become real headings with no visible change. The Mini App inside
Telegram has no main region, and its Stake page has no heading. Both get one. On phones, the Hipo logo link in
the app header is read out only as "link", because the word "Hipo" is hidden there; it becomes "Hipo" to a
screen reader and stays hidden on screen. The 404 page gets a main region. The docs' "Documentation" title
moves inside a landmark.

**Things that change without a word.** On `/vs/`, typing a stake amount rewrites the table and the chart, and a
screen reader hears nothing. A short polite summary of Hipo's result will be read after the user stops typing.
Charts that can be moved through with the arrow keys don't say so, and the value they show isn't read. They
get a hint and a polite readout. The HPO price chart on `/hpo/` has no table. It gets the same "Show table"
the `/stats/` charts have. **This is the one visible change in the round**, shown to Behrang as before/after
screenshots first.

**Smaller fixes.** The wide tables on `/vs/` scroll sideways on phones but can't be scrolled with a keyboard.
They become focusable regions named by their section heading. The same goes for the scrolling table in one
blog post. The stake form's balances drawer is hidden on screen when no wallet is connected, but a screen
reader still reads its empty rows; it is taken out of the page while closed. The loading skeletons stop
pulsing when the system asks for reduced motion. The "Copy link" icons beside FAQ questions and `/hpo/`
headings are 14 to 18 px. Their clickable area grows to 24 px, and the icon looks the same. Both videos on
`/hpo/` have the same title; each gets its own. The YouTube embeds in the Persian, Arabic and Russian docs
keep English titles; they get translated.

New screen-reader text (the `/vs/` summary, the chart hint, "Copied", the video titles) is written in English
first. It is translated into the other locales after Behrang approves the English.

**Left for later**, with the reason:

- **Text that follows the browser's font-size setting.** The scan set the default font to 24 px. Blog and
  docs text grew to 24 px, but the landing and app text stayed at 15 to 21 px, because the site sets sizes
  in pixels. Zooming still works, so it passes WCAG, but a reader who raises the default size gets nothing.
  Changing this touches every page's layout, so round 2 put it in a round of its own. It is the
  recommendation for round 5.
- **Blog comparison tables published as images** (two posts, three images). The alt text names the table
  but not its data. Turning them into real tables is a blog content change, so the posts' author should do it.
- **The Club confirm sheet's time limit.** The "Confirm" button silently becomes "Again" when the server's
  quote expires. Saying how long is left needs the server's limit and touches `ClubModel.ts`, which is on the
  money map at tier 3. Worth its own small change.
- **The exact TVL figure on home** shows only on mouse hover (a `title`). It is extra detail; the rounded
  figure is in the page.
- Scan results that need no change: no page overflows at 320 px. Text spacing clips only the blog cards'
  line-clamped excerpts, which are clamped on purpose and open in full. Menu links 23 px tall pass the
  target-size rule through their spacing. Starlight's own search button reads "Search" while it shows
  "Search Ctrl K"; that belongs to Starlight.

No decisions needed beyond approving the plan and, later, the screenshot of the HPO table.

## Definitions

**Concepts**

- **Live region**: a part of the page the screen reader reads out by itself when its text changes
  (`role="status"` is polite and waits for a pause; `role="alert"` interrupts).
- **Landmark**: a named region (header, main, navigation) that screen-reader users jump between.
- **Busy button**: the Club `Button` with `busy` set while its action runs (`club/ui.tsx:137`).
- **Result kinds**: `claimDone` and `upgradeDone`, the states the Club modal moves to after `claim` and
  `upgrade` succeed (`ClubModel.ts:2378-2390`).
- **Target size**: WCAG 2.5.8 asks 24 by 24 CSS px for a pointer target, or enough space around it.

## Context

- Club result: `club/Modals.tsx:599` renders one `<Sheet>` for every `modal.kind`. React keeps the same
  instance when the kind changes, and `Sheet`'s focus effect runs once on mount (`club/ui.tsx:365`).
- Busy: `club/ui.tsx:137` `disabled={disabled || busy}`. Uses outside a sheet: Withdraw
  (`club/RewardsTab.tsx:579`) and the break card (`club/ClubPage.tsx:253`).
- Withdraw result: `club/RewardsTab.tsx:589` and `club/ClubPage.tsx:265` render the done line as a plain `<p>`.
  The failure line uses `ErrorLine`, which has `role="alert"`.
- Countdown: `club/StatusStrip.tsx:211`, state D title holds `club.duration(...)`. `Strip` is
  `role="status"` (`club/ui.tsx:282`), and the 1-second `tick` updates it (`ClubModel.ts:964`).
- Copy: `club/FriendsTab.tsx:115` changes only the button text. `MultisigGuidance.tsx:23` changes only its
  `aria-label`. `WalletMenu.tsx:123` already has the pattern: a sr-only `role="status"` span.
- Stats: `StatsPage.tsx:101` card titles and `charts/LineChart.tsx:494` chart titles are `<p>`. The static
  shell mirror is `shell/ShellStatsPage.astro`.
- Mini App: `tma/TmaApp.tsx:141-145` wraps the page in plain divs. The page name in `tma/TmaHeader.tsx:35` is a
  `<div>`, and `StakeUnstake.tsx:88` leaves out the h1 under `tma`.
- Logo link: `shell/ShellHeader.astro:55` and `Header.tsx` (around line 101) hide the "Hipo" span with
  `max-sm:hidden`, and both images have `alt=''`. axe `link-name` at 390 px on the dApp pages.
- 404: `src/pages/404.astro:45` has no `<main>` (axe `landmark-one-main`, `region`).
- Docs title: `.hipo-docs-title` link sits outside a landmark (axe `region`), in
  `src/components/starlight/Header.astro`.
- `/vs/` calculator: `#vsStakeInput` (`routes/VsRoute.astro:214`) drives `src/scripts/vs-stake.js`, which
  rewrites the table and the chart. The chart's `aria-label` keeps the default stake.
- Chart keys: `charts/LineChart.tsx:382` and `src/scripts/hpo-sparkline.ts:493` handle arrow keys on a
  `role="img"` element and update a visual readout only.
- HPO price chart: `Hpo.astro:310` has only a summary `aria-label`. LineChart has a `<details>` "Show table".
- Scroll regions: `routes/VsRoute.astro:161,299,399` (`overflow-x-auto` cards), and the table wrapper in the
  blog post `on-chain-messages-experiment` (axe `scrollable-region-focusable`, 4 on `/vs/`, 1 on the post).
- Balances drawer: `StakeUnstake.tsx:131-136` closes with `max-h-0 overflow-hidden` only.
- Skeletons: `animate-pulse` without `motion-safe:` in `club/ui.tsx:323`, `club/ClubLoader.tsx:18-25` and
  `charts/LineChart.tsx:566`.
- Copy link icons: 18 x 18 on `/hpo/` and 14 x 14 on `/faq/` (scan).
- Videos: both `/hpo/` iframes use `t('hpo.watch.videoTitle')` (`Hpo.astro:732,740`). Docs embeds in fa, ar
  and ru keep English `title`s (about 15 files under `src/content/docs/`).
- Money map: `club/ClubModel.ts`, `club/clubTx.ts`, `club/payments.ts` are tier 3, and `StakeUnstake.tsx` is
  tier 2. This round changes none of the first three. In `StakeUnstake.tsx` it adds one attribute to the
  drawer.

## Approach

1. **Club result.** Key the `Sheet` in `Modals.tsx` on the modal's kind group, so that `claim → claimDone` and
   `upgrade → upgradeDone` mount a new sheet. Its effect then moves focus into the new panel, and the screen
   reader reads the dialog's name (the result title). Closing still returns focus to the original opener,
   which the outgoing sheet passes on. Rejected: a second effect that watches the title, because it would also
   fire on text changes within one kind.
2. **Busy buttons.** In `club/ui.tsx`, `busy` sets `aria-disabled="true"` and an early return in the click
   handler instead of `disabled`. A disabled prop from the caller still sets `disabled`. Styling keys off both.
3. **Withdraw result.** An always-mounted `role="status"` wrapper around the done line, in both places.
4. **Countdown.** The state D title shows the countdown with `aria-hidden`, plus a sr-only copy with the
   deadline as a date and time (`club.date(o?.stateUntil, true)`, as state E already does). The live region's
   text then changes only when the state changes.
5. **Copy.** A sr-only `role="status"` span that says "Copied" for 2 seconds, in FriendsTab and
   MultisigGuidance, as in WalletMenu.
6. **Stats headings.** `<p>` → `<h2>` for the card titles and `<h3>` for the chart titles inside a card, with
   the same classes; the same in the shell mirror. Check that the order stays h1 → h2 → h3.
7. **Mini App.** Wrap `{page}` in `<main id="main">`. TmaHeader's page name becomes an `<h1>` on pages that
   have no own h1 (Stake); pages with an h1 keep theirs and the header name stays a div.
8. **Logo link, 404, docs title.** `max-sm:hidden` → `max-sm:sr-only` on the "Hipo" span. A `<main>` in
   `404.astro`. The docs title link goes inside the docs bar's `<nav>` or gets one, whichever matches its
   markup.
9. **`/vs/` summary.** A sr-only `role="status"` paragraph that `vs-stake.js` fills 800 ms after the last
   keystroke: Hipo's end value and earnings for the typed stake, from the figures it already computes. The
   chart's `aria-label` is updated with the same sentence.
10. **Chart keys.** On `LineChart` and the HPO sparkline: an `aria-describedby` hint ("Use the left and right
    arrow keys to read the values") and a sr-only polite live readout of the selected point's date and value,
    updated on key moves only (not on mouse hover).
11. **HPO price table.** The `/stats/` `<details>` "Show table" under the HPO price chart, built by
    `hpo-sparkline.ts` from the series it draws, with the same strings as LineChart where they fit.
12. **Scroll regions.** `tabindex="0"`, `role="region"` and `aria-labelledby` pointing at the section heading,
    on the three `/vs/` cards and the blog table wrapper. The focus ring shows on keyboard focus only.
13. **Drawer.** `inert` on the balances drawer while `!model.isWalletConnected`.
14. **Skeletons.** `animate-pulse` → `motion-safe:animate-pulse` in the three places.
15. **Copy link targets.** The anchors get padding and an equal negative margin so the hit area is 24 x 24 and
    the layout doesn't move.
16. **Video titles.** Two new keys for the `/hpo/` videos, named for what each shows. The docs embeds' titles
    are translated with the locale pass.

## Changes

- `src/components/app/club/Modals.tsx`, `club/ui.tsx`, `club/RewardsTab.tsx`, `club/ClubPage.tsx`,
  `club/StatusStrip.tsx`, `club/FriendsTab.tsx`, `club/ClubLoader.tsx`, `MultisigGuidance.tsx`: steps 1 to 5
  and 14.
- `src/components/app/StatsPage.tsx`, `charts/LineChart.tsx`, `shell/ShellStatsPage.astro`: steps 6, 10, 14.
- `src/components/app/tma/TmaApp.tsx`, `tma/TmaHeader.tsx`: step 7.
- `src/components/app/Header.tsx`, `shell/ShellHeader.astro`, `src/pages/404.astro`,
  `src/components/starlight/Header.astro`: step 8.
- `src/components/routes/VsRoute.astro`, `src/scripts/vs-stake.js`: steps 9 and 12.
- `src/components/Hpo.astro`, `src/scripts/hpo-sparkline.ts`: steps 10, 11, 15 and 16.
- `src/components/FAQ.astro`: step 15.
- `src/content/blog/on-chain-messages-experiment/`: step 12 (the table wrapper), if the wrapper is in the post
  rather than in `Prose.astro`.
- `src/components/app/StakeUnstake.tsx`: step 13.
- English catalogs: the new strings. Other locales and the docs embed titles after approval (`locales` skill).
- `CHANGELOG.md`: one entry.

## Acceptance criteria

- [x] On `/club/` with a mocked claim and upgrade (dev server, headless Chrome): after success, the active
      element is inside the new result panel and the dialog's accessible name is the result title. Closing
      returns focus to the button that opened the sheet.
- [x] While a Club button is busy, `document.activeElement` is still that button, and a second click does not
      call the action again.
- [ ] A successful withdrawal puts "withdrawal sent" text into a `role="status"` element that was in the page
      before the click.
- [ ] In state D, the text of the strip's live region is the same at two times 61 seconds apart. The visible
      countdown has changed.
- [ ] Copying the invite link and the multisig address writes "Copied" into a `role="status"` element.
- [x] `/stats/`, accessibility tree after hydration: h1, then an h2 for each card and an h3 for each chart
      title. The pixel diff against today is empty (dynamic figures masked).
- [x] The Mini App (`?tgWebAppStartParam` dev route, or the TMA test harness used in round 2): one `main`
      landmark, and the Stake page has an h1.
- [x] axe on the 19 pages of the round 4 scan, light, 1280 and 390: no `link-name`, `landmark-one-main`,
      `region` or `scrollable-region-focusable` violations. Starlight's `label-content-name-mismatch` may stay.
- [x] `/vs/`: typing 500 into the stake box puts a sentence with Hipo's end value into the `role="status"`
      element within 1.5 s, and the chart's `aria-label` contains the same value.
- [x] A focused LineChart or HPO sparkline: ArrowRight changes the text of its polite readout, and the chart
      has an `aria-describedby` hint. Mouse hover does not change the readout.
- [x] `/hpo/`: a "Show table" under the price chart with one row per point the chart draws. Before/after
      screenshots approved by Behrang.
- [x] With no wallet connected, the balances drawer is `inert` and its text is absent from the accessibility
      tree.
- [ ] With reduced motion emulated, no element on `/club/` or `/stats/` while loading has an animation running.
- [x] Copy link anchors on `/faq/` and `/hpo/` measure at least 24 x 24, and the pixel diff of those sections
      is empty.
- [ ] The two `/hpo/` iframes have different titles. After the locale pass, no fa, ar or ru docs iframe has an
      English title.
- [ ] `npm run build` and `node --experimental-strip-types scripts/i18n-selftest.mjs` pass.

Results (2026-12-12, dev server, headless Chrome, axe-core). Verified in the browser: the claim and upgrade
results (focus moves into the remounted sheet, named by the result title; closing returns it to the opener), a
busy sheet button keeps focus with `aria-disabled`, the `/stats/` headings, the Mini App (one main and one h1 on
Stake, Club, Stats, Rewards, DeFi and HPO), the `/vs/` summary after typing and after a chip, the chart readouts
(keys only, not hover), the HPO table (362 rows on 1M; hidden until the history loads), the inert drawer, the
24 px copy-link hit area in LTR and RTL, and the video titles. axe, full WCAG 2.2 AA and best-practice set, on
the 19 pages plus the benchmark post, 1280 and 390: only Starlight's `label-content-name-mismatch` remains.
Pixel diff of 12 pages before and after (same dev server): only anti-aliasing, a spinner and the dev toolbar.

Not verified in a browser, code read only, because the Club renders them only with a connected wallet: the
withdrawal status line, the state D countdown, and the invite/multisig "Copied" status. Deviations: chart
titles are h2, since the charts are sibling cards of the section cards (the spec assumed nesting); the
`/stats/` refresh spinner still spins under reduced motion (only the pulsing skeletons changed); the docs
sidebar nav is now named "Contents" so the docs title's nav can be "Documentation" (axe `landmark-unique`);
the `/vs/` gap chart's phone scroller became a region too; blog tables are wrapped by a rehype plugin rather
than in one post's Markdown. Two code reviews (staking and static-site lenses) found five faults, all fixed and
re-checked. Not money-audited (no-go by Behrang).

## Risks & rollback

- Keying the sheet remounts it, so its scrim and inert state are rebuilt; a flash or a lost "locked" state
  would show in the mocked run. Rollback: drop the key.
- `aria-disabled` instead of `disabled` means a click on a busy button reaches the handler. The early return
  stops it, and `pay` and `withdraw` already guard on busy. The criterion tests a second click.
- Too many polite announcements on `/vs/` while typing. The 800 ms wait and one region keep it to one per
  pause.
- Every step is local to its component; any one can be reverted alone.

## Open questions

None.
