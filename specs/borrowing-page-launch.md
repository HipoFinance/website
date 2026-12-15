# The borrowing page: translations and links to it

**Status:** implemented

## Goal

/borrowing/ goes from a hidden English page to a normal page of the site. It is translated into the ten
other released languages, search engines can index it, and a reader reaches it from the places where
the question it answers comes up.

## In plain terms

The borrowing page shows the auction where validators bid for the pool's GRAM, the loans that are
running, and what protects stakers. Today only people with the link can find it. It is English only,
and search engines are told to skip it.

This change does three things.

1. **Translations.** Every text on the page goes into Russian, Spanish, Indonesian, Portuguese,
   Persian, Arabic, Turkish, Ukrainian, German and French, using the site's glossary. Each language
   gets its own address, such as /fa/borrowing/. Translations ship without a native review, as the
   other pages did, and are fixed when readers report a problem.
2. **Search engines.** The page drops its "do not index" mark and joins the sitemap, in every
   language, the same day the links go live. Until then it stays hidden.
3. **Links to it.** The places below are where a reader already wonders how the yield is made or how
   validators get the pool's GRAM. Every one is a plain text link in a spot that already has links,
   so no layout changes. The main menu stays at four items, and the Telegram Mini App tabs stay as they are.

| #   | Place                                                            | Who sees it                    | The link                                                                                           | Recommendation                     |
| --- | ---------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1   | Stats page, the last row (beside "Compare with other protocols") | readers checking the figures   | "Borrowing auction →"                                                                              | yes                                |
| 2   | Footer, the column with DeFi, FAQ and Verify                     | every page                     | "Borrowing"                                                                                        | yes                                |
| 3   | FAQ, "How does Hipo select validators?"                          | stakers asking how it works    | a closing line: "See the live auction and the running loans on the [borrowing page](/borrowing/)." | yes                                |
| 4   | Docs, the Validators page                                        | validators and careful stakers | the same line, under the auction point                                                             | yes                                |
| 5   | Home page, the "Highest APY" card in "Why Hipo?"                 | every new visitor              | "See where it comes from →"                                                                        | yes, the one link on the home page |

Declined: the main menu and the Mini App tabs (kept at four items on purpose); the stake form (it is
for staking, and a link there pulls people away from it); a new home page section (too much weight
for a page aimed partly at validators).

What stays the same: the page's content and layout, its internal name `borrowers`, and the English text.

Risk: a wrong translation of a money term, such as seat rate, collateral or fine, could mislead a reader. The
glossary already holds borrower, seat fee and seat fee auction in every language. This change adds
seat rate, pool floor and the other terms the page uses, so every page says them the same way. If a
link turns out to be a poor fit, removing it is a one-line change.

Decided by Behrang on 2026-12-15: all five links, and indexing starts with the links.

## Definitions

**Concepts**

- **Released locale**: a language whose `status` in `src/i18n/registry.mjs` is `indexed` or `public`.
  All ten besides English are `public`.
- **Locale twin**: the `src/pages/[locale]/…` copy of an English route that renders the same page
  for each released locale.
- **English-only namespace**: a catalog that `scripts/check-i18n.mjs` does not expect in other
  locales (`ENGLISH_ONLY_NAMESPACES`); `borrowers` is one today.
- **Seat rate**: the page's figure for a bid or a loan, the seat fee in GRAM per 1M GRAM lent.

## Context

- The page: `src/pages/borrowing/index.astro`, static sections in
  `src/components/pages/BorrowersPage.astro`, the island in `src/components/app/borrowers/`, all
  text in `src/i18n/en/borrowers.json` (165 keys).
- English-only wiring: `scripts/check-i18n.mjs:43` (`ENGLISH_ONLY_NAMESPACES`), `src/i18n/t.ts:73-77`
  (the namespace left out of locale merges), the sitemap filter in `astro.config.mjs:526-528`, and the
  page's noindex.
- The Club page (`src/pages/[locale]/club/`, its own `club` catalog) is the model: an app page with
  its own catalog and locale twins.
- Footer links: `src/components/SiteFooter.astro:42-54`. Stats last row:
  `src/components/app/StatsPage.tsx:417-438`. FAQ answer:
  `src/content/prose/<locale>/faq/validators-and-staking-marketplace/how-does-hipo-select-validators.md`.
  Docs: `src/content/docs/<locale>/introduction/how-does-hipo-work/validators.md`. Home card:
  `landing.why.apy.*` in `src/components/Landing.astro`.

## Approach

English first, as the `locales` skill says. Two stops for Behrang:

1. Add the approved links in English, plus the locale twin and the i18n wiring, still noindex. Show
   screenshots of each link at desktop and phone width, in both colour schemes. **Stop for approval.**
2. Translate the page and the link texts into the ten locales (one worker per group of locales,
   glossary first), run `check-i18n --update-hashes` per locale and the full build, and show
   screenshots of /fa/borrowing/ (RTL), /ru/borrowing/ and one more. **Stop for approval.**
3. On the word to push: drop noindex, add the page to the sitemap (`APP_SECTIONS`, `ROUTES` in
   `src/data/lastmod.mjs`), and push in one commit, so links, translations and indexing go live together.

Rejected: shipping the links before the translations. A Persian reader following the footer link
would land on an English page.

## Changes

- `src/pages/[locale]/borrowing/index.astro`: new twin, copied from the club pair.
- `src/components/app/Model.ts`: the route table accepts `/<locale>/borrowing/`.
- `src/components/routes/ShellRoute.astro`: the `/borrowing/` path given per locale.
- `src/i18n/t.ts`, `scripts/check-i18n.mjs`: `borrowers` stops being English-only.
- `src/i18n/<locale>/borrowers.json`: ten new catalogs.
- `src/i18n/GLOSSARY.md`: seat rate, pool floor, fine, collateral, loan round, as needed.
- The links: `SiteFooter.astro` + `site.json`; `StatsPage.tsx` + `app.json`; the FAQ and docs files
  in each locale; `Landing.astro` + `landing.json`, for whichever links are approved.
- `astro.config.mjs`, `src/data/lastmod.mjs`, the page head: indexing, in the last step.
- `public/llms.txt`: one line pointing at the page.
- `CHANGELOG.md`.

## Acceptance criteria

- [x] `/borrowing/` and `/<locale>/borrowing/` for all ten locales build and render live figures
      (checked in a browser for en, fa, ru and one more; fa is right-to-left and has no horizontal scroll at 360px).
- [x] `node scripts/check-i18n.mjs` passes with `borrowers` no longer English-only; `npm run build` passes.
- [x] Each approved link appears on its page in every locale and leads to that locale's /borrowing/.
- [x] After the final push: the page has no `noindex`, and every locale's URL is in its sitemap file
      with a `<lastmod>`.
- [x] Seat rate, fine and collateral are written the same way in a locale's page, FAQ and docs.

## Risks & rollback

A broken twin shows as a blank island on a locale page, so step 2 checks the pages in a browser. Rollback is a revert of
the final commit. That hides the links and the indexing again, and the English page stays as it is today.

## Open questions

None. Behrang chose all five links and indexing with the links (2026-12-15).
