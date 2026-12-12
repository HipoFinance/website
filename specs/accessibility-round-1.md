# Accessibility, round 1: staking with a keyboard and a screen reader

**Status:** implemented

## Goal

A person who uses a screen reader or only a keyboard can stake and unstake on `/stake/` and `/unstake/`, and
hears what happened. Every page gets a few cheap fixes that help the same people: a skip link, the right
landmarks, menu state and reduced motion.

## In plain terms

Today a blind visitor can reach the stake form, but the amount box is read out as "Max" and nothing says
whether it wants GRAM to stake or GRAM to receive. After they press the button, the screen that follows
(finalizing, done, timed out, bounced) says nothing to a screen reader, and keyboard focus is dropped to the
top of the page. So they can send a transaction and never learn whether it went through. Error messages
are silent too, and "session expired" disappears after ten seconds.

This round fixes that path from start to end:

- The amount box gets a spoken name, "GRAM to stake" or "GRAM to receive", and it says when the amount is
  wrong, linked to the line under it that explains why. While it is wrong and focused, it gets a visible
  focus ring.
- The transaction screen and the "not enough funds" alert become real dialogs. When one opens, focus moves
  into it, the page behind it can't be reached with Tab, and the screen reader reads its title. At each
  step (finalizing, then done or failed) focus moves to the new title or button. When it closes, focus goes
  back to the stake button.
- Error messages are read out once when they appear. "Session expired" stays until the person closes it.
  The "can't reach the network" message stays while the problem lasts and goes away when the network
  answers again.
- The small "?" beside "Transaction cost" becomes a real button with a name, a 24-pixel target, and Escape to
  close its explanation.

On every page: a "Skip to content" link that appears when you press Tab, so keyboard users don't have to
tab through the banner and the header each time. On the app pages, the header moves out of the main content
region, so screen-reader users can jump straight between them. The menu button says whether the menu is
open, and focus goes back to it when Escape closes the menu. The desktop menu tells screen readers which
page you are on. People who have turned on "reduce motion" in their system no longer get smooth scrolling,
the pulsing dot on the Club page, or the zoom on hover on the home page.

Most of this changes nothing on screen. What does change, and is first shown to Behrang as before/after
screenshots: the skip link (visible only while focused), the focus ring on a wrong amount, a close button
on error messages, and the "?" button's focus ring. The rest is checked by comparing screenshots taken
before and after, which must match.

The stake and unstake logic is untouched: no amount, fee, check or transaction changes. The risk is a layout
shift on the app pages from the new `<header>`/`<main>` wrappers, which the screenshot comparison catches.
New spoken labels need translating into the ten other languages, after the English is approved.

Rewards, DeFi and Club each end up with one main title (`<h1>`), and it is in the page's HTML before the
app loads, through a copy of the title in the static shell.

## Definitions

**Concepts**

- **Screen reader**: software that reads the page aloud (VoiceOver, NVDA, TalkBack). It reads a control by
  its _accessible name_, which comes from its label, its text or an `aria-label`.
- **Landmark**: a region a screen reader can jump to: banner (`<header>` outside `<main>`), navigation
  (`<nav>`), main (`<main>`), content info (`<footer>`), and a named `<section>`.
- **Live region / `role="alert"`**: an element whose new text the screen reader reads out without the user
  moving to it.
- **`inert`**: an HTML attribute that takes an element and everything inside it out of Tab order and out of
  the screen reader's reach.
- **Dialog (`role="alertdialog"`, `aria-modal`)**: tells a screen reader that a box is a modal window, what
  its title is (`aria-labelledby`) and what its message is (`aria-describedby`).
- **Skip link**: the first link in the page, hidden until it gets keyboard focus, that jumps to `<main>`.
- **Shell / island**: the static Astro copy of the app's first paint (`src/components/app/shell/`) and the
  React app that replaces it (`App.tsx`). See `.claude/rules/app.md`. A change to the island's markup has
  to be copied into the shell, or the page shifts when React takes over.
- **Pixel match**: two screenshots of the same page and viewport, before and after, that differ in no
  pixel outside regions with live data (prices, balances, charts).

## Context

Read on `main` at e854784.

- Amount field: `src/components/app/StakeUnstake.tsx:173-216`. A `<label>` wraps the whole row: the GRAM
  icon (`alt=''`), the input (placeholder "Amount") and the Max `<button>`, so the input's name is "Max".
  `focus:outline-none` on the input; the row's focus cue is `focus-within:border-text-faint` in the valid
  branch only (`:178`). The invalid state is the coral `border-accent`/`text-accent` alone, with no
  `aria-invalid`. The hint lines under it (`:271-285`, `model.unstakeBestRemain`,
  `model.maxBurnableTokensFormatted`, `model.stakeRemain`) are not linked to the input. The shell mirror is
  `src/components/app/shell/ShellStakeForm.astro`.
- Fee help: `StakeUnstake.tsx:319-323` is an `<img tabIndex={0} alt=''>` 16 px wide, showing a sibling `<p>` on
  `peer-hover`/`peer-focus`. Copied in `ShellStakeForm.astro`.
- Submit: `StakeUnstake.tsx:20-27` blurs the button on click; Enter in the input blurs it and clicks submit
  (`:197-206`).
- Transaction screen: `src/components/app/Wait.tsx:144-157`, a plain fixed `<div>` with no role. Only the
  done/queued state has `autoFocus` on its Okay button (`:135`). The timeout, unreachable, bounced and
  rejected states focus nothing; finalizing has nothing focusable. Rendered by `App.tsx` outside the page,
  next to `ErrorDisplay`.
- Amount alert: `src/components/app/AmountAlert.tsx:23-49`, the same plain `<div>`. It has `autoFocus` and
  returns focus to `#amount`. Rendered inside the stake page fragment in `App.tsx`.
- Errors: `src/components/app/ErrorDisplay.tsx` toggles `hidden` on a `<div>` with no role.
  `Model.setErrorMessage(message, delay)` (`Model.ts:2689`) always clears after `delay`. "Session expired"
  uses 10 000 ms (`:3182`). The network error uses `retryDelay - 500` (`:3103`) and is set again by the next
  failed read, so it blinks off for half a second before each retry. A live region would read it out
  again on every retry.
- App page structure: `src/layouts/AppLayout.astro:88,221` wraps the island and the shell in `<main>`
  (`<div>` on `/hpo/`). The island's header is a `<div>` (`Header.tsx:94`) inside that `<main>`, so the
  app pages have no banner landmark. The SEO copy (`<slot />`, `:269`, rendered by
  `src/components/pages/ShellPage.astro` as a `<section>`) sits after `<main>`, outside any landmark.
- Doubled title: `ShellPage.astro` defaults to an `<h1>`; Rewards, DeFi and Club keep it
  (`src/components/pages/{Rewards,Defi,Club}Page.astro`) while the island also renders an `<h1>`
  (`Reward.tsx:136`, `Defi.tsx:54`, `club/ClubPage.tsx:67`). Stake, Unstake and Stats already pass
  `headingLevel={2}`, but their shell has a body mirror carrying the `<h1>`; these three have a header-only
  shell.
- Menus: the app hamburger (`Header.tsx:151-162`) and the site one (`SiteHeader.astro:82-89`,
  `src/scripts/landing-menu.js`) have `aria-label` but no `aria-expanded`/`aria-controls`. Escape closes the
  menu without moving focus. The desktop navs mark the current page by colour only (`SiteHeader.astro:63-67`,
  `Header.tsx` desktop nav). The mobile and bottom navs already set `aria-current`.
- Skip link: none in `LandingLayout.astro`, `BlogLayout.astro` or `AppLayout.astro`. Starlight has its own.
  `<main>` elements: `HomeRoute`, `FaqRoute`, `VsRoute`, `CompareRoute`, `VerifyRoute`, `Hpo.astro`,
  `pages/blog/index.astro`, `pages/blog/[slug]/index.astro`, `AppLayout.astro`.
- Motion: `scroll-smooth` on `<html>` in the three layouts and `404.astro`, unguarded. `animate-ping` at
  `club/ClubPage.tsx:148`, `hover:scale-[1.02]` at `Landing.astro:151`.
- Already fine and untouched: per-locale `lang`/`dir`, the viewport meta, the language switchers, the
  ClientRouter route announcer, the chart summaries and data tables, `aria-pressed` on the toggles.

## Approach

1. **Amount field.** Restructure the row so the `<label>` wraps only the icon and the input, with the Max
   button its sibling inside the same bordered row; same classes, so no visual change. The input gets
   `aria-label` "GRAM to stake" / "GRAM to receive" (two new keys), `aria-invalid` exactly when the field
   is drawn coral, and `aria-describedby` naming the hint line(s) shown under it (give them ids). The
   invalid branch gets a focus ring (`focus-within:ring-2` in a token colour, decided by the screenshots).
   Mirror the markup in `ShellStakeForm.astro`.
2. **Fee help.** A `<button type="button">` wrapping the same icon, `aria-label` from the existing
   `app.stake.transactionCost` key, `aria-describedby` on the tooltip `<p>` (given an id and
   `role="tooltip"`). The hit area grows to 24×24 px by padding plus a matching negative margin, so the
   icon doesn't move. Visible on hover, on focus, and while open; Escape closes it and focus stays on the
   button. Mirror in the shell.
3. **A shared dialog.** One small component, `src/components/app/ModalDialog.tsx`, used by `Wait` and
   `AmountAlert`. It renders the existing scrim and card with `role="alertdialog"`, `aria-modal="true"`,
   `aria-labelledby` (the heading) and `aria-describedby` (the message). On open, and whenever its content
   key changes (each `waitForTransaction` value), it moves focus: to the Okay button when there is one,
   otherwise to the heading (`tabIndex={-1}`). Escape presses Okay when there is one and does nothing
   during finalizing, which can't be cancelled. On close, focus returns to the element the caller names:
   `#submit` for Wait, `#amount` for AmountAlert (today's behaviour). The finalizing state keeps its
   progress bar; its text is announced because focus lands on its heading.
   `App.tsx` sets `inert` on the chrome `<div>` while either dialog is open. `AmountAlert` moves out of the
   page fragment to sit beside `Wait`, so that `inert` doesn't cover it. `ErrorDisplay` and
   `#ton-connect-widget-root` stay outside the chrome, so TonConnect's own window keeps working.
   Rejected: native `<dialog>` with `showModal()`. Its top layer would make TonConnect's window inert while
   a wallet prompt is open.
   The `blur()` calls on submit stay. They close the phone keyboard, and focus now moves into the dialog
   anyway.
4. **Errors.** `ErrorDisplay` keeps a container with `role="alert"` mounted at all times and renders the
   styled box inside it only while there is a message, so the text is read out once. The box gets a Close
   button (`app.common.close`, which exists) that clears the message. `setErrorMessage` takes an optional
   delay. "Session expired" is set with no timer. The network error is set with no timer, by the failed
   read, and is cleared by the next successful read, so it no longer blinks or repeats.
5. **Landmarks.** `AppLayout`'s wrapper becomes a `<div>` on every page. The island renders
   `<header>{Header}</header>` and, when there is a page body, `<main id="main" className="flex flex-1 flex-col">{page}</main>`.
   `/hpo/` keeps its own `<main>` in the slot. `AppShell.astro` mirrors the same two elements and classes.
   The SEO copy `<section>` gets `aria-labelledby` pointing at its heading, which makes it a named region.
   The Mini App chrome (`TmaApp`) is untouched.
6. **Skip link.** A new `src/components/SkipLink.astro`, first in `<body>` of the three layouts, linking to
   `#main` and visible only on focus (the screenshot shows its look). Every `<main>` listed in Context gets
   `id="main"`. In the app layout it carries `data-tma-hide`. New key `site.a11y.skipToContent`.
7. **Menus.** Both hamburgers get `aria-expanded` and `aria-controls` (the menu's id). Escape closes the
   menu and focuses the toggle. A click on a menu link still just navigates. `ShellHeader.astro` mirrors
   `aria-expanded="false"`. The desktop navs set `aria-current="page"` on the active link.
8. **Reduced motion.** `scroll-smooth` becomes `motion-safe:scroll-smooth` in the three layouts and
   `404.astro`. `animate-ping` becomes `motion-safe:animate-ping`, and `hover:scale-[1.02]` becomes
   `motion-safe:hover:scale-[1.02]`. The spinners stay: they are the only sign that something is still
   happening, and they move without flashing.

9. **Scan findings that change nothing on screen** (axe 4.14.1 on the live site, 2026-12-12; raw results
   in the session scratchpad, not kept). The header logo images get `alt=''`, since the "Hipo" text beside
   them already names the link (`SiteHeader.astro:57-58`, `Header.tsx:100-101`, `ShellHeader.astro:53-54`).
   The unlabelled navs get an `aria-label`: the desktop and mobile-menu navs in `SiteHeader.astro`, and
   the FAQ section nav in `FAQ.astro:46`. Existing keys are reused where they fit; one new key is added
   where none does. The top banner (`Banner.astro`) becomes a named region, so it is no longer content
   outside every landmark (new key `site.banner.label`, "Announcement"). The `/vs/` preset buttons get an
   accessible name that starts with their visible text (`VsRoute.astro:229`).

10. **One `<h1>` on Rewards, DeFi and Club, present in the static HTML.** The SEO copy's heading becomes
    `<h2>` on these three (`headingLevel={2}`, as on Stake, Unstake and Stats). The shell gets a mirror of
    each page's title block, so the static HTML carries the `<h1>`: a new `ShellPageTitle.astro` copying
    the wrapper and title-block classes of `Reward.tsx:134-138` and `Defi.tsx:52-56`, rendered by
    `AppShell.astro` for `rewards` and `defi`. The Club is harder: its island first paints
    `ClubFallback` (`ClubLoader.tsx:14-23`), a skeleton with no title, so a shell title would vanish at
    hydration and come back when the chunk lands. `ClubFallback` therefore renders the same title block as
    `ClubPage`'s header (`club/ClubPage.tsx:65-80`, the title and the line for the current tab) in place
    of its matching skeleton bar, and the shell mirrors that. If that can't be done without a shift when
    the chunk lands, the Club falls back to option (a) and the report says so.
    The shell title shows the title earlier while the page loads; that's a change on screen and goes into
    Behrang's screenshots.

Out of this round, for round 2: the Club `Sheet` focus loop and its modals, the wallet menu, the `title`
tooltips on the stats tiles, the HPO burned counter, the chart focus ring, `scroll-padding` for the bottom
tab bar, rem-based text sizes, the "Copy link" anchor inside each FAQ and HPO question (axe
`nested-interactive`, 108 nodes; moving it changes the look), and the Low items from the review. Round 3:
colour contrast, all of it in the light scheme (dark had none): the footer text #776a62 on #f1e9de at
4.33:1, accent links at 3.09 to 3.72:1, the green #1a8e43 on white at 4.2:1 (chosen by eye over AA on
2026-12-09, so it needs a decision, not a fix), and links in body text told apart by colour alone
(`link-in-text-block`).

## Changes

- `src/components/app/StakeUnstake.tsx`: amount row structure, input ARIA, hint ids, invalid focus ring,
  fee help button.
- `src/components/app/shell/ShellStakeForm.astro`: the same markup and classes.
- `src/components/app/ModalDialog.tsx` (new): the shared dialog.
- `src/components/app/Wait.tsx`, `src/components/app/AmountAlert.tsx`: render through `ModalDialog`; heading
  and message ids.
- `src/components/app/App.tsx`: `<header>`/`<main>` around the chrome's parts, `inert` while a dialog is open,
  `AmountAlert` moved beside `Wait`.
- `src/components/app/ErrorDisplay.tsx`: the alert container and the Close button.
- `src/components/app/Model.ts`: `setErrorMessage` with an optional delay; the two callers; the network
  error cleared on a successful read. Nothing in the send path.
- `src/components/app/Header.tsx`, `src/components/app/shell/ShellHeader.astro`,
  `src/components/app/shell/AppShell.astro`: menu ARIA, `aria-current`, the header/main mirror.
- `src/components/SiteHeader.astro`, `src/scripts/landing-menu.js`: menu ARIA, focus return, `aria-current`.
- `src/components/SkipLink.astro` (new); `src/layouts/{Landing,Blog,App}Layout.astro`: the skip link,
  `motion-safe:scroll-smooth`, the app wrapper as a `<div>`.
- The `<main>` elements listed in Context: `id="main"`.
- `src/components/pages/ShellPage.astro`: `aria-labelledby` on the section;
  `src/components/pages/{Rewards,Defi,Club}Page.astro`: `headingLevel={2}`.
- `src/components/app/shell/ShellPageTitle.astro` (new), `src/components/app/shell/AppShell.astro`,
  `src/components/app/ClubLoader.tsx`: the title mirrors of Approach 10.
- `src/components/Banner.astro`, `src/components/FAQ.astro`, `src/components/routes/VsRoute.astro`, the
  three header logos: the scan findings in Approach 9.
- `src/pages/404.astro`, `src/components/Landing.astro`, `src/components/app/club/ClubPage.tsx`: motion
  guards.
- `src/i18n/en/app.json` (`app.stake.amountLabelStake`, `app.stake.amountLabelUnstake`),
  `src/i18n/en/site.json` (`site.a11y.skipToContent`); then the ten released locales after approval
  (the `locales` skill).
- `CHANGELOG.md`: one entry.

## Acceptance criteria

Checked on a local preview (its own port, never 4323/4330) with headless Chrome over CDP and axe-core
4.14.1. Chain data doesn't load on a local preview (CORS); the dialog states are driven by setting the
Model's state from the console.

- [x] On `/stake/` and `/unstake/`, the accessibility tree (CDP `Accessibility.getFullAXTree`) names the
      amount input "GRAM to stake" / "GRAM to receive", not "Max"; the Max button is a separate node named
      "Max".
- [ ] With an invalid amount typed, the input has `aria-invalid="true"` and its description includes the
      hint line's text; with a valid one, `aria-invalid` is absent or false.
- [x] Focused with an invalid amount, the row shows a ring that the unfocused invalid row doesn't
      (computed `box-shadow` differs).
- [x] The fee help is a button named "Transaction cost" whose description is the tooltip text; its box is
      at least 24×24 px; Escape hides the tooltip and focus stays on it.
- [x] For each `waitForTransaction` value (signed, timeout, unreachable, bounced, rejected, done, queued),
      the overlay is `role="alertdialog"` with `aria-modal`, its name is the heading text, and
      `document.activeElement` is inside it (the Okay button, or the heading for signed/sent).
- [x] While the overlay or the amount alert is open, 20 Tab presses never put focus outside it, and the
      chrome `<div>` has `inert`.
- [x] Escape on a result state closes the overlay; Escape while finalizing doesn't. After close, focus is on
      `#submit` (Wait) or `#amount` (AmountAlert).
- [ ] The error container has `role="alert"`; "Session expired" is still shown after 15 s and goes away on
      Close; the network error is still shown after two failed reads, without being cleared in between,
      and is cleared by a successful read.
- [x] Each app page has exactly one `banner` and one `main` landmark in the accessibility tree, and the
      header is not inside main; the SEO copy is a named region. `/hpo/` likewise.
- [x] On `/`, `/faq/`, `/stake/`, `/hpo/`, `/blog/` and a blog post, the first Tab focuses a visible
      "Skip to content" link; Enter moves focus into `<main>`.
- [x] Both hamburgers report `aria-expanded` false/true as they close and open; Escape returns focus to the
      toggle; the desktop nav's active link has `aria-current="page"`.
- [ ] `/rewards/`, `/defi/` and `/club/` have exactly one `<h1>` in the built static HTML and one after
      hydration; no shift at hydration or when the Club chunk lands (screenshots of the shell frame and
      the hydrated frame match above the fold's title block).
- [x] axe reports no `image-redundant-alt`, `landmark-unique`, `label-content-name-mismatch` (outside
      Starlight's search button) or `presentation-role-conflict` on the pages below; `region` reports
      nothing for the banner.
- [x] With `prefers-reduced-motion: reduce` emulated, `<html>` computes `scroll-behavior: auto`, and the
      Club dot and the home cards don't animate; without it, nothing changes.
- [x] Pixel match, before vs after, for `/`, `/faq/`, `/stake/`, `/unstake/`, `/rewards/`, `/stats/`,
      `/defi/`, `/hpo/`, `/fa/stake/`, `/blog/`, at 1280×900 and 390×844, light and dark, with no
      element focused. The intended visual changes (skip link, invalid focus ring, error Close button,
      fee button focus ring) were shown to Behrang as before/after screenshots and approved before being
      kept.
- [x] axe on the same pages reports no new violation compared with the "before" scan, and none of the
      rules this round targets (`label`, `aria-dialog-name`, `bypass`, `landmark-*`, `region`,
      `page-has-heading-one`, `heading-order` where touched).
- [x] `npm run build` passes (the i18n gate included) and
      `node --experimental-strip-types scripts/i18n-selftest.mjs` passes.

Results of the check on 2026-12-12 (dev server, headless Chrome over CDP, axe-core 4.14.1):

- Partly checked: the input's description. `aria-describedby` points at the hint lines, but they are
  empty without a connected wallet, so their text in the description could not be seen.
- Partly checked: "Session expired" persisting. On the dev server every read fails, so the network
  error replaces it within 15 s. The code sets it with no timer, and Close clears it.
- Tab in a dialog reaches only the dialog, the error's Close button, or the browser's own controls.
- The skip link moves the browser's focus starting point to `<main>`; `document.activeElement` stays
  `<body>` and the next Tab lands inside `<main>`. Counted as met.
- Not met as written: `/club/` has no `<h1>` in its static HTML (option (a) fallback of Approach 10;
  the English Club strings live only in the lazy chunk, and `ClubPage` shows its own title-less
  skeleton). `/rewards/` is a redirect while `CLUB_LIVE` is on, so its title mirror is in place but
  unused. `/defi/` meets it.
- The visual changes were approved by Behrang from before/after screenshots; the five labels were
  translated into the ten released locales and `npm run build` passes, as does the i18n selftest.
- Found by the code review and fixed: the network error now clears on pages that never read and is
  not shown there; focus returns to `#amount` (keyboard only) when `#submit` is disabled after a send;
  one inert marker shared by both dialogs, re-applied after a back/forward swap.

## Risks & rollback

- **Layout shift on the app pages** from the new `<header>`/`<main>` wrappers, or from the shell drifting
  from the island. Caught by the pixel match, and by watching the hydration frame on `/stake/` and
  `/rewards/`.
- **`inert` on the chrome while TonConnect is open.** TonConnect's root is outside the chrome, so it's
  unaffected. Checked by opening the wallet picker with the overlay up (a dialog appears only after a
  send, so this is the edge case of a re-connect during finalizing).
- **The network error no longer clears on its timer.** If the success path fails to clear it, it would
  stay up after the network recovers. Covered by the error criterion.
- **Mini App.** `TmaApp` renders its own chrome; the landmark change is in the desktop chrome only. The
  dialogs and errors are shared and get the same fixes. Checked by loading `/stake/?tma=1`.
- Money: `Model.ts` and `StakeUnstake.tsx` are on the money map. The edits there are markup, focus and
  the error timer, nothing in the transaction building or the checks before a send. Not a money-audit
  candidate; `team:risk-review` confirms at review.
- Rollback: one revert of the commit. Nothing is stored or migrated.

## Open questions

None. The doubled `<h1>` was decided by Behrang on 2026-12-12 as option (b), Approach 10. The options
were: (a) the SEO copy's heading becomes `<h2>` and the static HTML has no `<h1>` until the island loads;
(b) a static copy of each page's title block in the shell; (c) leave it for round 2.
