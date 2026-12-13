# Accessibility, round 5: text that follows the reader's font-size setting

**Status:** implemented

## Goal

Make the text on the landing pages, `/hpo/`, the compare pages and the dApp grow when a reader raises the
default font size in their browser or phone. Today only the blog and the docs do. At the default setting
nothing changes. Rounds 1 to 4 are in `specs/accessibility-round-1.md` to `-4.md`.

## In plain terms

Many readers with low vision don't zoom. Instead they set a larger default text size once, in the browser's
settings ("Font size: Large"), or on Android (Chrome follows the system text size). Pages that size their text in
pixels ignore that setting. The round 4 scan set the default to 24 px instead of 16. The blog and docs text
grew to 24 px, but the home page, `/hpo/`, `/vs/` and the staking app stayed at 15 to 21 px. Zoom still works
on every page, so the site passes WCAG 1.4.4, but a reader who uses the setting gets nothing from it.

The fix is to state the text sizes in `rem`, a unit that means "this many times the reader's default size",
instead of in pixels. At the usual default of 16 px, 15 px becomes 0.9375 rem and draws exactly as before.
Someone who set 20 px gets 18.75 px. Most of the layout is in `rem` already: Tailwind's spacing and breakpoints
are. So with larger text, padding grows with it, and the page switches to its phone layout earlier on a wide
screen. That is the behaviour we want, because it keeps long words from being squeezed.

What changes:

- The twelve text-size tokens (caption 12 px up to display-lg 48 px) move to `rem`. They cover most text on
  the site.
- 79 hand-typed sizes in 18 files (`text-[19px]`, `text-[40px]` and so on) move to the matching `rem` value.
  Where one equals a token, it takes the token.
- One CSS rule (the copy-link tooltip, 12 px) and one line-height (18 px) do the same.
- Text inside charts stays as it is. It is drawn in the chart's own units and scales with the chart's width,
  and since round 4 every chart has a table.
- Fixed widths in pixels (for example a 480 px reading column) stay. Changing them is not needed for the text
  to grow, and they keep lines from getting too long.

**What a reader sees.** At the default setting: nothing. This round's pixel diff against today must be
empty. With a larger setting, text, buttons and cards grow. Before/after screenshots at a 24 px default (the
"Very large" step in Chrome) of home, `/stake/`, `/stats/`, `/club/`, `/hpo/`, `/vs/` and the FAQ, at desktop
and phone width, go to Behrang before anything is kept.

**Risk.** A label in a tight spot, such as the phone tab bar, a pill or the stake form's Max button, could be
cut off or wrap badly at large settings. The check covers it: at 20 px and 24 px defaults, no page may scroll
sideways and no text may be clipped. A spot that fails gets a local fix (wrap, or a `min-width` in `rem`), which
shows in the screenshots too.

Decisions: approving the plan now, and the screenshots once it is built.

## Definitions

**Concepts**

- **Default font size**: the reader's browser setting, 16 px unless changed. `1rem` equals it.
- **rem**: a CSS length relative to the default font size. `0.9375rem` is 15 px at 16 px.
- **Arbitrary size**: a Tailwind class with a literal value, such as `text-[19px]`.

## Context

- Tokens: `src/styles/tokens.css:54-65`, `--text-caption: 12px` … `--text-display-lg: 48px`, used as
  `text-caption` … `text-display-lg` and through `var(--text-*)` in `docs.css`.
- Arbitrary sizes: 79 `text-[Npx]` in 18 files: `Landing.astro`, `FAQ.astro`, `Hpo.astro`,
  `routes/VsRoute.astro`, `routes/CompareRoute.astro`, `routes/VerifyRoute.astro`, `pages/404.astro`,
  `pages/blog/index.astro`, `pages/blog/[slug]/index.astro`, `app/StakeUnstake.tsx`, `app/StatsPage.tsx`,
  `app/Defi.tsx`, `app/Reward.tsx`, `app/charts/LineChart.tsx`, `app/club/ClubPage.tsx`, `app/club/ui.tsx`,
  `app/shell/ShellStakeForm.astro`, `app/shell/ShellPageTitle.astro`. The most common are 19, 32, 40 and 36 px.
- Others: `AnchorLink.astro:129` `font-size: 12px`; one `leading-[18px]`; `LineChart.tsx:643,658` SVG
  `fontSize={12}` (stays).
- Already relative: Tailwind's `text-xs` … `text-2xl` (240 uses), the spacing scale and the breakpoints, the
  blog's `Prose.astro`, and Starlight.
- The `<html>` element sets no font size (`global.css`), so `rem` follows the browser.
- The static shell mirrors the island's classes (`.claude/rules/app.md`), so the shell files change in step.

## Approach

1. Tokens: each `--text-*` value becomes its `rem` equivalent (px / 16), with the pixel value in a comment.
2. Arbitrary sizes: a script rewrites every `text-[Npx]` to the token with the same value where there is one
   (`text-[12px]` → `text-caption`), else to `text-[N/16rem]` (`text-[19px]` → `text-[1.1875rem]`). It runs
   over the 18 files, and the diff is read by hand. Shell and island stay identical.
3. `AnchorLink.astro` tooltip and the one `leading-[18px]` to `rem`.
4. Check at the default size: the pixel diff of the usual 12 pages (both schemes and widths, same dev server)
   against today shows only the known noise.
5. Check at 20 px and 24 px defaults (CDP `Page.setFontSizes`), 1280 and 390 wide: no horizontal scroll, and no
   element with `overflow: hidden` or `text-overflow: ellipsis` whose text is cut, on the pages of the round 4
   scan. Fix what fails locally.
6. Screenshots at the 24 px default, before and after, for Behrang.
7. Update `.claude/rules/styling.md`: text sizes are in `rem`, and a new hand-typed size is written in `rem`.

Rejected: setting `html { font-size: 62.5% }` and rewriting everything in rem units of 10 px. It changes every
Tailwind spacing and breakpoint at once and touches far more than the text.

## Changes

- `src/styles/tokens.css`: the twelve text tokens.
- The 18 files listed in Context: `text-[Npx]` → token or `rem`.
- `src/components/AnchorLink.astro`: tooltip font size.
- Local fixes from step 5, if any.
- `.claude/rules/styling.md`: the rule.
- `CHANGELOG.md`: one entry.

## Acceptance criteria

- [x] `grep -rE "text-\[[0-9.]+px\]" src` finds nothing, and no `--text-*` token is in `px`.
- [x] At the 16 px default, the pixel diff of the 12 pages (light and dark, 1280 and 390) against today is
      empty apart from known noise (anti-aliasing, the spinner, the dev toolbar).
- [ ] (partly met: home, `/hpo/`, `/vs/` yes; `/stake/`, `/stats/` 21 px, see Results) At the 24 px default on home, `/stake/`, `/stats/`, `/hpo/` and `/vs/` (1280): the median body-text size in
      `main` is at least 22 px (today 15 to 21 px).
- [x] At the 20 px and 24 px defaults, 1280 and 390, on the 19 pages of the round 4 scan: `scrollWidth` equals
      the viewport width, and no clipped text is found by the check in step 5.
- [x] Before/after screenshots at the 24 px default approved by Behrang.
- [x] `npm run build` and the i18n selftest pass.

## Results (2026-12-13)

- The 79 hand-typed sizes had no token equal to them, so all became `rem` values; none became a token class.
- 16 px pixel diff: 20 of 52 shots identical, the rest differ only in live prices, the spinner and the dev
  toolbar.
- Median text in `main` at the 24 px default (1280): home 24, `/hpo/` and `/vs/` 22.5, `/stake/` and `/stats/` 21.
  The criterion's 22 px is met by the landing pages but not by `/stake/` and `/stats/`. Their median was already
  21 px before this round (the 24 px setting already enlarged their `text-sm`/`text-base` text), and their
  biggest share of text is 14 px at 16 px, which now draws at 21 px. That is the full scale factor. A higher
  median would mean bigger base sizes, which is outside this round.
- Local fixes from step 5, each checked at 16, 20 and 24 px: the DeFi rows and their pills wrap; the chart range
  pills (`RangeSelector`, its shell mirror and `/hpo/`'s) wrap inside `max-w-full`; the `/hpo/` buy/tokenomics grid
  has an explicit `grid-cols-1`; the home stat tiles take one column when a tile would be under 10rem, so a
  figure is never split across lines.
- Two changes at the default size, approved by Behrang: phones narrower than about 384 px (320, 360, 375) show
  the home tiles in one column, where the figures used to split; the DeFi pills move to a second line in
  ru (and de, uk at 360 px), where they used to run into the card's padding.
- Clipped text at large settings: only the blog excerpts, which are clamped to three lines on purpose.
- Left open: at 390 px and the default size, the fa staked figure and the ru and de APY figure (number and unit
  joined by a no-break space) still split inside a two-column tile, as they did before this round. Chart text
  is in SVG user units and stays 12 px at every setting (the spec's "scales with the chart's width" was wrong
  for `LineChart`, whose viewBox equals its measured size); the charts have tables since round 4.

## Risks & rollback

- A tight label clips at large settings: caught by the step 5 check and the screenshots.
- A value is converted wrongly, so the default look shifts: caught by the pixel diff at 16 px.
- Rollback: revert the commit. It changes sizes only.

## Open questions

None.
