# Accessibility, round 3: contrast on the light scheme

**Status:** implemented

## Goal

Make every piece of text on the light scheme meet the WCAG AA contrast minimum (4.5:1 for normal text, 3:1
for large text) and make links inside running text recognisable without colour. The dark scheme already
passes; it changes only where a link gets an underline.

## In plain terms

A scan of 15 pages (axe, light and dark, desktop and phone) found about 750 pieces of text on the light
scheme that are too faint for readers with low vision, and none on the dark scheme. They come from five
colours:

- **Grey footer and helper text** on the beige footer: 4.33:1, just under 4.5. Darkened by an amount
  nobody will see.
- **The grey "Max" button text**: 4.45:1. Same tiny darkening.
- **Coral links and small coral text**: 3.1 to 3.7:1, the biggest gap. Small coral text gets a deeper coral.
  Big coral headings (the hero's "GRAM staking", "HPO", the FAQ section titles) keep today's coral: large
  text only needs 3:1 and already has it, and a deeper coral there looked brick-red in the preview.
- **Green figures** (APY, "0%", up-deltas): 4.2:1 on white. Behrang chose this green by eye on 2026-12-09
  over full AA. The fix moves it a step that is hard to see side by side, to 4.56:1.
- **The "0% fee" pill on /vs/**: green on light green, 3.5:1. It takes the site's existing success-tone
  pair instead.

Links inside a sentence (the FAQ's "Stake page", "Ask us on Telegram" under the stake form, the HPO page's
footnote numbers and doc links, "Meet Hipo Club →" on home) are told apart from the text around them by
colour alone, which some readers can't see. They get an underline. Links that stand alone (menus, buttons,
"All reports →") stay as they are.

Last, the "?" beside Transaction cost is a near-white picture that almost vanishes on the light scheme. It
becomes the same grey icon the stats tiles got in round 2.

Everything here is a visible change, shown to Behrang as before/after screenshots first. One file on the
money map changes: `Model.ts` holds a copy of the light colours for TonConnect's window, which must match.
Only colour strings change there.

Decisions: the green; Behrang approved the plan with the recommendation, `#0e883e` (2026-12-12).

## Definitions

**Concepts**

- **Contrast ratio**: WCAG's measure of how far apart a text colour and its background are in brightness,
  from 1:1 (same) to 21:1 (black on white). AA asks 4.5:1 for normal text and 3:1 for large text (24 px,
  or 18.7 px bold) and for graphics.
- **Light scheme**: the colours a visitor gets when their device is set to light mode. The site has no
  toggle; Warm Dark is the authored base and light is a token-for-token remap (`.claude/rules/styling.md`).
- **link-in-text-block**: the axe rule that a link inside a paragraph must differ from the text around it
  by more than colour (an underline), unless the colours themselves differ by 3:1.
- **Display coral**: coral used for large display text only. A new token, `--color-accent-display`.

## Context

- Light tokens: `src/styles/tokens.css:194-212`. `--color-text-faint: #776a62` (4.34:1 on `surface-deep`
  `#f1e9de`, the footer), `--color-text-muted: #6f6058` (4.45:1 on `border` `#e7dccf`, the Max button),
  `--color-accent: #e0574b` (3.73:1 on white, 3.46 on `bg` `#faf6ef`, 3.10 on `surface-deep`),
  `--color-accent-hover: #c9483c`, `--color-positive: #1a8e43` (4.2:1 on white, with the 2026-12-09 comment).
- Scan of hipo.finance on 2026-12-12, after round 2 (`color-contrast`, `link-in-text-block`): light
  violations by pair: faint on surface-deep 439 (footer links, 14 px); accent on white 77 and on bg 70
  (links, 15 to 17 px); positive on white 62 (13 to 16 px figures); accent on surface-deep 6 (the phone tab
  bar's active label, 12 px); muted on border 5 (Max); positive on its 15 % tint 2 (`/vs/` "0% fee",
  11.5 px). link-in-text-block: 16 links per scheme, on `/`, `/faq/`, `/stake/`, `/unstake/`, `/hpo/`,
  `/fa/stake/`. Dark: link-in-text-block only.
- Large coral text: the hero highlight (`Landing.astro:96`), the `/hpo/` hero, `[&_em]:text-accent` in
  `VsRoute.astro`, `[&_strong]:text-accent` in `CompareRoute.astro`, the FAQ section `<h2>` (`FAQ.astro`),
  the three 19 px titles in `Hpo.astro`, the 404 figure.
- Hand copy of the light colours: TonConnect's `colorsSet` in `src/components/app/Model.ts:3887-3894`
  (`#6f6058` twice, `#1a8e43`, `#e0574b`). The styling notes require hand copies to equal the token list.
- Fee "?": `<img src='/images/app/question-dark.svg'>` (fill `#f2f2f2`) in `StakeUnstake.tsx` and
  `shell/ShellStakeForm.astro`.

## Approach

1. **Light tokens** (`tokens.css`, light block only; each value found by lowering OKLCH lightness alone, so
   hue and chroma stay):

   | Token                  | Now       | New                       | Worst case now → new                                   |
   | ---------------------- | --------- | ------------------------- | ------------------------------------------------------ |
   | `text-faint`           | `#776a62` | `#74675f`                 | 4.34 → 4.54 on surface-deep                            |
   | `text-muted`           | `#6f6058` | `#6e5f57`                 | 4.45 → 4.52 on border                                  |
   | `accent`               | `#e0574b` | `#c03930`                 | 3.10 → 4.51 on surface-deep; 5.43 on white, 5.04 on bg |
   | `accent-hover`         | `#c9483c` | `#a5302a`                 | darker than `accent`, as now                           |
   | `positive`             | `#1a8e43` | `#0e883e`                 | 4.20 → 4.56 on white                                   |
   | `accent-display` (new) | —         | `#e0574b`; dark `#ff7e73` | 3.46 on bg, large text only                            |

   `#c94238` would reach 4.5 on white and bg but not on surface-deep (4.04), where the phone tab bar's active
   label sits; `#c03930` covers all three with one value.

2. **Display coral.** The large coral text listed in Context moves from `text-accent` to
   `text-accent-display`. Charts keep following `--color-accent` (graphics need 3:1; the darker line is fine).
3. **"0% fee" pill** on `/vs/`: `bg-positive/15 text-positive` becomes `bg-tone-success-bg
text-tone-success-fg` (the existing pair, #1d7a3c on #eef7f0).
4. **Underlined in-text links.** `.prose-answer a` and `.hpo-answer a` (FAQ and HPO FAQ answers) and the
   in-sentence links found by the scan get `underline underline-offset-2`; footnote reference numbers on
   `/hpo/` too. Stand-alone links, menus and buttons are untouched.
5. **Fee "?"**: the lucide circle-help icon in `text-text-muted`, as on the stats tiles, in
   `StakeUnstake.tsx` and `ShellStakeForm.astro`.
6. **Hand copies**: TonConnect `colorsSet` light values in `Model.ts` follow the new tokens (secondary
   `#6e5f57`, success `#0e883e`, error `#c03930`). The token table in `.claude/rules/styling.md` and the
   comments above the changed tokens are updated.

Rejected: one deeper coral everywhere (big headings turn brick-red; previewed); a separate link colour token
(about 130 `text-accent` uses would have to move, against about 10 for the display token).

## Changes

- `src/styles/tokens.css`: light values; new `--color-accent-display` in both schemes; the theme mapping
  that exposes it as a utility.
- `src/components/Landing.astro`, `src/components/Hpo.astro`, `src/components/FAQ.astro`,
  `src/components/routes/VsRoute.astro`, `src/components/routes/CompareRoute.astro`, `src/pages/404.astro`:
  `text-accent-display` on the large coral text; the `/vs/` pill; underlines on in-text links.
- `src/styles/global.css` (or the component styles): `.prose-answer a`, `.hpo-answer a` underline.
- `src/components/app/StakeUnstake.tsx`, `src/components/app/shell/ShellStakeForm.astro`: the fee icon;
  the underline on "Ask us on Telegram".
- `src/components/app/Model.ts`: TonConnect light colours only.
- `.claude/rules/styling.md`: the token table.
- `CHANGELOG.md`: one entry.

## Acceptance criteria

- [x] axe on the round 1 page set plus `/compare/tonstakers/`, `/blog/` and two docs pages, light and dark,
      1280 and 390: no `color-contrast` and no `link-in-text-block` violation.
- [x] The large coral text listed in Context renders `#e0574b` on light and `#ff7e73` on dark.
- [x] TonConnect's `colorsSet` light values equal the new tokens.
- [x] The fee "?" is visible on light (icon colour `text-muted`) and looks as approved.
- [x] Before/after screenshots of the changed regions, approved by Behrang; elsewhere a pixel diff shows
      only the colour changes listed here.
- [x] `npm run build` and `node --experimental-strip-types scripts/i18n-selftest.mjs` pass.

Results (2026-12-12, dev server, headless Chrome, axe-core): no `color-contrast` and no `link-in-text-block`
violation on the 15-page set plus `/fa/hpo/`, `/ar/hpo/` and `/fa/faq/`, light and dark, 1280 and 390 (434
nodes axe could not decide, all over images or charts, none with a measured ratio under 4.5). Changes beyond
the Approach, from the two code reviews: the 19 px `/hpo/` investor titles stay on `accent` (weight 600 in
fa/ar makes them normal text); `hpo-data.js` keeps the footnote underline when it rebuilds the links; the docs
skip link takes the fill coral (`body > a[href='#_top']:focus`); the docs prev/next titles use
`accent-display`; the `/vs/` pill uses a `badge-positive` token pair so dark keeps its look; the fee "?" also
changes on dark (white to `text-muted`), as on the stats tiles. Left: the brand kit still names #e0574b as
coral text on light.

## Risks & rollback

- Every coral link on the light scheme gets darker; a place that should have stayed brand coral would look
  off. The screenshot review catches it, and `text-accent-display` is the fix.
- `Model.ts` is tier 3 on the money map, so `team:risk-review` will rank this change tier 3 and ask about a
  money audit. Only colour strings change; the recommendation will be no-go.
- Rollback: one revert.

## Open questions

- **The green.** Behrang chose `#1a8e43` by eye on 2026-12-09, at 4.2:1, knowing it was under AA. Options:
  (a) `#0e883e`, 4.56:1, lightness 0.569 → 0.549 in OKLCH, hard to tell apart side by side; (b) keep
  `#1a8e43` and accept 62 failing small figures. Recommendation: (a), because it clears AA for the small
  figures at almost no visible cost. The screenshots show both.
