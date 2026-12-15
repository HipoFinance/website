# The borrowing page in the Mini App

**Status:** implemented (approved by Behrang, Telegram msgs 902 and 908)

> **Changed the same day, on Behrang's word:** the link at the end of Stats now opens the full
> /borrowing/ page in the browser, like the other links in that row (`data-open-outside` in
> `StatsPage.tsx`). The borrowing screen stays for a /borrowing/ URL opened inside the Mini App another
> way, such as a shared link. The first acceptance criterion below describes the link before this change.

## Goal

Mini App users can open the live part of the borrowing page from the Stats screen, read it in their
Telegram language, and get back to Stats or out to the full page on the website.

## In plain terms

The borrowing page has two halves. The top half is live: chain figures, the auction, the loans and what
protects the pool. The lower half is fixed text: where the pool's earnings go, cards for stakers and
validators, the questions and the validator box. The Mini App shows only the app part of a page and hides
the fixed text, so it gets the live half alone. The way in is the link at the end of Stats, which the
Mini App hid until now. At the top of the screen a "← Stats" link leads back. At the bottom, "The full
page on the website" opens /borrowing/ in the browser, where the fixed half is.

The live half's text comes in the Telegram language, because the borrowing texts join the translation
file the Mini App loads at start. That file grows by about 20 KB, 4 to 5 KB compressed (Persian: 82 to 103 KB, 18 to 22 KB gzipped).

Nothing about money changes: the page only reads from the chain. The risk is a display fault in the
Mini App, which the screenshots before the deploy are there to catch. No decisions needed.

## Definitions

**Concepts**

- **Mini App**: the site opened inside Telegram (`model.isTelegram`), drawn by `TmaApp` with its own
  header and the four-tab row; the static Astro part of each page is hidden there (`data-tma-hide`).
- **Live half**: what the React island `BorrowersPage.tsx` renders; the **static half** is
  `src/components/pages/BorrowersPage.astro`.

## Context

- `src/components/app/tma/TmaApp.tsx:118-138` picks the screen by `activePage` and falls back to the
  stake form, so `/borrowing/` shows the Stake screen in the Mini App today.
- `TmaApp.tsx:78-95` keeps a same-origin link to an app page inside the Mini App and sends every other
  link to `openOutside`.
- `src/components/app/StatsPage.tsx:439-445` hides the borrowing link when `model.isTelegram`.
- `src/pages/i18n/[locale].json.ts` serves the Mini App's catalog: app plus Club keys.
- `BorrowersPage.tsx:69-73` `translatorOf` already merges `model.catalog`, so borrowing keys in that file
  translate the island with no other change.

## Approach

Render `BorrowersLoader` for `activePage === 'borrowers'` in `TmaApp`, add the back link and the website
link inside the island under `model.isTelegram`, and add the borrowing catalog to `/i18n/<locale>.json`.
The website link carries `data-open-outside`, which `onLinkClick` honours, because `/borrowing/` is an
app path and would otherwise stay inside. Rejected: moving the static half into the Mini App the way the
HPO tab does, since that is the most fragile code in the Mini App and the staker needs the live half.

## Changes

- `src/components/app/tma/TmaApp.tsx`: the `borrowers` branch; `data-open-outside` in `onLinkClick`.
- `src/components/app/tma/TmaHeader.tsx`: the screen's title, `app.statsPage.borrowingAuction` (added after
  the first screenshots showed "Stake GRAM").
- `src/components/app/StatsPage.tsx`: drop the `!model.isTelegram` gate and its comment.
- `src/components/app/borrowers/BorrowersPage.tsx`: in the Mini App, "← Stats" (`app.nav.stats`)
  above the hero and "The full page on the website" (`borrowers.tma.website`) after the footer note.
- `src/pages/i18n/[locale].json.ts`: add `getBorrowersCatalog(locale)`.
- `src/i18n/<locale>/borrowers.json`: `borrowers.tma.website`, English first, the ten locales after
  approval; `check-i18n --update-hashes` per locale.
- `CHANGELOG.md`: entry, and the 2026-12-15 launch entry's wrong Mini App line corrected.

## Acceptance criteria

- [x] With `?tma=1`, `/stats/` ends with the borrowing link, and the link opens the live half under the
      Mini App header and tab row, no tab lit; no horizontal scroll at 360px.
- [x] "← Stats" returns to the Stats screen inside the Mini App.
- [x] "The full page on the website" goes through `openOutside` (a new tab in the `?tma=1` preview).
- [x] `/i18n/fa.json` holds the `borrowers.*` keys, and the screen in a Persian Telegram session reads
      Persian (checked by forcing the locale in the preview).
- [x] The website build is unchanged outside the Mini App: `/borrowing/` and `/stats/` look as before.
- [x] `check-i18n`, both self-tests and `npm run build` pass.

## Risks & rollback

A display fault in the Mini App only; the website is untouched. Rollback is a revert of the one commit.

## Open questions

None.
