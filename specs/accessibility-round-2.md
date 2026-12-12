# Accessibility, round 2: Club dialogs, menus, tooltips and the leftovers

**Status:** implemented

## Goal

Finish the keyboard and screen-reader work that round 1 left (`specs/accessibility-round-1.md`): the Club's
dialogs, the wallet menu, the explanations behind the stats tiles, the HPO burned figure, the chart focus
ring, focus hidden under the bottom tab bar, the "Copy link" icon inside each FAQ question, and one `<h1>`
in the Club's static HTML.

## In plain terms

Round 1 made staking work for people who use a keyboard or a screen reader. This round covers the rest of
the app and the FAQ.

- **Club pop-ups** (claim, upgrade and the rest) grab keyboard focus back every time the screen updates,
  for example when you press Confirm. Tab can wander behind them, and when they close, focus is lost. They
  will work like the transaction screen now does: focus goes in once, stays in, and comes back to the
  button that opened the pop-up.
- **The wallet menu** says it is a "menu" but doesn't behave like one. It becomes a plain list of two
  buttons, the way most sites do it, and Escape puts focus back on the wallet button. "Address copied" is
  read out.
- **The stats tiles under the stake form** explain themselves only when you hover a mouse over the label.
  Keyboard and phone users never see it, and the last round's APY is only there. Each tile gets a small
  "?" button that opens the explanation, the same as the one beside Transaction cost. Screen readers will
  also read the label before the number ("APY, 4.1 %", not "4.1 %, APY").
- **The HPO "burned" figure** shows 0 and counts up when you scroll to it. A screen reader can read the 0
  or a number halfway. It will always read the real figure; the count-up stays for sighted visitors.
- **Charts** can be reached with Tab but show no focus ring. They get the same ring as the HPO charts.
- **On phones, the bottom tab bar** can cover the link you just tabbed to. The page will keep a strip of
  room above it when it scrolls to a focused link.
- **The "Copy link" icon inside each FAQ question** sits inside the button that opens the answer, so a
  screen reader announces "What is Hipo?, Copy link, collapsed" and the icon is a control inside a control.
  It moves out of the question to the end of the question's row. It still appears on hover and focus.
- **The Club page** gets its title into the page's HTML before the app loads, which round 1 had to leave
  out. The title then stays put while the Club loads, instead of appearing only at the end.
- Small fixes nobody sees: the up/down triangles on Stats aren't read as "black up-pointing triangle", each
  unstake option is linked to its description, the DeFi "Swap" buttons say where they swap, the footer's
  headings are in order, closing the banner doesn't lose focus, and the Club's "Live" mark is announced.

Visible changes, first shown to Behrang as before/after screenshots: the "?" on the stats tiles, the chart
focus ring, the new place of the FAQ "Copy link" icon, and the Club title in the loading state. The rest
must match the old screenshots pixel for pixel.

Nothing here touches staking, amounts or transactions. The Club change touches how its text loads, so a
mistake there would show as a missing or flickering title, which the screenshots catch.

Decisions: none needed; see Open questions.

## Definitions

**Concepts**

The terms of round 1 (screen reader, landmark, live region, `inert`, dialog, shell/island, pixel match)
hold here. New ones:

- **Disclosure**: a button that shows or hides something next to it and says so with `aria-expanded`.
  It's the usual pattern for a site's account menu; an ARIA `menu` promises arrow-key handling that
  this one doesn't have.
- **Inert marker**: the code in `ModalDialog.tsx` that, while a dialog is open, marks every element outside
  it as `inert` and counts open dialogs so the last one to close unmarks them.
- **Nested interactive**: a link or button inside another control (here, a link inside `<summary>`). axe
  rule `nested-interactive`; screen readers announce both as one control.

## Context

Read on `main` at 371f722.

- Club dialog: `Sheet` in `src/components/app/club/ui.tsx:340-390`. Its effect runs
  `panel.current?.focus()` on every change of `[onClose, locked]`, and `Modals.tsx:599` passes an inline
  `onClose`, so each render of `Modals` pulls focus to the panel (including when `club.busy` flips on
  Confirm). No Tab containment, no focus return. Escape is a document listener, ignored while `locked`.
- Round 1's inert marker (`ModalDialog.tsx`) walks from the island up to `<body>`, and `App.tsx` makes the
  chrome `inert` while Wait or AmountAlert is open. Club sheets live inside the chrome, so neither covers
  them. TonConnect's window root (`#ton-connect-widget-root`) is a child of the island; Club payments
  open TonConnect while a sheet is open.
- Wallet menu: `src/components/app/WalletMenu.tsx:66-132`: `aria-haspopup='menu'`, `role='menu'`,
  `role='menuitem'`, no arrow keys, focus isn't moved in, Escape (`:36-40`) closes without returning focus,
  "Address copied" (`:118`) has no live region.
- Stats tiles: `src/components/app/Stats.tsx:18-27`. The value `<p>` precedes the label `<p>`, and the
  explanation is only `title` on the label. The latest-round APY is appended there (`:36-45`). Mirror:
  `src/components/app/shell/ShellStats.astro`.
- HPO burned: `src/scripts/hpo-data.js:60-80,118-128` writes 0 into `#hpoBurned` and counts up on an
  IntersectionObserver; reduced motion skips the count.
- Chart: `src/components/app/charts/LineChart.tsx:586-592`, `tabIndex={0}` with `outline-none`. The HPO
  sparkline does it right: `Hpo.astro:312` (`focus-visible:outline-2 focus-visible:outline-offset-4`).
- Bottom tab bar: `fixed bottom-0`, about 48 px, below `lg` (`Header.tsx`, `SiteHeader.astro`); nothing
  sets `scroll-padding-bottom`.
- Copy link: `src/components/AnchorLink.astro` inside `<summary>` at `FAQ.astro:87-90` and
  `Hpo.astro:759-762`. axe flagged 40 nodes per run on `/faq/` and 7 on `/hpo/`. The section-heading
  anchors (`FAQ.astro:78`, `Hpo.astro:381…749`) sit in an `<h2>`, which is fine.
- Club title: round 1 left `/club/` with no static `<h1>`. The island first paints `ClubFallback`
  (`ClubLoader.tsx:14-23`), then `ClubPage`'s own skeleton while `clubModelFor` resolves
  (`club/ClubPage.tsx:287-300`), then `Header` (`:55-80`: the title block and status chips in one
  `items-end` row). English Club strings ship only in the lazy chunk (`ClubModel.ts:14`); other locales get
  `#i18n-club` (`AppLayout.astro:65-66,245`).
- Leftovers: `▲ `/`▼ ` inside a translated string (`StatsPage.tsx:150`); unstake option descriptions not
  linked to their `aria-pressed` buttons (`StakeUnstake.tsx`, the two `[grid-area:1/1]` lines); DeFi
  action links read "Swap", "Swap"… (`Defi.tsx:24-35`); footer `<h3>` with no `<h2>` above
  (`SiteFooter.astro:98`; axe `heading-order` on docs pages); the banner close (`banner.js:140-143`) hides
  the focused button; `LiveMark`'s `aria-label` on a plain `<span>` (`club/ClubPage.tsx:145`) is ignored by
  most screen readers.

## Approach

1. **One inert marker for every dialog.** Turn round 1's marker into a hook, `useInertOutside(ref)`, in
   `ModalDialog.tsx` (exported). It walks from the dialog element itself up to `<body>`, marking every
   sibling inert, and keeps three things live: `#ton-connect-widget-root`, the error display's
   `role="alert"` container, and TonConnect's body-level portals. The open counter, the re-mark on
   `astro:after-swap` and the unmark-first rule stay. `ModalDialog` uses it; `App.tsx` drops its own
   `inert` on the chrome and around `TmaApp`, which the hook now covers.
2. **Club `Sheet`.** Focus moves once, on mount: to the first focusable control inside it, or the panel.
   `onClose` is read through a ref, so a new function each render no longer re-runs anything. It uses
   `useInertOutside`. On unmount, focus returns to the element that was focused when it opened, if that
   element is still in the document and enabled; otherwise nothing. Escape stays as it is (ignored while
   `locked`).
3. **Wallet menu as a disclosure.** Drop `aria-haspopup`, `role="menu"` and `role="menuitem"`; the pill keeps
   `aria-expanded` and gains `aria-controls`. Escape closes and focuses the pill. An outside click closes
   without moving focus. The copy button's text change is announced by a visually hidden
   `role="status"` span inside the menu that receives "Address copied".
4. **Stats tiles.** The label comes first in the DOM and the tile uses `flex flex-col-reverse`, so it looks
   the same and reads label first. The `title` attribute goes; a "?" button after the label opens the
   explanation with the round 1 fee-help pattern (named button, `aria-describedby` to a `role="tooltip"`
   element, shown on hover and focus, Escape hides it, 24 px target). Mirrored in `ShellStats.astro`.
   Shown to Behrang as screenshots before it is kept.
5. **HPO burned figure.** `#hpoBurned` keeps the animation and becomes `aria-hidden="true"`; a visually
   hidden sibling holds the final formatted figure, set when the target is known and on each gauge update.
6. **Chart focus ring.** `LineChart`'s svg: `outline-none` becomes the HPO classes
   (`focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4`, rounded as
   there). Visible only on keyboard focus; in the screenshots.
7. **Room above the bottom tab bar.** In `global.css`, below `lg`: `html { scroll-padding-bottom: 4rem }`.
   It affects only scrolling a focused or targeted element into view from below.
8. **Copy link out of `<summary>`.** In `FAQ.astro` and the HPO FAQ, `AnchorLink` becomes a sibling of
   `<summary>` inside `<details>`, absolutely placed at the end of the question row (the details gets
   `relative`; the summary reserves the icon's width with end padding so long questions don't run under
   it). It shows on hover of the row and on its own focus, as the `anchor-host` rule does now. The
   section-heading anchors are untouched. In the screenshots.
9. **Club title in the static HTML.** `AppLayout` inlines a small `#club-title` JSON on Club pages, for every
   locale, holding `club.header.title` and the four tab subtitles. A new `ClubTitle` component renders the
   title block with `Header`'s exact classes. `ClubFallback` and `ClubPage`'s loading skeleton render it
   first, inside a row with `Header`'s classes, in place of their top skeleton bar; it's left out in the
   Mini App (`model.isTelegram`), whose Club has no header. `ClubPage.astro` stays at `headingLevel={2}`,
   and `AppShell.astro` renders the same title block for `club` from the build-time catalog. If the
   loaded header's chips change the row's height so that the title moves when they arrive, stop and
   report it before going on.
10. **Leftovers.** The ▲/▼ glyph is wrapped in an `aria-hidden` span; the sign of the number still says the
    direction. Each unstake option button gets `aria-describedby` with the id of its own description line.
    DeFi action links get an `aria-label` of the visible label followed by the partner name ("Swap DeDust").
    Footer column headings become `<h2>` with the same classes. Closing the banner moves focus to the
    header's logo link. `LiveMark`'s outer span gets `role="img"`.

Declined for now, with the reason: text sizes in rem across the site (the px token scale touches every page
and needs a round of its own); announcing the loading spinner (it fires on every 10-second background
poll, so it would talk constantly); moving focus when the shell is swapped for the island (focus can only
be in the shell for a fraction of a second before hydration).

Round 3 stays as planned: light-scheme contrast and links told apart by colour alone.

## Changes

- `src/components/app/ModalDialog.tsx`: `useInertOutside`, exported; `ModalDialog` uses it.
- `src/components/app/App.tsx`: drop the chrome and `TmaApp` `inert`.
- `src/components/app/club/ui.tsx`: `Sheet` focus, `onClose` ref, `useInertOutside`, focus return.
- `src/components/app/WalletMenu.tsx`: disclosure semantics, Escape focus, status span.
- `src/components/app/Stats.tsx`, `src/components/app/shell/ShellStats.astro`: tile order and "?" help.
- `src/scripts/hpo-data.js`, `src/components/Hpo.astro`: the hidden real figure.
- `src/components/app/charts/LineChart.tsx`: focus ring.
- `src/styles/global.css`: `scroll-padding-bottom` below `lg`.
- `src/components/FAQ.astro`, `src/components/Hpo.astro`, `src/components/AnchorLink.astro` (or its CSS):
  the icon outside `<summary>`.
- `src/layouts/AppLayout.astro`, `src/components/app/club/ClubTitle.tsx` (new), `src/components/app/ClubLoader.tsx`,
  `src/components/app/club/ClubPage.tsx`, `src/components/app/shell/AppShell.astro` (and a small Astro
  mirror if needed): the Club title.
- `src/components/app/StatsPage.tsx`, `src/components/app/StakeUnstake.tsx`, `src/components/app/Defi.tsx`,
  `src/components/SiteFooter.astro`, `src/scripts/banner.js`, `src/components/app/club/ClubPage.tsx`: the
  leftovers.
- `src/i18n/*`: only if the "?" buttons need a label key that doesn't exist; English first, the ten
  locales after approval.
- `CHANGELOG.md`: one entry.

## Acceptance criteria

Checked on a local dev server with headless Chrome over CDP and axe-core, before vs after, like round 1.

- [x] With a Club sheet open (driven through the Model from the console), pressing Confirm or any state
      change doesn't move focus; 20 Tabs stay inside the sheet (or reach TonConnect's window or the error
      Close button); everything else is inert; after close, focus is on the control that opened it and no
      `[inert]` is left.
- [x] Wait and AmountAlert still pass every round 1 dialog criterion with `App.tsx`'s own `inert` removed;
      `#ton-connect-widget-root` is never inert.
- [x] The wallet menu has no `menu`/`menuitem` roles; Escape focuses the pill; after Copy, a `status` node
      holds "Address copied".
- [x] Each stats tile's accessibility-tree text starts with its label; its "?" button is named, has the
      explanation as description (with the latest-round APY on the APY tile), is at least 24×24 px, and
      Escape hides it. The tile looks as approved.
- [x] On `/hpo/` before the figure scrolls into view, the accessibility tree's burned figure equals the
      final number, not 0.
- [x] A keyboard-focused chart shows an outline; a mouse click doesn't.
- [x] At 390 px, tabbing to the last link above the bottom bar on `/faq/` leaves it fully visible
      (its bottom edge at least 48 px above the viewport bottom).
- [x] axe reports no `nested-interactive` on `/faq/` and `/hpo/`; the copy icon still copies the URL on
      click and still appears on hover and focus.
- [x] `/club/` has exactly one `<h1>` in its static HTML in every locale, and one after the Club loads;
      the title doesn't move between the shell, `ClubFallback`, the Club skeleton and the loaded page
      (screenshots at each stage, 1280 and 390); the Mini App Club shows no title, as today.
- [x] axe reports no `heading-order` from the footer; the Stats deltas are read without "triangle"; each
      unstake option's description includes its line; each DeFi action link's name includes the partner;
      after closing the banner, focus is on the logo link.
- [x] Pixel match, before vs after, on the round 1 page set, 1280 and 390, light and dark, apart from the
      approved visual changes; axe reports no new violation.
- [x] `npm run build` passes and `node --experimental-strip-types scripts/i18n-selftest.mjs` passes.

Results (2026-12-12, dev server on 4401, headless Chrome over CDP, axe-core):

- All criteria met. Club sheets were opened through the Club model (claim, linkTelegram) and the wallet menu was
  tested with a stand-in address passed to `setAddress`, not a real wallet. The title sits at the same
  position at every Club stage (1280: 92 px, 390: 76 px below the top, banner closed); on phones the
  Telegram chip appears under it when the page loads and moves the content below, not the title.
- Changes made during the build, beyond the Approach: only the newest dialog is live (a sheet under Wait is
  inert), and closing the top one moves focus into the one left; the sheet's hook takes its outer wrapper so
  the backdrop click still works; the sheet keeps focus when a request disables its buttons; the stats "?"
  sits in the tile's corner as a lucide icon in the label's grey (the white image vanished on light); the
  FAQ icon sits outside `<details>` in an `.anchor-wrap`, because a closed `<details>` hides everything but
  its summary; the HPO sparkline also got `outline-none` (it showed Chrome's ring on a mouse click); the
  amount alert renders once in the Mini App; the wallet-picker notice is kept live under a dialog.
- Open: elements that mount behind an open Club sheet are not made inert (marking runs on open, close and
  swap); the Club title is inside the `aria-busy` loading region of `ClubFallback` and the skeleton.

## Risks & rollback

- **The shared inert hook.** Marking from the dialog element now covers the chrome too; a sibling that must
  stay live and isn't in the keep list would freeze while a dialog is open. TonConnect is the one that
  matters (Club payments). Covered by the first two criteria, and by opening TonConnect's wallet picker
  with a Club sheet open.
- **Club title layout.** A shift between loading stages would be worse than no static title. Approach 9
  stops on it; the screenshots at each stage catch it.
- **FAQ icon position.** Long questions in de/ru/fa wrap; the reserved end padding keeps the text clear of
  the icon. Checked on `/de/faq/` and `/fa/faq/` at 390.
- Money: none of these files is on the money map except `StakeUnstake.tsx` (one `aria-describedby` per
  unstake option button), so `team:risk-review` will show tier 2 for it. The send path is untouched.
- Rollback: one revert.

## Open questions

None. Two calls are made in the Approach rather than asked: the stats tiles get a "?" button (rather
than screen-reader-only text, which would still hide the explanation from keyboard and phone users), and
the FAQ icon moves to the end of the question row (rather than into the answer, where it would be hidden
until the question is opened). Both are shown as screenshots before they are kept.
