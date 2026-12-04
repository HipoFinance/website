# Compare pages and the footer's Compare column in every locale

**Status:** implemented, built and checked locally 2026-12-04; not pushed (approved by Alireza the same day: yes to both open questions)

## Goal

Alireza, 2026-12-04: translate `/compare/tonstakers/` and `/compare/telegram-staking/` into the ten other
released locales, and show the footer's Compare column in every locale. Today both pages exist in English
only, and only the English footer links them.

## In plain terms

**What changes for a reader.** Someone reading the site in Russian, Persian, Spanish or any of the other
seven languages gets both comparison pages in their language, at `/ru/compare/tonstakers/`,
`/fa/compare/telegram-staking/` and so on. Their footer gets the same Compare column the English one has
(fees compared, Hipo vs Tonstakers, Hipo vs Telegram staking), pointing at their own language's pages.
Google is told the pages are translations of each other (hreflang), so a search in Russian can find the
Russian page.

**What stays the same.** The figures, the logos and the layout. Every figure is still computed at build
time from the same data; only the words and the number and date formats change (for example, Arabic digits
on the Arabic page, the way the rest of the Arabic site already shows them). Persian and Arabic pages run
right to left like the rest of those sites. The blog links stay English, because the blog is English-only.
The old `/compare/telegram/` address keeps redirecting, in English only, since no other language ever had it.

**Who translates.** I translate, one language at a time by an agent following the site's glossary
(`src/i18n/GLOSSARY.md`), as the earlier locale batches were done. The site marks every new translation as
"not reviewed by a native speaker" until a person reviews it; that is a warning, not a block. You can read
the Persian ones yourself; for the others, a reviewer could be found later.

**Search wording per language.** Titles and descriptions are written for what people type in that
language: "Tonstakers" and "Telegram" stay as names, the word for staking is the one each locale's glossary
already uses, and "stGram", "tsTON", "hGRAM" stay as they are.

**Risk.** Medium-low. The main risk is a mistranslated claim about money ("more rewards", the fee, the
unstake steps), which would mislead readers in that language. Each page has the same bold claims as in
English, built from the same figures, so a wrong word there is the thing to check. Undo: revert the commit;
the English pages are not touched except to read the locale.

**Decisions needed:** see Open questions (the `/vs/` line, and reviewing).

## Definitions

**Concepts**

- **Released locale**: a locale with status `public` in `src/i18n/registry.mjs`. Today ten besides
  English: ru, es, id, pt, fa, ar, tr, uk, de, fr.
- **English-only namespace**: a catalog that `scripts/check-i18n.mjs` refuses in other locales
  (`ENGLISH_ONLY_NAMESPACES`). Today `blog` and `compare`.
- **Twin route**: the `src/pages/[locale]/…` page that renders the same `*Route.astro` component as the
  English page, for every locale.

## Context

- `src/components/routes/CompareRoute.astro:32` fixes `const locale = 'en'`; `:243` renders the layout with
  `localized={false}`, so no hreflang. Its links `/stake/` (`:325`, `:534`) and `/vs/` (`:540`) are written
  as English paths. Figures use `formatNumber('en', …)` in `tenths()` (`:78`).
- `src/i18n/en/compare.json`: 131 keys, about 14.5 KB, with root-relative links that `make-t.ts:42` already
  localizes for any locale.
- `scripts/check-i18n.mjs:44` lists `compare` as English-only and fails on a non-English `compare.json`.
- `src/i18n/t.ts:75` leaves `compare` out of the default namespaces (it is loaded by name; no change needed).
- `src/data/lastmod.mjs:69` dates the compare pages from the English catalog only (`ENGLISH_ONLY`).
- `src/components/SiteFooter.astro`: the Compare column renders for English only and takes its heading and
  two labels from the English `compare` namespace; other locales keep "Fees compared" under Docs.
- `src/components/routes/VsRoute.astro`: the English-only line linking both compare pages
  (`compare.vsLink`).
- `astro.config.mjs:387`: the redirect `/compare/telegram/` → `/compare/telegram-staking/`.

## Approach

- **Catalogs.** Remove `compare` from `ENGLISH_ONLY_NAMESPACES`; add `src/i18n/<locale>/compare.json` for
  the ten locales, all 131 keys, placeholders and allowed HTML kept; run `--update-hashes <locale>`.
- **Routes.** `CompareRoute` takes the locale from `localeOf(Astro)`; links go through `localizedPath`;
  `tenths()` formats with the page's locale so the reward-gap rule uses the figures exactly as shown; the
  layout gets `localized` (hreflang to all eleven). Add `src/pages/[locale]/compare/tonstakers.astro` and
  `telegram-staking.astro`, copying the `vs.astro` twin.
- **Footer.** The heading and the two labels move to `site.json` (`site.footer.compareHeading`,
  `site.footer.compareTonstakers`, `site.footer.compareTelegram`) in all eleven locales; the Compare column
  shows in every locale with `localizedPath` links; "Fees compared" leaves the Docs column everywhere. The
  English `compare.footer.*` keys are removed.
- **lastmod.** Move `compare` from `ENGLISH_ONLY` into `ROUTES` with `catalogs: ['compare.json']`, so each
  locale's page dates from its own catalog.
- **Translation.** One agent per locale (ten), each given the English catalog, the locale's glossary
  section and the four new `site` keys, with the rule: names and token tickers unchanged, figures only
  through placeholders, the same claims and no stronger ones. I then check each catalog: the gate, the
  placeholders, and a read of the bold pitch, fee and unstake strings against English.
- Rejected: machine-translating at build time (no review trail, and the gate can't see it).

## Changes

- `scripts/check-i18n.mjs`: `compare` no longer English-only.
- `src/i18n/{ru,es,id,pt,fa,ar,tr,uk,de,fr}/compare.json`: new; their `meta.json` regenerated.
- `src/i18n/*/site.json` (eleven): three footer keys. `src/i18n/en/compare.json`: drop `compare.footer.*`.
- `src/components/routes/CompareRoute.astro`: locale from the URL, localized links and formats, `localized`.
- `src/pages/[locale]/compare/tonstakers.astro`, `telegram-staking.astro`: new twins.
- `src/components/SiteFooter.astro`: Compare column in every locale.
- `src/data/lastmod.mjs`: compare dated per locale.
- If decided (Open question 1): `vs.compare.compareLink` in the eleven `vs.json`, the line shown in every
  locale, `compare.vsLink` removed.
- `CHANGELOG.md`.

## Acceptance criteria

- [x] `node scripts/check-i18n.mjs` passes with no missing keys; `npm run build` passes.
- [x] `/<locale>/compare/tonstakers/` and `/<locale>/compare/telegram-staking/` return 200 for each of the
      ten locales, with `<html lang>` and `dir` of the locale, and the title, H1 and H2s translated.
- [x] Each of the 22 pages has hreflang links to all eleven versions plus x-default, and appears in its
      locale's sitemap with a lastmod.
- [x] Figures equal the English page's figures in the same build, in the locale's number format (Arabic
      digits on `/ar/`); the bold pitch shows on the same pages as in English.
- [x] Every root-relative link on a translated page points into its locale (`/es/stake/`, `/es/vs/`),
      except blog links, which stay `/blog/…`.
- [x] The footer of every locale has the Compare column with three links into that locale; "Fees compared"
      is no longer under Docs.
- [x] `/fa/` and `/ar/` compare pages: no horizontal scroll at 390 px, logos and cards mirrored correctly
      (screenshots).
- [x] `/compare/telegram/` still redirects to `/compare/telegram-staking/`; no `/<locale>/compare/telegram/`
      exists.

Checked 2026-12-04: gate ok; 22 pages with lang/dir, 12 hreflang links each, localized links only (blog and the language switcher excepted), sitemap entries; figures and bold claims equal to English in every locale after the `tenths()` fix; fa, ar and ru at 390 px with no horizontal scroll (screenshots); no `/<locale>/compare/telegram/`.

## Risks & rollback

- A mistranslated money claim; checked by reading the pitch, fee and unstake strings per locale, and
  flagged unreviewed until a native speaker reviews.
- Build time grows by 20 pages; the Tonviewer read is memoized, so still one request per build.
- Rollback: revert the commit. The gate change goes with it.

## Open questions

1. **The `/vs/` line.** English `/vs/` has a line linking both compare pages; you asked for the pages and
   the footer. Translate that line too and show it on every `/vs/`? **Recommend yes**: it is one sentence,
   and without it the translated `/vs/` pages are the only place in each locale that doesn't link them.
2. **Native review.** Ship with the translations marked unreviewed (as earlier batches did), or wait for a
   reviewer per language? **Recommend ship**, and you check the Persian; the gate keeps the list of
   unreviewed strings, so a reviewer can work through it later.
