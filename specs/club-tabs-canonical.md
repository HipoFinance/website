# Club tab pages point search engines at /club/

**Status:** implemented

## Goal

Search engines treat `/club/` as the only Club page in each language. The three tab pages
(`/club/rewards/`, `/club/friends/`, `/club/community/`) stay in place for visitors, but they leave
the sitemap and name `/club/` as their canonical page, so Google stops queueing 33 near-identical
URLs.

## In plain terms

The Club has four tabs: Overview, Rewards, Friends and Community. Each one has its own web address,
in 11 languages, so there are 44 Club addresses. The content that differs between the tabs (your
level, your friends, the community pool) only appears after the app loads in the browser. The HTML
Google downloads is the same 302 words for all four tabs, apart from the title and the description.

Search Console shows the effect. Sixteen translated tab pages are "Discovered, currently not
indexed": Google found them and keeps putting off crawling them. Crawling them anyway would teach
Google that the site has many thin, repeated pages, and the docs pages are waiting in the same
queue.

The change works like this. Each tab page tells search engines "the main version of this page is
`/club/`" through a canonical link, and links to `/club/` in the other languages rather than to the
same tab in those languages. The tab pages also leave the sitemap, so we stop offering them to
Google. Visitors see no change: every tab address still works, and links and in-app navigation are
the same.

What changes in search: the tab pages stop appearing in results over the next weeks, and `/club/`
in each language gathers their signals. The risk is small: the tab pages show up in some searches today, but nobody clicks them. To
undo the change, revert one commit.

No decisions needed. Search Console shows no search clicks on any tab page; the Club's search
traffic goes to `/club/` itself, in English and other locales, which this change keeps and strengthens.

## Definitions

**Concepts**

- **Tab pages**: `/club/rewards/`, `/club/friends/` and `/club/community/`, plus the same three under
  each locale prefix (`/de/club/friends/`, …): 3 × 11 = 33 URLs. `/club/` itself (the Overview tab)
  is not a tab page in this spec.
- **Canonical**: the `<link rel="canonical">` tag. It names the URL a search engine should index
  for this content. It is a strong hint, not a command.
- **Alternates / hreflang**: the `<link rel="alternate" hreflang="…">` tags that name the same page
  in the other languages. Google expects them to point at canonical URLs.
- **Club flag**: `clubBuilt()` in `src/data/club-flag.mjs`. With it off, no Club page is built at all.

## Context

- The four tabs come from one route: `src/pages/club/[...tab].astro:8-13` and its `[locale]` twin.
  Both render `ShellRoute` with `page='club'` and a `clubTab`.
- `src/components/routes/ShellRoute.astro:33-39` picks the title and description per tab from
  `seo.json` (they differ: "Invite Friends to Hipo Club | Hipo", "Club Rewards | Hipo", …). It passes
  `path` (`/club/<tab>/`) to `shellJsonLd`.
- `src/layouts/AppLayout.astro:205` renders `<SEO title description jsonLd />`, and `SEO` takes the
  canonical straight from the request URL: `src/components/SEO.astro:48` (`const url =
  Astro.url.href`) and `:76`. The alternates and `x-default` come from the same path (`:53-59`).
- The body is `ClubPage.astro`, the same for all four tabs. Measured on the built pages: 302 visible
  words in English and 293 in Russian for each tab.
- The sitemap filter is in `astro.config.mjs:516-535`. It already drops `/rewards/` (a redirect page)
  with the same "strip the locale, look at the parts" check this spec needs.
- `warnSeoDescriptions()` in `astro.config.mjs` checks only URLs in the sitemap, so the tab pages
  drop out of its duplicate check by themselves.
- Search Console export of 2026-12-08: 16 translated tab pages under "Discovered, currently not
  indexed" (`club/friends` 10, `club/community` 5, `club/rewards` 4).

## Approach

1. `SEO.astro` gets an optional prop `canonicalPath`: a bare, locale-free path such as `/club/`.
   When it is set, the canonical, `og:url`, the hreflang alternates and `x-default` are built from
   that path through `localizedPath` instead of from the request path. Without it, nothing changes.
   The remembered-language script (`LocalePreference`) stays as it is, since visitors use the tab
   pages.
2. `AppLayout.astro` passes a new optional `canonicalPath` prop through to `SEO`.
3. `ShellRoute.astro` sets `canonicalPath='/club/'` for the three tab pages and passes the same path
   to `shellJsonLd`, so the JSON-LD `url` names the page the canonical names.
4. The sitemap filter drops a URL whose locale-free parts are `club` followed by `rewards`,
   `friends` or `community`.

Rejected:

- **`noindex` on the tab pages**: Google says not to use noindex to merge duplicates. Noindex also
  throws away the tab pages' links instead of passing them to `/club/`.
- **Distinct static text for each tab**: 33 pages of new copy in 11 languages, for personal
  dashboards nobody searches for.
- **Only leaving the sitemap**: Google already knows these URLs and keeps them in its queue. Without
  a canonical it still has no answer about which page to index.

## Changes

- `src/components/SEO.astro`: the `canonicalPath?: string` prop, and the canonical, `og:url`,
  alternates and `x-default` taken from it when set.
- `src/layouts/AppLayout.astro`: the `canonicalPath` prop, passed to `<SEO>`.
- `src/components/routes/ShellRoute.astro`: `canonicalPath` and the JSON-LD path set to `/club/` for
  the three tabs.
- `astro.config.mjs`: the sitemap filter rule, with a comment pointing to this spec.
- `CHANGELOG.md`: one entry.

No translation changes: titles and descriptions stay as they are.

## Acceptance criteria

- [x] In `dist/club/friends/index.html`, the canonical is `https://hipo.finance/club/`. The same holds
      for `rewards` and `community`.
- [x] In `dist/de/club/friends/index.html`, the canonical is `https://hipo.finance/de/club/`, and the
      hreflang alternates are the 11 `/…/club/` URLs plus `x-default` = `https://hipo.finance/club/`.
      No alternate names a tab page.
- [x] `og:url` and the JSON-LD `url` of a tab page equal its canonical.
- [x] `dist/club/index.html` and `dist/stake/index.html` are unchanged in their canonical,
      alternates and `og:url` (diffed against a build from before the change).
- [x] No `sitemap-*.xml` contains `/club/rewards/`, `/club/friends/` or `/club/community/` in any
      locale. Every `/club/` URL is still listed, and the Club URL count in the sitemaps drops by
      exactly 33.
- [x] `npm run build` passes. The sitemap and description checks log no new warnings.
- [x] On the dev server, opening each tab URL directly and switching tabs in the app work as before,
      and the canonical in the head follows the swap (checked in the browser).

## Risks & rollback

- **Tab pages leave search results.** This is intended. They have impressions today but no clicks;
  those searches should show `/club/` instead. Detected in Search Console Performance: `/club/`
  impressions per locale should not fall over the following weeks.
- **Google ignores the canonical.** The title and description differ between tabs, so Google might
  keep a tab page anyway. That does no harm: the pages are just as they are today, minus the
  sitemap. It shows up in Search Console under "Duplicate, Google chose different canonical than
  user".
- **A wrong canonical on another page** would be serious, for example if the prop leaked to
  `/stake/`. The criterion that diffs `/club/` and `/stake/` against the old build catches that.
- **Rollback**: revert the commit and push. Google picks the tab pages up again from the sitemap at
  its next read.

## Open questions

None. Settled on 2026-12-08 in Search Console Performance, filtered to `/club/`: the clicks and
impressions go to the Overview page, `/club/`, in English (3 clicks, 583 impressions) and in several
other locales (1 click on `/id/club/`). The tab pages have impressions in several locales but no
clicks in any language, so all three tabs are in the change.
