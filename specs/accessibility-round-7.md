# Accessibility round 7: Windows contrast themes and the Club leftovers

**Status:** implemented

## Goal

Make the site usable with a Windows contrast theme (forced colours), which no round has covered yet, and
close the two Club points round 2 left open. With a contrast theme on today, the current page, the chosen
range and the chosen tab look the same as the rest, buttons look like plain text, and the `/hpo/` supply bar
disappears.

## In plain terms

Some readers with low vision turn on a Windows contrast theme (Settings, Accessibility, Contrast themes).
The browser then repaints every page in a few system colours, often white on black, and drops background
colours. Our site shows "which one is chosen" with a coral or raised background: the page you are on in the
menu, Stake or Unstake, the 1M range, the Club tab, Full or Instant unstake, the amount on `/vs/`. In a
contrast theme all of those lose their background, so nothing shows which one is chosen. The coral buttons
lose their fill too and read as loose words. The `/hpo/` supply bar and the small coloured squares that tie a
legend row to its colour are drawn with backgrounds only, so they vanish, and the legend no longer says
which colour is which.

The fix adds rules that apply only when a contrast theme is on: the chosen item gets the theme's highlight
colour, buttons get an outline, and the colour marks that carry meaning (the supply bar, the legend squares,
the burned and market dots) keep their own colours, as the chart lines already do. Nothing changes for
everyone else: screenshots without a contrast theme stay identical, and the before/after screenshots for
approval are taken with one on.

Two smaller Club fixes: while a Club sheet is open, everything behind it is blocked from keyboard and screen
reader, but something that appears behind it after it opened (a notice, a refreshed card) is not; and while
the Club page loads, its title sits inside the region marked "busy", so some screen readers skip it.

Behrang approved items 1 to 5 on 2026-12-13 and left the `/vs/` chart labels and the 320 px header out of
this round, as recommended (Open questions).

## Definitions

**Concepts**

- **Forced colours**: the CSS name for a contrast theme. The page's colours are replaced by a few system
  colours (`Canvas`, `CanvasText`, `LinkText`, `ButtonText`, `ButtonBorder`, `Highlight`,
  `HighlightText`); backgrounds become `Canvas`. Tailwind's `forced-colors:` variant targets it, and
  `forced-color-adjust-none` lets one element keep its own colours.
- **Chosen state**: an item marked `aria-current`, `aria-pressed="true"` or `aria-selected="true"`.
- **Inert**: blocked from focus, clicks and the accessibility tree; the Club sheets set it on everything
  outside them (`ModalDialog.tsx`).

## Context

- A forced-colours check (headless Chrome, `forced-colors: active`, dark, 1280 and 390 px) on 12 pages found:
  - chosen state lost: the header and bottom-bar current page (`SiteHeader.astro`, `app/Header.tsx`,
    `shell/ShellHeader.astro`, `tma/TmaTabs.tsx`), Stake/Unstake and Full/Instant (`StakeUnstake.tsx`,
    `shell/ShellStakeForm.astro`), the range pills (`charts/RangeSelector.tsx`, `shell/ShellStatsPage.astro`,
    `Hpo.astro`), the Club tabs (`club/ClubPage.tsx`, `club/ui.tsx`), the `/vs/` amount pills
    (`routes/VsRoute.astro`), and the language lists (`LanguageSwitcher.astro`, `app/LanguageSwitcher.tsx`,
    `shell/ShellLanguageSwitcher.astro`);
  - buttons with no border: the coral CTAs on every page, "Connect", "Max", "Claim", the `/defi/` filters
    (the check also listed the FAQ section links, which are plain links, see Approach 2);
  - colour marks that vanish: the `/hpo/` supply bar and its swatches, the burned (ember) and market (HPO
    purple) dots, the tokenomics legend squares, the green "live" dots on `/`, `/hpo/`, `/vs/`, `/compare/`
    and the Club, the three `/vs/` legend lines, the Club level marker.
- Chart lines (`LineChart.tsx`, the HPO sparkline, the donut) keep their colours: SVG strokes and fills are
  not forced.
- No file uses `forced-colors` or `forced-color-adjust` today.
- Axe on the live site (15 pages × dark and light × 390 and 1280, plus fa and ru at 390): one finding, the
  Starlight docs search button's name "Search" leaving out the visible "Ctrl K". It is Starlight's own
  button and the visible label starts the name; no change.
- Round 2 left open (`specs/accessibility-round-2.md:227`): elements that mount behind an open Club sheet are
  not inert (the marking runs on open, close and swap), and the Club title is inside the `aria-busy`
  loading region (`ClubPage.tsx:294`).

## Approach

1. **Chosen state in forced colours.** Each item that can be chosen carries `fc-chosen`, a utility in
   `tokens.css`: in forced colours the chosen one (by its ARIA attribute) gets `Highlight` behind
   `HighlightText`, the way Windows shows a selected list item. Forcing is switched off on that item
   (`forced-color-adjust: none`) and the system colours are set on its children too, because Chrome paints
   a `Canvas`-coloured backplate behind forced text, which hid the label as a solid box in the first test.
   The bottom bars' current item gets the same, and so does the phone menu of the static pages, whose
   current link gets `aria-current="page"` as the app header's already had (on `/faq/` and `/docs/` it
   is the only place the current page shows). Shell mirrors copy the class; their chosen item also gets
   the attribute the rule keys on, so it is highlighted before the island loads: `aria-current="page"`
   on the Stake/Unstake link, `aria-current="true"` on the Full box and the range label (a `<div>` and a
   `<span>` cannot carry `aria-pressed`; `aria-current` is valid on any element).
2. **Button outlines in forced colours.** Pill buttons and button-styled links without a border of their
   own get `fc-button` (a 1 px `ButtonText` border in forced colours), so each shows as a box. The border is 1 px only in forced colours, so
   normal layout does not move. Plain text links stay as they are (the theme colours them as links); the
   FAQ section links are such links, and the soft chip on the first one is decoration, not a state.
3. **Colour marks keep their colours.** The supply bar, its swatches, the legend squares, the burned and
   market dots, the live dots, the three `/vs/` legend lines and the Club level marker get
   `forced-color-adjust-none`. The supply bar also gets a `forced-colors:` outline in `CanvasText` so its
   edge shows on any theme background. The hatching keeps its stripes because the whole element keeps its
   colours.
4. **Club: later mounts behind a sheet become inert.** While a sheet is open, a `MutationObserver` on the
   marked ancestors in `ModalDialog.tsx` marks new children outside the sheet inert and unmarks them on
   close, with the same rules as the open-time marking (skip the TonConnect portal and kept elements).
   `<body>` itself is not watched: the page's own content never mounts there, while password managers
   and other extensions add their overlays there, and an inert overlay would block autofill in the sheet.
5. **Club: title out of the busy region.** Both loading placeholders, `ClubLoader.tsx` (while the Club
   chunk downloads) and `ClubPage.tsx` (while its data loads), keep `ClubTitle` outside the `aria-busy`
   element, which now holds only the placeholder cards, so the heading is read while the page loads. The
   shell's `ShellClubTitle.astro` has no busy region and needs no change.

6. **Two older Club issues** (added on 2026-12-13 at Behrang's request; axe found them with the Club mock):
   four coral links inside Club text were told apart from it by colour alone (three "Learn how to join a
   pool" / "Learn more" links to `/defi/` and the "Stats" link on the Rewards tab), so they are always
   underlined; and a table wider than its card scrolled sideways with no way to reach it by keyboard. A
   `ScrollX` box in `club/ui.tsx` now holds each of the eight Club tables and is a tab stop only while its
   table is wider than it, measured on mount and on resize.

Rejected: a forced-colours stylesheet in `global.css` keyed on the ARIA attributes. It would reach every
chosen item at once, but the repo puts styling in Tailwind classes next to the markup, and a global rule
would miss the controls that show their state with a class.

## Changes

- `src/components/SiteHeader.astro`, `src/components/app/Header.tsx`, `src/components/app/shell/ShellHeader.astro`,
  `src/components/app/tma/TmaTabs.tsx`: chosen-state classes on the nav and bottom-bar items.
- `src/components/app/StakeUnstake.tsx`, `src/components/app/shell/ShellStakeForm.astro`: Stake/Unstake,
  Full/Instant, Max, Connect.
- `src/components/app/charts/RangeSelector.tsx`, `src/components/app/shell/ShellStatsPage.astro`,
  `src/components/Hpo.astro`: range pills; `Hpo.astro` also the supply bar, swatches and dots.
- `src/components/app/club/ClubPage.tsx`, `src/components/app/club/ui.tsx`,
  `src/components/app/club/Overview.tsx`, `src/components/app/ClubLoader.tsx`: Club tabs, buttons, dots,
  level marker; the title outside the busy region.
- `src/components/app/ModalDialog.tsx`: the observer.
- `src/styles/tokens.css`: the `fc-chosen` and `fc-button` utilities (short names for the forced-colours
  classes of items 1 and 2).
- `src/components/routes/VsRoute.astro`, `src/components/routes/CompareRoute.astro`,
  `src/components/Landing.astro`, `src/components/app/Defi.tsx`: CTAs, pills, dots, legend line.
- `src/components/LanguageSwitcher.astro`, `src/components/app/LanguageSwitcher.tsx`,
  `src/components/app/shell/ShellLanguageSwitcher.astro`: the current language.
- `src/components/app/club/{FriendsTab,CommunityTab,Leaderboard,RewardsTab,Modals}.tsx`, `Overview.tsx`,
  `ui.tsx`: the `ScrollX` table boxes and the underlined links (item 6).
- `CHANGELOG.md`, this spec's Results.

## Acceptance criteria

- [x] With `forced-colors: active` (dark and light), on `/`, `/faq/`, `/stake/`, `/unstake/`, `/stats/`,
      `/hpo/`, `/club/` and `/rewards/` (Club mock), `/defi/`, `/vs/`, `/compare/tonstakers/`, at 390 and
      1280 px: every chosen item listed in Context has a computed background of the theme's `Highlight`,
      different from its unchosen siblings; every pill button has a visible border; the supply bar, its
      swatches, the dots and the legend lines keep their normal colours.
- [x] Without forced colours, a pixel diff of those pages at 390 and 1280 px in dark and light against
      today is identical except live values.
- [x] With a Club sheet open (mock), an element appended to the page outside the sheet (beside the sheet's
      root or inside `main`) is inert, one appended inside the sheet or directly to `<body>` is not; after
      close nothing is inert.
- [x] While the Club page loads, the accessibility tree shows the Club heading outside any `aria-busy`
      node.
- [x] Before/after screenshots in forced colours approved by Behrang before they are kept.
- [x] `npm run build` and the i18n self-test pass; `team:risk-review` run; axe on the 12 pages still clean
      apart from the docs search button.

- [x] Item 6: on `/club/` and `/club/rewards/` at 390 px the table that overflows has `tabindex="0"` and
      the others none; axe on `/club/`, `/club/rewards/`, `/club/friends/` and `/rewards/`, dark and light,
      390 and 1280 px, finds no violation.

## Results (2026-12-13)

- Forced colours (emulated in headless Chrome, dark and light): an inventory of the 12 pages at 1280 px
  finds every chosen item on the theme's `Highlight`; the two reviewers checked them at 390 and 1280,
  in `/fa/` too, and with scripts off for the shell. The supply bar, swatches, dots and the three `/vs/`
  legend lines keep their colours. Not checked on a real Windows contrast theme.
- Normal colours: the computed style of every element on the 12 pages, dark and light, 390 and 1280 px,
  equals the baseline except `forced-color-adjust` on 204 elements (no effect outside forced colours). The
  only visible change is item 6's underlines on four Club links, approved by Behrang.
- Club sheet: with a sheet open, a node added beside the sheet's root or in `main` is inert, one inside the
  sheet or directly in `<body>` is live; after close nothing is inert; a swap with the sheet open works.
- Club loading: in all three loading stages the h1 "Club" is outside `aria-busy`.
- Build 689 pages, i18n self-test 19 groups, check-i18n exit 0. Axe on the 12 pages: only the Starlight
  docs search button (`label-content-name-mismatch`), left as it is.
- Review: tier 3 (class additions in money-map files). Two `team:code-reviewer` runs, one per lens; their
  findings (two `/vs/` legend lines, the static phone menu's current page, the shell's missing state
  attribute, the FAQ links in this spec, body-level overlays made inert) were fixed or settled, and the
  re-checks found no confirmed failing case. Not money-audited (no-go by Behrang).

## Risks & rollback

- A missed control keeps today's forced-colours look, which is no worse than now. The check above lists them.
- `forced-color-adjust-none` keeps our colours on a theme the reader chose; it is limited to small marks
  that carry data, where losing the colour loses the meaning.
- The observer runs only while a sheet is open. A bug there could leave an element inert after close; the
  close path unmarks everything it marked, and the criterion tests it.
- Rollback: revert the commit. No data or text changes; nothing to translate.

## Open questions

- **The `/vs/` chart labels.** They are 11 px in a chart whose viewBox scales with its width, so they do not
  follow the reader's default font size (browser zoom does enlarge them, so WCAG is met). Making them follow
  means redrawing the chart in a new way. Recommendation: leave it; it is the only chart on a comparison page
  and zoom works. Decided: left out (Behrang, 2026-12-13).
- **320 px phones at a 24 px default.** Seven locales scroll 2 to 31 px there because the app header does not
  fit. A fix would hide more of the header (for example Connect as an icon) below about 13.5rem. It is a
  setting few readers combine, and WCAG's reflow test (320 px at the normal size) already passes.
  Recommendation: leave it. Decided: left out (Behrang, 2026-12-13).
- **"More time" on the Club sheet.** Still option (c) from round 6, the warning only; a "More time" button
  needs a club-server change. No change proposed here.
- **A hands-on pass with real assistive technology.** Every check in rounds 1 to 7 ran in headless Chrome:
  axe, the accessibility tree and emulated forced colours. Nobody has yet gone through Stake, Unstake and a
  Club claim with a real screen reader (NVDA on Windows, VoiceOver on an iPhone) or in a real Windows
  contrast theme. It needs a person with the device, about 30 minutes. Left open (Behrang, 2026-12-13).
