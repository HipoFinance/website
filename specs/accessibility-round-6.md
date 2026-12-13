# Accessibility, round 6: the leftovers from rounds 4 and 5

**Status:** implemented

## Goal

Fix the five items that rounds 4 and 5 left open: the exact TVL on home shows only on mouse hover, the Club
confirm sheet runs out with no warning, two blog tables exist only as pictures, some home figures split
across two lines on phones in Persian, Russian and German, and chart labels ignore the reader's font size.
Rounds 1 to 5 are in `specs/accessibility-round-1.md` to `-5.md`.

## In plain terms

Each item is small, and each one leaves some readers out.

1. **Exact TVL.** Home shows the amount staked rounded ("10.21M"). The exact figure ("10,212,829 GRAM")
   appears only in a tooltip when a mouse rests on it. A screen reader, a keyboard or a phone never sees it.
   We add the exact figure as text that only screen readers read. Nothing changes on screen. A sighted
   reader on a phone still gets it one tap away: the tile links to Stats, which prints it in full.
2. **Club confirm sheet.** When someone links, switches or releases a Club wallet, the server holds the
   offer for 5 minutes. When the time runs out, the Confirm button silently turns into "Start again", which
   means connecting the wallet again. A slow reader, or a screen-reader user, has no way to know the clock is
   running. We show the time left on the sheet, have a screen reader say once when one minute is left, and
   say again when the time is up. The 5 minutes themselves are set by the Club server. Letting someone extend
   the time needs a server change, so that stays out of this round (Open questions).
3. **Blog tables.** Two older posts show a comparison table as a picture. The picture's description names
   the table but none of its contents, so a screen reader gets nothing. We replace each picture with a
   real table holding the same words. The page looks different: a plain table in the blog's style
   instead of the designed graphic.
4. **Home figures on phones.** At 390 px, two tiles share a row. The staked figure in Persian and the
   yearly-rewards figure in Russian and German ("16,15 %") are too wide for half a phone, so they break
   across two lines. We make each figure stay on one line and, only when it does not fit, step its size
   down until it does (to 24 px at the least). English and every figure that fits today stay as they are.
   When a figure does not fit even at 24 px (Arabic and Ukrainian "8 million US$"), those tiles go to one
   column, as they already do on narrower phones.
5. **Chart labels.** The labels on the Stats charts stay at 12 px even when the reader has set a larger
   default text size. We size them from that setting, and make room for the larger labels so they do not
   overlap. At the normal setting the charts look as they do today.

Items 2 and 3 change what readers see. Items 4 and 5 change it only for the readers who are affected today.
Item 1 changes nothing on screen. Each visible change comes to Behrang as before/after screenshots
before it is kept. Items 1, 2 and 4 need no money audit: they touch display code only. Item 2 adds three
sentences to the Club, which go into all 11 locales after the English is approved.

Decisions: approving the plan. Open questions has one decision for later (more time on the Club sheet).

## Definitions

**Concepts**

- **Confirm sheet:** the Club dialog that shows a wallet's level and HPO before it is linked, switched or
  released (`Confirm` in `src/components/app/club/Modals.tsx`).
- **Intent:** the server's record of one prepared link, switch or release. It expires 5 minutes after it is
  made (`clubIntentFor` in club-server `game/redis/clublink.go:34`).
- **Screen-reader-only text:** text with the `sr-only` class: read aloud, never drawn.
- **Live region:** an element whose changes a screen reader announces without moving focus.
- **Root font size:** the reader's default text size, 16 px unless changed. `rem` sizes multiply it.

## Context

- Item 1. `src/components/Landing.astro:19` builds `title="<exact>"` for the caption's `#statStaked`, and
  `:159` puts the same title on `#statStakedUsd`. `src/scripts/landing-data.js:50-51` refreshes both
  titles from the gauge. `gauge.stakedExact` is a formatted string such as `10.212.829 GRAM`
  (`src/data/gauge.ts:84`). The whole tile is a link to `/stats/`, so a button inside it is not allowed.
  `/stats/` prints the exact figure (`src/components/app/shell/ShellStatsPage.astro:77-80`).
- Item 2. `Modals.tsx:226-345`: `expired = p.expiresAt !== undefined && club.displayNow >= p.expiresAt`
  (`:232`), and the primary button becomes `club.modal.confirm.again` ("Start again") at `:246` (release)
  and `:334` (link or switch). `club.displayNow` re-renders every second and uses the server's clock when
  known (`ClubModel.ts:606`). "Start again" calls `startLink` (`ClubModel.ts:1831`), which asks the wallet
  for a new proof through TON Connect, or `startRelease`. Nothing on the sheet shows the time.
- Item 3. `src/content/blog/ton-vs-bitcoin/index.md:57`: a 13-row table (Feature, TON, Bitcoin) as
  `table-comparing-bitcoin-and-ton-blockchains.png`, alt "Table Comparing Bitcoin and TON blockchains".
  `src/content/blog/ton-blockchain-features/index.md:118`: an 8-row table (Feature, TON, Ethereum, Solana)
  as `table-of-ton-sol-and-eth-unique-features.png`, alt "Table of TON, SOL, and ETH unique features".
  The benchmark posts' table images already carry their figures in the alt text, so they stay. Both posts
  have Medium copies (`.claude/rules/blog.md`).
- Item 4. The tiles are in `Landing.astro:146-195`, each figure `font-display text-display-sm` (30 px).
  The live figures at build time: fa staked `‎$ ۸ میلیون`, ru and de APY `16,15 %`, joined by no-break
  spaces. Round 5 measured the splits at 390 px (`specs/accessibility-round-5.md`, Results).
  `landing-data.js` rewrites the figures when the gauge refreshes.
- Item 5. `src/components/app/charts/LineChart.tsx`: the y labels (`:639-649`) and x labels (`:654-664`)
  have `fontSize={12}` in SVG units. The viewBox equals the measured size (`:604`), so 1 unit is 1 px.
  `padding` is fixed in px (`:65`); the right padding is widened from measured label widths (`:281`), and
  the x tick count is 3 below 400 px wide, else 5 (`:301`). Used by `StatsPage.tsx` (`/stats/`).

## Approach

1. **TVL.** In the caption, wrap the compact amount in `aria-hidden` and put the exact amount next to it
   in an `sr-only` span, in the same element `landing-data.js` already updates; keep both `title`s for mouse
   users. A screen reader reads "10,212,829 GRAM staked" in place of "10.21M staked". The big USD
   figure keeps its rounded value. Rejected: printing the exact figure in the tile (too wide for a phone
   tile), and a tap-to-reveal button (the tile is already a link).
2. **Club sheet.** Below the note on the sheet, a line in `text-text-muted text-sm`: "Confirm within 4:32",
   counting down from `p.expiresAt - club.displayNow`. The line itself is not a live region, so it is not
   read every second. A separate visually hidden polite live region gets text twice only: at 60 seconds
   left ("One minute left to confirm.") and at expiry ("Time is up. Choose Start again."). When the time is up the visible line shows that second sentence too. Three new
   strings in `club.json`. `ClubModel.ts` does not change.
3. **Blog tables.** Replace each image with a Markdown table that holds the image's words, word for word,
   and delete the two PNGs. The blog already styles Markdown tables. The Medium copies keep their images
   (we can't edit them from here). The posts' author reviews the change before it ships, as for every post.
4. **Home figures.** Add `whitespace-nowrap` to the four figures, and a small fit step in `landing-data.js`
   (also run once on load): when a figure is wider than its tile's content box, lower its font size in
   2 px steps, to 24 px at the least (in rem, so it still follows the reader's setting); re-run on resize
   and after each refresh. When a figure still overflows at 24 px in the two-column layout, the tiles go
   to one column (an inline `grid-template-columns: 1fr`) and the figures are fitted again; the
   four-column desktop row is never changed. Rejected: a smaller phone size for everyone (changes English, which fits), and
   one column at 390 px for every locale (Behrang chose two columns there in round 5).
5. **Chart labels.** Read the root font size once per resize, set the labels to 0.75 rem of it (12 px at
   the default), measure label widths with that size, scale the bottom padding with it, and drop to 3
   x ticks whenever 5 would not fit at that size. At 16 px every number in the chart stays as it is.
   Left out: the `/vs/` value-gap chart (`src/components/charts/ValueGapChart.astro`) and the
   labels that `src/scripts/vs-stake.js` adds to it. Their viewBox is fixed, so their 11 px labels scale
   with the chart's width, and following the font setting there means redrawing the chart. That is left
   for a later round.
6. **No sideways scroll at a large text size** (added 2026-12-13 on Behrang's word). At a 24 px default
   on a 390 px phone, 47 of 99 page and locale pairs scrolled sideways. The fixes, each tied to the
   reader's text size (rem) and leaving the default size as it is unless a line says otherwise:
   - App header, below 22.5rem (360px at the default size, 540px at 24 px): the language button shows
     the globe alone, with no chevron (the globe-only rule was at 360px); the website header's wallet
     pill shows the address's tail ("…WgYv"), since the head is UQ or EQ plus two characters and the tail
     is what tells two wallets apart (the pill's label keeps both; the Mini App's pill is unchanged);
     Connect has less padding; and while a stored session is restored (up to 8 s on every load) the busy
     button keeps the short "Connect", dimmed with `aria-busy`, since "Connecting…" does not fit.
   - App language list: below 22.5rem it hangs from the header row's end, not from the globe, which sits
     too close to the logo for a 10rem list.
   - Bottom tab bars (site, app shell, app): the labels may wrap and hyphenate.
   - `/stats/` cards: the title row and the value row may wrap, and a figure moves under its label when
     the label's longest word and the figure do not fit side by side (German "Marktkapitalisierung").
   - `/hpo/` price card: below 20rem the live badge moves under the pair when the row cannot hold it; above
     20rem, 320 px at the default size included, the row is as before. Charts show two dates when three would
     not keep a label height apart. The labels are measured in a hidden span with tabular figures, not
     on a canvas, which cannot apply them: Persian digits came out a third too narrow, and the last digit
     of each rate was cut off. The first date is at least half its width in from the chart's edge, at
     every size, which also stops the 1 px cut of the first date in de, ru, uk, ar and pt at 16 px.
     Charts draw again when fonts finish loading.
   - Long headings on `/` and `/hpo/` get `wrap-anywhere`, which breaks a word only when it cannot fit
     on a line, and below 20rem `hyphens-auto`, so German hyphenates there (Turkish has no browser
     dictionary and breaks without a hyphen). Hyphens at every width re-broke headings at the default
     size, e.g. English "commu- / nity", which the review caught.
   - Home hero pill: each half may wrap when wider than the screen; the figure keeps its no-break space.
   - `/hpo/` supply rows: the figure moves under the name when the name's longest word and the figure do
     not fit side by side. This one shows at the default size too: on desktop between 1024 and 1180 px the
     names used to be cut mid-word ("Communit / y"), and at 320 px Russian "Ликвидность" touched its
     figure.
   - Labels that share a row with a figure start from no width and grow (`grow basis-0`), so a row wraps
     at the label's longest word, not at its full length; with the full length, rows that fit today
     wrapped at the default size, which the review caught.
   - Left for a later round: at a 24 px default on a 320 px phone, `/hpo/` and `/stats/` still scroll by 2
     to 31 px in ru, es, id, pt, uk, de and fr, by the same amount on both pages, which points to the
     header (not confirmed).

## Changes

- `src/components/Landing.astro`: the caption's amount as an `aria-hidden` compact part plus an `sr-only`
  exact part; `whitespace-nowrap` on the four figures.
- `src/scripts/landing-data.js`: update the `sr-only` exact part; the fit step for the figures.
- `src/components/app/club/Modals.tsx`: the countdown line and the live region in `Confirm`.
- `src/i18n/en/club.json`: three new strings; later the other 10 locales and `check-i18n` hashes.
- `src/content/blog/ton-vs-bitcoin/index.md`, `src/content/blog/ton-blockchain-features/index.md`: the
  tables; the two PNGs deleted.
- `src/components/app/charts/LineChart.tsx`: label size, padding and tick count from the root font size.
- Item 6: `src/components/app/LanguageSwitcher.tsx`, `src/components/app/shell/ShellLanguageSwitcher.astro`,
  `src/components/app/Header.tsx`, `src/components/app/shell/ShellHeader.astro`,
  `src/components/app/WalletMenu.tsx`, `src/components/SiteHeader.astro`, `src/components/Hpo.astro`,
  `src/components/Landing.astro`, `src/components/app/charts/LineChart.tsx`,
  `src/components/app/StatsPage.tsx`.
- `CHANGELOG.md`, this spec's Results.

## Acceptance criteria

- [x] Item 1: in the accessibility tree of `/` (en, fa, ru), the staked caption reads the exact amount and
      not the compact one, before and after `landing-data.js` refreshes. Pixel diff of the home tiles at
      390 and 1280 px against today: identical except live values.
- [x] Item 2: with the Club mock (`PUBLIC_CLUB_MOCK=1`, intent 300 s), the sheet shows "Confirm within m:ss"
      counting down; the live region holds the one-minute sentence from 60 s left and the time-up
      sentence at 0, and is empty before 60 s; the visible line shows the time-up sentence at 0. Release
      and link sheets both.
- [x] Item 3: both posts render a `<table>` with `<th>` headers and the same rows and words as the images;
      the PNGs are gone from `dist/`; no horizontal page scroll at 390 px (the table scrolls in its own box
      if wider).
- [x] Item 4: at 360, 375, 390 and 430 px, default size, no home figure wraps in any of the 11 locales
      (each figure's height equals one line). English figures at 390 and 1280 px keep 30 px. No figure goes
      under 24 px.
- [x] Item 5: on `/stats/` at a 24 px default, chart labels are 18 px, no two x labels overlap, and no y
      label is clipped, at 390 and 1280 px. At 16 px, pixel diff of the charts against today: identical
      except live data.
- [x] Item 6: at a 24 px and a 20 px default, 390 px wide, none of the 9 pages (`/`, `/faq/`, `/hpo/`,
      `/stake/`, `/stats/`, `/club/` and `/rewards/` with the Club mock, `/defi/`, `/verify/`) scrolls
      sideways in any of the 11 locales; the app language list opens inside the screen in en and fa; on
      `/stats/` no chart label is cut and x labels keep a gap in all 11 locales at 16 and 24 px. The same
      holds at 360, 375, 414 and 430 px on `/`, `/hpo/`, `/stake/`, `/club/` and `/stats/`. At 16 px,
      pixel diff of `/`, `/stats/`, `/club/`, `/hpo/` against today: identical except live values.
- [x] Before/after screenshots of items 2 to 6 approved by Behrang before they are kept.
- [x] `npm run build` and the i18n self-test pass; `team:risk-review` run; no page scrolls sideways at
      390 px.

## Results

Checked 2026-12-13 on the dev server with the Club mock, in headless Chrome at the font sizes named.

- Item 1: the accessibility tree of `/` and `/ru/` reads "worth 10,231,394 GRAM" (ru "10 231 394"); on
  `/fa/` the compact figure is `aria-hidden` and the `sr-only` part holds "۱۰,۲۳۱,۳۹۴", both at load and
  after the refresh. English tiles at 16 px: pixel diff identical except live values.
- Item 2: the release and link sheets count down from 4:58; the live region is empty before 60 s, holds
  the one-minute sentence from 60 s and the time-up sentence at 0. Screenshots approved.
- Item 3: each post builds one `<table>` (4 and 5 `<th>`), the PNGs are gone from `dist/`, and the wide
  table scrolls in its own box at 390 px. The cells were checked one by one against the images.
- Item 4: no home figure wraps at 360 to 430 px in the 11 locales; English keeps 30 px; es, pt, fr, fa,
  ru and de go to 26 to 28 px; the tiles go to one column in ar at 390 and 430 px and in uk at 390 px.
- Item 5: at 24 px chart labels are 18 px with no overlap or clipping on all 8 charts at 390 and
  1280 px; at 16 px the charts differ only in live data and the 1 px first-date move.
- Item 6: no page scrolls sideways at 20 or 24 px on 9 pages × 11 locales at 390 px, nor on 5 pages at
  360, 375, 414 and 430 px. At 16 px the visible changes are the ones listed under Approach. Open: 320 px
  at 24 px still scrolls in seven locales.
- `npm run build` passes (689 pages), the i18n self-test passes (19 groups), `check-i18n` exits 0. Review:
  `team:risk-review`, one `team:code-reviewer` run per lens; both said "fix first", and both re-checks
  ended with "no confirmed failing case". Not money-audited: the round changes display code only
  (`formatAsciiNano` has its own entry and its own audit).
- Behrang approved the screenshots of items 2 to 6 on Telegram on 2026-12-13.

## Risks & rollback

- The fit step runs before the font loads and measures the fallback face: it re-runs on `document.fonts.ready`.
  If it misbehaves, the figure is merely smaller or wraps as today. Rollback: revert the commit.
- The countdown uses the server's clock when known; with a skewed device clock and no server time it may
  be a few seconds off, as the existing expiry already is.
- The blog tables change the posts' look; the Medium copies still show the images.

## Open questions

- **More time on the Club sheet.** WCAG asks that a reader can extend a time limit before it ends. Today
  "Start again" means connecting the wallet again. The options are: (a) a club-server change that extends
  an intent once or twice on request, with a "More time" button on the sheet; (b) a longer intent, say 20
  minutes, which leaves an old offer open longer; (c) leave it at the warning this round adds. My
  recommendation: (c) now, and (a) as a small club-server change if Behrang wants full WCAG 2.2.1. The intent
  holds no money, but a longer one widens the window for a stale level or HPO figure.
